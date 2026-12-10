import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, TAGLINE } from '../../theme';
import { Button, T } from '../../components/ui';

const POINTS = [
  { icon: 'chatbubbles-outline' as const, text: 'Ask the locals anything. The best answers rise to the top.' },
  { icon: 'storefront-outline' as const, text: 'Find genuine local businesses, ranked by real, verified votes.' },
  { icon: 'shield-checkmark-outline' as const, text: 'Every person is verified by OTP. One number, one account.' },
];

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.wrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={st.sun} />
      <View style={st.ring} />

      <View style={st.brand}>
        <View style={st.mark}>
          <View style={st.markSun} />
        </View>
        <T style={st.word}>
          Local <T style={[st.word, st.wordAccent]}>Guy</T>
        </T>
      </View>

      <View style={{ marginTop: 'auto' }}>
        <T v="eyebrow" style={{ color: 'rgba(245,240,230,0.65)' }}>
          {TAGLINE} · Chennai
        </T>
        <T style={st.headline}>
          Your city has answers. <T style={[st.headline, { fontFamily: F.displayItalic, color: C.sun }]}>Ask a local.</T>
        </T>

        <View style={{ gap: 14, marginTop: 28 }}>
          {POINTS.map((p) => (
            <View key={p.text} style={st.point}>
              <View style={st.pointIcon}>
                <Ionicons name={p.icon} size={18} color={C.sun} />
              </View>
              <T style={st.pointText}>{p.text}</T>
            </View>
          ))}
        </View>

        <Button title="Get started" icon="arrow-forward" onPress={() => router.push('/phone')} style={{ marginTop: 36 }} />
        <T v="caption" style={{ color: 'rgba(245,240,230,0.55)', textAlign: 'center', marginTop: 14 }}>
          By continuing you agree to our{' '}
          <T v="caption" style={{ color: C.sun, textDecorationLine: 'underline' }} onPress={() => router.push('/terms')}>
            Terms & Privacy
          </T>
          .
        </T>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.moss, paddingHorizontal: 24, overflow: 'hidden' },
  sun: { position: 'absolute', right: -90, top: -70, width: 260, height: 260, borderRadius: 130, backgroundColor: C.sun },
  ring: { position: 'absolute', left: -120, top: 220, width: 260, height: 260, borderRadius: 130, borderWidth: 36, borderColor: C.mossDeep },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.paper },
  markSun: { position: 'absolute', right: 2, top: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: C.tomato },
  word: { fontFamily: F.display, fontSize: 26, color: C.paper },
  wordAccent: { fontFamily: F.displayItalic, color: C.sun },
  headline: { fontFamily: F.display, fontSize: 40, lineHeight: 44, color: C.paper, marginTop: 12 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.15)', alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, color: 'rgba(245,240,230,0.88)', fontFamily: F.body, fontSize: 15, lineHeight: 21 },
});
