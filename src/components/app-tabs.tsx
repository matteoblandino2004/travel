import { NativeTabs } from 'expo-router/native-tabs';

import { C } from './ui';

export default function AppTabs() {
  return (
    <NativeTabs tintColor={C.visited} backgroundColor={C.bg} labelStyle={{ selected: { color: C.visited } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Globe</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'globe.americas', selected: 'globe.americas.fill' }} md="public" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="journeys">
        <NativeTabs.Trigger.Label>Journeys</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="airplane" md="flight" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plan">
        <NativeTabs.Trigger.Label>Plan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="foryou">
        <NativeTabs.Trigger.Label>For You</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="sparkles" md="auto_awesome" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
