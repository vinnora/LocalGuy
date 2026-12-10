import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { C, F, R } from '../theme';
import { compact } from '../lib/format';

/** Upvote · score · Downvote · Share. The only reactions in Local Guy: no likes, no comments. */
export function VoteBar({
  score,
  myVote,
  onVote,
  shareText,
  compactSize,
}: {
  score: number;
  myVote?: 1 | -1;
  onVote: (dir: 1 | -1) => void;
  shareText?: string;
  compactSize?: boolean;
}) {
  const vote = (dir: 1 | -1) => {
    Haptics.selectionAsync().catch(() => {});
    onVote(dir);
  };
  const tint = myVote === 1 ? C.moss : myVote === -1 ? C.tomatoDeep : C.ink;
  const size = compactSize ? 18 : 20;

  return (
    <View style={st.row}>
      <View style={[st.pill, myVote === 1 && { backgroundColor: C.mossSoft }, myVote === -1 && { backgroundColor: C.tomatoSoft }]}>
        <Pressable onPress={() => vote(1)} hitSlop={6} style={st.hit} accessibilityRole="button" accessibilityLabel="Upvote" accessibilityState={{ selected: myVote === 1 }}>
          <Ionicons name={myVote === 1 ? 'arrow-up-circle' : 'arrow-up-circle-outline'} size={size + 2} color={myVote === 1 ? C.moss : C.muted} />
        </Pressable>
        <Text style={[st.score, { color: tint }]} accessibilityLabel={`Score ${score}`}>
          {compact(score)}
        </Text>
        <Pressable onPress={() => vote(-1)} hitSlop={6} style={st.hit} accessibilityRole="button" accessibilityLabel="Downvote" accessibilityState={{ selected: myVote === -1 }}>
          <Ionicons name={myVote === -1 ? 'arrow-down-circle' : 'arrow-down-circle-outline'} size={size + 2} color={myVote === -1 ? C.tomatoDeep : C.muted} />
        </Pressable>
      </View>
      {shareText !== undefined && (
        <Pressable
          onPress={() => Share.share({ message: shareText }).catch(() => {})}
          style={({ pressed }) => [st.share, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Share"
        >
          <Ionicons name="paper-plane-outline" size={size - 2} color={C.muted} />
          <Text style={st.shareText}>Share</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.paper, borderRadius: R.pill, paddingHorizontal: 4, height: 36 },
  hit: { paddingHorizontal: 4, height: 36, justifyContent: 'center' },
  score: { fontFamily: F.bold, fontSize: 14, minWidth: 28, textAlign: 'center' },
  share: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: R.pill },
  shareText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
});
