import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { C, F } from '../theme';
import { community, score, useApp, userById } from '../store/store';
import { distanceKm, formatKm, timeAgo } from '../lib/format';
import type { Post } from '../store/types';
import { Avatar, CategoryPill, T, Verified } from './ui';
import { VoteBar } from './VoteBar';

export const shareTextForPost = (p: Post) =>
  `Can you help? "${p.text}" (${p.area}, on Local Guy: Voice of the locals)\nlocalguy://post/${p.id}`;

export function PostCard({ post, full }: { post: Post; full?: boolean }) {
  const s = useApp();
  const author = userById(s, post.authorId);
  const me = s.meId ? userById(s, s.meId) : undefined;
  const responses = s.responses.filter((r) => r.postId === post.id).length;
  const dist = me ? formatKm(distanceKm(me.coords, post.coords)) : '';

  const body = (
    <>
      <View style={st.top}>
        <Pressable onPress={() => author && router.push(`/user/${author.id}`)} hitSlop={4}>
          <Avatar user={author} size={36} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <View style={st.nameRow}>
            <T v="label" numberOfLines={1} style={{ flexShrink: 1 }}>
              {author?.id === s.meId ? 'You' : author?.name ?? 'A local'}
            </T>
            <Verified size={13} />
          </View>
          <T v="caption" numberOfLines={1}>
            {post.area} · {dist} away · {timeAgo(post.createdAt)}
          </T>
        </View>
        <View style={[st.kind, st.kindQ]}>
          <Ionicons name="help-circle" size={13} color={C.tomatoDeep} />
          <T style={[st.kindText, { color: C.tomatoDeep }]}>Asks</T>
        </View>
      </View>

      <T v="body" style={[st.text, st.question]} numberOfLines={full ? undefined : 5}>
        {post.text}
      </T>

      <View style={{ marginTop: 12 }}>
        <CategoryPill id={post.category} small />
      </View>

      <View style={st.bottom}>
        <VoteBar score={score(post)} myVote={s.meId ? post.votes[s.meId] : undefined} onVote={(d) => community.votePost(post.id, d)} shareText={shareTextForPost(post)} compactSize />
        {!full && (
          <View style={st.responses}>
            <Ionicons name="chatbox-ellipses-outline" size={16} color={C.muted} />
            <T v="caption" style={{ fontFamily: F.semibold }}>
              {responses ? `${responses} ${responses === 1 ? 'response' : 'responses'}` : 'Respond'}
            </T>
          </View>
        )}
      </View>
    </>
  );

  if (full) return <View style={st.card}>{body}</View>;
  return (
    <Pressable onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => [st.card, pressed && { opacity: 0.94 }]}>
      {body}
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  kindQ: { backgroundColor: C.tomatoSoft },
  kindText: { fontFamily: F.semibold, fontSize: 11 },
  text: { marginTop: 12 },
  question: { fontFamily: F.display, fontSize: 19, lineHeight: 26 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  responses: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
