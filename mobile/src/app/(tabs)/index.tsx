import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { businessVotes, me as getMe, useApp } from '../../store/store';
import { cat, CATEGORIES, subcat, subcatsOf } from '../../store/categories';
import { distanceKm, firstName } from '../../lib/format';
import type { Business, CategoryId } from '../../store/types';
import { BusinessRow, BusinessTile } from '../../components/BusinessCard';
import { Avatar, Chip, Divider, Empty, T } from '../../components/ui';
import { cardinal, useHeading } from '../../lib/heading';

type Sort = 'votes' | 'near';
const NEARBY_KM = 16;

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function Explore() {
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('votes');
  const heading = useHeading();

  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const d = (b: Business) => distanceKm(me.coords, b.coords);
    return s.businesses
      .filter((b) => b.status === 'approved')
      .filter((b) => !category || b.category === category)
      .filter((b) => !sub || b.subcategory === sub)
      .filter((b) => {
        if (!words.length) return true;
        const sc = subcat(b.category, b.subcategory);
        const hay = `${b.name} ${b.description} ${b.area} ${b.address} ${cat(b.category).label} ${sc?.label ?? ''} ${sc?.keywords ?? ''}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => (sort === 'near' ? d(a) - d(b) : businessVotes(b) - businessVotes(a) || d(a) - d(b)));
  }, [s.businesses, q, category, sub, sort, me.coords]);

  const searching = q.trim().length > 0 || category !== null;

  // "Loved near you": approved businesses close by, your interests first (from the old Home tab).
  const nearbyLoved = useMemo(
    () =>
      s.businesses
        .filter((b) => b.status === 'approved' && !b.isPublicPlace && distanceKm(me.coords, b.coords) <= NEARBY_KM)
        .sort((a, b) => {
          const ia = me.interests.includes(a.category) ? 1 : 0;
          const ib = me.interests.includes(b.category) ? 1 : 0;
          return ib - ia || businessVotes(b) - businessVotes(a);
        })
        .slice(0, 8),
    [s.businesses, me],
  );

  const header = (
    <View style={{ gap: 18, paddingBottom: 8 }}>
      <View style={st.top}>
        <View style={{ flex: 1 }}>
          <View style={st.loc}>
            <Ionicons name="location" size={14} color={C.tomato} />
            <T style={st.locText}>{me.area}, Chennai</T>
            {heading && (
              <View style={st.facing} accessibilityLabel={`Facing ${cardinal(heading.degrees)}, ${Math.round(heading.degrees)} degrees`}>
                <Ionicons name="navigate" size={11} color={C.moss} style={{ transform: [{ rotate: '45deg' }] }} />
                <T style={st.facingText}>
                  Facing {cardinal(heading.degrees)} · {Math.round(heading.degrees)}°
                </T>
              </View>
            )}
          </View>
          {heading && heading.accuracy > 0 && heading.accuracy < 2 && (
            <T v="caption" style={{ fontSize: 11, marginTop: 2 }}>
              Compass needs calibrating: move your phone in a figure 8.
            </T>
          )}
          <T v="title" style={{ marginTop: 2 }}>
            {greeting()}, {firstName(me.name)}
          </T>
        </View>
        <Pressable onPress={() => router.push('/profile')} accessibilityLabel="Your profile">
          <Avatar user={me} size={42} />
        </Pressable>
      </View>
      <T v="display" style={{ marginTop: -6 }}>
        Find it like a local.
      </T>

      <View style={st.search}>
        <Ionicons name="search" size={19} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Panipuri, 24hr medicals, lodges…"
          placeholderTextColor={C.faint}
          style={st.searchInput}
          returnKeyType="search"
          accessibilityLabel="Search businesses and places"
        />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={19} color={C.faint} />
          </Pressable>
        )}
      </View>

      <Pressable onPress={() => router.push('/ask')} style={({ pressed }) => [st.askBox, pressed && { opacity: 0.92 }]} accessibilityRole="button" accessibilityLabel="Ask the locals">
        <View style={st.askIcon}>
          <Ionicons name="help" size={18} color={C.moss} />
        </View>
        <View style={{ flex: 1 }}>
          <T style={st.askTitle}>Ask the locals anything</T>
          <T style={st.askSub} numberOfLines={1}>
            "Best panipuri near Ambattur station?"
          </T>
        </View>
        <View style={st.askBtn}>
          <T style={st.askBtnText}>Ask</T>
        </View>
      </Pressable>

      <View style={st.grid}>
        {CATEGORIES.map((c) => {
          const on = category === c.id;
          return (
            <Pressable key={c.id} onPress={() => { setCategory(on ? null : c.id); setSub(null); }} style={st.cell} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <View style={[st.cellIcon, { backgroundColor: c.bg }, on && { borderColor: c.fg, borderWidth: 2 }]}>
                <Ionicons name={c.icon} size={24} color={c.fg} />
              </View>
              <T style={[st.cellText, on && { color: C.ink }]} numberOfLines={1}>
                {c.short}
              </T>
            </Pressable>
          );
        })}
      </View>

      {category && subcatsOf(category).length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20, marginTop: -4 }}>
          <Chip label={`All ${cat(category).short.toLowerCase()}`} on={!sub} onPress={() => setSub(null)} />
          {subcatsOf(category).map((x) => (
            <Chip key={x.id} label={x.label} on={sub === x.id} onPress={() => setSub(sub === x.id ? null : x.id)} />
          ))}
        </ScrollView>
      )}

      {!searching && nearbyLoved.length > 0 && (
        <View style={{ gap: 12 }}>
          <T v="heading">Loved near you</T>
          <FlatList
            horizontal
            data={nearbyLoved}
            keyExtractor={(b) => b.id}
            renderItem={({ item }) => <BusinessTile b={item} from={me.coords} />}
            ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20 }}
            style={{ marginHorizontal: -20 }}
          />
        </View>
      )}

      <Pressable onPress={() => router.push('/business/register')} style={({ pressed }) => [st.cta, pressed && { opacity: 0.9 }]}>
        <View style={st.ctaIcon}>
          <Ionicons name="storefront" size={20} color={C.tomatoDeep} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="label">Own a local business?</T>
          <T v="caption">List it free. Verified and approved within 3 days.</T>
        </View>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>

      <View style={st.listHead}>
        <T v="heading" style={{ flex: 1 }} numberOfLines={1}>
          {category ? (sub ? subcat(category, sub)?.label : cat(category).label) : searching ? 'Results' : 'Top voted around you'}
        </T>
        <View style={st.sortRow}>
          {(
            [
              ['votes', 'Top voted'],
              ['near', 'Nearest'],
            ] as [Sort, string][]
          ).map(([k, label]) => (
            <Pressable key={k} onPress={() => setSort(k)} style={[st.sortBtn, sort === k && st.sortOn]}>
              <T style={[st.sortText, sort === k && { color: C.ink }]}>{label}</T>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <FlatList
      data={results}
      keyExtractor={(b) => b.id}
      renderItem={({ item, index }) => <BusinessRow b={item} from={me.coords} rank={sort === 'votes' ? index + 1 : undefined} />}
      ItemSeparatorComponent={Divider}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Empty
          icon="search-outline"
          title="No match yet"
          body="Try another word, or ask the community. Locals usually know!"
          action={
            <Pressable onPress={() => router.push('/ask')}>
              <T style={{ fontFamily: F.semibold, color: C.moss }}>Ask the locals →</T>
            </Pressable>
          }
        />
      }
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: 40 }}
      style={{ backgroundColor: C.paper }}
    />
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  facing: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 8, backgroundColor: C.mossSoft, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 2 },
  facingText: { fontFamily: F.semibold, fontSize: 11, color: C.moss },
  askBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.moss, borderRadius: R.lg, paddingVertical: 12, paddingLeft: 12, paddingRight: 10 },
  askIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' },
  askTitle: { fontFamily: F.semibold, fontSize: 15, color: C.paper },
  askSub: { fontFamily: F.body, fontSize: 12, color: 'rgba(245,240,230,0.7)', marginTop: 1 },
  askBtn: { backgroundColor: C.tomato, borderRadius: R.pill, paddingHorizontal: 16, height: 34, justifyContent: 'center' },
  askBtnText: { fontFamily: F.semibold, fontSize: 14, color: C.white },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, paddingHorizontal: 14, height: 54 },
  searchInput: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  cell: { width: '25%', alignItems: 'center', gap: 6 },
  cellIcon: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  cellText: { fontFamily: F.semibold, fontSize: 12, color: C.muted },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.tomatoSoft, borderRadius: R.lg, padding: 14 },
  ctaIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  listHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  sortRow: { flexDirection: 'row', backgroundColor: 'rgba(228,219,203,0.55)', borderRadius: R.pill, padding: 3 },
  sortBtn: { paddingHorizontal: 11, height: 30, borderRadius: R.pill, justifyContent: 'center' },
  sortOn: { backgroundColor: C.card },
  sortText: { fontFamily: F.semibold, fontSize: 12, color: C.muted },
});
