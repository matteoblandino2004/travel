// Personalized recommendations for a destination, written by Claude.
// Secrets: ANTHROPIC_API_KEY (supabase secrets set ANTHROPIC_API_KEY=...)
// Optional: RECS_DAILY_LIMIT, the most AI requests one user can make in 24 hours (default 20).
import Anthropic from 'npm:@anthropic-ai/sdk@1.22.0';

import { admin, cors, json, requireUser } from '../_shared/http.ts';

const DAILY_LIMIT = Number(Deno.env.get('RECS_DAILY_LIMIT') ?? 20);

const ACTIVITY = ['nature', 'adventure', 'beach', 'culture', 'history', 'art', 'landmark', 'nightlife', 'shopping', 'wellness', 'sports', 'food_tour'];
const FOOD = ['local', 'street_food', 'fine_dining', 'cafe', 'seafood', 'italian', 'japanese', 'mexican', 'indian', 'asian', 'bbq', 'vegetarian', 'dessert', 'bar'];

const SCHEMA = {
  type: 'object',
  properties: {
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          kind: { type: 'string', enum: ['activity', 'food', 'place'] },
          category: { type: 'string', enum: [...ACTIVITY, ...FOOD] },
          price_level: { type: 'integer', enum: [0, 1, 2, 3, 4] },
          area: { type: 'string' },
          why: { type: 'string' },
        },
        required: ['name', 'kind', 'category', 'price_level', 'area', 'why'],
        additionalProperties: false,
      },
    },
  },
  required: ['recommendations'],
  additionalProperties: false,
};

const SYSTEM = `You are a well-traveled local guide. You recommend specific, real places that exist and that you are confident are still open, never generic advice.

For each recommendation:
- kind: "food" for restaurants, cafés, bars and markets you eat at; "activity" for things to do; "place" for sights and neighborhoods to see.
- category: food uses ${FOOD.join(', ')}; activities and places use ${ACTIVITY.join(', ')}.
- price_level: 1-4 ($ to $$$$) for food, 0 for anything else.
- area: the neighborhood, or the town for day trips.
- why: one short sentence (under 16 words) to the traveler on what makes it special for them.

Match the traveler's taste: lean into what they love, but include one or two surprises they'd likely enjoy. Mix things to do with places to eat. Skip anything on their exclude list.`;

const clip = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n).map((s) => String(s).slice(0, 120)) : []);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await requireUser(req);
  if (!user) return json({ error: 'Sign in required' }, 401);

  const body = await req.json().catch(() => ({}));
  const countryName = String(body.country_name ?? '').slice(0, 80);
  const city = body.city ? String(body.city).slice(0, 80) : null;
  if (!countryName) return json({ error: 'country_name is required' }, 400);

  // Cap spend: count this user's requests in the last 24 hours before calling Claude.
  const db = admin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await db
    .from('ai_requests')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', since);
  if (countError) {
    console.error('ai_requests count failed', countError.message);
    return json({ error: 'Recommendation service error' }, 500);
  }
  if ((count ?? 0) >= DAILY_LIMIT) return json({ error: 'Daily recommendation limit reached, try again tomorrow' }, 429);
  await db.from('ai_requests').insert({ user_id: user.id });

  const taste = body.taste ?? null;
  const top = (obj: Record<string, number> | undefined, n: number) =>
    Object.entries(obj ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${k.replace(/_/g, ' ')} (${Math.round(v * 100)}%)`)
      .join(', ');

  const prompt = [
    `Destination: ${city ? `${city}, ` : ''}${countryName}`,
    taste
      ? [
          `Loves to do: ${top(taste.activities, 5)}`,
          `Loves to eat: ${top(taste.cuisines, 5)}`,
          `Budget: ${'$'.repeat(Number(taste.budget) || 2)} out of $$$$`,
          `Pace: ${String(taste.pace ?? 'balanced')}`,
        ].join('\n')
      : 'No taste profile yet: pick broadly loved highlights.',
    clip(body.liked, 10).length ? `Things they rated highly on past trips: ${clip(body.liked, 10).join('; ')}` : '',
    clip(body.exclude, 30).length ? `Exclude (already planned or done): ${clip(body.exclude, 30).join('; ')}` : '',
    '',
    'Recommend 12 places.',
  ]
    .filter(Boolean)
    .join('\n');

  const client = new Anthropic(); // reads ANTHROPIC_API_KEY
  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') return json({ error: 'No recommendations for this request' }, 422);
    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return json({ error: 'Empty response' }, 502);

    const parsed = JSON.parse(text.text) as { recommendations: Array<Record<string, unknown>> };
    const recommendations = parsed.recommendations.slice(0, 15).map((r) => ({
      name: String(r.name),
      kind: r.kind,
      category: r.category,
      price_level: r.price_level ? Number(r.price_level) : null,
      area: r.area ? String(r.area) : null,
      why: String(r.why ?? ''),
    }));
    return json({ recommendations });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Too many requests, try again shortly' }, 429);
    if (e instanceof Anthropic.APIError) {
      console.error('Claude API error', e.status, e.message);
      return json({ error: 'Recommendation service error' }, 502);
    }
    console.error(e);
    return json({ error: 'Unexpected error' }, 500);
  }
});
