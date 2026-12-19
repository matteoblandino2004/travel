import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Globe, type GlobeArc } from '@/components/Globe';
import { Button, C, Card, Chip, Row, Screen, Stat, T } from '@/components/ui';
import { collectCities, type CityEntry } from '@/lib/cities';
import { country } from '@/lib/countries';
import { EARTH_CIRCUMFERENCE_KM } from '@/lib/geo';
import { useList, useMine, usePhotoUrls } from '@/lib/queries';
import { useRepo } from '@/lib/session';

const UN_COUNTRIES = 195;

export default function GlobeScreen() {
  const repo = useRepo();
  const { width } = useWindowDimensions();
  const visits = useMine('visits');
  const allVisits = useList('visits');
  const journeys = useMine('journeys');
  const plans = useMine('plans');
  const myPhotos = useMine('photos');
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

  const cities = useMemo(() => collectCities(visits.data ?? [], myPhotos.data ?? []), [visits.data, myPhotos.data]);
  const covers = usePhotoUrls(cities.flatMap((c) => (c.photos[0] ? [c.photos[0].storage_path] : [])));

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

        <View style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h2">Your cities</T>
            <Pressable onPress={() => router.push('/add-city')} hitSlop={10} accessibilityRole="button">
              <Text style={{ color: C.visited, fontWeight: '600', fontSize: 15 }}>＋ Add</Text>
            </Pressable>
          </Row>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {cities.map((c) => (
              <CityCard key={c.key} city={c} cover={c.photos[0] ? covers[c.photos[0].storage_path] : undefined} />
            ))}
            <Pressable
              onPress={() => router.push('/add-city')}
              accessibilityRole="button"
              accessibilityLabel="Add a city"
              style={({ pressed }) => [styles.cityCard, styles.addCard, { opacity: pressed ? 0.7 : 1 }]}>
              <Text style={{ color: C.visited, fontSize: 30, fontWeight: '300' }}>＋</Text>
              <Text style={{ color: C.text, fontWeight: '700', textAlign: 'center' }}>Add a city</Text>
              {!cities.length ? (
                <T v="small" style={{ textAlign: 'center' }}>
                  Keep each city’s photos together
                </T>
              ) : null}
            </Pressable>
          </ScrollView>
        </View>

        <Button title="Add countries you’ve visited" icon="＋" onPress={() => router.push('/add-visit')} />
        <T v="small" style={{ textAlign: 'center' }}>
          Tap any country on the globe to see photos and rankings.
        </T>
      </View>
    </Screen>
  );
}

function CityCard({ city, cover }: { city: CityEntry; cover?: string }) {
  const c = country(city.code);
  const n = city.photos.length;
  const count = n ? `${n} ${n === 1 ? 'photo' : 'photos'}` : 'No photos yet';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/city/[code]/[name]', params: { code: city.code, name: city.name } })}
      accessibilityRole="button"
      accessibilityLabel={`${city.name}, ${c.name}, ${count}`}
      style={({ pressed }) => [styles.cityCard, { opacity: pressed ? 0.8 : 1 }]}>
      {cover ? (
        <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 36 }}>
          <Text style={{ fontSize: 44 }}>{c.flag}</Text>
        </View>
      )}
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.78)']} style={styles.cityLabel}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }} numberOfLines={1}>
          {city.name}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 12 }} numberOfLines={1}>
          {c.flag} {c.name}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11, marginTop: 1 }} numberOfLines={1}>
          {count}
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cityCard: {
    width: 132,
    height: 172,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  addCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 12,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  cityLabel: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, paddingBottom: 10, paddingTop: 28 },
});

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <T v="small">{label}</T>
    </Row>
  );
}
