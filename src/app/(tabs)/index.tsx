import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Globe, type GlobeArc } from '@/components/Globe';
import { Button, C, Card, Chip, Row, Screen, Stat, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { EARTH_CIRCUMFERENCE_KM } from '@/lib/geo';
import { useList, useMine } from '@/lib/queries';
import { useRepo } from '@/lib/session';

const UN_COUNTRIES = 195;

export default function GlobeScreen() {
  const repo = useRepo();
  const { width } = useWindowDimensions();
  const visits = useMine('visits');
  const allVisits = useList('visits');
  const journeys = useMine('journeys');
  const plans = useMine('plans');
  const [layer, setLayer] = useState<'mine' | 'friends'>('mine');
  const [showRoutes, setShowRoutes] = useState(true);

  const visited = useMemo(() => new Set((visits.data ?? []).map((v) => v.country_code)), [visits.data]);
  const planned = useMemo(() => new Set((plans.data ?? []).map((p) => p.country_code)), [plans.data]);
  const friendCountries = useMemo(
    () => new Set((allVisits.data ?? []).filter((v) => v.user_id !== repo.userId).map((v) => v.country_code)),
    [allVisits.data, repo.userId],
  );
  const arcs = useMemo<GlobeArc[]>(
    () =>
      (journeys.data ?? []).map((j) => ({
        id: j.id,
        mode: j.mode,
        from: [j.from_lon, j.from_lat],
        to: [j.to_lon, j.to_lat],
      })),
    [journeys.data],
  );

  const continents = new Set([...visited].map((c) => country(c).continent).filter(Boolean)).size;
  const km = (journeys.data ?? []).reduce((s, j) => s + j.distance_km, 0);
  const flagList = [...visited].map(country).sort((a, b) => a.name.localeCompare(b.name));
  const size = Math.min(width, 560);
  const year = new Date().getFullYear();

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 18, paddingTop: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T v="label">Your world</T>
            <T v="hero">
              {visited.size} {visited.size === 1 ? 'country' : 'countries'}
            </T>
          </View>
          <Pressable
            onPress={() => router.push('/recap')}
            style={({ pressed }) => ({
              backgroundColor: C.surface2,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderWidth: 1,
              borderColor: C.border,
              opacity: pressed ? 0.7 : 1,
            })}>
            <Text style={{ color: C.text, fontWeight: '700' }}>✨ {year} Recap</Text>
          </Pressable>
        </Row>
      </View>

      <View style={{ alignItems: 'center' }}>
        <Globe
          size={size}
          visited={layer === 'mine' ? visited : friendCountries}
          planned={layer === 'mine' ? planned : undefined}
          arcs={layer === 'mine' && showRoutes ? arcs : []}
          onSelect={(code) => router.push(`/country/${code}`)}
        />
      </View>

      <View style={{ paddingHorizontal: 18, gap: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={6}>
            <Chip label="Mine" selected={layer === 'mine'} onPress={() => setLayer('mine')} />
            <Chip label="Friends" selected={layer === 'friends'} onPress={() => setLayer('friends')} />
          </Row>
          {layer === 'mine' ? (
            <Chip label={showRoutes ? '✈︎ Routes on' : '✈︎ Routes off'} selected={showRoutes} color={C.flight} onPress={() => setShowRoutes(!showRoutes)} />
          ) : null}
        </Row>
        <Row gap={14}>
          <Legend color={C.visited} label={layer === 'mine' ? 'Visited' : 'Friends have been'} />
          {layer === 'mine' ? <Legend color={C.planned} label="Planned" /> : null}
          {layer === 'mine' && showRoutes ? <Legend color={C.flight} label="Flights" /> : null}
          {layer === 'mine' && showRoutes ? <Legend color={C.train} label="Trains" /> : null}
        </Row>

        <Card style={{ flexDirection: 'row', paddingVertical: 18 }}>
          <Stat value={`${Math.round((visited.size / UN_COUNTRIES) * 100)}%`} label="of the world" color={C.visited} />
          <Stat value={`${continents}/7`} label="continents" />
          <Stat value={(km / EARTH_CIRCUMFERENCE_KM).toFixed(1) + '×'} label="around earth" color={C.flight} />
        </Card>

        {flagList.length ? (
          <View style={{ gap: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="h2">Your countries</T>
              <Pressable onPress={() => router.push('/add-visit')} hitSlop={10}>
                <Text style={{ color: C.visited, fontWeight: '600', fontSize: 15 }}>Edit</Text>
              </Pressable>
            </Row>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {flagList.map((c) => (
                <Pressable key={c.code} onPress={() => router.push(`/country/${c.code}`)}>
                  <Card style={{ width: 96, alignItems: 'center', paddingVertical: 12 }}>
                    <Text style={{ fontSize: 34 }}>{c.flag}</Text>
                    <T v="small" numberOfLines={1} style={{ color: C.text, fontWeight: '600' }}>
                      {c.name}
                    </T>
                  </Card>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <Button title="Add countries you’ve visited" icon="＋" onPress={() => router.push('/add-visit')} />
        <T v="small" style={{ textAlign: 'center' }}>
          Tap any country on the globe to see photos and rankings.
        </T>
      </View>
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <T v="small">{label}</T>
    </Row>
  );
}
