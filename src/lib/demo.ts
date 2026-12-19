// Sample data for local demo mode, so the app has something to show before Supabase is set up.
import { airportByCode, distanceKm, estimateDurationMin, searchCities, type Place } from './geo';
import type { LocalDB } from './repo';
import type { Experience, Journey, Photo, Plan, PlanItem, Visit } from './types';

export const DEMO_ME = 'me';
const ANA = 'friend-ana';
const LEO = 'friend-leo';

let n = 0;
const id = (p: string) => `${p}-${++n}`;
const ts = (d: string) => `${d}T12:00:00.000Z`;

function visit(user_id: string, country_code: string, city: string | null, start: string | null): Visit {
  return { id: id('v'), user_id, country_code, city, start_date: start, end_date: null, notes: null, created_at: ts(start ?? '2025-01-01') };
}

function exp(
  user_id: string,
  country_code: string,
  city: string,
  kind: 'activity' | 'food',
  name: string,
  category: string,
  rating: number,
  date: string,
  price_level: number | null = null,
): Experience {
  return { id: id('e'), user_id, country_code, city, kind, name, category, rating, price_level, notes: null, date, created_at: ts(date) };
}

function photo(user_id: string, country_code: string, city: string, seed: string, date: string, caption: string | null = null): Photo {
  return {
    id: id('p'),
    user_id,
    country_code,
    city,
    storage_path: `https://picsum.photos/seed/${seed}/900/1200`,
    caption,
    taken_at: ts(date),
    width: 900,
    height: 1200,
    created_at: ts(date),
  };
}

function city(name: string, cc: string): Place {
  const hit = searchCities(name).find((c) => c.country === cc);
  if (!hit) throw new Error(`demo city missing: ${name}`);
  return hit;
}

function journey(
  user_id: string,
  mode: 'flight' | 'train',
  number: string,
  carrier: string,
  date: string,
  from: Place | null,
  to: Place | null,
): Journey {
  if (!from || !to) throw new Error('demo place missing');
  const km = distanceKm(from.lat, from.lon, to.lat, to.lon);
  return {
    id: id('j'),
    user_id,
    mode,
    number,
    carrier,
    date,
    dep_time: null,
    arr_time: null,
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
    distance_km: Math.round(km),
    duration_min: estimateDurationMin(mode, km),
    seat: null,
    notes: null,
    created_at: ts(date),
  };
}

export function demoSeed(): LocalDB {
  const a = airportByCode;
  const year = new Date().getFullYear();
  const y = (md: string) => `${year}-${md}`;

  const visits: Visit[] = [
    visit(DEMO_ME, 'IT', 'Rome', y('06-03')),
    visit(DEMO_ME, 'ES', 'Barcelona', y('06-10')),
    visit(DEMO_ME, 'PT', 'Lisbon', y('06-15')),
    visit(DEMO_ME, 'JP', 'Tokyo', y('10-04')),
    visit(DEMO_ME, 'JP', 'Kyoto', y('10-08')),
    visit(DEMO_ME, 'JP', 'Osaka', y('10-11')),
    visit(DEMO_ME, 'US', 'New York', '2024-05-01'),
    visit(DEMO_ME, 'MX', 'Mexico City', '2025-03-12'),
    visit(DEMO_ME, 'GB', 'London', '2024-09-02'),
    visit(DEMO_ME, 'FR', 'Paris', '2025-07-20'),
    visit(DEMO_ME, 'TH', 'Bangkok', '2025-12-01'),
    visit(DEMO_ME, 'MA', 'Marrakesh', '2025-04-11'),
    visit(ANA, 'JP', 'Kyoto', y('04-02')),
    visit(ANA, 'KR', 'Seoul', y('04-10')),
    visit(ANA, 'IT', 'Florence', y('08-01')),
    visit(LEO, 'FR', 'Lyon', y('05-05')),
    visit(LEO, 'MA', 'Fes', y('02-14')),
    visit(LEO, 'ES', 'Seville', y('09-09')),
  ];

  const experiences: Experience[] = [
    exp(DEMO_ME, 'IT', 'Rome', 'activity', 'Colosseum underground tour', 'history', 9.5, y('06-04')),
    exp(DEMO_ME, 'IT', 'Rome', 'food', 'Roscioli Salumeria', 'italian', 9.0, y('06-04'), 3),
    exp(DEMO_ME, 'IT', 'Rome', 'food', 'Supplì at Trapizzino', 'street_food', 8.0, y('06-05'), 1),
    exp(DEMO_ME, 'IT', 'Rome', 'activity', 'Vatican Museums', 'art', 7.5, y('06-05')),
    exp(DEMO_ME, 'ES', 'Barcelona', 'activity', 'Sagrada Família', 'landmark', 10, y('06-11')),
    exp(DEMO_ME, 'ES', 'Barcelona', 'food', 'El Xampanyet', 'bar', 8.5, y('06-11'), 2),
    exp(DEMO_ME, 'ES', 'Barcelona', 'activity', 'Barceloneta beach day', 'beach', 7.0, y('06-12')),
    exp(DEMO_ME, 'PT', 'Lisbon', 'food', 'Pastéis de Belém', 'dessert', 9.0, y('06-16'), 1),
    exp(DEMO_ME, 'PT', 'Lisbon', 'activity', 'Sintra day trip', 'nature', 8.5, y('06-17')),
    exp(DEMO_ME, 'JP', 'Tokyo', 'food', 'Sushi counter in Ginza', 'japanese', 10, y('10-05'), 4),
    exp(DEMO_ME, 'JP', 'Tokyo', 'activity', 'teamLab Planets', 'art', 9.0, y('10-06')),
    exp(DEMO_ME, 'JP', 'Tokyo', 'activity', 'Golden Gai bar hopping', 'nightlife', 8.0, y('10-06')),
    exp(DEMO_ME, 'JP', 'Kyoto', 'activity', 'Fushimi Inari at sunrise', 'culture', 9.5, y('10-09')),
    exp(DEMO_ME, 'MX', 'Mexico City', 'food', 'Tacos al pastor at El Vilsito', 'mexican', 9.5, '2025-03-13', 1),
    exp(DEMO_ME, 'TH', 'Bangkok', 'food', 'Jay Fai', 'street_food', 8.0, '2025-12-02', 3),
    exp(ANA, 'JP', 'Kyoto', 'activity', 'Arashiyama bamboo grove', 'nature', 9.0, y('04-03')),
    exp(ANA, 'JP', 'Osaka', 'food', 'Takoyaki in Dotonbori', 'street_food', 9.5, y('04-05'), 1),
    exp(ANA, 'KR', 'Seoul', 'food', 'Gwangjang Market', 'street_food', 9.0, y('04-11'), 1),
    exp(ANA, 'IT', 'Florence', 'food', "All'Antico Vinaio", 'italian', 9.0, y('08-02'), 1),
    exp(ANA, 'IT', 'Florence', 'activity', 'Uffizi Gallery', 'art', 8.5, y('08-03')),
    exp(LEO, 'MA', 'Fes', 'activity', 'Fes el-Bali medina walk', 'culture', 9.0, y('02-15')),
    exp(LEO, 'ES', 'Seville', 'activity', 'Real Alcázar', 'history', 9.5, y('09-10')),
    exp(LEO, 'FR', 'Lyon', 'food', 'Bouchon lyonnais dinner', 'local', 8.5, y('05-06'), 2),
  ];

  const photos: Photo[] = [
    photo(DEMO_ME, 'IT', 'Rome', 'rome-colosseum', y('06-04'), 'Colosseum golden hour'),
    photo(DEMO_ME, 'IT', 'Rome', 'rome-trastevere', y('06-05')),
    photo(DEMO_ME, 'ES', 'Barcelona', 'barcelona-sagrada', y('06-11'), 'Sagrada Família'),
    photo(DEMO_ME, 'PT', 'Lisbon', 'lisbon-tram', y('06-16'), 'Tram 28'),
    photo(DEMO_ME, 'JP', 'Tokyo', 'tokyo-shibuya', y('10-05'), 'Shibuya crossing'),
    photo(DEMO_ME, 'JP', 'Tokyo', 'tokyo-tower', y('10-06')),
    photo(DEMO_ME, 'JP', 'Kyoto', 'kyoto-inari', y('10-09')),
    photo(DEMO_ME, 'JP', 'Osaka', 'osaka-dotonbori', y('10-11'), 'Dotonbori at night'),
    photo(ANA, 'JP', 'Kyoto', 'kyoto-bamboo', y('04-03'), 'Bamboo forest'),
    photo(ANA, 'KR', 'Seoul', 'seoul-night', y('04-11')),
    photo(ANA, 'IT', 'Florence', 'florence-duomo', y('08-02'), 'Duomo views'),
    photo(LEO, 'MA', 'Fes', 'fes-medina', y('02-15')),
    photo(LEO, 'ES', 'Seville', 'seville-alcazar', y('09-10'), 'Alcázar gardens'),
  ];

  const journeys: Journey[] = [
    journey(DEMO_ME, 'flight', 'AZ609', 'ITA Airways', y('06-02'), a('JFK'), a('FCO')),
    journey(DEMO_ME, 'flight', 'VY6245', 'Vueling', y('06-10'), a('FCO'), a('BCN')),
    journey(DEMO_ME, 'train', 'AVE 03073', 'Renfe', y('06-13'), city('Barcelona', 'ES'), city('Madrid', 'ES')),
    journey(DEMO_ME, 'flight', 'TP1015', 'TAP Air Portugal', y('06-14'), a('MAD'), a('LIS')),
    journey(DEMO_ME, 'flight', 'TP201', 'TAP Air Portugal', y('06-19'), a('LIS'), a('JFK')),
    journey(DEMO_ME, 'flight', 'NH109', 'ANA', y('10-03'), a('JFK'), a('HND')),
    journey(DEMO_ME, 'train', 'Nozomi 21', 'JR Central', y('10-08'), city('Tokyo', 'JP'), city('Kyoto', 'JP')),
    journey(DEMO_ME, 'flight', 'NH110', 'ANA', y('10-12'), a('KIX') ?? a('HND'), a('JFK')),
    journey(ANA, 'flight', 'KE5', 'Korean Air', y('04-09'), a('KIX'), a('ICN')),
  ];

  const plans: Plan[] = [
    { id: 'plan-iceland', user_id: DEMO_ME, country_code: 'IS', city: 'Reykjavík', start_date: `${year + 1}-02-14`, end_date: `${year + 1}-02-20`, notes: 'Northern lights!', created_at: ts(y('11-01')) },
    { id: 'plan-peru', user_id: DEMO_ME, country_code: 'PE', city: 'Cusco', start_date: `${year + 1}-05-10`, end_date: null, notes: null, created_at: ts(y('11-20')) },
  ];
  const item = (plan_id: string, kind: PlanItem['kind'], name: string, category: string | null): PlanItem => ({
    id: id('i'), user_id: DEMO_ME, plan_id, kind, name, category, notes: null, done: false, source: 'me', created_at: ts(y('11-02')),
  });
  const plan_items: PlanItem[] = [
    item('plan-iceland', 'activity', 'Northern lights tour', 'nature'),
    item('plan-iceland', 'activity', 'Blue Lagoon', 'wellness'),
    item('plan-iceland', 'place', 'Golden Circle', 'landmark'),
    item('plan-peru', 'activity', 'Machu Picchu', 'history'),
  ];

  return {
    profiles: [
      { id: DEMO_ME, username: 'you', display_name: 'You', taste: null, created_at: ts('2024-01-01') },
      { id: ANA, username: 'ana', display_name: 'Ana', taste: null, created_at: ts('2024-01-01') },
      { id: LEO, username: 'leo', display_name: 'Leo', taste: null, created_at: ts('2024-01-01') },
    ],
    friendships: [
      { id: 'fr-1', requester_id: DEMO_ME, addressee_id: ANA, status: 'accepted', created_at: ts('2024-01-01') },
      { id: 'fr-2', requester_id: LEO, addressee_id: DEMO_ME, status: 'accepted', created_at: ts('2024-01-01') },
    ],
    blocks: [],
    visits,
    experiences,
    photos,
    journeys,
    plans,
    plan_items,
  };
}
