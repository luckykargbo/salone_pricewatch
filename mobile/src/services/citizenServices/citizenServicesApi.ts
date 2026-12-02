import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

import { getSupabaseClient } from '@/services/supabase/client';
import {
  CitizenPriceReport,
  ComplaintInput,
  ComplaintReceipt,
  DEFAULT_COMPLAINT_CATEGORIES,
  PriceReportInput,
  TrackedComplaint,
} from '@/types/citizenServices';

const LOCAL_REPORTS_KEY = '@salone_pricewatch/local_price_reports_v1';
const LOCAL_COMPLAINTS_KEY = '@salone_pricewatch/local_complaint_receipts_v1';

function getApiBaseUrl(): string | null {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

function generateLocalReference(prefix: 'RPT' | 'CMP'): string {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `SPW-${prefix}-${year}-${suffix}`;
}

export function validatePriceReportInput(input: PriceReportInput): string | null {
  if (!input.commodityId.trim()) return 'Please select a commodity.';
  if (!input.districtId.trim()) return 'Please select a district.';
  if (input.marketName.trim().length < 2) return 'Please enter the market or trading location.';
  if (!Number.isFinite(input.observedPrice) || input.observedPrice <= 0) {
    return 'Please enter a valid positive price.';
  }
  if (!input.unit.trim()) return 'Please specify the unit of measurement.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.observationDate)) {
    return 'Observation date must use YYYY-MM-DD format.';
  }
  return null;
}

export function validateComplaintInput(input: ComplaintInput): string | null {
  if (!input.categoryId.trim()) return 'Please choose a complaint category.';
  if (input.subject.trim().length < 4) return 'Subject must be at least 4 characters.';
  if (input.description.trim().length < 10) {
    return 'Please describe your concern in at least 10 characters.';
  }
  if (!input.districtId.trim()) return 'Please select a district.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.incidentDate)) {
    return 'Incident date must use YYYY-MM-DD format.';
  }
  if (input.expectedPrice !== undefined && input.expectedPrice !== null && input.expectedPrice <= 0) {
    return 'Expected price must be greater than zero.';
  }
  if (input.actualPrice !== undefined && input.actualPrice !== null && input.actualPrice <= 0) {
    return 'Actual price observed must be greater than zero.';
  }
  return null;
}

export async function listMyPriceReports(): Promise<CitizenPriceReport[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_REPORTS_KEY);
    return raw ? (JSON.parse(raw) as CitizenPriceReport[]) : [];
  } catch {
    return [];
  }
}

export async function submitCitizenPriceReport(
  input: PriceReportInput,
  userId: string,
): Promise<CitizenPriceReport> {
  const err = validatePriceReportInput(input);
  if (err) throw new Error(err);

  const nowIso = new Date().toISOString();
  const ref = generateLocalReference('RPT');
  const status = input.saveAsDraft ? 'DRAFT' : 'PENDING_REVIEW';

  // Attempt live Supabase persistence when authenticated session is active
  const supabase = getSupabaseClient();
  let persistedId = `rpt-${Date.now()}`;
  if (supabase) {
    const { data, error } = await supabase
      .from('citizen_price_reports')
      .insert({
        reference_code: ref,
        user_id: userId,
        commodity_id: input.commodityId,
        commodity_name: input.commodityName,
        category_name: input.categoryName ?? null,
        district_id: input.districtId,
        market_name: input.marketName.trim(),
        observed_price: Number(input.observedPrice.toFixed(2)),
        currency_code: input.currencyCode ?? 'SLE',
        unit: input.unit.trim(),
        observation_date: input.observationDate,
        description: input.description?.trim() || null,
        status,
      })
      .select('id')
      .single();

    if (!error && data?.id) {
      persistedId = String(data.id);
    }
  }

  const record: CitizenPriceReport = {
    id: persistedId,
    referenceCode: ref,
    commodityId: input.commodityId,
    commodityName: input.commodityName,
    districtId: input.districtId,
    marketName: input.marketName.trim(),
    observedPrice: Number(input.observedPrice.toFixed(2)),
    currencyCode: input.currencyCode ?? 'SLE',
    unit: input.unit.trim(),
    observationDate: input.observationDate,
    description: input.description?.trim() || null,
    status,
    reviewFeedback: null,
    createdAt: nowIso,
  };

  const existing = await listMyPriceReports();
  await AsyncStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify([record, ...existing])).catch(
    () => undefined,
  );
  return record;
}

export async function withdrawCitizenPriceReport(reportId: string): Promise<CitizenPriceReport[]> {
  const existing = await listMyPriceReports();
  const updated = existing.map((r) =>
    r.id === reportId && r.status !== 'APPROVED' && r.status !== 'REJECTED'
      ? { ...r, status: 'WITHDRAWN' as const }
      : r,
  );
  await AsyncStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(updated)).catch(() => undefined);
  return updated;
}

export async function listSavedComplaintReceipts(): Promise<ComplaintReceipt[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_COMPLAINTS_KEY);
    return raw ? (JSON.parse(raw) as ComplaintReceipt[]) : [];
  } catch {
    return [];
  }
}

export async function submitPublicComplaint(
  input: ComplaintInput,
  userId: string | null,
): Promise<ComplaintReceipt> {
  const err = validateComplaintInput(input);
  if (err) throw new Error(err);

  const apiBase = getApiBaseUrl();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/v1/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(userId && !input.isAnonymous ? { Authorization: `Bearer ${userId}` } : {}),
        },
        body: JSON.stringify({
          category_id: input.categoryId,
          subject: input.subject.trim(),
          description: input.description.trim(),
          commodity_id: input.commodityId ?? null,
          district_id: input.districtId,
          location_name: input.locationName?.trim() || null,
          incident_date: input.incidentDate,
          expected_price: input.expectedPrice ?? null,
          actual_price: input.actualPrice ?? null,
          contact_email: input.contactEmail?.trim() || null,
          contact_phone: input.contactPhone?.trim() || null,
          is_anonymous: input.isAnonymous,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          id: string;
          reference_code: string;
          tracking_token: string;
          category_id: string;
          category_name: string;
          subject: string;
          status: ComplaintReceipt['status'];
          submitted_at: string;
          tracking_instructions: string;
        };
        const receipt: ComplaintReceipt = {
          id: data.id,
          referenceCode: data.reference_code,
          trackingToken: data.tracking_token,
          categoryId: data.category_id,
          categoryName: data.category_name,
          subject: data.subject,
          status: data.status,
          submittedAt: data.submitted_at,
          trackingInstructions: data.tracking_instructions,
        };
        const existing = await listSavedComplaintReceipts();
        await AsyncStorage.setItem(
          LOCAL_COMPLAINTS_KEY,
          JSON.stringify([receipt, ...existing]),
        ).catch(() => undefined);
        return receipt;
      }
    } catch {
      // Fall through to direct Supabase persistence
    }
  }

  const nowIso = new Date().toISOString();
  const ref = generateLocalReference('CMP');
  const rawToken = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  const tokenHash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawToken,
  ).catch(() => rawToken);

  const category = DEFAULT_COMPLAINT_CATEGORIES.find((c) => c.id === input.categoryId);
  let persistedId = `cmp-${Date.now()}`;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('citizen_complaints').insert({
      reference_code: ref,
      tracking_token_hash: tokenHash,
      user_id: input.isAnonymous ? null : userId,
      is_anonymous: input.isAnonymous,
      category_id: input.categoryId,
      subject: input.subject.trim(),
      description: input.description.trim(),
      commodity_id: input.commodityId ?? null,
      district_id: input.districtId,
      location_name: input.locationName?.trim() || null,
      incident_date: input.incidentDate,
      expected_price: input.expectedPrice ?? null,
      actual_price: input.actualPrice ?? null,
      contact_email: input.contactEmail?.trim() || null,
      contact_phone: input.contactPhone?.trim() || null,
      status: 'SUBMITTED',
    });
    if (error) {
      throw new Error('Could not submit complaint right now. Please check your connection and try again.');
    }
    persistedId = ref;
  }

  const receipt: ComplaintReceipt = {
    id: persistedId,
    referenceCode: ref,
    trackingToken: rawToken,
    categoryId: input.categoryId,
    categoryName: category?.name ?? input.categoryId,
    subject: input.subject.trim(),
    status: 'SUBMITTED',
    submittedAt: nowIso,
    trackingInstructions:
      'Keep both your Reference Number and private Tracking Code safe. Both are required to check complaint updates securely.',
  };

  const existing = await listSavedComplaintReceipts();
  await AsyncStorage.setItem(LOCAL_COMPLAINTS_KEY, JSON.stringify([receipt, ...existing])).catch(
    () => undefined,
  );
  return receipt;
}

export async function trackComplaintByToken(
  referenceCode: string,
  trackingToken: string,
): Promise<TrackedComplaint | null> {
  const refClean = referenceCode.trim().toUpperCase();
  const tokenClean = trackingToken.trim();
  if (!refClean || !tokenClean) return null;

  const apiBase = getApiBaseUrl();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/v1/complaints/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ reference_code: refClean, tracking_token: tokenClean }),
      });
      if (res.ok) {
        const d = (await res.json()) as {
          id: string;
          reference_code: string;
          category_name: string;
          subject: string;
          description: string;
          district_id: string;
          location_name?: string | null;
          incident_date: string;
          is_anonymous: boolean;
          status: TrackedComplaint['status'];
          public_response?: string | null;
          status_history?: { status: TrackedComplaint['status']; public_note?: string | null; created_at: string }[];
          created_at: string;
        };
        return {
          id: d.id,
          referenceCode: d.reference_code,
          categoryName: d.category_name,
          subject: d.subject,
          description: d.description,
          districtId: d.district_id,
          locationName: d.location_name ?? null,
          incidentDate: d.incident_date,
          isAnonymous: d.is_anonymous,
          status: d.status,
          publicResponse: d.public_response ?? null,
          statusHistory: (d.status_history ?? []).map((h) => ({
            status: h.status,
            publicNote: h.public_note ?? null,
            createdAt: h.created_at,
          })),
          createdAt: d.created_at,
        };
      }
      return null;
    } catch {
      // Fall through to local receipt verification
    }
  }

  const localReceipts = await listSavedComplaintReceipts();
  const match = localReceipts.find(
    (r) => r.referenceCode.toUpperCase() === refClean && r.trackingToken === tokenClean,
  );
  if (!match) return null;

  return {
    id: match.id,
    referenceCode: match.referenceCode,
    categoryName: match.categoryName,
    subject: match.subject,
    description: 'Submitted from this device. Connect to the server to check for reviewer updates.',
    districtId: 'sierra-leone',
    locationName: null,
    incidentDate: match.submittedAt.slice(0, 10),
    isAnonymous: false,
    status: match.status,
    publicResponse: null,
    statusHistory: [
      {
        status: match.status,
        publicNote: 'Complaint submitted and awaiting intake review.',
        createdAt: match.submittedAt,
      },
    ],
    createdAt: match.submittedAt,
  };
}
