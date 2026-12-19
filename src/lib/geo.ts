import airportsData from '@/data/airports.json';
import citiesData from '@/data/cities.json';
import { country, normalize } from './countries';

export interface Place {
  code: string | null; // IATA for airports
  name: string; // display name, e.g. "Rome Fiumicino (FCO)" or "Florence"
  city: string;
  country: string; // ISO alpha-2
  lat: number;
  lon: number;
}

type AirportRow = [string, string, string, string, number, number, number];
type CityRow = [string, string, number, number, number];

const AIRPORTS = (airportsData as unknown as AirportRow[]).map(([iata, name, city, cc, lat, lon, large]) => ({
  iata,
  name,
  city,
  cc,
  lat,
  lon,
  large: large === 1,
  key: normalize(`${iata} ${name} ${city} ${country(cc).name}`),
}));

const CITIES = (citiesData as unknown as CityRow[]).map(([name, cc, lat, lon, pop]) => ({
  name,
  cc,
  lat,
  lon,
  pop,
  key: normalize(`${name} ${country(cc).name}`),
}));

function airportPlace(a: (typeof AIRPORTS)[number]): Place {
  return { code: a.iata, name: `${a.city || a.name} (${a.iata})`, city: a.city || a.name, country: a.cc, lat: a.lat, lon: a.lon };
}

export function airportByCode(iata: string): Place | null {
  const a = AIRPORTS.find((x) => x.iata === iata.toUpperCase());
  return a ? airportPlace(a) : null;
}

export function searchAirports(query: string, limit = 20): Place[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const exact = AIRPORTS.filter((a) => a.iata.toLowerCase() === q);
  const rest = AIRPORTS.filter((a) => a.iata.toLowerCase() !== q && a.key.includes(q)).sort(
    (a, b) => Number(b.large) - Number(a.large),
  );
  return [...exact, ...rest].slice(0, limit).map(airportPlace);
}

export function searchCities(query: string, limit = 20): Place[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const starts = CITIES.filter((c) => c.key.startsWith(q));
  const contains = CITIES.filter((c) => !c.key.startsWith(q) && c.key.includes(q));
  return [...starts, ...contains].slice(0, limit).map(cityPlace);
}

/** The biggest cities in a country, largest first. */
export function citiesIn(cc: string, limit = 12): Place[] {
  return CITIES.filter((c) => c.cc === cc).slice(0, limit).map(cityPlace);
}

function cityPlace(c: (typeof CITIES)[number]): Place {
  return { code: null, name: c.name, city: c.name, country: c.cc, lat: c.lat, lon: c.lon };
}

const EARTH_RADIUS_KM = 6371;
export const EARTH_CIRCUMFERENCE_KM = 40075;

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Rough door-to-door duration when the user doesn't enter times. */
export function estimateDurationMin(mode: 'flight' | 'train', km: number): number {
  return mode === 'flight' ? Math.round(30 + (km / 820) * 60) : Math.round((km / 110) * 60);
}

/** "HH:MM" pair -> minutes, handling overnight arrivals. */
export function minutesBetween(dep: string, arr: string): number | null {
  const m = (t: string) => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
    return match ? +match[1] * 60 + +match[2] : null;
  };
  const a = m(dep);
  const b = m(arr);
  if (a == null || b == null) return null;
  return b >= a ? b - a : b + 24 * 60 - a;
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m.toString().padStart(2, '0')}m` : `${m}m`;
}

export function formatKm(km: number): string {
  return `${Math.round(km).toLocaleString('en-US')} km`;
}
