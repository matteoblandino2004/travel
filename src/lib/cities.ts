import { country, normalize } from './countries';
import type { Photo, Visit } from './types';

/** A city the user has been to, with their photos from it (newest first). */
export interface CityEntry {
  key: string;
  code: string; // country, ISO alpha-2
  name: string;
  photos: Photo[];
}

export const cityKey = (code: string, name: string) => `${code}|${normalize(name)}`;

/** True when a row (visit, photo, rating…) belongs to this city. Names match ignoring case and accents. */
export function inCity(row: { country_code: string; city?: string | null }, code: string, name: string): boolean {
  return row.country_code === code && !!row.city && normalize(row.city) === normalize(name);
}

export const byTakenDesc = (a: Photo, b: Photo) => (b.taken_at ?? b.created_at).localeCompare(a.taken_at ?? a.created_at);

/** Cities from visits that name a city and from photos tagged with one, grouped by country. */
export function collectCities(visits: Visit[], photos: Photo[]): CityEntry[] {
  const map = new Map<string, CityEntry>();
  const add = (code: string, name: string) => {
    const key = cityKey(code, name);
    let entry = map.get(key);
    if (!entry) {
      entry = { key, code, name: name.trim(), photos: [] };
      map.set(key, entry);
    }
    return entry;
  };
  for (const v of visits) if (v.city?.trim()) add(v.country_code, v.city);
  for (const p of photos) if (p.city?.trim()) add(p.country_code, p.city).photos.push(p);
  for (const entry of map.values()) entry.photos.sort(byTakenDesc);
  return [...map.values()].sort(
    (a, b) => country(a.code).name.localeCompare(country(b.code).name) || a.name.localeCompare(b.name),
  );
}

/** Unique city names in a list of rows, alphabetical, keeping the first spelling seen. */
export function cityNames(rows: { city?: string | null }[]): string[] {
  const seen = new Map<string, string>();
  for (const r of rows) {
    const name = r.city?.trim();
    if (name && !seen.has(normalize(name))) seen.set(normalize(name), name);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
