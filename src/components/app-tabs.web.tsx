// Simple bottom tab bar for the web build (used for previews; the iOS app uses native tabs).
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, Text } from 'react-native';

import { C } from './ui';

const TABS = [
  { name: 'index', href: '/', label: 'Globe', icon: '🌍' },
  { name: 'journeys', href: '/journeys', label: 'Journeys', icon: '✈️' },
  { name: 'plan', href: '/plan', label: 'Plan', icon: '🗺️' },
  { name: 'foryou', href: '/foryou', label: 'For You', icon: '✨' },
  { name: 'me', href: '/me', label: 'Me', icon: '👤' },
] as const;

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={{ flexDirection: 'row', backgroundColor: '#0B1124', borderTopWidth: 1, borderTopColor: C.border, paddingBottom: 6 }}>
        {TABS.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
            <TabButton icon={t.icon}>{t.label}</TabButton>
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, icon, ...props }: Omit<TabTriggerSlotProps, 'ref'> & { icon: string }) {
  return (
    <Pressable {...props} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 }}>
      <Text style={{ fontSize: 20, opacity: isFocused ? 1 : 0.55 }}>{icon}</Text>
      <Text style={{ fontSize: 11, fontWeight: '600', color: isFocused ? C.visited : C.dim }}>{children}</Text>
    </Pressable>
  );
}
