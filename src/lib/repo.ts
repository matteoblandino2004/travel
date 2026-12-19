import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { DEMO_ME, demoSeed } from './demo';
import { fallbackRecommendations } from './fallback-recs';
import type {
  Friendship,
  NewRow,
  Profile,
  Recommendation,
  TableName,
  Tables,
  TasteProfile,
} from './types';

export interface RecommendInput {
  country_code: string;
  country_name: string;
  city: string | null;
  taste: TasteProfile | null;
  liked: string[]; // things the user rated highly, as hints
  exclude: string[]; // already planned or done
}

export interface FlightInfo {
  number: string;
  carrier: string | null;
  from_code: string;
  to_code: string;
  dep_time: string | null;
  arr_time: string | null;
}

export type Filter<T extends TableName> = Partial<Tables[T]>;

export interface Repo {
  mode: 'local' | 'cloud';
  userId: string;
  list<T extends TableName>(table: T, filter?: Filter<T>): Promise<Tables[T][]>;
  insert<T extends TableName>(table: T, row: NewRow<T>): Promise<Tables[T]>;
  update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>): Promise<Tables[T]>;
  remove(table: TableName, id: string): Promise<void>;

  profiles(ids: string[]): Promise<Profile[]>;
  updateProfile(patch: Partial<Pick<Profile, 'display_name' | 'username' | 'taste'>>): Promise<Profile>;
  friendships(): Promise<Friendship[]>;
  findProfile(username: string): Promise<Profile | null>;
  requestFriend(userId: string): Promise<void>;
  acceptFriend(friendshipId: string): Promise<void>;
  removeFriendship(friendshipId: string): Promise<void>;
  block(userId: string): Promise<void>;
  report(input: { target_user_id: string; photo_id?: string; reason: string }): Promise<void>;

  uploadPhoto(localUri: string, mime: string): Promise<string>;
  photoUrls(paths: string[]): Promise<Record<string, string>>;
  deletePhotoFile(path: string): Promise<void>;

  recommend(input: RecommendInput): Promise<Recommendation[]>;
  lookupFlight(number: string, date: string): Promise<FlightInfo | null>;
  deleteAccount(): Promise<void>;
}

function matches(row: object, filter?: object): boolean {
  if (!filter) return true;
  return Object.entries(filter).every(([k, v]) => (row as Record<string, unknown>)[k] === v);
}

const byNewest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

function uid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ---------------------------------------------------------------------------
// Local demo mode: everything lives on the device. Used when Supabase isn't configured.
// ---------------------------------------------------------------------------
export interface LocalDB {
  profiles: Profile[];
  friendships: Friendship[];
  blocks: { blocker_id: string; blocked_id: string }[];
  visits: Tables['visits'][];
  experiences: Tables['experiences'][];
  photos: Tables['photos'][];
  journeys: Tables['journeys'][];
  plans: Tables['plans'][];
  plan_items: Tables['plan_items'][];
}

// v2: photos carry a city. Older saved demo data is replaced by the new sample data.
const LOCAL_KEY = 'wayfarer:local-db:v2';
const OLD_LOCAL_KEYS = ['wayfarer:local-db:v1'];

export class LocalRepo implements Repo {
  mode = 'local' as const;
  userId = DEMO_ME;
  private db: LocalDB | null = null;

  private async load(): Promise<LocalDB> {
    if (this.db) return this.db;
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    this.db = raw ? (JSON.parse(raw) as LocalDB) : demoSeed();
    if (!raw) {
      await this.save();
      await AsyncStorage.multiRemove(OLD_LOCAL_KEYS);
    }
    return this.db;
  }

  private async save() {
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(this.db));
  }

  private visibleTo(db: LocalDB, owner: string): boolean {
    if (owner === this.userId) return true;
    const blocked = db.blocks.some(
      (b) => (b.blocker_id === this.userId && b.blocked_id === owner) || (b.blocker_id === owner && b.blocked_id === this.userId),
    );
    const friends = db.friendships.some(
      (f) =>
        f.status === 'accepted' &&
        ((f.requester_id === this.userId && f.addressee_id === owner) || (f.addressee_id === this.userId && f.requester_id === owner)),
    );
    return friends && !blocked;
  }

  async list<T extends TableName>(table: T, filter?: Filter<T>): Promise<Tables[T][]> {
    const db = await this.load();
    const rows = db[table] as Tables[T][];
    return rows.filter((r) => this.visibleTo(db, r.user_id) && matches(r, filter)).sort(byNewest);
  }

  async insert<T extends TableName>(table: T, row: NewRow<T>): Promise<Tables[T]> {
    const db = await this.load();
    const full = { ...row, id: uid(), user_id: this.userId, created_at: new Date().toISOString() } as Tables[T];
    (db[table] as Tables[T][]).push(full);
    await this.save();
    return full;
  }

  async update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>): Promise<Tables[T]> {
    const db = await this.load();
    const rows = db[table] as Tables[T][];
    const i = rows.findIndex((r) => r.id === id && r.user_id === this.userId);
    if (i < 0) throw new Error('Not found');
    rows[i] = { ...rows[i], ...patch };
    await this.save();
    return rows[i];
  }

  async remove(table: TableName, id: string): Promise<void> {
    const db = await this.load();
    const rows = db[table] as { id: string; user_id: string }[];
    (db as unknown as Record<string, unknown[]>)[table] = rows.filter((r) => !(r.id === id && r.user_id === this.userId));
    if (table === 'plans') db.plan_items = db.plan_items.filter((i) => i.plan_id !== id);
    await this.save();
  }

  async profiles(ids: string[]) {
    const db = await this.load();
    return db.profiles.filter((p) => ids.includes(p.id));
  }

  async updateProfile(patch: Partial<Pick<Profile, 'display_name' | 'username' | 'taste'>>) {
    const db = await this.load();
    const me = db.profiles.find((p) => p.id === this.userId)!;
    Object.assign(me, patch);
    await this.save();
    return me;
  }

  async friendships() {
    const db = await this.load();
    return db.friendships.filter((f) => f.requester_id === this.userId || f.addressee_id === this.userId);
  }

  async findProfile(username: string) {
    const db = await this.load();
    return db.profiles.find((p) => p.username === username.toLowerCase().replace(/^@/, '')) ?? null;
  }

  async requestFriend(): Promise<void> {
    throw new Error('Adding friends needs an account. Connect Supabase to turn on sign-in.');
  }

  async acceptFriend(friendshipId: string) {
    const db = await this.load();
    const f = db.friendships.find((x) => x.id === friendshipId);
    if (f) f.status = 'accepted';
    await this.save();
  }

  async removeFriendship(friendshipId: string) {
    const db = await this.load();
    db.friendships = db.friendships.filter((f) => f.id !== friendshipId);
    await this.save();
  }

  async block(userId: string) {
    const db = await this.load();
    db.blocks.push({ blocker_id: this.userId, blocked_id: userId });
    db.friendships = db.friendships.filter((f) => !(f.requester_id === userId || f.addressee_id === userId));
    await this.save();
  }

  async report() {
    // Nothing to send in local mode.
  }

  async uploadPhoto(localUri: string): Promise<string> {
    if (Platform.OS === 'web') return localUri;
    const dir = new Directory(Paths.document, 'photos');
    if (!dir.exists) dir.create({ intermediates: true });
    const src = new File(localUri);
    const dest = new File(dir, `${Date.now()}-${src.name}`);
    src.copy(dest);
    return dest.uri;
  }

  async photoUrls(paths: string[]) {
    return Object.fromEntries(paths.map((p) => [p, p]));
  }

  async deletePhotoFile(path: string) {
    if (Platform.OS !== 'web' && path.startsWith('file:')) {
      const f = new File(path);
      if (f.exists) f.delete();
    }
  }

  async recommend(input: RecommendInput) {
    return fallbackRecommendations(input.country_code);
  }

  async lookupFlight(): Promise<FlightInfo | null> {
    return null;
  }

  async deleteAccount() {
    await AsyncStorage.removeItem(LOCAL_KEY);
    this.db = null;
  }
}

// ---------------------------------------------------------------------------
// Cloud mode: Supabase. Row level security decides what each user can read,
// so listing a table returns your rows plus your friends' rows.
// ---------------------------------------------------------------------------
export class SupabaseRepo implements Repo {
  mode = 'cloud' as const;
  constructor(
    private sb: SupabaseClient,
    public userId: string,
  ) {}

  async list<T extends TableName>(table: T, filter?: Filter<T>): Promise<Tables[T][]> {
    let q = this.sb.from(table).select('*');
    for (const [k, v] of Object.entries(filter ?? {})) q = q.eq(k, v as string);
    const { data, error } = await q.order('created_at', { ascending: false }).limit(2000);
    if (error) throw error;
    return data as Tables[T][];
  }

  async insert<T extends TableName>(table: T, row: NewRow<T>): Promise<Tables[T]> {
    const { data, error } = await this.sb.from(table as string).insert(row as object).select().single();
    if (error) throw error;
    return data as Tables[T];
  }

  async update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>): Promise<Tables[T]> {
    const { data, error } = await this.sb.from(table as string).update(patch as object).eq('id', id).select().single();
    if (error) throw error;
    return data as Tables[T];
  }

  async remove(table: TableName, id: string) {
    const { error } = await this.sb.from(table).delete().eq('id', id);
    if (error) throw error;
  }

  async profiles(ids: string[]) {
    if (!ids.length) return [];
    const { data, error } = await this.sb.from('profiles').select('*').in('id', ids);
    if (error) throw error;
    return data as Profile[];
  }

  async updateProfile(patch: Partial<Pick<Profile, 'display_name' | 'username' | 'taste'>>) {
    const { data, error } = await this.sb.from('profiles').update(patch).eq('id', this.userId).select().single();
    if (error) {
      if (error.code === '23505') throw new Error('That username is taken.');
      if (error.code === '23514') throw new Error('Usernames are 3–24 characters: letters, numbers, _ and .');
      throw error;
    }
    return data as Profile;
  }

  async friendships() {
    const { data, error } = await this.sb.from('friendships').select('*');
    if (error) throw error;
    return data as Friendship[];
  }

  async findProfile(username: string) {
    const { data, error } = await this.sb
      .from('profiles')
      .select('*')
      .eq('username', username.toLowerCase().replace(/^@/, '').trim())
      .maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  }

  async requestFriend(userId: string) {
    if (userId === this.userId) throw new Error("That's you!");
    const { error } = await this.sb.from('friendships').insert({ addressee_id: userId });
    if (error) {
      if (error.code === '23505') throw new Error('You already have a request with this person.');
      throw error;
    }
  }

  async acceptFriend(friendshipId: string) {
    const { error } = await this.sb.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
    if (error) throw error;
  }

  async removeFriendship(friendshipId: string) {
    const { error } = await this.sb.from('friendships').delete().eq('id', friendshipId);
    if (error) throw error;
  }

  async block(userId: string) {
    const { error } = await this.sb.from('blocks').insert({ blocked_id: userId });
    if (error && error.code !== '23505') throw error;
    await this.sb
      .from('friendships')
      .delete()
      .or(`and(requester_id.eq.${this.userId},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${this.userId})`);
  }

  async report(input: { target_user_id: string; photo_id?: string; reason: string }) {
    const { error } = await this.sb.from('reports').insert(input);
    if (error) throw error;
  }

  async uploadPhoto(localUri: string, mime: string) {
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    const path = `${this.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const body = Platform.OS === 'web' ? await (await fetch(localUri)).blob() : await new File(localUri).arrayBuffer();
    const { error } = await this.sb.storage.from('photos').upload(path, body, { contentType: mime, upsert: false });
    if (error) throw error;
    return path;
  }

  async photoUrls(paths: string[]) {
    if (!paths.length) return {};
    const { data, error } = await this.sb.storage.from('photos').createSignedUrls(paths, 60 * 60 * 6);
    if (error) throw error;
    const out: Record<string, string> = {};
    for (const item of data) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
    return out;
  }

  async deletePhotoFile(path: string) {
    await this.sb.storage.from('photos').remove([path]);
  }

  async recommend(input: RecommendInput) {
    const { data, error } = await this.sb.functions.invoke('recommend', { body: input });
    if (error) {
      console.warn('recommend failed, using offline picks', error);
      return fallbackRecommendations(input.country_code);
    }
    return (data as { recommendations: Recommendation[] }).recommendations;
  }

  async lookupFlight(number: string, date: string) {
    const { data, error } = await this.sb.functions.invoke('flight-lookup', { body: { number, date } });
    if (error) return null;
    return (data as { flight: FlightInfo | null }).flight;
  }

  async deleteAccount() {
    const { error } = await this.sb.functions.invoke('delete-account', { body: {} });
    if (error) throw error;
    await this.sb.auth.signOut();
  }
}
