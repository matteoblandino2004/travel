import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';

import { Globe } from '@/components/Globe';
import { Button, C, Card, confirm, Loading, Row, Screen, Stat, T } from '@/components/ui';
import { country } from '@/lib/countries';
import { formatDuration, formatKm } from '@/lib/geo';
import { useMine, useTableMutations } from '@/lib/queries';

export default function JourneyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const journeys = useMine('journeys');
  const { remove } = useTableMutations('journeys');
  const j = (journeys.data ?? []).find((x) => x.id === id);
  if (!j) return <Loading />;

  const color = j.mode === 'flight' ? C.flight : C.train;
  return (
    <>
      <Stack.Screen options={{ title: j.number ?? (j.mode === 'flight' ? 'Flight' : 'Train') }} />
      <Screen>
        <View style={{ alignItems: 'center' }}>
          <Globe
            size={Math.min(width - 36, 380)}
            visited={new Set([j.from_country, j.to_country])}
            arcs={[{ id: j.id, mode: j.mode, from: [j.from_lon, j.from_lat], to: [j.to_lon, j.to_lat] }]}
            focus={j.to_country}
            autoRotate={false}
          />
        </View>
        <Card style={{ gap: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Endpoint code={j.from_code} name={j.from_name} cc={j.from_country} time={j.dep_time} />
            <Text style={{ color, fontSize: 28 }}>{j.mode === 'flight' ? '✈︎' : '🚆'}</Text>
            <Endpoint code={j.to_code} name={j.to_name} cc={j.to_country} time={j.arr_time} right />
          </Row>
          <Row>
            <Stat value={formatKm(j.distance_km)} label="distance" />
            <Stat value={j.duration_min ? formatDuration(j.duration_min) : '—'} label="duration" />
            <Stat value={j.seat ?? '—'} label="seat" />
          </Row>
          <T v="small">
            {new Date(j.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            {j.carrier ? ` · ${j.carrier}` : ''}
          </T>
        </Card>
        <Button
          title="Delete journey"
          kind="danger"
          onPress={() =>
            confirm('Delete this journey?', undefined, async () => {
              await remove.mutateAsync(j.id);
              router.back();
            }, 'Delete')
          }
        />
      </Screen>
    </>
  );
}

function Endpoint({ code, name, cc, time, right }: { code: string | null; name: string; cc: string; time: string | null; right?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <Text style={{ color: C.text, fontSize: 34, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>
        {code ?? name}
      </Text>
      <T v="small" numberOfLines={2} style={{ textAlign: right ? 'right' : 'left' }}>
        {country(cc).flag} {code ? name.replace(/ \([A-Z]{3}\)$/, '') : country(cc).name}
      </T>
      {time ? <T style={{ fontWeight: '700', marginTop: 4 }}>{time}</T> : null}
    </View>
  );
}
