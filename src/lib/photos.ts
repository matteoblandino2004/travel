import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import type { Repo } from './repo';
import type { NewRow } from './types';

/** "2024:05:01 12:34:56" (EXIF) -> ISO string */
function exifDate(exif: Record<string, unknown> | null | undefined): string | null {
  const raw = (exif?.DateTimeOriginal ?? exif?.DateTime) as string | undefined;
  const m = raw && /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(raw);
  return m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00`).toISOString() : null;
}

/** Lets the user pick photos, shrinks them, uploads them and returns rows ready to insert. */
export async function pickAndUploadPhotos(repo: Repo, countryCode: string, city: string | null = null): Promise<NewRow<'photos'>[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 20,
    quality: 1,
    exif: true,
  });
  if (result.canceled) return [];

  const rows: NewRow<'photos'>[] = [];
  for (const asset of result.assets) {
    let uri = asset.uri;
    let width = asset.width;
    let height = asset.height;
    if (Platform.OS !== 'web') {
      // Keep uploads small: longest side 2048px, JPEG 80%.
      const ctx = ImageManipulator.manipulate(asset.uri);
      if (Math.max(width, height) > 2048) {
        ctx.resize(width >= height ? { width: 2048 } : { height: 2048 });
      }
      const image = await ctx.renderAsync();
      const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
      uri = saved.uri;
      width = saved.width;
      height = saved.height;
    }
    const mime = Platform.OS === 'web' ? (asset.mimeType ?? 'image/jpeg') : 'image/jpeg';
    const storage_path = await repo.uploadPhoto(uri, mime);
    rows.push({
      country_code: countryCode,
      city,
      storage_path,
      caption: null,
      taken_at: exifDate(asset.exif) ?? null,
      width,
      height,
    });
  }
  return rows;
}
