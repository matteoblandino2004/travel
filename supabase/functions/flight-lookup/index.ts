// Fills in a flight's route from its number and date.
// With the optional AERODATABOX_KEY secret (AeroDataBox via RapidAPI) it also fills in that day's times.
// Without it, or when AeroDataBox has nothing, it falls back to adsbdb.com's free route database (airports and
// airline, no times).
import { cors, json, requireUser } from '../_shared/http.ts';

type Flight = {
  number: string;
  carrier: string | null;
  from_code: string;
  to_code: string;
  dep_time: string | null;
  arr_time: string | null;
};

const hhmm = (local?: string) => (local ? (/(\d{2}:\d{2})/.exec(local)?.[1] ?? null) : null);

async function fromAeroDataBox(key: string, flightNo: string, date: string): Promise<Flight | null> {
  const res = await fetch(
    `https://aerodatabox.p.rapidapi.com/flights/number/${flightNo}/${date}?withAircraftImage=false&withLocation=false`,
    { headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' }, signal: AbortSignal.timeout(8000) },
  );
  if (!res.ok) return null;
  const list = await res.json().catch(() => []);
  const f = Array.isArray(list) ? list[0] : null;
  const from = f?.departure?.airport?.iata;
  const to = f?.arrival?.airport?.iata;
  if (!from || !to) return null;
  return {
    number: flightNo,
    carrier: f.airline?.name ?? null,
    from_code: from,
    to_code: to,
    dep_time: hhmm(f.departure?.scheduledTime?.local),
    arr_time: hhmm(f.arrival?.scheduledTime?.local),
  };
}

async function fromAdsbdb(flightNo: string): Promise<Flight | null> {
  const res = await fetch(`https://api.adsbdb.com/v0/callsign/${flightNo}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const route = (await res.json().catch(() => null))?.response?.flightroute;
  const from = route?.origin?.iata_code;
  const to = route?.destination?.iata_code;
  if (!from || !to) return null;
  return { number: flightNo, carrier: route.airline?.name ?? null, from_code: from, to_code: to, dep_time: null, arr_time: null };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!(await requireUser(req))) return json({ error: 'Sign in required' }, 401);

  const { number, date } = await req.json().catch(() => ({}));
  const flightNo = String(number ?? '').replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(flightNo) || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    return json({ flight: null, reason: 'bad_input' });
  }

  const key = Deno.env.get('AERODATABOX_KEY');
  let flight: Flight | null = null;
  try {
    if (key) flight = await fromAeroDataBox(key, flightNo, String(date));
  } catch (e) {
    console.error('AeroDataBox lookup failed', String(e));
  }
  try {
    flight ??= await fromAdsbdb(flightNo);
  } catch (e) {
    console.error('adsbdb lookup failed', String(e));
  }
  return flight ? json({ flight }) : json({ flight: null, reason: 'not_found' });
});
