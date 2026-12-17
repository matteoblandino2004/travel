import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, C, Card, Chip, Field, Row, Screen, T, Wrap } from '@/components/ui';
import { country, searchCountries } from '@/lib/countries';
import { useMe, useMine } from '@/lib/queries';
import { QUIZ_WEIGHT, rankDestinations, topCategories } from '@/lib/taste';

export default function ForYouScreen() {
  const me = useMe();
  const exps = useMine('experiences');
  const visits = useMine('visits');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [showFormula, setShowFormula] = useState(false);

  const taste = me.data?.taste ?? null;
  const mine = exps.data ?? [];
  const visited = useMemo(() => new Set((visits.data ?? []).map((v) => v.country_code)), [visits.data]);
  const destinations = rankDestinations(taste, mine, visited).slice(0, 8);
  const topActs = topCategories(taste, mine, 'activity', 5);
  const topFood = topCategories(taste, mine, 'food', 5);

  return (
    <Screen>
      <View style={{ paddingTop: 8 }}>
        <T v="label">Recommendations</T>
        <T v="hero">For You</T>
      </View>

      {!taste ? (
        <Card style={{ backgroundColor: '#24183A', borderColor: '#4B3375', gap: 10 }}>
          <Text style={{ fontSize: 40 }}>🧭</Text>
          <T v="title">What kind of traveler are you?</T>
          <T v="dim">Take a 1-minute quiz about what you love to do and eat. We combine it with your ratings to recommend places.</T>
          <Button title="Take the taste quiz" onPress={() => router.push('/quiz')} />
        </Card>
      ) : (
        <Card style={{ gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h2">Your taste</T>
            <Pressable onPress={() => router.push('/quiz')} hitSlop={10}>
              <Text style={{ color: C.visited, fontWeight: '600' }}>Retake quiz</Text>
            </Pressable>
          </Row>
          <TasteBars title="Loves to do" items={topActs} color={C.visited} />
          <TasteBars title="Loves to eat" items={topFood} color={C.flight} />
          <T v="small">
            Budget {'$'.repeat(taste.budget)} · {taste.pace} pace · based on the quiz + {mine.length} rating{mine.length === 1 ? '' : 's'}
          </T>
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <T v="h2">Get picks for any place</T>
        {picked ? (
          <Pressable onPress={() => setPicked(null)}>
            <T v="h2">
              {country(picked).flag} {country(picked).name}
            </T>
          </Pressable>
        ) : (
          <>
            <Field placeholder="Country (e.g. Japan)" value={query} onChangeText={setQuery} />
            {query ? (
              <Wrap>
                {searchCountries(query)
                  .slice(0, 6)
                  .map((c) => (
                    <Chip key={c.code} label={`${c.flag} ${c.name}`} onPress={() => setPicked(c.code)} />
                  ))}
              </Wrap>
            ) : null}
          </>
        )}
        <Field placeholder="City (optional)" value={city} onChangeText={setCity} />
        <Button
          title="Show recommendations"
          icon="✨"
          disabled={!picked}
          onPress={() => router.push({ pathname: '/recs', params: { country: picked!, city: city.trim() } })}
        />
      </Card>

      <T v="h2" style={{ marginTop: 6 }}>
        Where to go next
      </T>
      {destinations.map(({ dest, match, been }) => (
        <Card
          key={dest.city}
          onPress={() => router.push({ pathname: '/recs', params: { country: dest.country, city: dest.city } })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontSize: 30 }}>{country(dest.country).flag}</Text>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700' }}>
              {dest.city}, {country(dest.country).name}
            </T>
            <T v="small">
              {dest.blurb}
              {been ? ' · you’ve been to this country' : ''}
            </T>
          </View>
          <Text style={{ color: match >= 75 ? C.planned : C.flight, fontWeight: '900', fontSize: 18 }}>{match}%</Text>
        </Card>
      ))}

      <Card onPress={() => router.push('/recap')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 30 }}>🎞️</Text>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>Your {new Date().getFullYear()} in review</T>
          <T v="small">A slideshow of your year, with your friends’ photos too</T>
        </View>
        <Text style={{ color: C.dim, fontSize: 22 }}>›</Text>
      </Card>

      <Pressable onPress={() => setShowFormula(!showFormula)}>
        <T v="small" style={{ textAlign: 'center', color: C.visited }}>
          {showFormula ? 'Hide' : 'How are matches calculated?'}
        </T>
      </Pressable>
      {showFormula ? (
        <Card style={{ gap: 8 }}>
          <T v="h2">The match formula</T>
          <T v="dim">1. For each category (like museums or street food), your preference is your quiz score blended with your ratings:</T>
          <Text style={{ color: C.text, fontFamily: 'Menlo', fontSize: 13 }}>
            pref = ({QUIZ_WEIGHT}·quiz + Σ (rating−1)/9) ÷ ({QUIZ_WEIGHT} + n)
          </Text>
          <T v="dim">The quiz counts like {QUIZ_WEIGHT} ratings, so the more you rate, the more your real experiences take over.</T>
          <T v="dim">2. Each place then gets a match score:</T>
          <Text style={{ color: C.text, fontFamily: 'Menlo', fontSize: 13 }}>match = 70%·pref + 15%·budget fit + 15%·friend rating</Text>
          <T v="dim">Budget fit compares the price with your budget answer. Friend rating is the best score a friend gave the place (neutral if none have been).</T>
        </Card>
      ) : null}
    </Screen>
  );
}

function TasteBars({ title, items, color }: { title: string; items: { key: string; label: string; emoji: string; score: number }[]; color: string }) {
  return (
    <View style={{ gap: 6 }}>
      <T v="label">{title}</T>
      {items.map((i) => (
        <Row key={i.key} gap={10}>
          <T style={{ width: 150 }} numberOfLines={1}>
            {i.emoji} {i.label}
          </T>
          <View style={{ flex: 1, height: 8, backgroundColor: C.surface2, borderRadius: 4, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(i.score * 100)}%`, height: 8, backgroundColor: color, borderRadius: 4 }} />
          </View>
        </Row>
      ))}
    </View>
  );
}
