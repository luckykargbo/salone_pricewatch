-- Phase 12: Citizen Price Reporting & Public Complaint System
-- Applied to Supabase project elrxtaecahuiqndywdbh (Data Science)

CREATE TABLE IF NOT EXISTS public.citizen_price_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  commodity_id text NOT NULL,
  commodity_name text NOT NULL,
  category_name text,
  district_id text NOT NULL,
  market_name text NOT NULL,
  observed_price numeric(12, 2) NOT NULL CHECK (observed_price > 0),
  currency_code text NOT NULL DEFAULT 'SLE',
  unit text NOT NULL,
  observation_date date NOT NULL,
  description text,
  attachment_path text,
  status text NOT NULL DEFAULT 'SUBMITTED' CHECK (
    status IN (
      'DRAFT',
      'SUBMITTED',
      'PENDING_REVIEW',
      'UNDER_REVIEW',
      'NEEDS_ADDITIONAL_INFO',
      'APPROVED',
      'REJECTED',
      'DUPLICATE',
      'WITHDRAWN'
    )
  ),
  review_feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_citizen_price_reports_user_id ON public.citizen_price_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_citizen_price_reports_status ON public.citizen_price_reports(status);
CREATE INDEX IF NOT EXISTS idx_citizen_price_reports_commodity_id ON public.citizen_price_reports(commodity_id);

ALTER TABLE public.citizen_price_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Citizens can view own price reports"
  ON public.citizen_price_reports FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Citizens can submit own unapproved price reports"
  ON public.citizen_price_reports FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND status IN ('DRAFT', 'SUBMITTED', 'PENDING_REVIEW'));

CREATE POLICY "Citizens can withdraw own pending price reports"
  ON public.citizen_price_reports FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id AND status IN ('DRAFT', 'SUBMITTED', 'WITHDRAWN'));

CREATE TABLE IF NOT EXISTS public.complaint_categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.complaint_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active complaint categories"
  ON public.complaint_categories FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE TABLE IF NOT EXISTS public.citizen_complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text NOT NULL UNIQUE,
  tracking_token_hash text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_anonymous boolean NOT NULL DEFAULT false,
  category_id text NOT NULL REFERENCES public.complaint_categories(id),
  subject text NOT NULL,
  description text NOT NULL,
  commodity_id text,
  district_id text NOT NULL,
  location_name text,
  incident_date date NOT NULL,
  expected_price numeric(12, 2) CHECK (expected_price IS NULL OR expected_price > 0),
  actual_price numeric(12, 2) CHECK (actual_price IS NULL OR actual_price > 0),
  currency_code text NOT NULL DEFAULT 'SLE',
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'SUBMITTED' CHECK (
    status IN (
      'SUBMITTED',
      'RECEIVED',
      'UNDER_REVIEW',
      'AWAITING_ADDITIONAL_INFO',
      'REFERRED_TO_AUTHORITY',
      'RESOLVED',
      'REJECTED',
      'CLOSED'
    )
  ),
  public_response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_citizen_complaints_user_id ON public.citizen_complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_citizen_complaints_category_id ON public.citizen_complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_citizen_complaints_status ON public.citizen_complaints(status);
CREATE INDEX IF NOT EXISTS idx_citizen_complaints_district_id ON public.citizen_complaints(district_id);

ALTER TABLE public.citizen_complaints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Registered citizens can view own complaints"
  ON public.citizen_complaints FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Registered citizens can submit own complaints"
  ON public.citizen_complaints FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.uid()) = user_id OR user_id IS NULL) AND status = 'SUBMITTED');

CREATE POLICY "Guest citizens can submit new complaints"
  ON public.citizen_complaints FOR INSERT TO anon
  WITH CHECK (user_id IS NULL AND status = 'SUBMITTED');

CREATE TABLE IF NOT EXISTS public.complaint_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.citizen_complaints(id) ON DELETE CASCADE,
  status text NOT NULL,
  public_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaint_status_history_complaint_id ON public.complaint_status_history(complaint_id);
ALTER TABLE public.complaint_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Registered citizens can view status history of own complaints"
  ON public.complaint_status_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.citizen_complaints c
      WHERE c.id = complaint_id AND c.user_id = (SELECT auth.uid())
    )
  );

CREATE TABLE IF NOT EXISTS public.complaint_internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.citizen_complaints(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaint_internal_notes_complaint_id ON public.complaint_internal_notes(complaint_id);
ALTER TABLE public.complaint_internal_notes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.complaint_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.citizen_complaints(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  original_filename text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes integer NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 5242880),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaint_attachments_complaint_id ON public.complaint_attachments(complaint_id);
ALTER TABLE public.complaint_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Registered citizens can view own complaint attachments"
  ON public.complaint_attachments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.citizen_complaints c
      WHERE c.id = complaint_id AND c.user_id = (SELECT auth.uid())
    )
  );
