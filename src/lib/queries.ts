import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { Filter } from './repo';
import { useRepo } from './session';
import type { NewRow, Profile, TableName, Tables } from './types';

export function useList<T extends TableName>(table: T, filter?: Filter<T>) {
  const repo = useRepo();
  return useQuery({
    queryKey: ['list', repo.userId, table, filter ?? {}],
    queryFn: () => repo.list(table, filter),
  });
}

/** Only the signed-in user's rows (friends' rows are filtered out). */
export function useMine<T extends TableName>(table: T, filter?: Filter<T>) {
  const repo = useRepo();
  return useList(table, { ...(filter ?? {}), user_id: repo.userId } as Filter<T>);
}

export function useInvalidate() {
  const qc = useQueryClient();
  const repo = useRepo();
  return (what: TableName | 'profiles' | 'friends') =>
    qc.invalidateQueries({ queryKey: what === 'profiles' || what === 'friends' ? [what] : ['list', repo.userId, what] });
}

export function useTableMutations<T extends TableName>(table: T) {
  const repo = useRepo();
  const invalidate = useInvalidate();
  const insert = useMutation({
    mutationFn: (row: NewRow<T>) => repo.insert(table, row),
    onSuccess: () => invalidate(table),
  });
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<NewRow<T>> }) => repo.update(table, id, patch),
    onSuccess: () => invalidate(table),
  });
  const remove = useMutation({
    mutationFn: (id: string) => repo.remove(table, id),
    onSuccess: () => invalidate(table),
  });
  return { insert, update, remove };
}

export function useProfiles(ids: string[]) {
  const repo = useRepo();
  const key = [...new Set(ids)].sort();
  const q = useQuery({
    queryKey: ['profiles', key],
    queryFn: () => repo.profiles(key),
    enabled: key.length > 0,
  });
  return useMemo(() => new Map<string, Profile>((q.data ?? []).map((p) => [p.id, p])), [q.data]);
}

export function useMe() {
  const repo = useRepo();
  return useQuery({
    queryKey: ['profiles', 'me', repo.userId],
    queryFn: async () => (await repo.profiles([repo.userId]))[0] ?? null,
  });
}

export function useFriends() {
  const repo = useRepo();
  const fq = useQuery({ queryKey: ['friends', repo.userId], queryFn: () => repo.friendships() });
  const otherIds = (fq.data ?? []).map((f) => (f.requester_id === repo.userId ? f.addressee_id : f.requester_id));
  const profiles = useProfiles(otherIds);
  return useMemo(() => {
    const rows = (fq.data ?? []).map((f) => {
      const otherId = f.requester_id === repo.userId ? f.addressee_id : f.requester_id;
      return { friendship: f, otherId, profile: profiles.get(otherId) ?? null, incoming: f.addressee_id === repo.userId };
    });
    return {
      loading: fq.isLoading,
      friends: rows.filter((r) => r.friendship.status === 'accepted'),
      incoming: rows.filter((r) => r.friendship.status === 'pending' && r.incoming),
      outgoing: rows.filter((r) => r.friendship.status === 'pending' && !r.incoming),
      refetch: fq.refetch,
    };
  }, [fq.data, fq.isLoading, fq.refetch, profiles, repo.userId]);
}

export function usePhotoUrls(paths: string[]) {
  const repo = useRepo();
  const key = [...new Set(paths)].sort();
  const q = useQuery({
    queryKey: ['urls', key],
    queryFn: () => repo.photoUrls(key),
    enabled: key.length > 0,
    staleTime: 1000 * 60 * 60 * 5,
  });
  return q.data ?? {};
}

export type Row<T extends TableName> = Tables[T];
