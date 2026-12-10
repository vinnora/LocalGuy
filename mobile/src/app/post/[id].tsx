import { useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { community, score, useApp, userById } from '../../store/store';
import { timeAgo } from '../../lib/format';
import type { Response } from '../../store/types';
import { PostCard } from '../../components/PostCard';
import { VoteBar } from '../../components/VoteBar';
import { Avatar, Empty, Header, IconButton, T, Verified } from '../../components/ui';

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const [text, setText] = useState('');
  const post = s.posts.find((p) => p.id === id);

  // Highest votes on top; ties go to the earlier answer.
  const responses = useMemo(
    () => s.responses.filter((r) => r.postId === id).sort((a, b) => score(b) - score(a) || a.createdAt - b.createdAt),
    [s.responses, id],
  );

  if (!post) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Post" />
        <View style={{ padding: 20 }}>
          <Empty icon="trash-outline" title="This post was removed" />
        </View>
      </View>
    );
  }

  const mine = post.authorId === s.meId;
  const send = () => {
    const t = text.trim();
    if (t.length < 2) return;
    community.respond(post.id, t);
    setText('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header
        title="Question"
        sub={`${post.area} · ${responses.length} ${responses.length === 1 ? 'response' : 'responses'}`}
        right={
          mine ? (
            <IconButton
              icon="trash-outline"
              label="Delete post"
              onPress={() =>
                Alert.alert('Delete this post?', 'Responses will be removed too.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      community.deletePost(post.id);
                      router.back();
                    },
                  },
                ])
              }
            />
          ) : undefined
        }
      />
      <FlatList
        data={responses}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={
          <View style={{ gap: 18, marginBottom: 14 }}>
            <PostCard post={post} full />
            <View style={st.sortNote}>
              <Ionicons name="trending-up" size={15} color={C.moss} />
              <T v="caption" style={{ fontFamily: F.semibold, color: C.moss }}>
                Most-voted responses first
              </T>
            </View>
          </View>
        }
        renderItem={({ item, index }) => <ResponseRow r={item} top={index === 0 && score(item) > 0} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={<Empty icon="chatbox-ellipses-outline" title="No responses yet" body="Know the answer? Be the first local to help." />}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      />
      <View style={[st.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write your answer…"
          placeholderTextColor={C.faint}
          multiline
          style={st.input}
          maxLength={600}
          accessibilityLabel="Write a response"
        />
        <Pressable onPress={send} disabled={text.trim().length < 2} style={[st.send, text.trim().length < 2 && { opacity: 0.4 }]} accessibilityLabel="Send response">
          <Ionicons name="arrow-up" size={20} color={C.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ResponseRow({ r, top }: { r: Response; top: boolean }) {
  const s = useApp();
  const author = userById(s, r.authorId);
  const mine = r.authorId === s.meId;
  return (
    <View style={[st.resp, top && st.respTop]}>
      {top && (
        <View style={st.topTag}>
          <Ionicons name="ribbon" size={12} color={C.moss} />
          <T style={st.topTagText}>Top response</T>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => author && router.push(`/user/${author.id}`)}>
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
            {author?.area} · {timeAgo(r.createdAt)}
          </T>
        </View>
        {mine && <IconButton icon="trash-outline" size={18} color={C.muted} label="Delete response" onPress={() => community.deleteResponse(r.id)} />}
      </View>
      <T style={{ marginTop: 10 }}>{r.text}</T>
      <View style={{ marginTop: 10 }}>
        <VoteBar score={score(r)} myVote={s.meId ? r.votes[s.meId] : undefined} onVote={(d) => community.voteResponse(r.id, d)} compactSize />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  sortNote: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  resp: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14 },
  respTop: { borderColor: C.moss, borderWidth: 1.5 },
  topTag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: C.mossSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill, marginBottom: 10 },
  topTagText: { fontFamily: F.semibold, fontSize: 11, color: C.moss },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12, paddingTop: 10, backgroundColor: C.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: C.paper, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center' },
});
