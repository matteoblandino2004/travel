import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Avatar, Button, C, Card, confirm, Field, Row, Screen, T } from '@/components/ui';
import { useFriends, useInvalidate, useList, useMe } from '@/lib/queries';
import { useRepo, useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://example.com/privacy';
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://example.com/terms';

export default function MeScreen() {
  const repo = useRepo();
  const { email } = useSession();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const me = useMe();
  const { friends, incoming, outgoing } = useFriends();
  const visits = useList('visits');
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [friendQuery, setFriendQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const countriesOf = (userId: string) => new Set((visits.data ?? []).filter((v) => v.user_id === userId).map((v) => v.country_code)).size;
  const profile = me.data;

  const saveProfile = async () => {
    try {
      await repo.updateProfile({ display_name: displayName.trim(), username: username.trim().toLowerCase() });
      invalidate('profiles');
      setEditing(false);
    } catch (e) {
      confirm('Could not save', (e as Error).message);
    }
  };

  const addFriend = async () => {
    setBusy(true);
    try {
      const p = await repo.findProfile(friendQuery);
      if (!p) {
        confirm('No one found', `There’s no traveler with the username “${friendQuery}”.`);
        return;
      }
      await repo.requestFriend(p.id);
      setFriendQuery('');
      invalidate('friends');
      confirm('Request sent', `When ${p.display_name || p.username} accepts, you’ll see each other’s trips and photos.`);
    } catch (e) {
      confirm('Could not add friend', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: () => Promise<void>) => {
    await fn();
    await qc.invalidateQueries();
  };

  return (
    <Screen>
      <View style={{ paddingTop: 8 }}>
        <T v="label">Profile</T>
        <T v="hero">Me</T>
      </View>

      <Card style={{ gap: 12 }}>
        {editing ? (
          <>
            <Field label="Name" value={displayName} onChangeText={setDisplayName} />
            <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
            <Row>
              <Button title="Save" onPress={saveProfile} style={{ flex: 1 }} />
              <Button title="Cancel" kind="ghost" onPress={() => setEditing(false)} style={{ flex: 1 }} />
            </Row>
          </>
        ) : (
          <Row gap={14}>
            <Avatar name={profile?.display_name || profile?.username || '?'} size={58} color={C.visited} />
            <View style={{ flex: 1 }}>
              <T v="h2">{profile?.display_name || profile?.username}</T>
              <T v="dim">@{profile?.username}</T>
              {email ? <T v="small">{email}</T> : null}
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => {
                setDisplayName(profile?.display_name ?? '');
                setUsername(profile?.username ?? '');
                setEditing(true);
              }}>
              <Text style={{ color: C.visited, fontWeight: '600' }}>Edit</Text>
            </Pressable>
          </Row>
        )}
      </Card>

      {repo.mode === 'local' ? (
        <Card style={{ borderColor: C.flight }}>
          <T style={{ fontWeight: '700' }}>Demo mode</T>
          <T v="small">
            Your data is saved on this device only, and Ana and Leo are sample friends. Add your Supabase keys to turn on accounts, real
            friends and photo sharing.
          </T>
        </Card>
      ) : null}

      <T v="h2" style={{ marginTop: 6 }}>
        Friends
      </T>
      <Card style={{ gap: 10 }}>
        <Field
          placeholder="Add a friend by username"
          value={friendQuery}
          onChangeText={setFriendQuery}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={addFriend}
        />
        <Button title="Send friend request" kind="secondary" onPress={addFriend} disabled={friendQuery.trim().length < 3} loading={busy} />
        <T v="small">Your username is @{profile?.username}. Share it so friends can add you.</T>
      </Card>

      {incoming.map((r) => (
        <Card key={r.friendship.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={r.profile?.display_name ?? '?'} />
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700' }}>{r.profile?.display_name || r.profile?.username}</T>
            <T v="small">wants to be friends</T>
          </View>
          <Button title="Accept" onPress={() => act(() => repo.acceptFriend(r.friendship.id))} style={{ height: 38 }} />
          <Pressable onPress={() => act(() => repo.removeFriendship(r.friendship.id))} hitSlop={10}>
            <Text style={{ color: C.faint, fontSize: 18 }}>✕</Text>
          </Pressable>
        </Card>
      ))}

      {friends.map((r) => (
        <Card key={r.friendship.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={r.profile?.display_name || r.profile?.username || '?'} />
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700' }}>{r.profile?.display_name || r.profile?.username}</T>
            <T v="small">
              @{r.profile?.username} · {countriesOf(r.otherId)} countries
            </T>
          </View>
          <Pressable
            hitSlop={10}
            onPress={() =>
              confirm(
                `Remove ${r.profile?.display_name ?? 'friend'}?`,
                'You’ll stop seeing each other’s trips and photos.',
                () => act(() => repo.removeFriendship(r.friendship.id)),
                'Remove',
              )
            }>
            <Text style={{ color: C.faint, fontSize: 20 }}>⋯</Text>
          </Pressable>
        </Card>
      ))}

      {outgoing.length ? <T v="small">Waiting on: {outgoing.map((r) => '@' + (r.profile?.username ?? '…')).join(', ')}</T> : null}
      {!friends.length && !incoming.length ? <T v="small">No friends yet. Add someone by their username above.</T> : null}

      <T v="h2" style={{ marginTop: 6 }}>
        More
      </T>
      <Card onPress={() => router.push('/recap')} style={{ paddingVertical: 14 }}>
        <T>🎞️ Year in review</T>
      </Card>
      <Card onPress={() => router.push('/quiz')} style={{ paddingVertical: 14 }}>
        <T>🧭 Retake the taste quiz</T>
      </Card>
      <Card onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} style={{ paddingVertical: 14 }}>
        <T>🔒 Privacy policy</T>
      </Card>
      <Card onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)} style={{ paddingVertical: 14 }}>
        <T>📄 Terms of use</T>
      </Card>

      {supabase ? <Button title="Sign out" kind="secondary" onPress={() => act(async () => void (await supabase!.auth.signOut()))} /> : null}
      <Button
        title={repo.mode === 'local' ? 'Reset demo data' : 'Delete my account'}
        kind="danger"
        onPress={() =>
          confirm(
            repo.mode === 'local' ? 'Reset all demo data?' : 'Delete your account?',
            'This permanently deletes your trips, photos, ratings and friends. It can’t be undone.',
            () =>
              act(async () => {
                try {
                  await repo.deleteAccount();
                } catch (e) {
                  confirm('Could not delete account', (e as Error).message);
                }
              }),
            'Delete',
          )
        }
      />
      <T v="small" style={{ textAlign: 'center', marginTop: 8 }}>
        Map data: Natural Earth. Cities: GeoNames (CC BY 4.0). Airports: OurAirports.
      </T>
    </Screen>
  );
}
