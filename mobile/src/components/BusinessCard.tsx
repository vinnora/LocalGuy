import { Image, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { C, F } from '../theme';
import { cat, subcat } from '../store/categories';
import { businessVotes } from '../store/store';
import { compact, distanceKm, formatKm } from '../lib/format';
import type { Business, Coords } from '../store/types';
import { T } from './ui';

export function BusinessThumb({ b, size = 64, radius = 16 }: { b: Business; size?: number; radius?: number }) {
  const c = cat(b.category);
  if (b.photos[0]) return <Image source={{ uri: b.photos[0] }} style={{ width: size, height: size, borderRadius: radius }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -size * 0.25, bottom: -size * 0.35, width: size * 0.8, height: size * 0.8, borderRadius: size, backgroundColor: c.fg, opacity: 0.18 }} />
      <Ionicons name={c.icon} size={size * 0.42} color={c.fg} />
    </View>
  );
}

export function Votes({ n }: { n: number }) {
  return (
    <View style={st.votes}>
      <Ionicons name="arrow-up-circle" size={14} color={C.moss} />
      <T style={st.votesText}>{compact(n)}</T>
      <T v="caption" style={{ fontSize: 12 }}>
        verified votes
      </T>
    </View>
  );
}

/** Row used in Explore lists. */
export function BusinessRow({ b, from, rank }: { b: Business; from?: Coords; rank?: number }) {
  const c = cat(b.category);
  return (
    <Pressable onPress={() => router.push(`/business/${b.id}`)} style={({ pressed }) => [st.row, pressed && { opacity: 0.9 }]}>
      <BusinessThumb b={b} size={72} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {rank !== undefined && <T style={st.rank}>{rank}.</T>}
          <T v="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
            {b.name}
          </T>
          {b.status === 'approved' && <Ionicons name={b.isPublicPlace ? 'flag' : 'shield-checkmark'} size={14} color={C.moss} />}
        </View>
        <Votes n={businessVotes(b)} />
        <T v="caption" numberOfLines={1}>
          {subcat(b.category, b.subcategory)?.label ?? c.short} · {b.area}
          {from ? ` · ${formatKm(distanceKm(from, b.coords))}` : ''}
        </T>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.faint} />
    </Pressable>
  );
}

/** Tall card used in horizontal "near you" rails. */
export function BusinessTile({ b, from }: { b: Business; from?: Coords }) {
  return (
    <Pressable onPress={() => router.push(`/business/${b.id}`)} style={({ pressed }) => [st.tile, pressed && { opacity: 0.9 }]}>
      <BusinessThumb b={b} size={196} radius={0} />
      <View style={{ padding: 12, gap: 4 }}>
        <T v="label" numberOfLines={1}>
          {b.name}
        </T>
        <Votes n={businessVotes(b)} />
        <T v="caption" numberOfLines={1}>
          {b.area}
          {from ? ` · ${formatKm(distanceKm(from, b.coords))}` : ''}
        </T>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rank: { fontFamily: F.display, fontSize: 17, color: C.muted },
  votes: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  votesText: { fontFamily: F.bold, fontSize: 13, color: C.moss },
  tile: { width: 196, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
});
