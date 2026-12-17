import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, C, Chip, confirm, Field, Screen, T, Wrap } from '@/components/ui';
import { country, searchCountries } from '@/lib/countries';
import { searchCities } from '@/lib/geo';
import { useTableMutations } from '@/lib/queries';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function AddPlanScreen() {
  const params = useLocalSearchParams<{ country?: string; city?: string }>();
  const { insert } = useTableMutations('plans');
  const [code, setCode] = useState(params.country ?? '');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(params.city ?? '');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [notes, setNotes] = useState('');

  const citySuggestions = code && city.length >= 2 ? searchCities(city, 20).filter((c) => c.country === code && c.name !== city).slice(0, 4) : [];
  const datesOk = (!start || DATE.test(start)) && (!end || DATE.test(end)) && (!start || !end || start <= end);

  const save = async () => {
    try {
      const plan = await insert.mutateAsync({
        country_code: code,
        city: city.trim() || null,
        start_date: start || null,
        end_date: end || null,
        notes: notes.trim() || null,
      });
      router.replace(`/plan/${plan.id}`);
    } catch (e) {
      confirm('Could not save', (e as Error).message);
    }
  };

  return (
    <Screen style={{ paddingTop: 16 }}>
      {code ? (
        <Pressable onPress={() => setCode('')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontSize: 44 }}>{country(code).flag}</Text>
          <View>
            <T v="title">{country(code).name}</T>
            <T v="small">Tap to change</T>
          </View>
        </Pressable>
      ) : (
        <View style={{ gap: 8 }}>
          <Field label="Where are you going?" placeholder="Search countries" value={query} onChangeText={setQuery} autoFocus />
          <Wrap>
            {searchCountries(query)
              .slice(0, 12)
              .map((c) => (
                <Chip key={c.code} label={`${c.flag} ${c.name}`} onPress={() => setCode(c.code)} />
              ))}
          </Wrap>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Field label="City (optional)" placeholder="e.g. Kyoto" value={city} onChangeText={setCity} />
        {citySuggestions.length ? (
          <Wrap>
            {citySuggestions.map((c) => (
              <Chip key={`${c.name}${c.lat}`} label={c.name} onPress={() => setCity(c.name)} />
            ))}
          </Wrap>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="From" placeholder="YYYY-MM-DD" value={start} onChangeText={setStart} keyboardType="numbers-and-punctuation" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="To" placeholder="YYYY-MM-DD" value={end} onChangeText={setEnd} keyboardType="numbers-and-punctuation" />
        </View>
      </View>
      {!datesOk ? <T v="small" style={{ color: C.danger }}>Dates should look like 2027-05-14, and the trip should end after it starts.</T> : null}

      <Field label="Notes" placeholder="Anything to remember" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 70 }} />
      <Button title="Create trip" onPress={save} disabled={!code || !datesOk} loading={insert.isPending} />
    </Screen>
  );
}
