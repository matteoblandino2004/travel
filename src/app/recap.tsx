import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Globe } from '@/components/Globe';
import { Avatar, C, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { formatKm } from '@/lib/geo';
import { useList, useMine, usePhotoUrls, useProfiles } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import { journeyStats, yearOf } from '@/lib/stats';
import { categoryInfo } from '@/lib/taste';
import type { Experience, Photo, Profile } from '@/lib/types';

const SLIDE_MS = 4500;

type Slide =
  | { kind: 'intro' }
  | { kind: 'stats' }
  | { kind: 'globe' }
  | { kind: 'photo'; photo: Photo }
  | { kind: 'best' }
  | { kind: 'friends' }
  | { kind: 'outro' };

export default function RecapScreen() {
  const params = useLocalSearchParams<{ year?: string }>();
  const year = Number(params.year ?? new Date().getFullYear());
  const repo = useRepo();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const visits = useMine('visits');
  const journeys = useMine('journeys');
  const exps = useMine('experiences');
  const photos = useList('photos'); // yours + friends'

  const inYear = (d: string | null | undefined) => yearOf(d) === year;
  const yVisits = (visits.data ?? []).filter((v) => inYear(v.start_date ?? v.created_at));
  const yJourneys = (journeys.data ?? []).filter((j) => inYear(j.date));
  const yExps = (exps.data ?? []).filter((e) => inYear(e.date ?? e.created_at));
  const yPhotos = useMemo(
    () => (photos.data ?? []).filter((p) => inYear(p.taken_at ?? p.created_at)).sort((a, b) => (a.taken_at ?? a.created_at).localeCompare(b.taken_at ?? b.created_at)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [photos.data, year],
  );
  const countries = [...new Set([...yVisits.map((v) => v.country_code), ...yJourneys.flatMap((j) => [j.from_country, j.to_country])])];
  const myPhotos = yPhotos.filter((p) => p.user_id === repo.userId);
  const friendPhotos = yPhotos.filter((p) => p.user_id !== repo.userId);
  const friendIds = [...new Set(friendPhotos.map((p) => p.user_id))];
  const profiles = useProfiles(friendIds);
  const urls = usePhotoUrls(yPhotos.map((p) => p.storage_path));
  const stats = journeyStats(yJourneys);

  // Pick up to 12 photos, spread across countries, mixing in friends.
  const featured = useMemo(() => {
    const byCountry = new Map<string, Photo[]>();
    for (const p of yPhotos) byCountry.set(p.country_code, [...(byCountry.get(p.country_code) ?? []), p]);
    const out: Photo[] = [];
    for (let round = 0; out.length < 12 && round < 4; round++) {
      for (const list of byCountry.values()) if (list[round] && out.length < 12) out.push(list[round]);
    }
    return out.sort((a, b) => (a.taken_at ?? a.created_at).localeCompare(b.taken_at ?? b.created_at));
  }, [yPhotos]);

  const slides: Slide[] = [
    { kind: 'intro' },
    { kind: 'stats' },
    ...(countries.length ? [{ kind: 'globe' } as const] : []),
    ...featured.map((photo) => ({ kind: 'photo', photo }) as const),
    ...(yExps.length ? [{ kind: 'best' } as const] : []),
    ...(friendIds.length ? [{ kind: 'friends' } as const] : []),
    { kind: 'outro' },
  ];

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (paused || index >= slides.length - 1) return;
    timer.current = setTimeout(() => setIndex((i) => Math.min(i + 1, slides.length - 1)), SLIDE_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [index, paused, slides.length]);

  const slide = slides[Math.min(index, slides.length - 1)];
  const go = (d: number) => setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + d)));

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <View key={index} style={{ flex: 1 }}>
        <SlideView
          slide={slide}
          year={year}
          width={width}
          height={height}
          urls={urls}
          profiles={profiles}
          ownId={repo.userId}
          countries={countries}
          stats={stats}
          exps={yExps}
          myPhotos={myPhotos.length}
          friendPhotos={friendPhotos.length}
          friendIds={friendIds}
          onReplay={() => setIndex(0)}
        />
      </View>

      {/* Tap zones: left = back, right = next, hold = pause */}
      <View
        pointerEvents={index === slides.length - 1 ? 'none' : 'auto'}
        style={{ position: 'absolute', top: insets.top + 50, bottom: 120, left: 0, right: 0, flexDirection: 'row' }}>
        <Pressable style={{ flex: 1 }} onPress={() => go(-1)} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
        <Pressable style={{ flex: 2 }} onPress={() => go(1)} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
      </View>

      <View style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {slides.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
              {i < index ? <View style={{ flex: 1, backgroundColor: '#fff' }} /> : i === index ? <Progress last={i === slides.length - 1} /> : null}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800', letterSpacing: 1 }}>WAYFARER · {year}</Text>
          <Pressable onPress={() => router.back()} hitSlop={14}>
            <Text style={{ color: '#fff', fontSize: 26 }}>✕</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Progress({ last }: { last: boolean }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = 0;
    w.value = withTiming(1, { duration: last ? 1 : SLIDE_MS, easing: Easing.linear });
  }, [w, last]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: 3, backgroundColor: '#fff' }, style]} />;
}

function KenBurns({ uri, width, height }: { uri?: string; width: number; height: number }) {
  const s = useSharedValue(1.02);
  const x = useSharedValue(0);
  useEffect(() => {
    s.value = withTiming(1.18, { duration: SLIDE_MS + 600, easing: Easing.out(Easing.quad) });
    x.value = withTiming(Math.random() > 0.5 ? 18 : -18, { duration: SLIDE_MS + 600 });
  }, [s, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { translateX: x.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', width, height }, style]}>
      <LinearGradient colors={['#2B375E', '#0B1020']} style={{ position: 'absolute', width, height }} />
      <Image source={{ uri }} style={{ width, height }} contentFit="cover" transition={300} />
    </Animated.View>
  );
}

function Gradient({ colors, children }: { colors: [string, string, ...string[]]; children: ReactNode }) {
  return (
    <LinearGradient colors={colors} style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 14 }}>
      {children}
    </LinearGradient>
  );
}

function Big({ children, color = '#fff' }: { children: ReactNode; color?: string }) {
  return (
    <Animated.Text entering={FadeIn.duration(500)} style={{ color, fontSize: 54, fontWeight: '900', letterSpacing: -1 }}>
      {children}
    </Animated.Text>
  );
}

function Line({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <Animated.Text entering={FadeIn.delay(delay).duration(500)} style={{ color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 30 }}>
      {children}
    </Animated.Text>
  );
}

function SlideView(props: {
  slide: Slide;
  year: number;
  width: number;
  height: number;
  urls: Record<string, string>;
  profiles: Map<string, Profile>;
  ownId: string;
  countries: string[];
  stats: ReturnType<typeof journeyStats>;
  exps: Experience[];
  myPhotos: number;
  friendPhotos: number;
  friendIds: string[];
  onReplay: () => void;
}) {
  const { slide, year, width, height, stats, countries } = props;
  switch (slide.kind) {
    case 'intro':
      return (
        <Gradient colors={['#FF6B8B', '#FF9F5A', '#3A1C71']}>
          <Line>Your year in travel</Line>
          <Animated.Text entering={FadeIn.duration(700)} style={{ color: '#fff', fontSize: 110, fontWeight: '900', letterSpacing: -4 }}>
            {year}
          </Animated.Text>
          <Line delay={500}>Let’s look back ✈️</Line>
        </Gradient>
      );
    case 'stats':
      return (
        <Gradient colors={['#0F2027', '#203A43', '#2C5364']}>
          <Line>This year you visited</Line>
          <Big color={C.visited}>
            {countries.length} {countries.length === 1 ? 'country' : 'countries'}
          </Big>
          {stats.flights || stats.trains ? (
            <>
              <Line delay={400}>
                took {stats.flights} flight{stats.flights === 1 ? '' : 's'} and {stats.trains} train{stats.trains === 1 ? '' : 's'}
              </Line>
              <Big color={C.flight}>{formatKm(stats.km)}</Big>
              <Line delay={800}>That’s {stats.aroundEarth.toFixed(2)}× around the Earth 🌍</Line>
            </>
          ) : (
            <Line delay={400}>Log flights and trains to see how far you went.</Line>
          )}
        </Gradient>
      );
    case 'globe':
      return (
        <LinearGradient colors={['#050B1E', '#0B1638']} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 }}>
          <Globe size={Math.min(width - 20, 460)} visited={new Set(countries)} autoRotate focus={countries[0]} />
          <Text style={{ fontSize: 36, textAlign: 'center' }}>{countries.map((c) => country(c).flag).join(' ')}</Text>
          <Line>{countries.map((c) => country(c).name).join(' · ')}</Line>
        </LinearGradient>
      );
    case 'photo': {
      const p = slide.photo;
      const mine = p.user_id === props.ownId;
      const owner = props.profiles.get(p.user_id);
      const c = country(p.country_code);
      return (
        <View style={{ flex: 1, overflow: 'hidden' }}>
          <KenBurns uri={props.urls[p.storage_path]} width={width} height={height} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 24, paddingBottom: 60, gap: 6 }}>
            <Animated.Text entering={FadeIn.duration(600)} style={{ color: '#fff', fontSize: 34, fontWeight: '900' }}>
              {c.flag} {c.name}
            </Animated.Text>
            {p.caption ? <Line delay={200}>{p.caption}</Line> : null}
            <T v="dim" style={{ color: '#ddd' }}>
              {mine ? '📷 You' : `📷 ${owner?.display_name || owner?.username || 'A friend'}`}
              {p.taken_at ? ` · ${new Date(p.taken_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}` : ''}
            </T>
          </LinearGradient>
        </View>
      );
    }
    case 'best': {
      const best = (kind: 'activity' | 'food') => [...props.exps].filter((e) => e.kind === kind).sort((a, b) => b.rating - a.rating)[0];
      const food = best('food');
      const act = best('activity');
      return (
        <Gradient colors={['#42275A', '#734B6D']}>
          <Line>Your highest rated</Line>
          {act ? (
            <View style={{ gap: 4 }}>
              <T v="label" style={{ color: '#f0d' }}>
                Experience
              </T>
              <Big>
                {categoryInfo(act.category).emoji} {act.name}
              </Big>
              <Line>
                {act.rating}/10 · {country(act.country_code).flag} {act.city ?? country(act.country_code).name}
              </Line>
            </View>
          ) : null}
          {food ? (
            <View style={{ gap: 4, marginTop: 18 }}>
              <T v="label" style={{ color: C.flight }}>
                Meal
              </T>
              <Big>
                {categoryInfo(food.category).emoji} {food.name}
              </Big>
              <Line>
                {food.rating}/10 · {country(food.country_code).flag} {food.city ?? country(food.country_code).name}
              </Line>
            </View>
          ) : null}
        </Gradient>
      );
    }
    case 'friends':
      return (
        <Gradient colors={['#134E5E', '#71B280']}>
          <Line>You didn’t travel alone</Line>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {props.friendIds.slice(0, 6).map((id) => (
              <Avatar key={id} name={props.profiles.get(id)?.display_name ?? '?'} size={56} color="rgba(255,255,255,0.2)" />
            ))}
          </View>
          <Big>
            {props.friendIds.length} friend{props.friendIds.length === 1 ? '' : 's'}
          </Big>
          <Line delay={300}>
            shared {props.friendPhotos} photo{props.friendPhotos === 1 ? '' : 's'} with you, alongside your {props.myPhotos}.
          </Line>
        </Gradient>
      );
    case 'outro':
      return (
        <Gradient colors={['#3A1C71', '#D76D77', '#FFAF7B']}>
          <Big>See you in {year + 1} ✈️</Big>
          <Line delay={300}>Where are we going next?</Line>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <Pressable onPress={props.onReplay} style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 16 }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>↺ Replay</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                router.back();
                router.push('/add-plan');
              }}
              style={{ backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 16 }}>
              <Text style={{ color: '#3A1C71', fontWeight: '800' }}>Plan a trip</Text>
            </Pressable>
          </View>
        </Gradient>
      );
  }
}
