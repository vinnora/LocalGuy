import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { C, F, R, TAGLINE } from '../theme';
import { community, me as getMe, score, useApp } from '../store/store';
import { CATEGORIES } from '../store/categories';
import { locateMe } from '../lib/location';
import { distanceKm } from '../lib/format';
import type { CategoryId, Coords } from '../store/types';
import { Chip, Empty, Header, T } from '../components/ui';
import { PostCard } from '../components/PostCard';

const MIN = 10;
const MAX = 500;
type Feed = 'near' | 'top' | 'mine';
const EXAMPLES = ['New to Tambaram: affordable stay with a bus stop, the station and the main bazaar nearby?', 'Which is the best panipuri shop near Ambattur station?', 'Any 24-hour medical shop near Tambaram?', 'Budget lodge near Egmore station for 2 nights?'];

/** Ask screen (opened from Explore): post a question to the locals. Answers are ranked by votes. */
export default function Ask() {
  const s = useApp();
  const me = getMe(s)!;
  const [text, setText] = useState('');
  const [category, setCategory] = useState<CategoryId>(me.interests[0] ?? 'food');
  const [area, setArea] = useState(me.area);
  const [coords, setCoords] = useState<Coords>(me.coords);
  const [locating, setLocating] = useState(false);
  const [feed, setFeed] = useState<Feed>('near');

  const ok = text.trim().length >= MIN;
  const questions = s.posts.filter((p) => p.kind === 'question');
  const shown =
    feed === 'mine'
      ? questions.filter((p) => p.authorId === me.id).sort((a, b) => b.createdAt - a.createdAt)
      : feed === 'top'
        ? [...questions].sort((a, b) => score(b) - score(a))
        : [...questions].sort((a, b) => distanceKm(me.coords, a.coords) - distanceKm(me.coords, b.coords) || b.createdAt - a.createdAt);

  const here = async () => {
    setLocating(true);
    const r = await locateMe();
    setLocating(false);
    if (!r.ok) return Alert.alert('Location', r.reason);
    setCoords(r.coords);
    setArea(r.area);
  };

  const ask = () => {
    if (!ok) return;
    const id = community.createPost({ kind: 'question', text: text.trim(), category, area, coords });
    if (!id) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setText('');
    router.push(`/post/${id}`);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Ask the locals" sub={TAGLINE} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 18 }} keyboardShouldPersistTaps="handled">
        {/* Ask the locals anything */}
        <View style={st.card}>
          <View style={st.sun} />
          <T style={st.title}>Ask the locals anything.</T>
          <T style={st.sub}>The answers with the most votes rise to the top.</T>

          <View style={st.inputBox}>
            <TextInput
              value={text}
              onChangeText={(t) => setText(t.slice(0, MAX))}
              placeholder="e.g. Which is the best panipuri shop near Ambattur railway station?"
              placeholderTextColor={C.faint}
              multiline
              style={st.input}
              accessibilityLabel="Your question"
            />
            <View style={st.inputFoot}>
              <Pressable onPress={here} disabled={locating} style={st.area} accessibilityLabel="Change location">
                <Ionicons name={locating ? 'hourglass-outline' : 'location'} size={14} color={C.tomato} />
                <T style={st.areaText} numberOfLines={1}>
                  {locating ? 'Locating…' : area}
                </T>
              </Pressable>
              <T v="caption" style={{ fontSize: 12 }}>
                {text.length}/{MAX}
              </T>
              <Pressable onPress={ask} disabled={!ok} style={({ pressed }) => [st.askBtn, !ok && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button" accessibilityLabel="Ask">
                <T style={st.askText}>Ask</T>
                <Ionicons name="arrow-up" size={16} color={C.white} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <T v="label">Topic</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.short} icon={c.icon} on={category === c.id} onPress={() => setCategory(c.id)} />
            ))}
          </ScrollView>
          <T v="caption">Tap the location in the box to use where you are right now.</T>
        </View>

        {/* Questions from locals */}
        <View style={{ gap: 12, marginTop: 6 }}>
          <T v="heading">Questions from locals</T>
          <View style={st.seg}>
            {(
              [
                ['near', 'Near you'],
                ['top', 'Top voted'],
                ['mine', 'Mine'],
              ] as [Feed, string][]
            ).map(([k, label]) => (
              <Pressable key={k} onPress={() => setFeed(k)} style={[st.segBtn, feed === k && st.segOn]}>
                <T style={[st.segText, feed === k && { color: C.ink }]}>{label}</T>
              </Pressable>
            ))}
          </View>
          {shown.length > 0 ? (
            shown.map((p) => <PostCard key={p.id} post={p} />)
          ) : feed === 'mine' ? (
            <View style={{ gap: 10 }}>
              <T v="caption">You haven't asked anything yet. Need ideas? Tap one:</T>
              {EXAMPLES.map((e) => (
                <Pressable key={e} onPress={() => setText(e)} style={st.example}>
                  <Ionicons name="sparkles-outline" size={16} color={C.moss} />
                  <T style={{ flex: 1 }}>{e}</T>
                </Pressable>
              ))}
            </View>
          ) : (
            <Empty icon="help-circle-outline" title="No questions yet" body="Be the first to ask the locals." />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.moss, borderRadius: R.xl, padding: 18, overflow: 'hidden', gap: 4 },
  sun: { position: 'absolute', right: -40, top: -50, width: 140, height: 140, borderRadius: 70, backgroundColor: C.sun },
  title: { fontFamily: F.display, fontSize: 26, lineHeight: 30, color: C.paper },
  sub: { fontFamily: F.body, fontSize: 13, color: 'rgba(245,240,230,0.75)', marginBottom: 12 },
  inputBox: { backgroundColor: C.card, borderRadius: R.lg, padding: 12, gap: 10 },
  input: { minHeight: 96, maxHeight: 200, fontFamily: F.display, fontSize: 18, lineHeight: 25, color: C.ink, textAlignVertical: 'top', padding: 0 },
  inputFoot: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  area: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.paper, borderRadius: R.pill, paddingHorizontal: 10, height: 32, flexShrink: 1, marginRight: 'auto' },
  areaText: { fontFamily: F.semibold, fontSize: 12, color: C.ink, flexShrink: 1 },
  askBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.tomato, borderRadius: R.pill, paddingHorizontal: 18, height: 40 },
  askText: { fontFamily: F.semibold, fontSize: 15, color: C.white },
  seg: { flexDirection: 'row', backgroundColor: 'rgba(228,219,203,0.55)', borderRadius: R.pill, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.card },
  segText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  example: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
});
