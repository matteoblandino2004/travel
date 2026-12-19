// Creates an App Review demo account with sample trips, and a friend whose photos and ratings it can see.
//
//   SUPABASE_URL=https://xyz.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
//   node scripts/seed-reviewer.mjs reviewer@yourdomain.com 'a-strong-password'
//
// Safe to re-run: it reuses the two demo accounts and replaces their sample data.
// The service role key bypasses row-level security. Keep it out of the app and out of git.
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';

const [email, password] = process.argv.slice(2);
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !password || !url || !key) {
  console.error('Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-reviewer.mjs <email> <password>');
  process.exit(1);
}
const FRIEND_EMAIL = `friend.${email}`;

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const airports = JSON.parse(fs.readFileSync(new URL('../src/data/airports.json', import.meta.url), 'utf8'));
const ap = (iata) => {
  const r = airports.find((a) => a[0] === iata);
  if (!r) throw new Error(`airport ${iata} missing`);
  return { code: r[0], name: r[2] || r[1], country: r[3], lat: r[4], lon: r[5] };
};

function km(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

async function findUser(mail) {
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === mail.toLowerCase());
    if (hit || data.users.length < 1000) return hit ?? null;
  }
}

async function ensureUser(mail, pass, username, displayName) {
  let user = await findUser(mail);
  if (user) {
    await sb.auth.admin.updateUserById(user.id, { password: pass, email_confirm: true });
  } else {
    const { data, error } = await sb.auth.admin.createUser({
      email: mail,
      password: pass,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error) throw error;
    user = data.user;
  }
  await sb.from('profiles').update({ display_name: displayName }).eq('id', user.id);
  for (const t of ['plan_items', 'plans', 'photos', 'journeys', 'experiences', 'visits']) {
    const { error } = await sb.from(t).delete().eq('user_id', user.id);
    if (error) throw error;
  }
  const { data: files } = await sb.storage.from('photos').list(user.id);
  if (files?.length) await sb.storage.from('photos').remove(files.map((f) => `${user.id}/${f.name}`));
  return user.id;
}

async function insert(table, rows) {
  const { data, error } = await sb.from(table).insert(rows).select();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data;
}

async function addPhoto(userId, cc, city, seed, date, caption) {
  try {
    const res = await fetch(`https://picsum.photos/seed/${seed}/900/1200.jpg`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = new Uint8Array(await res.arrayBuffer());
    const path = `${userId}/${seed}.jpg`;
    const { error } = await sb.storage.from('photos').upload(path, body, { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    await insert('photos', [
      { user_id: userId, country_code: cc, city, storage_path: path, caption, taken_at: `${date}T12:00:00Z`, width: 900, height: 1200 },
    ]);
  } catch (e) {
    console.warn(`  skipped photo ${seed}: ${e.message}`);
  }
}

function journey(userId, number, carrier, date, from, to) {
  const d = km(from, to);
  return {
    user_id: userId,
    mode: 'flight',
    number,
    carrier,
    date,
    from_code: from.code,
    from_name: from.name,
    from_country: from.country,
    from_lat: from.lat,
    from_lon: from.lon,
    to_code: to.code,
    to_name: to.name,
    to_country: to.country,
    to_lat: to.lat,
    to_lon: to.lon,
    distance_km: Math.round(d),
    duration_min: Math.round(30 + (d / 820) * 60),
  };
}

const year = new Date().getFullYear();
const y = (md) => `${year}-${md}`;

console.log('Creating accounts…');
const me = await ensureUser(email, password, 'appreview', 'App Review');
const ana = await ensureUser(FRIEND_EMAIL, crypto.randomUUID(), 'ana.demo', 'Ana');

await sb.from('friendships').delete().or(`requester_id.eq.${me},addressee_id.eq.${me}`);
await insert('friendships', [{ requester_id: me, addressee_id: ana, status: 'accepted' }]);

console.log('Adding trips…');
const v = (user_id, country_code, city, start_date) => ({ user_id, country_code, city, start_date });
await insert('visits', [
  v(me, 'IT', 'Rome', y('06-03')),
  v(me, 'ES', 'Barcelona', y('06-10')),
  v(me, 'PT', 'Lisbon', y('06-15')),
  v(me, 'JP', 'Tokyo', y('10-04')),
  v(me, 'JP', 'Kyoto', y('10-08')),
  v(me, 'FR', 'Paris', `${year - 1}-07-20`),
  v(me, 'MX', 'Mexico City', `${year - 1}-03-12`),
  v(ana, 'JP', 'Kyoto', y('04-02')),
  v(ana, 'KR', 'Seoul', y('04-10')),
  v(ana, 'IT', 'Florence', y('08-01')),
]);

const e = (user_id, country_code, city, kind, name, category, rating, date, price_level = null) => ({
  user_id, country_code, city, kind, name, category, rating, date, price_level,
});
await insert('experiences', [
  e(me, 'IT', 'Rome', 'activity', 'Colosseum underground tour', 'history', 9.5, y('06-04')),
  e(me, 'IT', 'Rome', 'food', 'Roscioli Salumeria', 'italian', 9, y('06-04'), 3),
  e(me, 'ES', 'Barcelona', 'activity', 'Sagrada Família', 'landmark', 10, y('06-11')),
  e(me, 'ES', 'Barcelona', 'food', 'El Xampanyet', 'bar', 8.5, y('06-11'), 2),
  e(me, 'PT', 'Lisbon', 'food', 'Pastéis de Belém', 'dessert', 9, y('06-16'), 1),
  e(me, 'JP', 'Tokyo', 'food', 'Sushi counter in Ginza', 'japanese', 10, y('10-05'), 4),
  e(me, 'JP', 'Tokyo', 'activity', 'teamLab Planets', 'art', 9, y('10-06')),
  e(ana, 'JP', 'Kyoto', 'activity', 'Arashiyama bamboo grove', 'nature', 9, y('04-03')),
  e(ana, 'JP', 'Osaka', 'food', 'Takoyaki in Dotonbori', 'street_food', 9.5, y('04-05'), 1),
  e(ana, 'IT', 'Florence', 'food', "All'Antico Vinaio", 'italian', 9, y('08-02'), 1),
]);

await insert('journeys', [
  journey(me, 'AZ609', 'ITA Airways', y('06-02'), ap('JFK'), ap('FCO')),
  journey(me, 'VY6245', 'Vueling', y('06-10'), ap('FCO'), ap('BCN')),
  journey(me, 'TP201', 'TAP Air Portugal', y('06-19'), ap('LIS'), ap('JFK')),
  journey(me, 'NH109', 'ANA', y('10-03'), ap('JFK'), ap('HND')),
]);

const [plan] = await insert('plans', [
  { user_id: me, country_code: 'IS', city: 'Reykjavík', start_date: `${year + 1}-02-14`, end_date: `${year + 1}-02-20`, notes: 'Northern lights!' },
]);
await insert('plan_items', [
  { user_id: me, plan_id: plan.id, kind: 'activity', name: 'Northern lights tour', category: 'nature' },
  { user_id: me, plan_id: plan.id, kind: 'place', name: 'Golden Circle', category: 'landmark' },
]);

console.log('Uploading photos…');
await addPhoto(me, 'IT', 'Rome', 'rome-colosseum', y('06-04'), 'Colosseum golden hour');
await addPhoto(me, 'ES', 'Barcelona', 'barcelona-sagrada', y('06-11'), 'Sagrada Família');
await addPhoto(me, 'JP', 'Tokyo', 'tokyo-shibuya', y('10-05'), 'Shibuya crossing');
await addPhoto(me, 'JP', 'Kyoto', 'kyoto-inari', y('10-09'), 'Fushimi Inari');
await addPhoto(ana, 'JP', 'Kyoto', 'kyoto-bamboo', y('04-03'), 'Bamboo forest');
await addPhoto(ana, 'IT', 'Florence', 'florence-duomo', y('08-02'), 'Duomo views');

console.log(`Done. Sign in as ${email} — friend "ana.demo" is already connected.`);
