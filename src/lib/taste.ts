import type { ActivityCategory, Cuisine, Experience, Pace, TasteProfile } from './types';

export const ACTIVITY_CATEGORIES: { key: ActivityCategory; label: string; emoji: string }[] = [
  { key: 'nature', label: 'Nature', emoji: '🏞️' },
  { key: 'adventure', label: 'Adventure', emoji: '🧗' },
  { key: 'beach', label: 'Beach', emoji: '🏖️' },
  { key: 'culture', label: 'Culture', emoji: '🎎' },
  { key: 'history', label: 'History', emoji: '🏛️' },
  { key: 'art', label: 'Art & museums', emoji: '🎨' },
  { key: 'landmark', label: 'Landmarks', emoji: '🗼' },
  { key: 'nightlife', label: 'Nightlife', emoji: '🌃' },
  { key: 'shopping', label: 'Shopping', emoji: '🛍️' },
  { key: 'wellness', label: 'Wellness', emoji: '🧖' },
  { key: 'sports', label: 'Sports', emoji: '⚽' },
  { key: 'food_tour', label: 'Food tours', emoji: '🍢' },
];

export const CUISINES: { key: Cuisine; label: string; emoji: string }[] = [
  { key: 'local', label: 'Local classics', emoji: '🍲' },
  { key: 'street_food', label: 'Street food', emoji: '🌮' },
  { key: 'fine_dining', label: 'Fine dining', emoji: '🍽️' },
  { key: 'cafe', label: 'Cafés & bakeries', emoji: '☕' },
  { key: 'seafood', label: 'Seafood', emoji: '🦞' },
  { key: 'italian', label: 'Italian', emoji: '🍝' },
  { key: 'japanese', label: 'Japanese', emoji: '🍣' },
  { key: 'mexican', label: 'Mexican', emoji: '🌯' },
  { key: 'indian', label: 'Indian', emoji: '🍛' },
  { key: 'asian', label: 'Asian', emoji: '🥢' },
  { key: 'bbq', label: 'BBQ & grill', emoji: '🍖' },
  { key: 'vegetarian', label: 'Vegetarian', emoji: '🥗' },
  { key: 'dessert', label: 'Desserts', emoji: '🍨' },
  { key: 'bar', label: 'Bars & wine', emoji: '🍷' },
];

export function categoryInfo(key: string): { label: string; emoji: string } {
  return (
    ACTIVITY_CATEGORIES.find((c) => c.key === key) ??
    CUISINES.find((c) => c.key === key) ?? { label: key.replace(/_/g, ' '), emoji: '📍' }
  );
}

export const isCuisine = (key: string): key is Cuisine => CUISINES.some((c) => c.key === key);

// ---------------------------------------------------------------------------
// The quiz
// ---------------------------------------------------------------------------
type Weights = Partial<Record<ActivityCategory | Cuisine, number>>;

export interface QuizOption {
  label: string;
  emoji: string;
  weights?: Weights;
  budget?: TasteProfile['budget'];
  pace?: Pace;
}
export interface QuizQuestion {
  title: string;
  options: QuizOption[];
}

export const QUIZ: QuizQuestion[] = [
  {
    title: 'Your perfect first morning somewhere new?',
    options: [
      { emoji: '🥾', label: 'Sunrise hike to a viewpoint', weights: { nature: 1, adventure: 0.5 } },
      { emoji: '🏛️', label: 'First in line at a famous museum', weights: { art: 0.8, history: 0.6, culture: 0.4 } },
      { emoji: '☕', label: 'Slow coffee at a corner café', weights: { cafe: 1, wellness: 0.3 } },
      { emoji: '🏄', label: 'Straight into the ocean', weights: { beach: 1, sports: 0.5 } },
    ],
  },
  {
    title: 'Pick an afternoon',
    options: [
      { emoji: '🧺', label: 'Wander markets and little shops', weights: { shopping: 0.8, street_food: 0.5, culture: 0.4 } },
      { emoji: '🪂', label: 'Zipline, kayak or dive', weights: { adventure: 1, sports: 0.5 } },
      { emoji: '🏰', label: 'Old town walking tour', weights: { history: 1, landmark: 0.6 } },
      { emoji: '🧖', label: 'Spa, pool, nap. Repeat', weights: { wellness: 1, beach: 0.4 } },
    ],
  },
  {
    title: 'After dark you are…',
    options: [
      { emoji: '🍸', label: 'At the best cocktail bar in town', weights: { bar: 1, nightlife: 0.6 } },
      { emoji: '💃', label: 'Dancing until 3am', weights: { nightlife: 1 } },
      { emoji: '🍽️', label: 'Deep into a tasting menu', weights: { fine_dining: 1 } },
      { emoji: '😴', label: 'Asleep, tomorrow starts early', weights: { nature: 0.3, adventure: 0.3 }, pace: 'packed' },
    ],
  },
  {
    title: 'Dinner tonight?',
    options: [
      { emoji: '🍢', label: 'Street food stalls', weights: { street_food: 1, local: 0.5 } },
      { emoji: '🍝', label: 'Family-run trattoria', weights: { italian: 1, local: 0.5 } },
      { emoji: '🍣', label: 'Sushi counter', weights: { japanese: 1, seafood: 0.5 } },
      { emoji: '🌮', label: 'Tacos, obviously', weights: { mexican: 1, street_food: 0.4 } },
    ],
  },
  {
    title: 'And tomorrow night?',
    options: [
      { emoji: '🍛', label: 'A great curry house', weights: { indian: 1 } },
      { emoji: '🍖', label: 'Grill or smokehouse', weights: { bbq: 1 } },
      { emoji: '🥗', label: 'Something plant-based', weights: { vegetarian: 1 } },
      { emoji: '🥟', label: 'Dumplings, noodles or Thai', weights: { asian: 1 } },
    ],
  },
  {
    title: 'You can’t skip…',
    options: [
      { emoji: '🍨', label: 'Dessert. Always dessert', weights: { dessert: 1, cafe: 0.3 } },
      { emoji: '🦞', label: 'The seafood shack by the water', weights: { seafood: 1 } },
      { emoji: '🍷', label: 'A glass of something local', weights: { bar: 0.8, local: 0.4 } },
      { emoji: '🥘', label: 'Whatever the locals are eating', weights: { local: 1, food_tour: 0.4 } },
    ],
  },
  {
    title: 'Which photo are you posting?',
    options: [
      { emoji: '🏔️', label: 'Mountain lake', weights: { nature: 1 } },
      { emoji: '🌆', label: 'Skyline at night', weights: { landmark: 0.7, nightlife: 0.4 } },
      { emoji: '🖼️', label: 'Street art alley', weights: { art: 0.8, culture: 0.5 } },
      { emoji: '🏺', label: 'Ancient ruins', weights: { history: 1 } },
    ],
  },
  {
    title: 'Every trip needs…',
    options: [
      { emoji: '🍜', label: 'A food tour', weights: { food_tour: 1, local: 0.5 } },
      { emoji: '🏟️', label: 'A local game or match', weights: { sports: 1 } },
      { emoji: '📸', label: 'The iconic landmark photo', weights: { landmark: 1 } },
      { emoji: '🚙', label: 'A day trip into the wild', weights: { nature: 0.7, adventure: 0.5 } },
    ],
  },
  {
    title: 'Your daily budget vibe',
    options: [
      { emoji: '🎒', label: 'Backpacker', budget: 1 },
      { emoji: '🙂', label: 'Comfortable', budget: 2 },
      { emoji: '✨', label: 'Treat myself', budget: 3 },
      { emoji: '💎', label: 'Go all out', budget: 4 },
    ],
  },
  {
    title: 'How do you like to pace a trip?',
    options: [
      { emoji: '🐢', label: 'Slow: one or two things a day', pace: 'slow' },
      { emoji: '⚖️', label: 'Balanced', pace: 'balanced' },
      { emoji: '⚡', label: 'Packed: see everything', pace: 'packed' },
    ],
  },
];

/** Turns quiz answers (one option index per question) into a taste profile with weights in 0..1. */
export function profileFromAnswers(answers: number[]): TasteProfile {
  const totals: Record<string, number> = {};
  let budget: TasteProfile['budget'] = 2;
  let pace: Pace = 'balanced';
  QUIZ.forEach((q, i) => {
    const opt = q.options[answers[i]];
    if (!opt) return;
    for (const [k, v] of Object.entries(opt.weights ?? {})) totals[k] = (totals[k] ?? 0) + v;
    if (opt.budget) budget = opt.budget;
    if (opt.pace) pace = opt.pace;
  });
  const scale = (keys: string[]) => {
    const max = Math.max(1, ...keys.map((k) => totals[k] ?? 0));
    // Untouched categories keep a small baseline so they can still show up.
    return Object.fromEntries(keys.map((k) => [k, round2(0.15 + 0.85 * ((totals[k] ?? 0) / max))]));
  };
  return {
    activities: scale(ACTIVITY_CATEGORIES.map((c) => c.key)),
    cuisines: scale(CUISINES.map((c) => c.key)),
    budget,
    pace,
    updated_at: new Date().toISOString(),
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// The formula
// ---------------------------------------------------------------------------
/** How many ratings the quiz answer is "worth". More ratings → your history outweighs the quiz. */
export const QUIZ_WEIGHT = 3;

/**
 * Preference for one category, from 0 to 1.
 *
 *   pref(c) = (K · quiz(c) + Σ (rating − 1) / 9) / (K + n)
 *
 * quiz(c) is the quiz score (0.5 if you haven't taken it), the sum runs over the n things
 * you've rated in category c on the 1–10 scale, and K = QUIZ_WEIGHT.
 */
export function preference(category: string, taste: TasteProfile | null, mine: Experience[]): number {
  const quiz = taste
    ? ((isCuisine(category) ? taste.cuisines[category] : taste.activities[category as ActivityCategory]) ?? 0.15)
    : 0.5;
  const rated = mine.filter((e) => e.category === category);
  const evidence = rated.reduce((sum, e) => sum + (e.rating - 1) / 9, 0);
  return (QUIZ_WEIGHT * quiz + evidence) / (QUIZ_WEIGHT + rated.length);
}

export interface Scored<T> {
  item: T;
  match: number; // 0..100
  reasons: string[];
}

/**
 * Match score for a candidate place, 0–100:
 *
 *   match = 100 · (0.70 · pref(category) + 0.15 · budgetFit + 0.15 · friendScore)
 *
 * budgetFit = 1 − |price − budget| / 3 (1 when there's no price), and friendScore is the best
 * normalised rating a friend gave it (0.5 when no friend has been there).
 */
export function scoreCandidate<T extends { category: string; price_level: number | null; name: string }>(
  item: T,
  taste: TasteProfile | null,
  mine: Experience[],
  friendRating?: number,
): Scored<T> {
  const pref = preference(item.category, taste, mine);
  const budget = taste?.budget ?? 2;
  const budgetFit = item.price_level ? 1 - Math.abs(item.price_level - budget) / 3 : 1;
  const friend = friendRating != null ? (friendRating - 1) / 9 : 0.5;
  const match = Math.round(100 * (0.7 * pref + 0.15 * budgetFit + 0.15 * friend));
  const reasons: string[] = [];
  const info = categoryInfo(item.category);
  if (pref >= 0.7) reasons.push(`You love ${info.label.toLowerCase()}`);
  if (friendRating != null && friendRating >= 8) reasons.push(`A friend rated it ${friendRating}/10`);
  if (item.price_level && budgetFit === 1) reasons.push('Fits your budget');
  return { item, match: Math.max(1, Math.min(99, match)), reasons };
}

export function topCategories(taste: TasteProfile | null, mine: Experience[], kind: 'activity' | 'food', n = 5) {
  const list = kind === 'activity' ? ACTIVITY_CATEGORIES : CUISINES;
  return list
    .map((c) => ({ ...c, score: preference(c.key, taste, mine.filter((e) => e.kind === kind)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

// ---------------------------------------------------------------------------
// Where to go next: destinations tagged with what they're best at.
// ---------------------------------------------------------------------------
export interface Destination {
  city: string;
  country: string;
  tags: (ActivityCategory | Cuisine)[];
  blurb: string;
}

export const DESTINATIONS: Destination[] = [
  { city: 'Kyoto', country: 'JP', tags: ['culture', 'history', 'japanese', 'nature', 'cafe'], blurb: 'Temples, tea houses and kaiseki' },
  { city: 'Tokyo', country: 'JP', tags: ['japanese', 'nightlife', 'shopping', 'art', 'street_food'], blurb: 'Neon, ramen and endless neighborhoods' },
  { city: 'Mexico City', country: 'MX', tags: ['mexican', 'street_food', 'art', 'history', 'nightlife'], blurb: 'Tacos, murals and Aztec ruins' },
  { city: 'Oaxaca', country: 'MX', tags: ['local', 'culture', 'mexican', 'shopping'], blurb: 'Mole, mezcal and markets' },
  { city: 'Rome', country: 'IT', tags: ['history', 'italian', 'art', 'landmark'], blurb: '2,000 years of history and cacio e pepe' },
  { city: 'Amalfi Coast', country: 'IT', tags: ['beach', 'seafood', 'wellness', 'nature'], blurb: 'Cliffside villages and lemon everything' },
  { city: 'Paris', country: 'FR', tags: ['art', 'cafe', 'fine_dining', 'landmark', 'dessert', 'shopping'], blurb: 'Museums, bistros and pastry' },
  { city: 'Barcelona', country: 'ES', tags: ['beach', 'nightlife', 'landmark', 'bar', 'art'], blurb: 'Gaudí, tapas and late nights' },
  { city: 'San Sebastián', country: 'ES', tags: ['fine_dining', 'bar', 'seafood', 'beach'], blurb: 'Pintxos capital of the world' },
  { city: 'Lisbon', country: 'PT', tags: ['cafe', 'dessert', 'history', 'nightlife', 'seafood'], blurb: 'Hills, trams and pastéis de nata' },
  { city: 'Reykjavík', country: 'IS', tags: ['nature', 'adventure', 'wellness'], blurb: 'Glaciers, lagoons and northern lights' },
  { city: 'Queenstown', country: 'NZ', tags: ['adventure', 'nature', 'sports'], blurb: 'Bungee, skiing and fjords' },
  { city: 'Cusco', country: 'PE', tags: ['history', 'adventure', 'nature', 'local'], blurb: 'Gateway to Machu Picchu' },
  { city: 'Lima', country: 'PE', tags: ['fine_dining', 'seafood', 'local'], blurb: 'Ceviche and world-class restaurants' },
  { city: 'Bangkok', country: 'TH', tags: ['street_food', 'asian', 'nightlife', 'culture', 'shopping'], blurb: 'Street food and golden temples' },
  { city: 'Bali', country: 'ID', tags: ['beach', 'wellness', 'nature', 'culture'], blurb: 'Rice terraces, surf and yoga' },
  { city: 'Seoul', country: 'KR', tags: ['street_food', 'shopping', 'nightlife', 'asian', 'bbq'], blurb: 'K-BBQ, markets and palaces' },
  { city: 'Marrakesh', country: 'MA', tags: ['culture', 'shopping', 'local', 'history'], blurb: 'Souks, riads and spice' },
  { city: 'Cape Town', country: 'ZA', tags: ['nature', 'beach', 'adventure', 'bar'], blurb: 'Table Mountain and winelands' },
  { city: 'New York', country: 'US', tags: ['art', 'landmark', 'nightlife', 'fine_dining', 'shopping'], blurb: 'The city that never sleeps' },
  { city: 'New Orleans', country: 'US', tags: ['nightlife', 'local', 'culture', 'bbq'], blurb: 'Jazz, gumbo and second lines' },
  { city: 'Austin', country: 'US', tags: ['bbq', 'nightlife', 'mexican'], blurb: 'Brisket, breakfast tacos and live music' },
  { city: 'Banff', country: 'CA', tags: ['nature', 'adventure', 'sports', 'wellness'], blurb: 'Turquoise lakes in the Rockies' },
  { city: 'Istanbul', country: 'TR', tags: ['history', 'local', 'shopping', 'culture', 'dessert'], blurb: 'Bazaars, mosques and baklava' },
  { city: 'Athens', country: 'GR', tags: ['history', 'landmark', 'local', 'nightlife'], blurb: 'The Acropolis and rooftop bars' },
  { city: 'Santorini', country: 'GR', tags: ['beach', 'wellness', 'seafood', 'bar'], blurb: 'Sunsets over the caldera' },
  { city: 'Mumbai', country: 'IN', tags: ['indian', 'street_food', 'culture'], blurb: 'Vada pav and Bollywood' },
  { city: 'Jaipur', country: 'IN', tags: ['history', 'landmark', 'indian', 'shopping'], blurb: 'The pink city of palaces' },
  { city: 'Copenhagen', country: 'DK', tags: ['fine_dining', 'cafe', 'vegetarian', 'art'], blurb: 'New Nordic food and bikes' },
  { city: 'Berlin', country: 'DE', tags: ['nightlife', 'art', 'history', 'vegetarian'], blurb: 'Clubs, galleries and Cold War history' },
  { city: 'Buenos Aires', country: 'AR', tags: ['bbq', 'nightlife', 'culture', 'bar'], blurb: 'Asado, tango and Malbec' },
  { city: 'Rio de Janeiro', country: 'BR', tags: ['beach', 'nightlife', 'sports', 'nature'], blurb: 'Beaches, samba and Sugarloaf' },
  { city: 'Hanoi', country: 'VN', tags: ['street_food', 'asian', 'culture', 'cafe'], blurb: 'Phở, egg coffee and the Old Quarter' },
  { city: 'Singapore', country: 'SG', tags: ['street_food', 'asian', 'shopping', 'landmark'], blurb: 'Hawker centres and Gardens by the Bay' },
  { city: 'Tulum', country: 'MX', tags: ['beach', 'wellness', 'nightlife', 'history'], blurb: 'Cenotes and beachfront ruins' },
  { city: 'Zermatt', country: 'CH', tags: ['nature', 'sports', 'adventure', 'wellness'], blurb: 'Skiing under the Matterhorn' },
];

/** Destination score = average preference over its tags, skipping countries you've been to first. */
export function rankDestinations(taste: TasteProfile | null, mine: Experience[], visited: Set<string>) {
  return DESTINATIONS.map((d) => {
    const prefs = d.tags.map((t) => preference(t, taste, mine)).sort((a, b) => b - a);
    const top = prefs.slice(0, 3);
    const score = top.reduce((a, b) => a + b, 0) / top.length;
    return { dest: d, match: Math.round(100 * score), been: visited.has(d.country) };
  }).sort((a, b) => Number(a.been) - Number(b.been) || b.match - a.match);
}
