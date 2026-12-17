import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { country } from '@/lib/countries';
import { searchAirports, searchCities, type Place } from '@/lib/geo';

import { C, Field, T } from './ui';

/** Search box for an airport (flights) or a city (trains). */
export function PlacePicker({
  label,
  mode,
  value,
  onChange,
}: {
  label: string;
  mode: 'flight' | 'train';
  value: Place | null;
  onChange: (p: Place | null) => void;
}) {
  const [query, setQuery] = useState('');
  if (value) {
    return (
      <View style={{ gap: 6 }}>
        <T v="label">{label}</T>
        <Pressable
          onPress={() => onChange(null)}
          style={{ backgroundColor: C.surface2, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.visited, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 22 }}>{country(value.country).flag}</Text>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700' }}>{value.name}</T>
            <T v="small">{country(value.country).name} · tap to change</T>
          </View>
        </Pressable>
      </View>
    );
  }
  const results = mode === 'flight' ? searchAirports(query, 6) : searchCities(query, 6);
  return (
    <View style={{ gap: 6 }}>
      <Field
        label={label}
        placeholder={mode === 'flight' ? 'Airport code or city (e.g. JFK)' : 'City or station town'}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize={mode === 'flight' ? 'characters' : 'words'}
      />
      {results.map((p) => (
        <Pressable
          key={`${p.code ?? ''}${p.name}${p.lat}`}
          onPress={() => {
            onChange(p);
            setQuery('');
          }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 18 }}>{country(p.country).flag}</Text>
          <T style={{ flex: 1 }} numberOfLines={1}>
            {p.name}
            <Text style={{ color: C.dim }}> · {country(p.country).name}</Text>
          </T>
        </Pressable>
      ))}
    </View>
  );
}
