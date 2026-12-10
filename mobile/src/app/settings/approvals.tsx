import { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { businesses, me as getMe, useApp, userById } from '../../store/store';
import { longDate, maskPhone, timeAgo } from '../../lib/format';
import { mapUrl } from '../../lib/location';
import type { Business } from '../../store/types';
import { Button, CategoryPill, Empty, Header, T } from '../../components/ui';

const REASONS = ['Name does not match the shop board', 'Location pin is not at the business', 'Duplicate listing', 'Not a genuine local business'];

/** Admin queue: every new or edited business waits here. Target: decide within 3 days. */
export default function Approvals() {
  const s = useApp();
  const me = getMe(s)!;
  const [tab, setTab] = useState<'pending' | 'done'>('pending');

  if (!me.isAdmin) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Approvals" />
        <View style={{ padding: 20 }}>
          <Empty icon="lock-closed-outline" title="Admins only" />
        </View>
      </View>
    );
  }

  const pending = s.businesses.filter((b) => b.status === 'pending').sort((a, b) => a.reviewDueAt - b.reviewDueAt);
  const done = s.businesses.filter((b) => b.status !== 'pending' && b.reviewedAt && !b.isPublicPlace).sort((a, b) => (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0)).slice(0, 20);
  const list = tab === 'pending' ? pending : done;

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Header title="Business approvals" sub={`${pending.length} waiting · decide within 3 days`} />
      <View style={st.seg}>
        {(['pending', 'done'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[st.segBtn, tab === t && st.segOn]}>
            <T style={[st.segText, tab === t && { color: C.ink }]}>{t === 'pending' ? `Waiting (${pending.length})` : 'Recently decided'}</T>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
        {list.length === 0 ? <Empty icon="checkmark-done-outline" title={tab === 'pending' ? 'Queue is clear' : 'Nothing decided yet'} /> : list.map((b) => <ReviewCard key={b.id} b={b} />)}
      </ScrollView>
    </View>
  );
}

function ReviewCard({ b }: { b: Business }) {
  const s = useApp();
  const owner = userById(s, b.ownerId);
  const hoursLeft = Math.round((b.reviewDueAt - Date.now()) / 3_600_000);
  const overdue = hoursLeft < 0;

  const reject = () =>
    Alert.alert('Reject listing', 'Choose a reason. The owner will see it.', [
      ...REASONS.map((r) => ({ text: r, onPress: () => businesses.reject(b.id, r) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  return (
    <View style={st.card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <CategoryPill id={b.category} small />
        {b.status === 'pending' ? (
          <T style={[st.due, overdue && { color: C.tomatoDeep }]}>{overdue ? `Overdue by ${-hoursLeft}h` : `Due in ${hoursLeft}h`}</T>
        ) : (
          <T style={[st.due, { color: b.status === 'approved' ? C.moss : C.tomatoDeep }]}>{b.status === 'approved' ? 'Approved' : 'Rejected'}</T>
        )}
      </View>
      <T v="heading" style={{ fontSize: 19 }}>
        {b.name}
      </T>
      <T v="caption">{b.description}</T>

      <View style={st.facts}>
        <Fact icon="location-outline" text={`${b.address} (${b.area})`} />
        <Pressable onPress={() => Linking.openURL(mapUrl(b.coords))}>
          <Fact icon="map-outline" text={`Pin ${b.coords.lat.toFixed(5)}, ${b.coords.lng.toFixed(5)} · open in Maps`} link />
        </Pressable>
        <Fact icon="call-outline" text={b.phone} />
        <Fact icon="document-text-outline" text={b.gstin ? `GSTIN ${b.gstin}` : 'No GSTIN (optional)'} />
        <Fact icon="person-outline" text={`${owner?.name ?? 'Unknown'} · ${owner ? maskPhone(owner.phone) : ''} · OTP verified`} />
        <Fact icon="time-outline" text={`Submitted ${timeAgo(b.submittedAt)} ago · due ${longDate(b.reviewDueAt)}`} />
      </View>

      {b.photos.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
          {b.photos.map((p) => (
            <Image key={p} source={{ uri: p }} style={{ width: 110, height: 84, borderRadius: R.sm }} />
          ))}
        </ScrollView>
      )}

      {b.status === 'pending' ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Approve" icon="checkmark" v="dark" small onPress={() => businesses.approve(b.id)} style={{ flex: 1 }} />
          <Button title="Reject" v="ghost" small onPress={reject} style={{ flex: 1 }} />
        </View>
      ) : (
        b.rejectReason && <T v="caption">Reason: {b.rejectReason}</T>
      )}
    </View>
  );
}

function Fact({ icon, text, link }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string; link?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={15} color={C.muted} style={{ marginTop: 2 }} />
      <T v="caption" style={[{ flex: 1, color: C.ink }, link && { color: C.moss, fontFamily: F.semibold }]}>
        {text}
      </T>
    </View>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: 'rgba(228,219,203,0.55)', borderRadius: R.pill, padding: 4, marginHorizontal: 16, marginTop: 12 },
  segBtn: { flex: 1, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.card },
  segText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 16, gap: 10 },
  due: { fontFamily: F.semibold, fontSize: 12, color: '#8A5A00' },
  facts: { gap: 6, backgroundColor: C.paper, borderRadius: R.md, padding: 12 },
});
