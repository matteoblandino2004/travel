import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { country } from '@/lib/countries';
import { useList, useMe, useMine, useProfiles, useTableMutations } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import { categoryInfo, scoreCandidate, topCategories } from '@/lib/taste';
import type { Recommendation } from '@/lib/types';

import { Button, C, Card, T, tap } from './ui';

interface Props {
  countryCode: string;
  city: string | null;
  planId?: string;
  planned?: string[]; // names already in the plan
}

export function Recommendations({ countryCode, city, planId, planned = [] }: Props) {
  const repo = useRepo();
  const me = useMe();
  const mine = useMine('experiences');
  const here = useList('experiences', { country_code: countryCode });
  const items = useTableMutations('plan_items');
  const [requested, setRequested] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const taste = me.data?.taste ?? null;
  const myExps = mine.data ?? [];
  const friendsHere = (here.data ?? []).filter((e) => e.user_id !== repo.userId && e.rating >= 7);
  const owners = useProfiles(friendsHere.map((e) => e.user_id));
  const plannedSet = new Set(planned.map((n) => n.toLowerCase()));

  const ai = useQuery({
    queryKey: ['recs', countryCode, city ?? '', taste?.updated_at ?? 'none'],
    enabled: requested,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    queryFn: () => {
      const liked = [...myExps].sort((a, b) => b.rating - a.rating).slice(0, 8).map((e) => `${e.name} (${categoryInfo(e.category).label}, ${e.rating}/10)`);
      return repo.recommend({
        country_code: countryCode,
        country_name: country(countryCode).name,
        city,
        taste: taste ?? synthesizeTaste(myExps),
        liked,
        exclude: [...planned, ...myExps.filter((e) => e.country_code === countryCode).map((e) => e.name)],
      });
    },
  });

  const friendRatingFor = (name: string) => {
    const hits = friendsHere.filter((e) => e.name.toLowerCase() === name.toLowerCase());
    return hits.length ? Math.max(...hits.map((e) => e.rating)) : undefined;
  };

  const scoredAi = (ai.data ?? [])
    .filter((r) => !plannedSet.has(r.name.toLowerCase()))
    .map((r) => scoreCandidate(r, taste, myExps, friendRatingFor(r.name)))
    .sort((a, b) => b.match - a.match);

  const scoredFriends = friendsHere
    .filter((e) => !plannedSet.has(e.name.toLowerCase()))
    .map((e) => scoreCandidate(e, taste, myExps, e.rating))
    .sort((a, b) => b.match - a.match);

  const add = async (rec: Pick<Recommendation, 'name' | 'kind' | 'category' | 'why'>, source: 'ai' | 'friend') => {
    if (!planId) return;
    tap();
    await items.insert.mutateAsync({
      plan_id: planId,
      kind: rec.kind,
      name: rec.name,
      category: rec.category,
      notes: rec.why || null,
      done: false,
      source,
    });
    setAdded((s) => new Set(s).add(rec.name));
  };

  return (
    <View style={{ gap: 12 }}>
      {scoredFriends.length ? (
        <View style={{ gap: 10 }}>
          <T v="h2">👯 Friends loved here</T>
          {scoredFriends.slice(0, 8).map(({ item, match, reasons }) => {
            const owner = owners.get(item.user_id);
            return (
              <RecRow
                key={item.id}
                name={item.name}
                category={item.category}
                subtitle={`${owner?.display_name ?? 'A friend'} gave it ${item.rating}/10${item.city ? ` · ${item.city}` : ''}`}
                match={match}
                reasons={reasons}
                added={added.has(item.name)}
                onAdd={planId ? () => add({ name: item.name, kind: item.kind, category: item.category, why: '' }, 'friend') : undefined}
              />
            );
          })}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <T v="h2">✨ Picked for you</T>
        {!taste ? (
          <T v="small">Take the taste quiz on the For You tab to sharpen these. Until then we use your ratings.</T>
        ) : (
          <T v="small">
            Tuned to your love of{' '}
            {topCategories(taste, myExps, 'activity', 2)
              .map((c) => c.label.toLowerCase())
              .join(' & ')}
            .
          </T>
        )}
        {!requested ? (
          <Button title={`Get picks for ${city ?? country(countryCode).name}`} icon="✨" onPress={() => setRequested(true)} />
        ) : ai.isLoading ? (
          <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
            <T v="dim">Finding places that match your taste…</T>
          </Card>
        ) : ai.isError ? (
          <Card>
            <T v="dim">Couldn’t load recommendations. Check your connection and try again.</T>
            <Button title="Retry" kind="secondary" onPress={() => ai.refetch()} />
          </Card>
        ) : (
          scoredAi.map(({ item, match, reasons }) => (
            <RecRow
              key={item.name}
              name={item.name}
              category={item.category}
              subtitle={[item.area, item.price_level ? '$'.repeat(item.price_level) : null].filter(Boolean).join(' · ')}
              why={item.why}
              match={match}
              reasons={reasons}
              added={added.has(item.name)}
              onAdd={planId ? () => add(item, 'ai') : undefined}
            />
          ))
        )}
      </View>
    </View>
  );
}

/** Before the quiz, approximate a taste profile from ratings alone (neutral priors). */
function synthesizeTaste(exps: { category: string; rating: number; kind: string }[]) {
  if (!exps.length) return null;
  const avg = (kind: string) => {
    const out: Record<string, number> = {};
    for (const e of exps.filter((x) => x.kind === kind)) out[e.category] = Math.max(out[e.category] ?? 0, (e.rating - 1) / 9);
    return out;
  };
  return { activities: avg('activity'), cuisines: avg('food'), budget: 2 as const, pace: 'balanced' as const, updated_at: '' };
}

function RecRow({
  name,
  category,
  subtitle,
  why,
  match,
  reasons,
  added,
  onAdd,
}: {
  name: string;
  category: string;
  subtitle: string;
  why?: string;
  match: number;
  reasons: string[];
  added: boolean;
  onAdd?: () => void;
}) {
  const info = categoryInfo(category);
  const color = match >= 80 ? C.planned : match >= 65 ? C.flight : C.dim;
  return (
    <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ alignItems: 'center', width: 50 }}>
        <Text style={{ color, fontWeight: '900', fontSize: 20 }}>{match}%</Text>
        <Text style={{ color: C.faint, fontSize: 10, fontWeight: '700' }}>MATCH</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T style={{ fontWeight: '700' }}>
          {info.emoji} {name}
        </T>
        {subtitle ? <T v="small">{subtitle}</T> : null}
        {why ? <T v="small" style={{ color: C.text, opacity: 0.85 }}>{why}</T> : null}
        {reasons.length ? <T v="small" style={{ color }}>{reasons.join(' · ')}</T> : null}
      </View>
      {onAdd ? (
        <Pressable
          onPress={added ? undefined : onAdd}
          hitSlop={8}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: added ? C.planned : C.surface2,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: added ? C.planned : C.border,
          }}>
          <Text style={{ color: added ? '#05201A' : C.text, fontWeight: '900', fontSize: 18 }}>{added ? '✓' : '+'}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}
