import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { Recommendations } from '@/components/Recommendations';
import { Button, Row, Screen, T } from '@/components/ui';
import { country } from '@/lib/countries';

export default function RecsScreen() {
  const { country: code, city } = useLocalSearchParams<{ country: string; city?: string }>();
  const c = country(code);
  return (
    <>
      <Stack.Screen options={{ title: city || c.name }} />
      <Screen>
        <Row gap={12}>
          <Text style={{ fontSize: 44 }}>{c.flag}</Text>
          <View style={{ flex: 1 }}>
            <T v="title">{city || c.name}</T>
            {city ? <T v="dim">{c.name}</T> : null}
          </View>
        </Row>
        <Button
          title="Plan a trip here"
          icon="🗺️"
          kind="secondary"
          onPress={() => router.push({ pathname: '/add-plan', params: { country: code, city: city ?? '' } })}
        />
        <Recommendations countryCode={code} city={city || null} />
      </Screen>
    </>
  );
}
