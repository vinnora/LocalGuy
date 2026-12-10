import { useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { C, F, R } from '../../theme';
import { localNews, me as getMe, NEWS_MAX, NEWS_MIN, truth, useApp } from '../../store/store';
import { NEWS_TOPICS } from '../../store/categories';
import { distanceKm } from '../../lib/format';
import { locateMe } from '../../lib/location';
import type { Coords, NewsPost, NewsTopic } from '../../store/types';
import { Chip, Empty, T } from '../../components/ui';
import { NewsCard } from '../../components/News';

type Sort = 'latest' | 'nearest' | 'trusted';
const TOPICS = Object.keys(NEWS_TOPICS) as NewsTopic[];

const net = (n: NewsPost) => {
  const t = truth(n);
  return t.yes - t.no;
};

/** News tab: any verified user can post local news. Others vote True / Not true and comment. */
export default function News() {
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const [sort, setSort] = useState<Sort>('latest');
  const [filter, setFilter] = useState<NewsTopic | 'all'>('all');

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    s.newsComments.forEach((c) => (m[c.newsId] = (m[c.newsId] ?? 0) + 1));
    return m;
  }, [s.newsComments]);

  const list = useMemo(() => {
    const items = s.news.filter((n) => filter === 'all' || n.topic === filter);
    return [...items].sort((a, b) =>
      sort === 'nearest' ? distanceKm(me.coords, a.coords) - distanceKm(me.coords, b.coords) : sort === 'trusted' ? net(b) - net(a) : b.createdAt - a.createdAt,
    );
  }, [s.news, filter, sort, me.coords]);

  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
      <View>
        <T v="eyebrow">Around {me.area} & Chennai</T>
        <T v="display" style={{ marginTop: 6 }}>
          News
        </T>
      </View>

      <Composer />

      <View style={st.sortRow}>
        {(
          [
            ['latest', 'Latest'],
            ['nearest', 'Nearest'],
            ['trusted', 'Most trusted'],
          ] as [Sort, string][]
        ).map(([k, label]) => (
          <Pressable key={k} onPress={() => setSort(k)} style={[st.sortBtn, sort === k && st.sortOn]}>
            <T style={[st.sortText, sort === k && { color: C.ink }]}>{label}</T>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
        <Chip label="All" on={filter === 'all'} onPress={() => setFilter('all')} />
        {TOPICS.map((k) => (
          <Chip key={k} label={NEWS_TOPICS[k].label} icon={NEWS_TOPICS[k].icon} on={filter === k} onPress={() => setFilter(k)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        renderItem={({ item }) => <NewsCard n={item} from={me.coords} comments={counts[item.id] ?? 0} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={<Empty icon="newspaper-outline" title="No news here yet" body="Seen something happening nearby? Post it above." />}
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      />
    </KeyboardAvoidingView>
  );
}

/** "What's happening near you?" box: text, topic, area, Post. */
function Composer() {
  const s = useApp();
  const me = getMe(s)!;
  const [text, setText] = useState('');
  const [topic, setTopic] = useState<NewsTopic | null>(null);
  const [area, setArea] = useState(me.area);
  const [coords, setCoords] = useState<Coords>(me.coords);
  const [locating, setLocating] = useState(false);
  const open = text.length > 0;
  const ok = text.trim().length >= NEWS_MIN && topic !== null;

  const here = async () => {
    setLocating(true);
    const r = await locateMe();
    setLocating(false);
    if (!r.ok) return Alert.alert('Location', r.reason);
    setCoords(r.coords);
    setArea(r.area);
  };

  const post = () => {
    if (!topic) return Alert.alert('Pick a topic', 'Choose what the news is about.');
    const r = localNews.post({ text, topic, area, coords });
    if (!r.ok) return Alert.alert('Almost there', r.error);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setText('');
    setTopic(null);
    if (r.value) router.push(`/news/${r.value}`);
  };

  return (
    <View style={st.composer}>
      <TextInput
        value={text}
        onChangeText={(t) => setText(t.slice(0, NEWS_MAX))}
        placeholder="What's happening near you? e.g. Power cut in Ambattur Industrial Estate area tomorrow, 9 am to 2 pm"
        placeholderTextColor={C.faint}
        multiline
        style={st.input}
        accessibilityLabel="Post local news"
      />
      {open && (
        <View style={{ gap: 8 }}>
          <T v="caption" style={{ fontFamily: F.semibold, color: C.ink }}>
            Topic
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            {TOPICS.map((k) => (
              <Chip key={k} label={NEWS_TOPICS[k].label} icon={NEWS_TOPICS[k].icon} on={topic === k} onPress={() => setTopic(k)} />
            ))}
          </ScrollView>
          <T v="caption" style={{ fontSize: 12 }}>
            Post only what you have seen yourself or heard from a reliable source. False news may be removed.
          </T>
        </View>
      )}
      <View style={st.foot}>
        <Pressable onPress={here} disabled={locating} style={st.area} accessibilityLabel="Change location">
          <Ionicons name={locating ? 'hourglass-outline' : 'location'} size={14} color={C.tomato} />
          <T style={st.areaText} numberOfLines={1}>
            {locating ? 'Locating…' : area}
          </T>
        </Pressable>
        <T v="caption" style={{ fontSize: 12 }}>
          {text.length}/{NEWS_MAX}
        </T>
        <Pressable onPress={post} disabled={!ok} style={({ pressed }) => [st.postBtn, !ok && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button" accessibilityLabel="Post news">
          <T style={st.postText}>Post</T>
          <Ionicons name="arrow-up" size={16} color={C.white} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  composer: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14, gap: 12 },
  input: { minHeight: 64, maxHeight: 140, fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink, textAlignVertical: 'top', padding: 0 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  area: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 },
  areaText: { fontFamily: F.semibold, fontSize: 13, color: C.ink, flexShrink: 1 },
  postBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.tomato, height: 38, paddingHorizontal: 16, borderRadius: R.pill },
  postText: { fontFamily: F.bold, fontSize: 14, color: C.white },
  sortRow: { flexDirection: 'row', backgroundColor: 'rgba(228,219,203,0.55)', borderRadius: R.pill, padding: 4, alignSelf: 'flex-start' },
  sortBtn: { paddingHorizontal: 14, height: 34, borderRadius: R.pill, justifyContent: 'center' },
  sortOn: { backgroundColor: C.card },
  sortText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
});
