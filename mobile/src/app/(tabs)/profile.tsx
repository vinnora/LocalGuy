import type { ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R, TAGLINE, type IconName } from '../../theme';
import { auth, DEMO_MODE, me as getMe, score, updateMe, useApp } from '../../store/store';
import { longDate, maskPhone, timeAgo } from '../../lib/format';
import type { Business } from '../../store/types';
import { BusinessThumb } from '../../components/BusinessCard';
import { Avatar, Button, CategoryPill, T, Verified } from '../../components/ui';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const myPosts = s.posts.filter((p) => p.authorId === me.id);
  const myResponses = s.responses.filter((r) => r.authorId === me.id);
  const votesEarned = [...myPosts, ...myResponses].reduce((a, x) => a + score(x), 0);
  const myBiz = s.businesses.filter((b) => b.ownerId === me.id);
  const pendingQueue = s.businesses.filter((b) => b.status === 'pending').length;
  const myEnquiries = s.enquiries.filter((e) => e.fromId === me.id && e.status !== 'closed').sort((a, b) => b.createdAt - a.createdAt);

  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 48 }}>
      {/* Identity */}
      <View style={{ paddingHorizontal: 20, alignItems: 'center', gap: 8 }}>
        <Avatar user={me} size={96} />
        <View style={st.nameRow}>
          <T v="title">{me.name}</T>
          <Verified size={18} />
        </View>
        <T v="caption">
          {me.area}, Chennai · Joined {longDate(me.joinedAt)}
        </T>
        {!!me.bio && <T style={{ textAlign: 'center', marginTop: 4 }}>{me.bio}</T>}
        <Button title="Edit profile" v="ghost" small icon="create-outline" onPress={() => router.push('/settings/edit')} style={{ marginTop: 6 }} />
      </View>

      <View style={st.stats}>
        <Stat n={myPosts.length} label="Posts" />
        <Stat n={myResponses.length} label="Responses" />
        <Stat n={votesEarned} label="Votes earned" />
      </View>

      {/* Business */}
      <Section title="Your business">
        {myBiz.length === 0 ? (
          <Pressable onPress={() => router.push('/business/register')} style={st.bizCta}>
            <Ionicons name="storefront-outline" size={22} color={C.tomatoDeep} />
            <View style={{ flex: 1 }}>
              <T v="label">Create a business account</T>
              <T v="caption">Add your shop with a pinned location. GST is optional.</T>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>
        ) : (
          <View style={{ gap: 10 }}>
            {myBiz.map((b) => (
              <BizStatusCard key={b.id} b={b} />
            ))}
            <Button title="Add another business" small v="ghost" icon="add" onPress={() => router.push('/business/register')} />
          </View>
        )}
      </Section>

      {myEnquiries.length > 0 && (
        <Section title="Your enquiries" right={`${myEnquiries.length} open`}>
          <View style={st.list}>
            {myEnquiries.map((e, i) => {
              const b = s.businesses.find((x) => x.id === e.businessId);
              if (!b) return null;
              return (
                <Pressable key={e.id} onPress={() => router.push(`/business/${b.id}`)} style={[st.listRow, i > 0 && st.listBorder]}>
                  <Ionicons name={e.kind === 'callback' ? 'call-outline' : 'help-circle-outline'} size={20} color={C.ink} />
                  <View style={{ flex: 1 }}>
                    <T v="label" numberOfLines={1}>{b.name}</T>
                    <T v="caption">{e.status === 'contacted' ? 'Business contacted you' : e.kind === 'callback' ? 'Waiting for callback' : 'Waiting for reply'} · {timeAgo(e.createdAt)} ago</T>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={C.faint} />
                </Pressable>
              );
            })}
          </View>
        </Section>
      )}

      {/* My posts */}
      <Section title="Your posts" right={myPosts.length > 0 ? `${myPosts.length}` : undefined}>
        {myPosts.length === 0 ? (
          <T v="caption">Questions and tips you post appear here.</T>
        ) : (
          <View style={st.list}>
            {myPosts.slice(0, 5).map((p, i) => (
              <Pressable key={p.id} onPress={() => router.push(`/post/${p.id}`)} style={[st.listRow, i > 0 && st.listBorder]}>
                <View style={{ flex: 1, gap: 4 }}>
                  <T numberOfLines={2}>{p.text}</T>
                  <T v="caption">
                    {score(p)} votes · {s.responses.filter((r) => r.postId === p.id).length} responses
                  </T>
                </View>
                <Ionicons name="chevron-forward" size={16} color={C.faint} />
              </Pressable>
            ))}
          </View>
        )}
      </Section>

      {/* Settings */}
      <Section title="Settings">
        <View style={st.list}>
          <Row icon="person-outline" label="Profile, area & interests" onPress={() => router.push('/settings/edit')} first />
          <Row icon="call-outline" label="Mobile number" value={maskPhone(me.phone)} />
          <ToggleRow icon="arrow-undo-outline" label="Answers to my questions" value={me.notifications.responses} onChange={(v) => updateMe({ notifications: { ...me.notifications, responses: v } })} />
        </View>
      </Section>

      {me.isAdmin && (
        <Section title="Admin">
          <View style={st.list}>
            <Row icon="shield-checkmark-outline" label="Business approvals" value={pendingQueue ? `${pendingQueue} waiting` : 'All clear'} onPress={() => router.push('/settings/approvals')} first />
          </View>
          {DEMO_MODE && <T v="caption" style={{ marginTop: 8 }}>Demo: every account is an admin so you can try the approval flow.</T>}
        </Section>
      )}

      <Section title="About">
        <View style={st.list}>
          <Row icon="help-circle-outline" label="Help & community guidelines" first onPress={() => Alert.alert('Community guidelines', 'Be genuine, be kind, and only vote for places you have actually visited. Fake accounts and paid votes get removed.')} />
          <Row icon="document-text-outline" label="Terms & Privacy" onPress={() => router.push('/terms')} />
          <Row icon="information-circle-outline" label="Local Guy" value={`v0.1 · ${TAGLINE}`} />
          <Row icon="log-out-outline" label="Log out" onPress={() => Alert.alert('Log out?', 'You can sign back in with the same number.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', onPress: () => auth.signOut() }])} />
          <Row
            icon="trash-outline"
            label="Delete account"
            danger
            onPress={() =>
              Alert.alert('Delete your account?', 'Your questions, answers and business listings will be removed. This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => auth.deleteAccount() },
              ])
            }
          />
          {DEMO_MODE && (
            <Row
              icon="refresh-outline"
              label="Reset demo data"
              onPress={() => Alert.alert('Reset demo?', 'Clears this device back to the sample neighbourhood.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => auth.resetDemo() }])}
            />
          )}
        </View>
      </Section>
    </ScrollView>
  );
}

function BizStatusCard({ b }: { b: Business }) {
  const s = useApp();
  const fresh = s.enquiries.filter((e) => e.businessId === b.id && e.status === 'new').length;
  const status = {
    pending: { label: `Under review · decision by ${longDate(b.reviewDueAt)}`, fg: '#8A5A00', bg: C.sunSoft, icon: 'time-outline' as IconName },
    approved: { label: 'Approved · live on Explore', fg: C.moss, bg: C.mossSoft, icon: 'shield-checkmark' as IconName },
    rejected: { label: `Not approved${b.rejectReason ? `: ${b.rejectReason}` : ''}`, fg: C.tomatoDeep, bg: C.tomatoSoft, icon: 'alert-circle-outline' as IconName },
  }[b.status];
  return (
    <Pressable onPress={() => router.push(`/business/${b.id}`)} style={st.biz}>
      <BusinessThumb b={b} size={52} radius={14} />
      <View style={{ flex: 1, gap: 6 }}>
        <T v="label" numberOfLines={1}>
          {b.name}
        </T>
        <View style={[st.status, { backgroundColor: status.bg }]}>
          <Ionicons name={status.icon} size={13} color={status.fg} />
          <T style={[st.statusText, { color: status.fg }]} numberOfLines={2}>
            {status.label}
          </T>
        </View>
        {fresh > 0 && (
          <Pressable onPress={() => router.push({ pathname: '/business/enquiries', params: { id: b.id } })} style={st.enqTag}>
            <Ionicons name="mail-unread" size={13} color={C.white} />
            <T style={st.enqTagText}>{fresh} new {fresh === 1 ? 'enquiry' : 'enquiries'}</T>
          </Pressable>
        )}
      </View>
      <CategoryPill id={b.category} small />
    </Pressable>
  );
}

function Section({ title, right, children }: { title: string; right?: string; children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 20, marginTop: 28, gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T v="eyebrow">{title}</T>
        {right && <T v="eyebrow">{right}</T>}
      </View>
      {children}
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}>
      <T style={{ fontFamily: F.display, fontSize: 24, color: C.ink }}>{n}</T>
      <T v="caption" style={{ fontSize: 12 }}>
        {label}
      </T>
    </View>
  );
}

function Row({ icon, label, value, onPress, first, danger }: { icon: IconName; label: string; value?: string; onPress?: () => void; first?: boolean; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [st.listRow, !first && st.listBorder, pressed && { backgroundColor: 'rgba(228,219,203,0.35)' }]}>
      <Ionicons name={icon} size={20} color={danger ? C.tomatoDeep : C.ink} />
      <T style={[{ flex: 1 }, danger && { color: C.tomatoDeep }]}>{label}</T>
      {value && (
        <T v="caption" numberOfLines={1} style={{ maxWidth: 170 }}>
          {value}
        </T>
      )}
      {onPress && <Ionicons name="chevron-forward" size={16} color={C.faint} />}
    </Pressable>
  );
}

function ToggleRow({ icon, label, value, onChange }: { icon: IconName; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[st.listRow, st.listBorder]}>
      <Ionicons name={icon} size={20} color={C.ink} />
      <T style={{ flex: 1 }}>{label}</T>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.moss, false: C.line }} thumbColor={C.white} />
    </View>
  );
}

const st = StyleSheet.create({
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stats: { flexDirection: 'row', marginHorizontal: 20, marginTop: 20, backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line },
  bizCta: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: R.lg, backgroundColor: C.tomatoSoft },
  biz: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: R.pill, maxWidth: '100%' },
  statusText: { fontFamily: F.semibold, fontSize: 11, flexShrink: 1 },
  enqTag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: C.tomato, paddingHorizontal: 8, paddingVertical: 4, borderRadius: R.pill },
  enqTagText: { fontFamily: F.semibold, fontSize: 11, color: C.white },
  list: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 54, paddingVertical: 10 },
  listBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
});

