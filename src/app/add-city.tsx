import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { C, confirm, Field, T, tap } from '@/components/ui';
import { inCity } from '@/lib/cities';
import { country, normalize, searchCountries } from '@/lib/countries';
import { citiesIn, searchCities } from '@/lib/geo';
import { useMine, useTableMutations } from '@/lib/queries';

interface Option {
  key: string;
  code: string;
  name: string;
  custom?: boolean;
}

/** Pick a city you've been to. Opened from the home screen, or from a country page with `country` set. */
export default function AddCityScreen() {
  const params = useLocalSearchParams<{ country?: string }>();
  const only = params.country && /^[A-Z]{2}$/.test(params.country) ? params.country : null;
  const visits = useMine('visits');
  const { insert } = useTableMutations('visits');
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState<string | null>(null); // a city not in our list, waiting for its country
  const [countryQuery, setCountryQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const options = useMemo<Option[]>(() => {
    const q = query.trim();
    const found = q.length >= 2 ? searchCities(q, only ? 100000 : 30) : only ? citiesIn(only, 15) : [];
    const list: Option[] = (only ? found.filter((p) => p.country === only) : found)
      .slice(0, 15)
      .map((p) => ({ key: `${p.country}|${p.name}|${p.lat}`, code: p.country, name: p.name }));
    if (q.length >= 2 && !list.some((o) => normalize(o.name) === normalize(q))) {
      list.push({ key: 'custom', code: only ?? '', name: tidy(q), custom: true });
    }
    return list;
  }, [query, only]);

  const choose = async (code: string, name: string) => {
    if (busy) return;
    tap();
    setBusy(true);
    try {
      if (!(visits.data ?? []).some((v) => inCity(v, code, name))) {
        await insert.mutateAsync({ country_code: code, city: name, start_date: null, end_date: null, notes: null });
      }
      router.replace({ pathname: '/city/[code]/[name]', params: { code, name } });
    } catch (e) {
      setBusy(false);
      confirm('Couldn’t add the city', (e as Error).message);
    }
  };

  if (customName) {
    const countries = searchCountries(countryQuery);
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 16, gap: 12 }}>
        <T v="h2">Which country is {customName} in?</T>
        <Field placeholder="Search countries" value={countryQuery} onChangeText={setCountryQuery} autoCorrect={false} autoFocus />
        <FlatList
          data={countries}
          keyExtractor={(c) => c.code}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Row flag={item.flag} title={item.name} onPress={() => choose(item.code, customName)} disabled={busy} />
          )}
        />
        <Pressable onPress={() => setCustomName(null)} hitSlop={10} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: C.visited, fontWeight: '600' }}>Back to city search</Text>
        </Pressable>
      </View>
    );
  }

  const where = only ? ` in ${country(only).name}` : '';
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 16, gap: 12 }}>
      <Field
        placeholder={only ? `Search cities in ${country(only).name}` : 'Search cities (e.g. Kyoto)'}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoFocus
        clearButtonMode="while-editing"
      />
      <T v="small">
        {query.trim().length >= 2
          ? 'Tap a city to open it, then add your photos from there.'
          : only
            ? `Biggest cities${where}. Or search for any town.`
            : 'Went to a few cities in one country? Add each one to keep its photos together.'}
      </T>
      <FlatList
        data={options}
        keyExtractor={(o) => o.key}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          if (item.custom) {
            return (
              <Row
                flag="＋"
                title={`Add “${item.name}”${where}`}
                subtitle="Not in the list? Add it yourself."
                onPress={() => (only ? choose(only, item.name) : setCustomName(item.name))}
                disabled={busy}
              />
            );
          }
          const added = (visits.data ?? []).some((v) => inCity(v, item.code, item.name));
          return (
            <Row
              flag={country(item.code).flag}
              title={item.name}
              subtitle={country(item.code).name + (added ? ' · already in your cities' : '')}
              onPress={() => choose(item.code, item.name)}
              disabled={busy}
              checked={added}
            />
          );
        }}
      />
    </View>
  );
}

function Row({
  flag,
  title,
  subtitle,
  onPress,
  disabled,
  checked,
}: {
  flag: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  disabled?: boolean;
  checked?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: C.surface,
        opacity: pressed || disabled ? 0.6 : 1,
      })}>
      <Text style={{ fontSize: 26, width: 34, textAlign: 'center', color: C.visited }}>{flag}</Text>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '600' }} numberOfLines={1}>
          {title}
        </T>
        {subtitle ? (
          <T v="small" numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {checked ? <Text style={{ color: C.visited, fontWeight: '900', fontSize: 16 }}>✓</Text> : null}
    </Pressable>
  );
}

/** "kyoto " -> "Kyoto"; leaves names that already have capitals alone. */
function tidy(name: string): string {
  const t = name.trim().replace(/\s+/g, ' ');
  return t === t.toLowerCase() ? t.replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase()) : t;
}
