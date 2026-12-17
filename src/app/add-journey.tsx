import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PlacePicker } from '@/components/PlacePicker';
import { Button, C, Chip, confirm, Field, Row, Screen, Segmented, T } from '@/components/ui';
import { airportByCode, distanceKm, estimateDurationMin, formatDuration, formatKm, minutesBetween, type Place } from '@/lib/geo';
import { useMine, useTableMutations } from '@/lib/queries';
import { useRepo } from '@/lib/session';

const iso = (d: Date) => d.toISOString().slice(0, 10);

export default function AddJourneyScreen() {
  const repo = useRepo();
  const visits = useMine('visits');
  const journeys = useTableMutations('journeys');
  const visitMut = useTableMutations('visits');

  const [mode, setMode] = useState<'flight' | 'train'>('flight');
  const [number, setNumber] = useState('');
  const [carrier, setCarrier] = useState('');
  const [date, setDate] = useState(iso(new Date()));
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [dep, setDep] = useState('');
  const [arr, setArr] = useState('');
  const [seat, setSeat] = useState('');
  const [looking, setLooking] = useState(false);
  const [saving, setSaving] = useState(false);

  const km = from && to ? distanceKm(from.lat, from.lon, to.lat, to.lon) : 0;
  const duration = (dep && arr && minutesBetween(dep, arr)) || (km ? estimateDurationMin(mode, km) : 0);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);

  const lookup = async () => {
    setLooking(true);
    try {
      const info = await repo.lookupFlight(number.replace(/\s+/g, '').toUpperCase(), date);
      if (!info) {
        confirm('Flight not found', 'Pick the airports below instead. (Automatic lookup needs the flight-lookup function to be set up.)');
        return;
      }
      setFrom(airportByCode(info.from_code));
      setTo(airportByCode(info.to_code));
      if (info.carrier) setCarrier(info.carrier);
      if (info.dep_time) setDep(info.dep_time);
      if (info.arr_time) setArr(info.arr_time);
    } finally {
      setLooking(false);
    }
  };

  const save = async () => {
    if (!from || !to) return;
    setSaving(true);
    try {
      await journeys.insert.mutateAsync({
        mode,
        number: number.trim().toUpperCase() || null,
        carrier: carrier.trim() || null,
        date,
        dep_time: dep || null,
        arr_time: arr || null,
        from_code: from.code,
        from_name: from.name,
        from_country: from.country,
        from_lat: from.lat,
        from_lon: from.lon,
        to_code: to.code,
        to_name: to.name,
        to_country: to.country,
        to_lat: to.lat,
        to_lon: to.lon,
        distance_km: Math.round(km),
        duration_min: duration || null,
        seat: seat.trim() || null,
        notes: null,
      });
      // A past trip means you've been there: light those countries up on the globe.
      if (date <= iso(new Date())) {
        const have = new Set((visits.data ?? []).map((v) => v.country_code));
        for (const cc of new Set([from.country, to.country])) {
          if (!have.has(cc)) {
            await visitMut.insert.mutateAsync({ country_code: cc, city: cc === to.country ? to.city : from.city, start_date: date, end_date: null, notes: null });
          }
        }
      }
      router.back();
    } catch (e) {
      confirm('Could not save', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen style={{ paddingTop: 16 }}>
      <Segmented
        value={mode}
        onChange={(m) => {
          setMode(m);
          setFrom(null);
          setTo(null);
        }}
        options={[
          { key: 'flight', label: '✈️ Flight' },
          { key: 'train', label: '🚆 Train' },
        ]}
      />

      <Row gap={10} style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Field
            label={mode === 'flight' ? 'Flight number' : 'Train number'}
            placeholder={mode === 'flight' ? 'e.g. AZ 609' : 'e.g. AVE 03073'}
            value={number}
            onChangeText={setNumber}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>
        {mode === 'flight' ? (
          <Button title="Look up" kind="secondary" onPress={lookup} loading={looking} disabled={number.trim().length < 3 || !validDate} />
        ) : null}
      </Row>

      <View style={{ gap: 6 }}>
        <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} autoCapitalize="none" keyboardType="numbers-and-punctuation" />
        <Row gap={6}>
          <Chip label="Today" onPress={() => setDate(iso(new Date()))} />
          <Chip label="Yesterday" onPress={() => setDate(iso(new Date(Date.now() - 86400000)))} />
        </Row>
      </View>

      <PlacePicker label="From" mode={mode} value={from} onChange={setFrom} />
      <PlacePicker label="To" mode={mode} value={to} onChange={setTo} />

      <Field label={mode === 'flight' ? 'Airline' : 'Operator'} placeholder={mode === 'flight' ? 'e.g. ITA Airways' : 'e.g. Renfe'} value={carrier} onChangeText={setCarrier} />
      <Row gap={10}>
        <View style={{ flex: 1 }}>
          <Field label="Departs" placeholder="HH:MM" value={dep} onChangeText={setDep} keyboardType="numbers-and-punctuation" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Arrives" placeholder="HH:MM" value={arr} onChangeText={setArr} keyboardType="numbers-and-punctuation" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Seat" placeholder="12A" value={seat} onChangeText={setSeat} autoCapitalize="characters" />
        </View>
      </Row>

      {from && to ? (
        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.border }}>
          <T v="dim">
            {formatKm(km)} · {formatDuration(duration)}
            {dep && arr ? '' : ' (estimated)'}
          </T>
        </View>
      ) : null}

      <Button title={`Save ${mode}`} onPress={save} disabled={!from || !to || !validDate} loading={saving} />
    </Screen>
  );
}
