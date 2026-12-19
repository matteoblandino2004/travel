import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Alert, Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePhotoUrls } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import type { Photo, Profile } from '@/lib/types';

import { Avatar, Button, C, Row, T } from './ui';

interface Props {
  photos: Photo[];
  owners: Map<string, Profile>;
  onDelete: (p: Photo) => void;
  onBlocked: () => void;
}

export function PhotoGrid({ photos, owners, onDelete, onBlocked }: Props) {
  const { width } = useWindowDimensions();
  const urls = usePhotoUrls(photos.map((p) => p.storage_path));
  const [open, setOpen] = useState<number | null>(null);
  const cols = 3;
  const gap = 4;
  const tile = (Math.min(width, 700) - 36 - gap * (cols - 1)) / cols;

  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {photos.map((p, i) => {
          const owner = owners.get(p.user_id);
          return (
            <Pressable key={p.id} onPress={() => setOpen(i)}>
              <View style={{ width: tile, height: tile * 1.25, borderRadius: 10, overflow: 'hidden', backgroundColor: C.surface2 }}>
                <Image source={{ uri: urls[p.storage_path] }} style={{ flex: 1 }} contentFit="cover" transition={200} />
                {owner ? (
                  <View style={{ position: 'absolute', left: 5, bottom: 5 }}>
                    <Avatar name={owner.display_name || owner.username} size={22} color={C.surface} />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <PhotoViewer
        photos={photos}
        index={open}
        urls={urls}
        owners={owners}
        onClose={() => setOpen(null)}
        onIndex={setOpen}
        onDelete={(p) => {
          setOpen(null);
          onDelete(p);
        }}
        onBlocked={() => {
          setOpen(null);
          onBlocked();
        }}
      />
    </>
  );
}

function PhotoViewer({
  photos,
  index,
  urls,
  owners,
  onClose,
  onIndex,
  onDelete,
  onBlocked,
}: {
  photos: Photo[];
  index: number | null;
  urls: Record<string, string>;
  owners: Map<string, Profile>;
  onClose: () => void;
  onIndex: (i: number) => void;
  onDelete: (p: Photo) => void;
  onBlocked: () => void;
}) {
  const repo = useRepo();
  const insets = useSafeAreaInsets();
  const photo = index != null ? photos[index] : null;
  if (!photo) return null;
  const mine = photo.user_id === repo.userId;
  const owner = owners.get(photo.user_id);
  const ownerName = mine ? 'You' : (owner?.display_name || owner?.username || 'A friend');

  const moderate = () => {
    Alert.alert('This photo', `Shared by ${ownerName}`, [
      {
        text: 'Report photo',
        onPress: async () => {
          await repo.report({ target_user_id: photo.user_id, photo_id: photo.id, reason: 'Reported from photo viewer' });
          Alert.alert('Thanks for reporting', 'We review reports within 24 hours and remove content that breaks our terms.');
        },
      },
      {
        text: `Block ${ownerName}`,
        style: 'destructive',
        onPress: async () => {
          await repo.block(photo.user_id);
          onBlocked();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait']}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <Image source={{ uri: urls[photo.storage_path] }} style={{ flex: 1 }} contentFit="contain" />
        <Pressable style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '35%' }} onPress={() => index! > 0 && onIndex(index! - 1)} />
        <Pressable
          style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '35%' }}
          onPress={() => index! < photos.length - 1 && onIndex(index! + 1)}
        />
        <LinearGradient colors={['rgba(0,0,0,0.7)', 'transparent']} style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 30 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row>
              <Avatar name={ownerName} size={30} />
              <T style={{ fontWeight: '700' }}>{ownerName}</T>
            </Row>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={{ color: '#fff', fontSize: 28 }}>✕</Text>
            </Pressable>
          </Row>
        </LinearGradient>
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: insets.bottom + 16, gap: 10 }}>
          {photo.caption ? <T>{photo.caption}</T> : null}
          <T v="small">
            {index! + 1} / {photos.length}
            {photo.city ? ` · ${photo.city}` : ''}
            {photo.taken_at ? ` · ${new Date(photo.taken_at).toLocaleDateString()}` : ''}
          </T>
          {mine ? (
            <Button
              title="Delete photo"
              kind="danger"
              onPress={() =>
                Alert.alert('Delete this photo?', 'Friends will no longer see it.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => onDelete(photo) },
                ])
              }
            />
          ) : (
            <Button title="Report or block" kind="ghost" onPress={moderate} />
          )}
        </LinearGradient>
      </View>
    </Modal>
  );
}
