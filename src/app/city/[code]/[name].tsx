import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PhotoGrid } from '@/components/PhotoGrid';
import { Avatar, Button, C, Card, confirm, Empty, Row, Score, Screen, T } from '@/components/ui';
import { byTakenDesc, inCity } from '@/lib/cities';
import { country } from '@/lib/countries';
import { pickAndUploadPhotos } from '@/lib/photos';
import { useInvalidate, useList, useProfiles, useTableMutations } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import { categoryInfo } from '@/lib/taste';

export default function CityScreen() {
  const params = useLocalSearchParams<{ code: string; name: string }>();
  const code = params.code;
  const name = params.name;
  const c = country(code);
  const repo = useRepo();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const [uploading, setUploading] = useState(false);

  const visits = useList('visits', { country_code: code });
  const photos = useList('photos', { country_code: code });
  const experiences = useList('experiences', { country_code: code });
  const visitMut = useTableMutations('visits');
  const photoMut = useTableMutations('photos');

  const myCountryVisits = (visits.data ?? []).filter((v) => v.user_id === repo.userId);
  const myCityVisits = myCountryVisits.filter((v) => inCity(v, code, name));
  const cityPhotos = useMemo(() => (photos.data ?? []).filter((p) => inCity(p, code, name)).sort(byTakenDesc), [photos.data, code, name]);
  const spots = useMemo(
    () => (experiences.data ?? []).filter((e) => inCity(e, code, name)).sort((a, b) => b.rating - a.rating),
    [experiences.data, code, name],
  );
  const myPhotoCount = cityPhotos.filter((p) => p.user_id === repo.userId).length;
  const friendIds = [
    ...new Set(
      [...(visits.data ?? []).filter((v) => inCity(v, code, name)), ...cityPhotos]
        .map((r) => r.user_id)
        .filter((id) => id !== repo.userId),
    ),
  ];
  const owners = useProfiles([...cityPhotos.map((p) => p.user_id), ...spots.map((e) => e.user_id), ...friendIds]);
  const beenHere = myCityVisits.length > 0 || myPhotoCount > 0;

  const addPhotos = async () => {
    setUploading(true);
    try {
      const rows = await pickAndUploadPhotos(repo, code, name);
      for (const row of rows) await repo.insert('photos', row);
      if (rows.length && !myCityVisits.length) {
        await visitMut.insert.mutateAsync({ country_code: code, city: name, start_date: null, end_date: null, notes: null });
      }
      invalidate('photos');
    } catch (e) {
      confirm('Upload failed', (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  // Removing a city keeps the country on your globe: if it was your only visit there, it becomes a country-wide visit.
  const removeCity = () =>
    confirm(`Remove ${name}?`, `It won’t show in your cities any more. ${c.name} stays on your globe.`, async () => {
      const others = myCountryVisits.filter((v) => !inCity(v, code, name));
      const [first, ...rest] = myCityVisits;
      if (!others.length && first) await visitMut.update.mutateAsync({ id: first.id, patch: { city: null } });
      else if (first) await visitMut.remove.mutateAsync(first.id);
      for (const v of rest) await visitMut.remove.mutateAsync(v.id);
      router.back();
    }, 'Remove');

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <Screen>
        <Row gap={14} style={{ marginTop: 4 }}>
          <Text style={{ fontSize: 52 }}>{c.flag}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="title" numberOfLines={2}>
              {name}
            </T>
            <Pressable onPress={() => router.push(`/country/${code}`)} hitSlop={8} accessibilityRole="link">
              <Text style={{ color: C.visited, fontWeight: '600', fontSize: 15 }}>{c.name} ›</Text>
            </Pressable>
          </View>
        </Row>

        <T v="dim">
          {beenHere ? '✓ You’ve been here' : 'Not visited yet'}
          {cityPhotos.length ? ` · ${cityPhotos.length} ${cityPhotos.length === 1 ? 'photo' : 'photos'}` : ''}
        </T>

        {friendIds.length ? (
          <Row gap={6}>
            {friendIds.slice(0, 5).map((id) => (
              <Avatar key={id} name={owners.get(id)?.display_name ?? '?'} size={26} />
            ))}
            <T v="small">
              {friendIds.length === 1 ? `${owners.get(friendIds[0])?.display_name ?? 'A friend'} has` : `${friendIds.length} friends have`} been here
            </T>
          </Row>
        ) : null}

        <Button title={`Add photos from ${name}`} icon="📷" loading={uploading} onPress={addPhotos} />

        {cityPhotos.length ? (
          <PhotoGrid
            photos={cityPhotos}
            owners={owners}
            onDelete={async (p) => {
              await photoMut.remove.mutateAsync(p.id);
              await repo.deletePhotoFile(p.storage_path);
            }}
            onBlocked={() => qc.invalidateQueries()}
          />
        ) : (
          <Empty
            emoji="📸"
            title={`No photos from ${name} yet`}
            body={`Add your photos from ${name}. Friends who’ve been here will see them, and theirs show up here too.`}
          />
        )}

        <View style={{ gap: 10, marginTop: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h2">Top spots in {name}</T>
            <Pressable
              onPress={() => router.push({ pathname: '/add-experience', params: { country: code, city: name } })}
              hitSlop={10}>
              <Text style={{ color: C.visited, fontWeight: '700', fontSize: 15 }}>＋ Rate</Text>
            </Pressable>
          </Row>
          {spots.length ? (
            spots.map((e) => {
              const info = categoryInfo(e.category);
              const owner = owners.get(e.user_id);
              const mine = e.user_id === repo.userId;
              return (
                <Card
                  key={e.id}
                  onPress={mine ? () => router.push({ pathname: '/add-experience', params: { id: e.id } }) : undefined}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={{ fontWeight: '700' }} numberOfLines={1}>
                      {e.name}
                    </T>
                    <T v="small" numberOfLines={1}>
                      {info.emoji} {info.label}
                      {e.price_level ? ` · ${'$'.repeat(e.price_level)}` : ''}
                      {!mine && owner ? ` · ${owner.display_name || owner.username}` : ''}
                    </T>
                  </View>
                  <Score value={e.rating} />
                </Card>
              );
            })
          ) : (
            <T v="small">Rate the things you did and places you ate in {name}. Friends’ picks show up here too.</T>
          )}
        </View>

        {myCityVisits.length && !myPhotoCount ? (
          <Button title={`Remove ${name} from your cities`} kind="ghost" onPress={removeCity} style={{ marginTop: 8 }} />
        ) : null}
      </Screen>
    </>
  );
}
