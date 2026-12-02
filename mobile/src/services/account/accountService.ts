import { LanguageCode } from '@/i18n';
import { fail, ok, Result, toAppErrorCode } from '@/services/auth/authErrors';
import { getSupabaseClient } from '@/services/supabase/client';

export interface NotificationPreferences {
  officialAnnouncements: boolean;
  priceUpdates: boolean;
  priceMovements: boolean;
  districtAlerts: boolean;
}

export interface CitizenProfile {
  fullName: string;
  phone: string | null;
  districtCode: string | null;
  locality: string | null;
  language: LanguageCode;
  commodityIds: string[];
  notifications: NotificationPreferences;
  setupCompleted: boolean;
}

export type ProfilePatch = Partial<CitizenProfile>;

interface ProfileRow {
  full_name: string | null;
  phone: string | null;
  district_code: string | null;
  locality: string | null;
  language: string | null;
  commodity_ids: string[] | null;
  notify_official: boolean | null;
  notify_price_updates: boolean | null;
  notify_price_movements: boolean | null;
  notify_district: boolean | null;
  setup_completed_at: string | null;
}

const COLUMNS =
  'full_name, phone, district_code, locality, language, commodity_ids, notify_official, notify_price_updates, notify_price_movements, notify_district, setup_completed_at';

export function fromRow(row: ProfileRow): CitizenProfile {
  return {
    fullName: row.full_name ?? '',
    phone: row.phone,
    districtCode: row.district_code,
    locality: row.locality,
    language: row.language === 'kri' ? 'kri' : 'en',
    commodityIds: row.commodity_ids ?? [],
    notifications: {
      officialAnnouncements: row.notify_official ?? false,
      priceUpdates: row.notify_price_updates ?? false,
      priceMovements: row.notify_price_movements ?? false,
      districtAlerts: row.notify_district ?? false,
    },
    setupCompleted: row.setup_completed_at !== null,
  };
}

/** Maps only the known, citizen-editable columns. */
export function toRow(patch: ProfilePatch): Partial<ProfileRow> {
  const row: Partial<ProfileRow> = {};
  if (patch.fullName !== undefined) row.full_name = patch.fullName;
  if (patch.phone !== undefined) row.phone = patch.phone;
  if (patch.districtCode !== undefined) row.district_code = patch.districtCode;
  if (patch.locality !== undefined) row.locality = patch.locality;
  if (patch.language !== undefined) row.language = patch.language;
  if (patch.commodityIds !== undefined) row.commodity_ids = patch.commodityIds;
  if (patch.notifications !== undefined) {
    row.notify_official = patch.notifications.officialAnnouncements;
    row.notify_price_updates = patch.notifications.priceUpdates;
    row.notify_price_movements = patch.notifications.priceMovements;
    row.notify_district = patch.notifications.districtAlerts;
  }
  if (patch.setupCompleted) row.setup_completed_at = new Date().toISOString();
  return row;
}

function toResult(response: { data: unknown; error: unknown }): Result<CitizenProfile> {
  if (response.error) {
    const code = toAppErrorCode(response.error);
    return fail(code === 'network' ? 'network' : 'data_unavailable');
  }
  return response.data ? ok(fromRow(response.data as ProfileRow)) : fail('data_unavailable');
}

/** Row Level Security restricts both operations to the signed-in citizen's own row. */
export async function fetchProfile(userId: string): Promise<Result<CitizenProfile>> {
  const client = getSupabaseClient();
  if (!client) return fail('not_configured');
  try {
    return toResult(await client.from('profiles').select(COLUMNS).eq('id', userId).maybeSingle());
  } catch (error) {
    return fail(toAppErrorCode(error));
  }
}

export async function updateProfile(
  userId: string,
  patch: ProfilePatch,
): Promise<Result<CitizenProfile>> {
  const client = getSupabaseClient();
  if (!client) return fail('not_configured');
  try {
    return toResult(
      await client
        .from('profiles')
        .update(toRow(patch))
        .eq('id', userId)
        .select(COLUMNS)
        .maybeSingle(),
    );
  } catch (error) {
    return fail(toAppErrorCode(error));
  }
}
