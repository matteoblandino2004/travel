import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { Button, C, Field, T, tap } from '@/components/ui';
import { searchCountries } from '@/lib/countries';
import { useMine, useTableMutations } from '@/lib/queries';

export default function AddVisitScreen() {
  const visits = useMine('visits');
  const { insert, remove } = useTableMutations('visits');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const visited = useMemo(() => new Set((visits.data ?? []).map((v) => v.country_code)), [visits.data]);
  const results = useMemo(() => {
    const list = searchCountries(query);
    // Visited countries first when not searching.
    return query ? list : [...list.filter((c) => visited.has(c.code)), ...list.filter((c) => !visited.has(c.code))];
  }, [query, visited]);

  const toggle = async (code: string) => {
    tap();
    setBusy(code);
    try {
      if (visited.has(code)) {
        for (const v of (visits.data ?? []).filter((x) => x.country_code === code)) await remove.mutateAsync(v.id);
      } else {
        await insert.mutateAsync({ country_code: code, city: null, start_date: null, end_date: null, notes: null });
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 16, gap: 12 }}>
      <Field placeholder="Search countries" value={query} onChangeText={setQuery} autoCorrect={false} clearButtonMode="while-editing" />
      <T v="small">{visited.size} selected · tap to toggle</T>
      <FlatList
        data={results}
        keyExtractor={(c) => c.code}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const on = visited.has(item.code);
          return (
            <Pressable
              onPress={() => toggle(item.code)}
              disabled={busy === item.code}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: C.surface }}>
              <Text style={{ fontSize: 26 }}>{item.flag}</Text>
              <T style={{ flex: 1, fontWeight: on ? '700' : '400' }}>{item.name}</T>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  borderWidth: 2,
                  borderColor: on ? C.visited : C.border,
                  backgroundColor: on ? C.visited : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {on ? <Text style={{ color: '#1A0E05', fontWeight: '900' }}>✓</Text> : null}
              </View>
            </Pressable>
          );
        }}
      />
      <Button title="Done" onPress={() => router.back()} />
    </View>
  );
}
