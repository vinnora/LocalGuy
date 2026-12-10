import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from '../../theme';
import { auth, DEMO_MODE, DEMO_OTP, useApp } from '../../store/store';
import { Button, IconButton, T } from '../../components/ui';

const LEN = 6;
const RESEND_AFTER = 30;

export default function Otp() {
  const insets = useSafeAreaInsets();
  const { otp } = useApp();
  const { existing } = useLocalSearchParams<{ existing?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [wait, setWait] = useState(RESEND_AFTER);
  const input = useRef<TextInputInstance>(null);

  useEffect(() => {
    const t = setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const verify = (c: string) => {
    const r = auth.verifyOtp(c);
    if (!r.ok) {
      setError(r.error);
      setCode('');
      return;
    }
    if (r.value?.signedIn) router.replace('/');
    else router.replace('/setup');
  };

  if (!otp) {
    return (
      <View style={[st.wrap, { paddingTop: insets.top + 40 }]}>
        <T v="title">Session expired</T>
        <Button title="Start again" onPress={() => router.replace('/phone')} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const pretty = `${otp.phone.slice(0, 3)} ${otp.phone.slice(3, 8)} ${otp.phone.slice(8)}`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[st.wrap, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        <T v="display" style={{ marginTop: 24 }}>
          {existing === '1' ? 'Welcome back!' : 'Enter the code'}
        </T>
        <T v="caption" style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
          We sent a 6-digit code to <T style={{ fontFamily: F.semibold, color: C.ink }}>{pretty}</T>.{' '}
          {existing === '1' ? 'This number already has an account, so you will be signed in to it.' : ''}
        </T>

        <Pressable onPress={() => input.current?.focus()} style={st.boxes} accessibilityLabel="One-time code">
          {Array.from({ length: LEN }).map((_, i) => {
            const filled = i < code.length;
            const active = i === code.length;
            return (
              <View key={i} style={[st.box, filled && st.boxFilled, active && st.boxActive, !!error && { borderColor: C.tomato }]}>
                <T style={st.digit}>{code[i] ?? ''}</T>
              </View>
            );
          })}
        </Pressable>
        <TextInput
          ref={input}
          value={code}
          onChangeText={(t) => {
            const v = t.replace(/\D/g, '').slice(0, LEN);
            setCode(v);
            setError('');
            if (v.length === LEN) verify(v);
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus
          maxLength={LEN}
          style={st.hidden}
        />
        {!!error && <T style={st.error}>{error}</T>}

        {DEMO_MODE && (
          <View style={st.demo}>
            <T v="caption" style={{ color: '#8A5A00' }}>
              Demo mode: no SMS is sent. Use code <T style={{ fontFamily: F.bold, color: '#8A5A00' }}>{DEMO_OTP}</T>.
            </T>
          </View>
        )}

        <View style={{ marginTop: 'auto', alignItems: 'center', gap: 14 }}>
          <Pressable
            disabled={wait > 0}
            onPress={() => {
              auth.requestOtp(otp.phone);
              setWait(RESEND_AFTER);
              setCode('');
              setError('');
            }}
          >
            <T style={[st.resend, wait > 0 && { color: C.faint }]}>{wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}</T>
          </Pressable>
          <Button title="Verify" onPress={() => verify(code)} disabled={code.length < LEN} style={{ alignSelf: 'stretch' }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 20, backgroundColor: C.paper },
  boxes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 32 },
  box: { width: 48, height: 58, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  boxFilled: { borderColor: C.ink },
  boxActive: { borderColor: C.moss, borderWidth: 2 },
  digit: { fontFamily: F.semibold, fontSize: 24, color: C.ink },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  error: { fontFamily: F.medium, fontSize: 13, color: C.tomatoDeep, marginTop: 12 },
  demo: { marginTop: 20, padding: 12, borderRadius: R.md, backgroundColor: C.sunSoft },
  resend: { fontFamily: F.semibold, fontSize: 14, color: C.moss },
});
