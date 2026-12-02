# SMTP & Transactional Email Configuration — Salone PriceWatch

> **SECURITY RULE:** Never store SMTP passwords, Google App Passwords, or API keys in `mobile/`, Git repositories, or documentation files. Enter credentials **only** inside the **Supabase Dashboard** (encrypted server-side).

---

## 1. Provider Selection

- **Development / University Demo:** **Gmail Custom SMTP** using a dedicated Google **App Password** (16-character app-specific password with 2-Step Verification enabled on the Google account).
- **Production Recommendation:** Migrate to a dedicated transactional provider (**Resend**, **Brevo**, or **Amazon SES**) with a verified custom domain (`noreply@pricewatch.gov.sl` or equivalent) and full **SPF**, **DKIM**, and **DMARC** DNS records to avoid Gmail's 500 emails/day limit.

## 2. Supabase Dashboard Custom SMTP Settings

Navigate to **Supabase Dashboard -> Project (`Data Science`) -> Authentication -> SMTP Settings -> Enable Custom SMTP** and configure:

| Field | Value (Gmail SMTP) | Value (Production Resend) |
|---|---|---|
| **Sender email** | `your-gmail-address@gmail.com` | `noreply@your-verified-domain.sl` |
| **Sender name** | `Salone PriceWatch` | `Salone PriceWatch` |
| **Host** | `smtp.gmail.com` | `smtp.resend.com` |
| **Port number** | `465` (SSL) or `587` (STARTTLS) | `465` (SSL) |
| **Username** | `your-gmail-address@gmail.com` | `resend` |
| **Password** | *Paste your 16-character Google App Password (without spaces) directly in Supabase Dashboard* | *Resend API Key (`re_...`)* |

## 3. Supabase Redirect URLs & Deep Links

In **Supabase Dashboard -> Authentication -> URL Configuration**:
- **Site URL:** `salonepricewatch://auth/callback`
- **Additional Redirect URLs:**
  - `salonepricewatch://auth/callback`
  - `salonepricewatch://auth/reset-password`

## 4. Branded Email Templates (`supabase/email-templates/`)

Paste the HTML files from this repository into **Supabase Dashboard -> Authentication -> Email Templates**:
1. **Confirm signup** -> `supabase/email-templates/confirm-signup.html`
2. **Reset password** -> `supabase/email-templates/reset-password.html`
3. **Change email address** -> `supabase/email-templates/email-change.html`

## 5. Verification Status

- **Branded Templates & Secret Hygiene:** **Verified** via `backend/tests/test_email_templates.py`.
- **Live Email Delivery:** **Not yet live-tested** — requires entering the SMTP credentials directly in the Supabase Dashboard and completing a test signup + password reset on a physical device.
