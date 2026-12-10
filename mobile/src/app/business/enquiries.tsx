import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { enquiries, me as getMe, useApp, userById } from '../../store/store';
import { timeAgo } from '../../lib/format';
import type { Enquiry, EnquiryStatus } from '../../store/types';
import { Avatar, Button, Empty, Header, T, Verified } from '../../components/ui';

const WHEN = { now: 'ASAP', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' } as const;

/** Owner inbox: enquiries and callback requests for one business. */
export default function EnquiriesInbox() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useApp();
  const me = getMe(s)!;
  const b = s.businesses.find((x) => x.id === id);
  const [tab, setTab] = useState<EnquiryStatus>('new');

  if (!b || b.ownerId !== me.id) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Enquiries" />
        <View style={{ padding: 20 }}>
          <Empty icon="lock-closed-outline" title="Only the owner can see enquiries" />
        </View>
      </View>
    );
  }

  const all = s.enquiries.filter((e) => e.businessId === b.id).sort((x, y) => y.createdAt - x.createdAt);
  const list = all.filter((e) => e.status === tab);
  const count = (t: EnquiryStatus) => all.filter((e) => e.status === t).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Header title="Enquiries" sub={b.name} />
      <View style={st.seg}>
        {(['new', 'contacted', 'closed'] as EnquiryStatus[]).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[st.segBtn, tab === t && st.segOn]}>
            <T style={[st.segText, tab === t && { color: C.ink }]}>
              {t === 'new' ? 'New' : t === 'contacted' ? 'Contacted' : 'Closed'} {count(t) ? `(${count(t)})` : ''}
            </T>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
        {list.length === 0 ? (
          <Empty
            icon="mail-open-outline"
            title={tab === 'new' ? 'No new enquiries' : 'Nothing here'}
            body={tab === 'new' ? 'When customers tap "Enquire" on your page, their requests arrive here.' : undefined}
          />
        ) : (
          list.map((e) => <EnquiryCard key={e.id} e={e} />)
        )}
      </ScrollView>
    </View>
  );
}

function EnquiryCard({ e }: { e: Enquiry }) {
  const s = useApp();
  const from = userById(s, e.fromId);
  return (
    <View style={st.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Avatar user={from} size={40} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T v="label">{from?.name ?? 'A customer'}</T>
            <Verified size={13} />
          </View>
          <T v="caption">
            {from?.area} · {timeAgo(e.createdAt)} ago
          </T>
        </View>
        <View style={[st.kind, e.kind === 'callback' ? { backgroundColor: C.tomatoSoft } : { backgroundColor: C.mossSoft }]}>
          <Ionicons name={e.kind === 'callback' ? 'call' : 'help-circle'} size={12} color={e.kind === 'callback' ? C.tomatoDeep : C.moss} />
          <T style={[st.kindText, { color: e.kind === 'callback' ? C.tomatoDeep : C.moss }]}>{e.kind === 'callback' ? 'Callback' : 'Question'}</T>
        </View>
      </View>

      {!!e.message && <T style={{ marginTop: 12 }}>"{e.message}"</T>}

      <View style={st.meta}>
        <Ionicons name="time-outline" size={14} color={C.muted} />
        <T v="caption">Best time: {WHEN[e.preferredTime]}</T>
        <T v="caption">·</T>
        <T v="caption">{e.sharePhone && from ? from.phone : 'Number not shared'}</T>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {e.status !== 'closed' && e.sharePhone && from && (
          <Button
            title="Call back"
            icon="call"
            v="dark"
            small
            onPress={() => {
              Linking.openURL(`tel:${from.phone}`);
              if (e.status === 'new') enquiries.setStatus(e.id, 'contacted');
            }}
            style={{ flex: 1 }}
          />
        )}
        {e.status === 'new' && <Button title="Mark contacted" small v="ghost" onPress={() => enquiries.setStatus(e.id, 'contacted')} style={{ flex: 1 }} />}
        {e.status === 'contacted' && <Button title="Close" small v="ghost" onPress={() => enquiries.setStatus(e.id, 'closed')} style={{ flex: 1 }} />}
        {e.status === 'closed' && <Button title="Reopen" small v="ghost" onPress={() => enquiries.setStatus(e.id, 'new')} style={{ flex: 1 }} />}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: 'rgba(228,219,203,0.55)', borderRadius: R.pill, padding: 4, marginHorizontal: 16, marginTop: 12 },
  segBtn: { flex: 1, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.card },
  segText: { fontFamily: F.semibold, fontSize: 13, color: C.muted },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 16 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: R.pill },
  kindText: { fontFamily: F.semibold, fontSize: 11 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' },
});
