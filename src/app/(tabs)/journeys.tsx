import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { Globe } from '@/components/Globe';
import { Button, C, Card, Chip, Empty, Row, Screen, Stat, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { formatDuration, formatKm } from '@/lib/geo';
import { useMine } from '@/lib/queries';
import { journeyStats, yearOf } from '@/lib/stats';
import type { Journey } from '@/lib/types';

export default function JourneysScreen() {
  const { width } = useWindowDimensions();
  const journeys = useMine('journeys');
  const [year, setYear] = useState<number | 'all'>('all');

  const all = useMemo(() => [...(journeys.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [journeys.data]);
  const years = [...new Set(all.map((j) => yearOf(j.date)!))].sort((a, b) => b - a);
  const list = year === 'all' ? all : all.filter((j) => yearOf(j.date) === year);
  const s = journeyStats(list);
  const arcs = useMemo(
    () => list.map((j) => ({ id: j.id, mode: j.mode, from: [j.from_lon, j.from_lat] as [number, number], to: [j.to_lon, j.to_lat] as [number, number] })),
    [list],
  );
  const endpoints = useMemo(() => new Set(list.flatMap((j) => [j.from_country, j.to_country])), [list]);

  return (
    <Screen>
      <View style={{ paddingTop: 8 }}>
        <T v="label">Flights & trains</T>
        <T v="hero">Journeys</T>
      </View>

      {all.length ? (
        <>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Chip label="All time" selected={year === 'all'} onPress={() => setYear('all')} />
            {years.map((y) => (
              <Chip key={y} label={String(y)} selected={year === y} onPress={() => setYear(y)} />
            ))}
          </Row>

          <View style={{ alignItems: 'center', marginVertical: -6 }}>
            <Globe size={Math.min(width - 36, 420)} visited={endpoints} arcs={arcs} focus={list[0]?.to_country ?? null} />
          </View>

          <Card style={{ gap: 16 }}>
            <Row>
              <Stat value={s.flights} label="flights" color={C.flight} />
              <Stat value={s.trains} label="trains" color={C.train} />
              <Stat value={s.airports} label="airports" />
            </Row>
            <Row>
              <Stat value={formatKm(s.km).replace(' km', '')} label="kilometers" />
              <Stat value={`${Math.round(s.minutes / 60)}h`} label="in transit" />
              <Stat value={`${s.aroundEarth.toFixed(1)}×`} label="around earth" color={C.visited} />
            </Row>
            {s.longest ? (
              <T v="small">
                Longest: {s.longest.from_code ?? s.longest.from_name} → {s.longest.to_code ?? s.longest.to_name} ({formatKm(s.longest.distance_km)})
                {s.topCarrier ? ` · Top carrier: ${s.topCarrier}` : ''}
              </T>
            ) : null}
          </Card>

          <Button title="Add a flight or train" icon="＋" onPress={() => router.push('/add-journey')} />

          {list.map((j) => (
            <JourneyCard key={j.id} j={j} />
          ))}
        </>
      ) : (
        <Empty
          emoji="✈️"
          title="Log your first journey"
          body="Add flights by number or trains by route. We'll draw them on your globe and count every kilometer."
          action="Add a flight or train"
          onAction={() => router.push('/add-journey')}
        />
      )}
    </Screen>
  );
}

export function JourneyCard({ j }: { j: Journey }) {
  const color = j.mode === 'flight' ? C.flight : C.train;
  const short = (code: string | null, name: string) => code ?? name.slice(0, 12);
  return (
    <Card onPress={() => router.push(`/journey/${j.id}`)} style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="small">
          {j.mode === 'flight' ? '✈️' : '🚆'} {j.number ?? (j.mode === 'flight' ? 'Flight' : 'Train')}
          {j.carrier ? ` · ${j.carrier}` : ''}
        </T>
        <T v="small">{new Date(j.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</T>
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 26, fontWeight: '800' }} numberOfLines={1}>
            {short(j.from_code, j.from_name)}
          </Text>
          <T v="small" numberOfLines={1}>
            {country(j.from_country).flag} {j.from_code ? j.from_name.replace(/ \([A-Z]{3}\)$/, '') : country(j.from_country).name}
          </T>
        </View>
        <View style={{ alignItems: 'center', paddingHorizontal: 8 }}>
          <View style={{ width: 70, height: 2, backgroundColor: color, borderRadius: 1 }} />
          <Text style={{ color, fontSize: 11, marginTop: 4, fontWeight: '700' }}>{j.duration_min ? formatDuration(j.duration_min) : ''}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={{ color: C.text, fontSize: 26, fontWeight: '800' }} numberOfLines={1}>
            {short(j.to_code, j.to_name)}
          </Text>
          <T v="small" numberOfLines={1}>
            {j.to_code ? j.to_name.replace(/ \([A-Z]{3}\)$/, '') : country(j.to_country).name} {country(j.to_country).flag}
          </T>
        </View>
      </Row>
    </Card>
  );
}
