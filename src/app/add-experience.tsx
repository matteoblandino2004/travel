import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, C, Chip, confirm, Field, Loading, RatingPicker, Row, Screen, Segmented, T, Wrap } from '@/components/ui';
import { country, searchCountries } from '@/lib/countries';
import { useList, useTableMutations } from '@/lib/queries';
import { ACTIVITY_CATEGORIES, CUISINES } from '@/lib/taste';
import type { Experience } from '@/lib/types';

const today = () => new Date().toISOString().slice(0, 10);

export default function AddExperienceScreen() {
  const params = useLocalSearchParams<{ country?: string; city?: string; kind?: 'activity' | 'food'; id?: string }>();
  const all = useList('experiences');
  const existing = params.id ? (all.data ?? []).find((e) => e.id === params.id) : undefined;
  if (params.id && !existing) return <Loading />;
  return (
    <ExperienceForm
      key={existing?.id ?? 'new'}
      existing={existing}
      initialCountry={params.country}
      initialCity={params.city}
      initialKind={params.kind}
    />
  );
}

function ExperienceForm({
  existing,
  initialCountry,
  initialCity,
  initialKind,
}: {
  existing?: Experience;
  initialCountry?: string;
  initialCity?: string;
  initialKind?: Experience['kind'];
}) {
  const { insert, update, remove } = useTableMutations('experiences');
  const [kind, setKind] = useState<Experience['kind']>(existing?.kind ?? initialKind ?? 'activity');
  const [code, setCode] = useState(existing?.country_code ?? initialCountry ?? '');
  const [countryQuery, setCountryQuery] = useState('');
  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<string>(existing?.category ?? '');
  const [city, setCity] = useState(existing?.city ?? initialCity ?? '');
  const [rating, setRating] = useState(existing?.rating ?? 8);
  const [price, setPrice] = useState<number | null>(existing?.price_level ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [date, setDate] = useState(existing ? (existing.date ?? '') : today());

  const categories = kind === 'activity' ? ACTIVITY_CATEGORIES : CUISINES;
  const valid = name.trim() && category && code && (!date || /^\d{4}-\d{2}-\d{2}$/.test(date));

  const save = async () => {
    const row = {
      kind,
      country_code: code,
      name: name.trim(),
      category,
      city: city.trim() || null,
      rating,
      price_level: kind === 'food' ? price : null,
      notes: notes.trim() || null,
      date: date || null,
    };
    try {
      if (existing) await update.mutateAsync({ id: existing.id, patch: row });
      else await insert.mutateAsync(row);
      router.back();
    } catch (e) {
      confirm('Could not save', (e as Error).message);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit rating' : kind === 'food' ? 'Rate a place you ate' : 'Rate something you did' }} />
      <Screen style={{ paddingTop: 16 }}>
        {!existing ? (
          <Segmented
            value={kind}
            onChange={(k) => {
              setKind(k);
              setCategory('');
            }}
            options={[
              { key: 'activity', label: '🎟️ Thing to do' },
              { key: 'food', label: '🍜 Food' },
            ]}
          />
        ) : null}

        {code ? (
          <Pressable onPress={() => !existing && setCode('')}>
            <T v="h2">
              {country(code).flag} {country(code).name}
            </T>
          </Pressable>
        ) : (
          <View style={{ gap: 8 }}>
            <Field label="Country" placeholder="Search countries" value={countryQuery} onChangeText={setCountryQuery} />
            <Wrap>
              {searchCountries(countryQuery)
                .slice(0, 8)
                .map((c) => (
                  <Chip key={c.code} label={`${c.flag} ${c.name}`} onPress={() => setCode(c.code)} />
                ))}
            </Wrap>
          </View>
        )}

        <Field label="Name" placeholder={kind === 'food' ? 'e.g. Ichiran Ramen' : 'e.g. Sunrise at Fushimi Inari'} value={name} onChangeText={setName} />
        <Field label="City (optional)" placeholder="e.g. Kyoto" value={city} onChangeText={setCity} />

        <View style={{ gap: 8 }}>
          <T v="label">{kind === 'food' ? 'Type of food' : 'Category'}</T>
          <Wrap>
            {categories.map((c) => (
              <Chip key={c.key} label={`${c.emoji} ${c.label}`} selected={category === c.key} onPress={() => setCategory(c.key)} />
            ))}
          </Wrap>
        </View>

        <View style={{ gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="label">Your rating</T>
            <Text style={{ color: C.text, fontWeight: '800', fontSize: 18 }}>{rating}/10</Text>
          </Row>
          <RatingPicker value={rating} onChange={setRating} />
        </View>

        {kind === 'food' ? (
          <View style={{ gap: 8 }}>
            <T v="label">Price</T>
            <Row>
              {[1, 2, 3, 4].map((p) => (
                <Chip key={p} label={'$'.repeat(p)} selected={price === p} onPress={() => setPrice(price === p ? null : p)} />
              ))}
            </Row>
          </View>
        ) : null}

        <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} autoCapitalize="none" keyboardType="numbers-and-punctuation" />
        <Field label="Notes" placeholder="What made it great (or not)?" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80 }} />

        <Button title={existing ? 'Save changes' : 'Save rating'} onPress={save} disabled={!valid} loading={insert.isPending || update.isPending} />
        {existing ? (
          <Button
            title="Delete"
            kind="danger"
            onPress={() =>
              confirm('Delete this rating?', undefined, async () => {
                await remove.mutateAsync(existing.id);
                router.back();
              }, 'Delete')
            }
          />
        ) : null}
      </Screen>
    </>
  );
}
