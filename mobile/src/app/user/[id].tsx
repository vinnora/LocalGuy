import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { C, F, R } from '../../theme';
import { me as getMe, score, useApp, userById } from '../../store/store';
import { SYSTEM_ID } from '../../store/seed';
import { cat } from '../../store/categories';
import { distanceKm, longDate } from '../../lib/format';
import { BusinessRow } from '../../components/BusinessCard';
import { PostCard } from '../../components/PostCard';
import { Avatar, Button, Divider, Empty, Header, T, Verified } from '../../components/ui';

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useApp();
  const me = getMe(s)!;
  const u = userById(s, id);

  if (!u) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Profile" />
        <View style={{ padding: 20 }}>
          <Empty icon="person-outline" title="This account no longer exists" />
        </View>
      </View>
    );
  }
  if (u.id === me.id) return <Redirect href="/profile" />;

  const posts = s.posts.filter((p) => p.authorId === u.id).sort((a, b) => score(b) - score(a));
  const responses = s.responses.filter((r) => r.authorId === u.id);
  const biz = s.businesses.filter((b) => b.ownerId === u.id && b.status === 'approved');
  const isSystem = u.id === SYSTEM_ID;
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Header title={u.name} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: 48 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar user={u} size={88} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T v="title">{u.name}</T>
            <Verified size={18} />
          </View>
          <T v="caption">
            {u.area}, Chennai · Joined {longDate(u.joinedAt)}
          </T>
          {!!u.bio && <T style={{ textAlign: 'center' }}>{u.bio}</T>}
          {u.interests.length > 0 && (
            <T v="caption" style={{ textAlign: 'center' }}>
              Into {u.interests.map((i) => cat(i).short.toLowerCase()).join(', ')}
            </T>
          )}
        </View>

        <View style={st.stats}>
          <Stat n={posts.length} label="Posts" />
          <Stat n={responses.length} label="Responses" />
          <Stat n={[...posts, ...responses].reduce((a, x) => a + score(x), 0)} label="Votes earned" />
        </View>


        {biz.length > 0 && (
          <View style={{ gap: 4 }}>
            <T v="eyebrow">Businesses</T>
            {biz.map((b, i) => (
              <View key={b.id}>
                {i > 0 && <Divider />}
                <BusinessRow b={b} from={me.coords} />
              </View>
            ))}
          </View>
        )}

        <View style={{ gap: 12 }}>
          <T v="eyebrow">Top posts</T>
          {posts.length ? posts.slice(0, 5).map((p) => <PostCard key={p.id} post={p} />) : <T v="caption">No posts yet.</T>}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 12 }}>
      <T style={{ fontFamily: F.display, fontSize: 22, color: C.ink }}>{n}</T>
      <T v="caption" style={{ fontSize: 12 }}>
        {label}
      </T>
    </View>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: 'row', backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line },
});
