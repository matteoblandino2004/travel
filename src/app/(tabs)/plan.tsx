import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, C, Card, Empty, Row, Screen, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { daysUntil, formatRange } from '@/lib/dates';
import { useMine } from '@/lib/queries';

export default function PlanScreen() {
  const plans = useMine('plans');
  const items = useMine('plan_items');

  const list = [...(plans.data ?? [])].sort((a, b) => (a.start_date ?? '9999').localeCompare(b.start_date ?? '9999'));
  const upcoming = list.filter((p) => (daysUntil(p.end_date ?? p.start_date) ?? 1) >= 0);
  const past = list.filter((p) => (daysUntil(p.end_date ?? p.start_date) ?? 1) < 0);

  return (
    <Screen>
      <View style={{ paddingTop: 8 }}>
        <T v="label">Future travel</T>
        <T v="hero">Plan</T>
      </View>

      <Button title="New trip" icon="＋" onPress={() => router.push('/add-plan')} />

      {upcoming.length ? (
        upcoming.map((p) => {
          const c = country(p.country_code);
          const its = (items.data ?? []).filter((i) => i.plan_id === p.id);
          const days = daysUntil(p.start_date);
          return (
            <Card key={p.id} onPress={() => router.push(`/plan/${p.id}`)} style={{ gap: 10 }}>
              <Row gap={12}>
                <Text style={{ fontSize: 40 }}>{c.flag}</Text>
                <View style={{ flex: 1 }}>
                  <T v="h2">{p.city ? `${p.city}, ${c.name}` : c.name}</T>
                  <T v="small">{formatRange(p)}</T>
                </View>
                {days != null && days >= 0 ? (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.planned, fontSize: 24, fontWeight: '900' }}>{days}</Text>
                    <Text style={{ color: C.dim, fontSize: 10, fontWeight: '700' }}>{days === 1 ? 'DAY' : 'DAYS'}</Text>
                  </View>
                ) : null}
              </Row>
              {its.length ? (
                <View style={{ gap: 6 }}>
                  <View style={{ height: 6, backgroundColor: C.surface2, borderRadius: 3, overflow: 'hidden' }}>
                    <View style={{ height: 6, width: `${(its.filter((i) => i.done).length / its.length) * 100}%`, backgroundColor: C.planned }} />
                  </View>
                  <T v="small">
                    {its.filter((i) => i.done).length}/{its.length} done · {its.slice(0, 3).map((i) => i.name).join(', ')}
                    {its.length > 3 ? '…' : ''}
                  </T>
                </View>
              ) : (
                <T v="small">No plans yet. Tap to add things to do and get recommendations.</T>
              )}
            </Card>
          );
        })
      ) : (
        <Empty emoji="🧳" title="Where to next?" body="Add a country or city you're going to. We'll suggest things to do and places to eat based on your taste." />
      )}

      {past.length ? (
        <>
          <T v="h2" style={{ marginTop: 8 }}>
            Past trips
          </T>
          {past.map((p) => (
            <Card key={p.id} onPress={() => router.push(`/plan/${p.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 26 }}>{country(p.country_code).flag}</Text>
              <View style={{ flex: 1 }}>
                <T style={{ fontWeight: '700' }}>{p.city ?? country(p.country_code).name}</T>
                <T v="small">{formatRange(p)}</T>
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
