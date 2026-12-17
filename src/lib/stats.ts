import { EARTH_CIRCUMFERENCE_KM } from './geo';
import type { Journey } from './types';

export function journeyStats(list: Journey[]) {
  const flights = list.filter((j) => j.mode === 'flight');
  const trains = list.filter((j) => j.mode === 'train');
  const km = list.reduce((s, j) => s + j.distance_km, 0);
  const minutes = list.reduce((s, j) => s + (j.duration_min ?? 0), 0);
  const airports = new Set(flights.flatMap((j) => [j.from_code, j.to_code]).filter(Boolean));
  const longest = [...list].sort((a, b) => b.distance_km - a.distance_km)[0] ?? null;
  const carriers = new Map<string, number>();
  for (const j of list) if (j.carrier) carriers.set(j.carrier, (carriers.get(j.carrier) ?? 0) + 1);
  const topCarrier = [...carriers.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    flights: flights.length,
    trains: trains.length,
    km,
    minutes,
    aroundEarth: km / EARTH_CIRCUMFERENCE_KM,
    toMoon: km / 384400,
    airports: airports.size,
    longest,
    topCarrier,
  };
}

export const yearOf = (d: string | null | undefined) => (d ? Number(d.slice(0, 4)) : null);
