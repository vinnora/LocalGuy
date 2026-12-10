import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { F, R } from '../theme';
import { NEWS_TOPICS } from '../store/categories';
import type { NewsTopic } from '../store/types';
import { T } from './ui';

export function TopicTag({ topic }: { topic: NewsTopic }) {
  const t = NEWS_TOPICS[topic];
  return (
    <View style={[st.tag, { backgroundColor: t.bg }]}>
      <Ionicons name={t.icon} size={12} color={t.fg} />
      <T style={[st.tagText, { color: t.fg }]}>{t.label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill, alignSelf: 'flex-start' },
  tagText: { fontFamily: F.semibold, fontSize: 11 },
});
