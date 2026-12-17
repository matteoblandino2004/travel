import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Recommendations } from '@/components/Recommendations';
import { Button, C, Card, Chip, confirm, Field, Loading, Row, Screen, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { daysUntil, formatRange } from '@/lib/dates';
import { useMine, useTableMutations } from '@/lib/queries';
import { categoryInfo } from '@/lib/taste';
import type { PlanItem } from '@/lib/types';

export default function PlanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plans = useMine('plans');
  const items = useMine('plan_items', { plan_id: id });
  const planMut = useTableMutations('plans');
  const itemMut = useTableMutations('plan_items');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<PlanItem['kind']>('activity');

  const plan = (plans.data ?? []).find((p) => p.id === id);
  if (!plan) return <Loading />;
  const c = country(plan.country_code);
  const days = daysUntil(plan.start_date);
  const list = [...(items.data ?? [])].sort((a, b) => Number(a.done) - Number(b.done) || a.created_at.localeCompare(b.created_at));

  const addItem = async () => {
    if (!name.trim()) return;
    await itemMut.insert.mutateAsync({ plan_id: plan.id, kind, name: name.trim(), category: null, notes: null, done: false, source: 'me' });
    setName('');
  };

  return (
    <>
      <Stack.Screen options={{ title: plan.city ?? c.name }} />
      <Screen>
        <Row gap={14}>
          <Text style={{ fontSize: 54 }}>{c.flag}</Text>
          <View style={{ flex: 1 }}>
            <T v="title">{plan.city ?? c.name}</T>
            <T v="dim">
              {plan.city ? `${c.name} · ` : ''}
              {formatRange(plan)}
            </T>
          </View>
        </Row>
        {days != null && days > 0 ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Text style={{ color: C.planned, fontSize: 36, fontWeight: '900' }}>{days}</Text>
            <T v="dim">{days === 1 ? 'day to go. Pack your bags!' : 'days to go'}</T>
          </Card>
        ) : null}
        {plan.notes ? <T v="dim">{plan.notes}</T> : null}

        <T v="h2">Your list</T>
        {list.map((i) => (
          <Card key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <Pressable
              onPress={() => itemMut.update.mutate({ id: i.id, patch: { done: !i.done } })}
              hitSlop={8}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: i.done ? C.planned : C.border,
                backgroundColor: i.done ? C.planned : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {i.done ? <Text style={{ color: '#05201A', fontWeight: '900' }}>✓</Text> : null}
            </Pressable>
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '600', textDecorationLine: i.done ? 'line-through' : 'none', opacity: i.done ? 0.5 : 1 }}>
                {i.category ? `${categoryInfo(i.category).emoji} ` : i.kind === 'food' ? '🍴 ' : i.kind === 'place' ? '📍 ' : '🎟️ '}
                {i.name}
              </T>
              {i.notes ? <T v="small" numberOfLines={2}>{i.notes}</T> : null}
              {i.source !== 'me' ? <T v="small" style={{ color: C.planned }}>{i.source === 'ai' ? 'Recommended for you' : 'From a friend'}</T> : null}
            </View>
            <Pressable onPress={() => itemMut.remove.mutate(i.id)} hitSlop={10}>
              <Text style={{ color: C.faint, fontSize: 18 }}>✕</Text>
            </Pressable>
          </Card>
        ))}

        <Card style={{ gap: 10 }}>
          <Row gap={6}>
            <Chip label="🎟️ Do" selected={kind === 'activity'} onPress={() => setKind('activity')} color={C.planned} />
            <Chip label="🍴 Eat" selected={kind === 'food'} onPress={() => setKind('food')} color={C.planned} />
            <Chip label="📍 Go" selected={kind === 'place'} onPress={() => setKind('place')} color={C.planned} />
          </Row>
          <Field placeholder="Add something to your list" value={name} onChangeText={setName} onSubmitEditing={addItem} returnKeyType="done" />
          <Button title="Add" kind="secondary" onPress={addItem} disabled={!name.trim()} />
        </Card>

        <View style={{ marginTop: 8 }}>
          <Recommendations countryCode={plan.country_code} city={plan.city} planId={plan.id} planned={list.map((i) => i.name)} />
        </View>

        <Button
          title="Delete trip"
          kind="danger"
          onPress={() =>
            confirm('Delete this trip?', 'Its list will be deleted too.', async () => {
              await planMut.remove.mutateAsync(plan.id);
              router.back();
            }, 'Delete')
          }
        />
      </Screen>
    </>
  );
}
