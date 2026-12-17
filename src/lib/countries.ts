import data from '@/data/countries.json';

interface CountryMeta {
  name: string;
  continent: string;
  c?: [number, number]; // [lon, lat] label point
  hasShape: boolean;
}

const META = data.countries as unknown as Record<string, CountryMeta>;
export const CONTINENTS = data.continents as Record<string, string>;

export interface Country {
  code: string;
  name: string;
  continent: string;
  flag: string;
  center: [number, number] | null;
  hasShape: boolean;
}

export function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '🏳️';
  return String.fromCodePoint(...[...code].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

export const COUNTRIES: Country[] = Object.entries(META)
  .map(([code, m]) => ({
    code,
    name: m.name,
    continent: m.continent,
    flag: flagEmoji(code),
    center: m.c ?? null,
    hasShape: m.hasShape,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function country(code: string): Country {
  return (
    BY_CODE.get(code) ?? { code, name: code, continent: '', flag: flagEmoji(code), center: null, hasShape: false }
  );
}

export function searchCountries(query: string): Country[] {
  const q = normalize(query);
  if (!q) return COUNTRIES;
  return COUNTRIES.filter((c) => normalize(c.name).includes(q) || c.code.toLowerCase() === q);
}

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
