import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C, F, shadow, type IconName } from '../../theme';
import { useApp } from '../../store/store';
import { CompassDial } from '../../components/Compass';
import { cardinalName, useHeading } from '../../lib/heading';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; icon: IconName; iconOn: IconName }> = {
  news: { label: 'News', icon: 'newspaper-outline', iconOn: 'newspaper' },
  index: { label: 'Explore', icon: 'compass-outline', iconOn: 'compass' },
  profile: { label: 'Profile', icon: 'person-circle-outline', iconOn: 'person-circle' },
};

export default function TabsLayout() {
  const { meId } = useApp();
  if (!meId) return <Redirect href="/welcome" />;

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} />}>
      <Tabs.Screen name="news" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const heading = useHeading();

  return (
    <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, i) => {
        const meta = TABS[route.name];
        if (!meta) return null;
        const focused = state.index === i;
        const onPress = () => {
          Haptics.selectionAsync().catch(() => {});
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        };

        if (route.name === 'index') {
          return (
            <Pressable key={route.key} onPress={onPress} style={st.centerWrap} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={heading ? `Explore. Compass: facing ${cardinalName(heading.degrees)}` : 'Explore'}>
              <View style={[st.center, focused && { backgroundColor: C.tomatoDeep }]}>
                <CompassDial size={40} />
              </View>
              <Text style={[st.label, { color: focused ? C.ink : C.muted, marginTop: 4 }]}>Explore</Text>
            </Pressable>
          );
        }

        return (
          <Pressable key={route.key} onPress={onPress} style={st.item} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={meta.label}>
            <View>
              <Ionicons name={focused ? meta.iconOn : meta.icon} size={25} color={focused ? C.ink : C.muted} />
            </View>
            <Text style={[st.label, { color: focused ? C.ink : C.muted }]}>{meta.label}</Text>
            {focused && <View style={st.dot} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontFamily: F.semibold, fontSize: 11 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.tomato, marginTop: 1 },
  centerWrap: { flex: 1, alignItems: 'center' },
  center: { width: 62, height: 62, borderRadius: 31, marginTop: -30, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: C.paper, ...shadow, shadowColor: C.tomato, shadowOpacity: 0.35 },
});
