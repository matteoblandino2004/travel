// Optional: fills in a flight's route from its number and date using AeroDataBox (via RapidAPI).
// Secret: AERODATABOX_KEY. Without it the app falls back to picking airports by hand.
import { cors, json, requireUser } from '../_shared/http.ts';

const hhmm = (local?: string) => (local ? (/(\d{2}:\d{2})/.exec(local)?.[1] ?? null) : null);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!(await requireUser(req))) return json({ error: 'Sign in required' }, 401);

  const key = Deno.env.get('AERODATABOX_KEY');
  if (!key) return json({ flight: null, reason: 'not_configured' });

  const { number, date } = await req.json().catch(() => ({}));
  const flightNo = String(number ?? '').replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(flightNo) || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    return json({ flight: null, reason: 'bad_input' });
  }

  const res = await fetch(`https://aerodatabox.p.rapidapi.com/flights/number/${flightNo}/${date}?withAircraftImage=false&withLocation=false`, {
    headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' },
  });
  if (!res.ok) return json({ flight: null, reason: `upstream_${res.status}` });
  const list = await res.json().catch(() => []);
  const f = Array.isArray(list) ? list[0] : null;
  const from = f?.departure?.airport?.iata;
  const to = f?.arrival?.airport?.iata;
  if (!from || !to) return json({ flight: null, reason: 'not_found' });

  return json({
    flight: {
      number: flightNo,
      carrier: f.airline?.name ?? null,
      from_code: from,
      to_code: to,
      dep_time: hhmm(f.departure?.scheduledTime?.local),
      arr_time: hhmm(f.arrival?.scheduledTime?.local),
    },
  });
});
