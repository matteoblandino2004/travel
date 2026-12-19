import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { PhotoGrid } from '@/components/PhotoGrid';
import { Avatar, Button, C, Card, Chip, confirm, Empty, Row, Score, Screen, Segmented, T } from '@/components/ui';
import { byTakenDesc, cityNames, inCity } from '@/lib/cities';
import { country } from '@/lib/countries';
import { pickAndUploadPhotos } from '@/lib/photos';
import { useInvalidate, useList, useProfiles, useTableMutations } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import { categoryInfo } from '@/lib/taste';
import type { Experience } from '@/lib/types';

type Tab = 'photos' | 'activity' | 'food';

export default function CountryScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const c = country(code);
  const repo = useRepo();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const [tab, setTab] = useState<Tab>('photos');
  const [uploading, setUploading] = useState(false);
  const [cityFilter, setCityFilter] = useState<string | null>(null);

  const visits = useList('visits', { country_code: code });
  const photos = useList('photos', { country_code: code });
  const experiences = useList('experiences', { country_code: code });
  const visitMut = useTableMutations('visits');
  const photoMut = useTableMutations('photos');

  const myVisits = (visits.data ?? []).filter((v) => v.user_id === repo.userId);
  const friendVisitors = [...new Set((visits.data ?? []).filter((v) => v.user_id !== repo.userId).map((v) => v.user_id))];
  const ownerIds = [
    ...(photos.data ?? []).map((p) => p.user_id),
    ...(experiences.data ?? []).map((e) => e.user_id),
    ...friendVisitors,
  ];
  const owners = useProfiles(ownerIds);
  const sortedPhotos = useMemo(() => [...(photos.data ?? [])].sort(byTakenDesc), [photos.data]);
  // Cities to sort photos by: the ones you've been to here, plus any city a photo is tagged with.
  const cities = cityNames([...myVisits, ...(photos.data ?? [])]);
  const shownPhotos = cityFilter ? sortedPhotos.filter((p) => inCity(p, code, cityFilter)) : sortedPhotos;

  const addPhotos = async () => {
    setUploading(true);
    try {
      const rows = await pickAndUploadPhotos(repo, code, cityFilter);
      for (const row of rows) await repo.insert('photos', row);
      const hasVisit = cityFilter ? myVisits.some((v) => inCity(v, code, cityFilter)) : myVisits.length > 0;
      if (rows.length && !hasVisit) await visitMut.insert.mutateAsync({ ...newVisit(code), city: cityFilter });
      invalidate('photos');
    } catch (e) {
      confirm('Upload failed', (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const toggleVisited = async () => {
    if (myVisits.length) {
      confirm(`Remove ${c.name}?`, 'It will no longer be highlighted on your globe. Photos and ratings stay.', async () => {
        for (const v of myVisits) await visitMut.remove.mutateAsync(v.id);
      }, 'Remove');
    } else {
      await visitMut.insert.mutateAsync(newVisit(code));
    }
  };

  const ranked = (kind: 'activity' | 'food') =>
    (experiences.data ?? []).filter((e) => e.kind === kind).sort((a, b) => b.rating - a.rating);

  return (
    <>
      <Stack.Screen options={{ title: c.name }} />
      <Screen>
        <Row gap={14} style={{ marginTop: 4 }}>
          <Text style={{ fontSize: 56 }}>{c.flag}</Text>
          <View style={{ flex: 1 }}>
            <T v="title">{c.name}</T>
            <T v="dim">
              {myVisits.length ? '✓ You’ve been here' : 'Not visited yet'}
              {myVisits.some((v) => v.city) ? ` · ${[...new Set(myVisits.map((v) => v.city).filter(Boolean))].join(', ')}` : ''}
            </T>
          </View>
        </Row>

        {friendVisitors.length ? (
          <Row gap={6}>
            {friendVisitors.slice(0, 5).map((id) => (
              <Avatar key={id} name={owners.get(id)?.display_name ?? '?'} size={26} />
            ))}
            <T v="small">
              {friendVisitors.length === 1 ? `${owners.get(friendVisitors[0])?.display_name ?? 'A friend'} has` : `${friendVisitors.length} friends have`} been here
            </T>
          </Row>
        ) : null}

        <Row gap={10}>
          <Button
            title={myVisits.length ? 'Visited' : 'Mark visited'}
            icon={myVisits.length ? '✓' : '＋'}
            kind={myVisits.length ? 'secondary' : 'primary'}
            onPress={toggleVisited}
            style={{ flex: 1 }}
          />
          <Button
            title="Plan a trip"
            icon="🗺️"
            kind="secondary"
            onPress={() => router.push({ pathname: '/add-plan', params: { country: code } })}
            style={{ flex: 1 }}
          />
        </Row>

        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { key: 'photos', label: `Photos ${photos.data?.length ? `(${photos.data.length})` : ''}` },
            { key: 'activity', label: 'Things to do' },
            { key: 'food', label: 'Food' },
          ]}
        />

        {tab === 'photos' ? (
          <View style={{ gap: 12 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              <Chip label={`All ${sortedPhotos.length ? `(${sortedPhotos.length})` : ''}`} selected={!cityFilter} onPress={() => setCityFilter(null)} />
              {cities.map((name) => {
                const n = sortedPhotos.filter((p) => inCity(p, code, name)).length;
                return (
                  <Chip key={name} label={n ? `${name} (${n})` : name} selected={cityFilter === name} onPress={() => setCityFilter(name)} />
                );
              })}
              <Chip label="＋ City" color={C.visited} onPress={() => router.push({ pathname: '/add-city', params: { country: code } })} />
            </ScrollView>
            <Button
              title={cityFilter ? `Add photos from ${cityFilter}` : 'Add photos'}
              icon="📷"
              kind="secondary"
              loading={uploading}
              onPress={addPhotos}
            />
            {cityFilter ? (
              <Pressable
                onPress={() => router.push({ pathname: '/city/[code]/[name]', params: { code, name: cityFilter } })}
                hitSlop={8}
                accessibilityRole="link"
                style={{ alignSelf: 'flex-start' }}>
                <Text style={{ color: C.visited, fontWeight: '600' }}>Open the {cityFilter} page ›</Text>
              </Pressable>
            ) : null}
            {shownPhotos.length ? (
              <PhotoGrid
                photos={shownPhotos}
                owners={owners}
                onDelete={async (p) => {
                  await photoMut.remove.mutateAsync(p.id);
                  await repo.deletePhotoFile(p.storage_path);
                }}
                onBlocked={() => qc.invalidateQueries()}
              />
            ) : cityFilter ? (
              <Empty emoji="📸" title={`No photos from ${cityFilter} yet`} body={`Photos you add while ${cityFilter} is selected are saved to ${cityFilter}.`} />
            ) : (
              <Empty emoji="📸" title="No photos yet" body="Add your photos. Friends who've been here will see them, and theirs show up here too." />
            )}
          </View>
        ) : (
          <RankedList kind={tab} items={ranked(tab)} owners={owners} code={code} />
        )}
      </Screen>
    </>
  );
}

function newVisit(code: string) {
  return { country_code: code, city: null, start_date: null, end_date: null, notes: null };
}

function RankedList({
  kind,
  items,
  owners,
  code,
}: {
  kind: 'activity' | 'food';
  items: Experience[];
  owners: Map<string, { display_name: string; username: string }>;
  code: string;
}) {
  const repo = useRepo();
  const [who, setWho] = useState<'me' | 'friends'>('me');
  const mine = items.filter((e) => e.user_id === repo.userId);
  const friends = items.filter((e) => e.user_id !== repo.userId);
  const list = who === 'me' ? mine : friends;
  const noun = kind === 'food' ? 'places you ate' : 'things you did';

  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          <Pressable onPress={() => setWho('me')}>
            <Text style={{ color: who === 'me' ? C.text : C.faint, fontWeight: '700', fontSize: 16 }}>Your ranking</Text>
          </Pressable>
          <Text style={{ color: C.faint }}>·</Text>
          <Pressable onPress={() => setWho('friends')}>
            <Text style={{ color: who === 'friends' ? C.text : C.faint, fontWeight: '700', fontSize: 16 }}>
              Friends ({friends.length})
            </Text>
          </Pressable>
        </Row>
        <Pressable onPress={() => router.push({ pathname: '/add-experience', params: { country: code, kind } })} hitSlop={10}>
          <Text style={{ color: C.visited, fontWeight: '700', fontSize: 15 }}>＋ Add</Text>
        </Pressable>
      </Row>
      {list.length ? (
        list.map((e, i) => {
          const info = categoryInfo(e.category);
          const owner = owners.get(e.user_id);
          return (
            <Card
              key={e.id}
              onPress={e.user_id === repo.userId ? () => router.push({ pathname: '/add-experience', params: { id: e.id } }) : undefined}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ color: C.faint, fontWeight: '800', width: 24, fontSize: 16 }}>#{i + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <T style={{ fontWeight: '700' }} numberOfLines={1}>
                  {e.name}
                </T>
                <T v="small" numberOfLines={1}>
                  {info.emoji} {info.label}
                  {e.city ? ` · ${e.city}` : ''}
                  {e.price_level ? ` · ${'$'.repeat(e.price_level)}` : ''}
                  {who === 'friends' && owner ? ` · ${owner.display_name || owner.username}` : ''}
                </T>
              </View>
              <Score value={e.rating} />
            </Card>
          );
        })
      ) : who === 'me' ? (
        <Empty
          emoji={kind === 'food' ? '🍜' : '🎟️'}
          title={`Rank the ${noun}`}
          body="Rate each one from 1 to 10. Your ratings also tune your recommendations."
          action="Add one"
          onAction={() => router.push({ pathname: '/add-experience', params: { country: code, kind } })}
        />
      ) : (
        <Empty emoji="👯" title="No friend picks yet" body="When friends rate places here, they show up in this list." />
      )}
    </View>
  );
}
