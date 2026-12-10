import { useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { localNews, me as getMe, score, useApp, userById } from '../../store/store';
import { distanceKm, formatKm, longDate, timeAgo } from '../../lib/format';
import type { NewsComment } from '../../store/types';
import { Avatar, Empty, Header, IconButton, T, Verified } from '../../components/ui';
import { VoteBar } from '../../components/VoteBar';
import { TopicTag } from '../../components/TopicTag';
import { TruthBar, VerdictTag } from '../../components/News';

/** A news post: True / Not true votes and comments (most-voted first). */
export default function NewsStory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const [text, setText] = useState('');
  const n = s.news.find((x) => x.id === id);
  const comments = useMemo(
    () => s.newsComments.filter((c) => c.newsId === id).sort((a, b) => score(b) - score(a) || a.createdAt - b.createdAt),
    [s.newsComments, id],
  );

  if (!n) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="News" />
        <View style={{ padding: 20 }}>
          <Empty icon="newspaper-outline" title="This post is no longer available" />
        </View>
      </View>
    );
  }

  const author = userById(s, n.authorId);
  const mine = n.authorId === s.meId;
  const share = () =>
    Share.share({ message: `"${n.text}" (${n.area})\n\nPosted by a local on Local Guy. It may or may not be true, so please check trusted sources.\nlocalguy://news/${n.id}` }).catch(() => {});
  const send = () => {
    if (text.trim().length < 2) return;
    localNews.comment(n.id, text);
    setText('');
  };
  const remove = () =>
    Alert.alert('Delete this news post?', 'Votes and comments will be removed too.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          localNews.remove(n.id);
          router.back();
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header
        title="News"
        sub={`${n.area} · ${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}`}
        right={
          <View style={{ flexDirection: 'row' }}>
            {mine && <IconButton icon="trash-outline" label="Delete post" onPress={remove} />}
            <IconButton icon="paper-plane-outline" label="Share" onPress={share} />
          </View>
        }
      />
      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <TopicTag topic={n.topic} />
              <VerdictTag n={n} />
            </View>
            <T v="display" style={{ fontSize: 25, lineHeight: 32 }}>
              {n.text}
            </T>
            <Pressable onPress={() => author && !mine && router.push(`/user/${author.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar user={author} size={32} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <T v="label">{mine ? 'You' : author?.name ?? 'Local'}</T>
                  <Verified size={12} />
                </View>
                <T v="caption" style={{ fontSize: 12 }}>
                  {n.area} · {formatKm(distanceKm(me.coords, n.coords))} from you · {longDate(n.createdAt)} ({timeAgo(n.createdAt)} ago)
                </T>
              </View>
            </Pressable>
            <View style={{ gap: 8 }}>
              <T v="label">Is this true?</T>
              <TruthBar n={n} />
            </View>
            <View style={st.sortNote}>
              <Ionicons name="trending-up" size={15} color={C.moss} />
              <T v="caption" style={{ fontFamily: F.semibold, color: C.moss }}>
                Comments · most-voted first
              </T>
            </View>
          </View>
        }
        renderItem={({ item, index }) => <CommentRow c={item} top={index === 0 && score(item) > 0} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={<Empty icon="chatbubble-ellipses-outline" title="No comments yet" body="Know something about this? Tell the locals if it's true." />}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      />
      <View style={[st.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Is it true? Add what you know…"
          placeholderTextColor={C.faint}
          multiline
          style={st.input}
          maxLength={500}
          accessibilityLabel="Write a comment"
        />
        <Pressable onPress={send} disabled={text.trim().length < 2} style={[st.send, text.trim().length < 2 && { opacity: 0.4 }]} accessibilityLabel="Send comment">
          <Ionicons name="arrow-up" size={20} color={C.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function CommentRow({ c, top }: { c: NewsComment; top: boolean }) {
  const s = useApp();
  const author = userById(s, c.authorId);
  const mine = c.authorId === s.meId;
  return (
    <View style={[st.resp, top && st.respTop]}>
      {top && (
        <View style={st.topTag}>
          <Ionicons name="ribbon" size={12} color={C.moss} />
          <T style={st.topTagText}>Top comment</T>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => author && !mine && router.push(`/user/${author.id}`)}>
          <Avatar user={author} size={30} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T v="label" numberOfLines={1} style={{ flexShrink: 1 }}>
              {mine ? 'You' : author?.name}
            </T>
            <Verified size={12} />
          </View>
          <T v="caption" style={{ fontSize: 12 }}>
            {author?.area} · {timeAgo(c.createdAt)}
          </T>
        </View>
        {mine && <IconButton icon="trash-outline" size={18} color={C.muted} label="Delete comment" onPress={() => localNews.deleteComment(c.id)} />}
      </View>
      <T style={{ marginTop: 10 }}>{c.text}</T>
      <View style={{ marginTop: 10 }}>
        <VoteBar score={score(c)} myVote={s.meId ? c.votes[s.meId] : undefined} onVote={(d) => localNews.voteComment(c.id, d)} compactSize />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  sortNote: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, marginTop: 4 },
  resp: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14 },
  respTop: { borderColor: C.moss, borderWidth: 1.5 },
  topTag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: C.mossSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill, marginBottom: 10 },
  topTagText: { fontFamily: F.semibold, fontSize: 11, color: C.moss },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12, paddingTop: 10, backgroundColor: C.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: C.paper, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center' },
});
