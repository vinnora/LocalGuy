import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { C, F, R } from '../theme';
import { localNews, truth, useApp, userById, verdict, type Verdict } from '../store/store';
import { compact, distanceKm, formatKm, timeAgo } from '../lib/format';
import type { Coords, NewsPost } from '../store/types';
import { TopicTag } from './TopicTag';
import { Avatar, T, Verified } from './ui';

const VERDICT: Record<Verdict, { label: string; icon: 'checkmark-circle' | 'alert-circle' | 'help-circle'; fg: string; bg: string }> = {
  confirmed: { label: 'Locals say true', icon: 'checkmark-circle', fg: C.moss, bg: C.mossSoft },
  disputed: { label: 'Locals doubt this', icon: 'alert-circle', fg: C.tomatoDeep, bg: C.tomatoSoft },
  unverified: { label: 'Not confirmed yet', icon: 'help-circle', fg: C.muted, bg: 'rgba(228,219,203,0.55)' },
};

export function VerdictTag({ n }: { n: NewsPost }) {
  const v = VERDICT[verdict(n)];
  return (
    <View style={[st.tag, { backgroundColor: v.bg }]}>
      <Ionicons name={v.icon} size={12} color={v.fg} />
      <T style={[st.tagText, { color: v.fg }]}>{v.label}</T>
    </View>
  );
}

/** True / Not true buttons. One vote per verified user; tap again to take it back. */
export function TruthBar({ n, comments, onComments }: { n: NewsPost; comments?: number; onComments?: () => void }) {
  const s = useApp();
  const mine = s.meId ? n.votes[s.meId] : undefined;
  const { yes, no } = truth(n);
  const vote = (d: 1 | -1) => {
    Haptics.selectionAsync().catch(() => {});
    localNews.vote(n.id, d);
  };
  return (
    <View style={st.row}>
      <Pressable onPress={() => vote(1)} style={[st.btn, mine === 1 && { backgroundColor: C.mossSoft, borderColor: C.moss }]} accessibilityRole="button" accessibilityLabel={`True, ${yes} votes`} accessibilityState={{ selected: mine === 1 }}>
        <Ionicons name={mine === 1 ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={mine === 1 ? C.moss : C.muted} />
        <T style={[st.btnText, mine === 1 && { color: C.moss }]}>True · {compact(yes)}</T>
      </Pressable>
      <Pressable onPress={() => vote(-1)} style={[st.btn, mine === -1 && { backgroundColor: C.tomatoSoft, borderColor: C.tomatoDeep }]} accessibilityRole="button" accessibilityLabel={`Not true, ${no} votes`} accessibilityState={{ selected: mine === -1 }}>
        <Ionicons name={mine === -1 ? 'close-circle' : 'close-circle-outline'} size={18} color={mine === -1 ? C.tomatoDeep : C.muted} />
        <T style={[st.btnText, mine === -1 && { color: C.tomatoDeep }]}>Not true · {compact(no)}</T>
      </Pressable>
      {comments !== undefined && (
        <Pressable onPress={onComments} style={st.comments} accessibilityRole="button" accessibilityLabel={`${comments} comments`}>
          <Ionicons name="chatbubble-outline" size={16} color={C.muted} />
          <T style={st.btnText}>{comments}</T>
        </Pressable>
      )}
    </View>
  );
}

export function NewsCard({ n, from, comments }: { n: NewsPost; from: Coords; comments: number }) {
  const s = useApp();
  const author = userById(s, n.authorId);
  const open = () => router.push(`/news/${n.id}`);
  return (
    <Pressable onPress={open} style={({ pressed }) => [st.card, pressed && { opacity: 0.94 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <TopicTag topic={n.topic} />
        <VerdictTag n={n} />
      </View>
      <T style={st.text}>{n.text}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Avatar user={author} size={22} />
        <T v="caption" numberOfLines={1} style={{ flex: 1, fontSize: 12 }}>
          {n.authorId === s.meId ? 'You' : author?.name ?? 'Local'} <Verified size={11} /> · {n.area} · {formatKm(distanceKm(from, n.coords))} · {timeAgo(n.createdAt)}
        </T>
      </View>
      <TruthBar n={n} comments={comments} onComments={open} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill, alignSelf: 'flex-start' },
  tagText: { fontFamily: F.semibold, fontSize: 11 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  btnText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  comments: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, paddingHorizontal: 10, marginLeft: 'auto' },
  card: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 },
  text: { fontFamily: F.display, fontSize: 18, lineHeight: 24, color: C.ink },
});
