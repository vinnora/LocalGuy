import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R, type IconName } from '../../theme';
import { enquiries, me as getMe, useApp } from '../../store/store';
import { maskPhone } from '../../lib/format';
import type { EnquiryKind, EnquiryWhen } from '../../store/types';
import { BusinessThumb } from '../../components/BusinessCard';
import { Button, Field, IconButton, T } from '../../components/ui';

const KINDS: { id: EnquiryKind; label: string; sub: string; icon: IconName }[] = [
  { id: 'callback', label: 'Call me back', sub: 'The business calls you', icon: 'call-outline' },
  { id: 'question', label: 'Ask a question', sub: 'Price, stock, availability', icon: 'help-circle-outline' },
];

const WHEN: { id: EnquiryWhen; label: string }[] = [
  { id: 'now', label: 'ASAP' },
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
];

export default function Enquire() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const b = s.businesses.find((x) => x.id === id);
  const [kind, setKind] = useState<EnquiryKind>('callback');
  const [message, setMessage] = useState('');
  const [when, setWhen] = useState<EnquiryWhen>('now');
  const [share, setShare] = useState(true);

  if (!b) return null;

  const needsMessage = kind === 'question';
  const valid = (!needsMessage || message.trim().length >= 5) && (kind === 'question' || share);

  const send = () => {
    const r = enquiries.send({ businessId: b.id, kind, message: message.trim(), preferredTime: when, sharePhone: share });
    if (!r.ok) return Alert.alert('Enquiry', r.error);
    Alert.alert(kind === 'callback' ? 'Callback requested' : 'Question sent', `${b.name} has been notified and will get back to you by phone.`, [{ text: 'OK', onPress: () => router.back() }]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[st.head, { paddingTop: Platform.OS === 'ios' ? 12 : insets.top + 8 }]}>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
        <T v="heading" style={{ flex: 1, textAlign: 'center' }}>
          Enquire
        </T>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: insets.bottom + 110 }} keyboardShouldPersistTaps="handled">
        <View style={st.biz}>
          <BusinessThumb b={b} size={48} radius={12} />
          <View style={{ flex: 1 }}>
            <T v="label" numberOfLines={1}>
              {b.name}
            </T>
            <T v="caption">{b.area}</T>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {KINDS.map((k) => {
            const on = kind === k.id;
            return (
              <Pressable key={k.id} onPress={() => setKind(k.id)} style={[st.kind, on && st.kindOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <Ionicons name={k.icon} size={22} color={on ? C.moss : C.muted} />
                <T v="label" style={on ? { color: C.moss } : undefined}>
                  {k.label}
                </T>
                <T v="caption" style={{ fontSize: 12 }}>
                  {k.sub}
                </T>
              </Pressable>
            );
          })}
        </View>

        <Field
          label={needsMessage ? 'Your question' : 'Message (optional)'}
          value={message}
          onChangeText={setMessage}
          placeholder={needsMessage ? 'e.g. Do you have a room for 4 people this Saturday?' : 'e.g. I need two shirts altered before Friday.'}
          multiline
          maxLength={300}
          hint={`${message.length}/300`}
        />

        <View style={{ gap: 10 }}>
          <T v="label">Best time to call you</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {WHEN.map((w) => (
              <Pressable key={w.id} onPress={() => setWhen(w.id)} style={[st.when, when === w.id && st.whenOn]}>
                <T style={[st.whenText, when === w.id && { color: C.paper }]}>{w.label}</T>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable onPress={() => setShare((x) => !x)} style={st.share} accessibilityRole="checkbox" accessibilityState={{ checked: share }}>
          <Ionicons name={share ? 'checkbox' : 'square-outline'} size={22} color={share ? C.moss : C.muted} />
          <View style={{ flex: 1 }}>
            <T v="label">Share my number with {b.name}</T>
            <T v="caption">
              {maskPhone(me.phone)} is shown only to this business, only for this enquiry.{kind === 'callback' ? ' Needed for a callback.' : ''}
            </T>
          </View>
        </Pressable>
      </ScrollView>

      <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title={kind === 'callback' ? 'Request callback' : 'Send question'} icon="send" onPress={send} disabled={!valid} />
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  biz: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  kind: { flex: 1, gap: 4, padding: 14, borderRadius: R.lg, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  kindOn: { borderColor: C.moss, backgroundColor: C.mossSoft },
  when: { flex: 1, height: 40, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  whenOn: { backgroundColor: C.ink, borderColor: C.ink },
  whenText: { fontFamily: F.semibold, fontSize: 13, color: C.ink },
  share: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.paper, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
});
