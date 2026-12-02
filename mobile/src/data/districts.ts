/**
 * Central geographic registry for Sierra Leone.
 *
 * Contains the 16 districts in effect since the 2017 re-division (which created Falaba and
 * Karene). Compiled from a secondary public reference; it has NOT yet been checked against a
 * Statistics Sierra Leone or Electoral Commission primary source. `GEOGRAPHY_STATUS` drives the
 * notice shown to citizens. Localities and markets are deliberately absent until a verified
 * registry exists; they will reference `District.code`.
 */
export interface Province {
  code: string;
  name: string;
}

export interface District {
  code: string;
  name: string;
  provinceCode: string;
}

export const GEOGRAPHY_STATUS = {
  districtsVerifiedAgainstPrimarySource: false,
  localitiesAvailable: false,
  marketsAvailable: false,
  reference: 'https://en.wikipedia.org/wiki/Districts_of_Sierra_Leone',
} as const;

export const PROVINCES: readonly Province[] = [
  { code: 'eastern', name: 'Eastern Province' },
  { code: 'northern', name: 'Northern Province' },
  { code: 'north-west', name: 'North West Province' },
  { code: 'southern', name: 'Southern Province' },
  { code: 'western', name: 'Western Area' },
];

export const DISTRICTS: readonly District[] = [
  { code: 'kailahun', name: 'Kailahun', provinceCode: 'eastern' },
  { code: 'kenema', name: 'Kenema', provinceCode: 'eastern' },
  { code: 'kono', name: 'Kono', provinceCode: 'eastern' },
  { code: 'bombali', name: 'Bombali', provinceCode: 'northern' },
  { code: 'falaba', name: 'Falaba', provinceCode: 'northern' },
  { code: 'koinadugu', name: 'Koinadugu', provinceCode: 'northern' },
  { code: 'tonkolili', name: 'Tonkolili', provinceCode: 'northern' },
  { code: 'kambia', name: 'Kambia', provinceCode: 'north-west' },
  { code: 'karene', name: 'Karene', provinceCode: 'north-west' },
  { code: 'port-loko', name: 'Port Loko', provinceCode: 'north-west' },
  { code: 'bo', name: 'Bo', provinceCode: 'southern' },
  { code: 'bonthe', name: 'Bonthe', provinceCode: 'southern' },
  { code: 'moyamba', name: 'Moyamba', provinceCode: 'southern' },
  { code: 'pujehun', name: 'Pujehun', provinceCode: 'southern' },
  { code: 'western-area-rural', name: 'Western Area Rural', provinceCode: 'western' },
  { code: 'western-area-urban', name: 'Western Area Urban', provinceCode: 'western' },
];

export function getDistrict(code: string | null | undefined): District | undefined {
  return DISTRICTS.find((district) => district.code === code);
}

const normalize = (text: string) => text.toLowerCase().replace(/[\s-]+/g, ' ').trim();

/** Matches district or province names. */
export function searchDistricts(query: string): District[] {
  const needle = normalize(query);
  return DISTRICTS.filter((district) => {
    const province = PROVINCES.find((item) => item.code === district.provinceCode);
    return (
      normalize(district.name).includes(needle) || normalize(province?.name ?? '').includes(needle)
    );
  });
}
