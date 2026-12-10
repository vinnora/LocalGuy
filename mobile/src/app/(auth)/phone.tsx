import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, F, R } from '../../theme';
import { auth } from '../../store/store';
import { isValidIndianMobile } from '../../lib/format';
import { Button, IconButton, T } from '../../components/ui';

export default function Phone() {
  const insets = useSafeAreaInsets();
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const valid = isValidIndianMobile(digits);

  const submit = () => {
    if (!valid) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const r = auth.requestOtp(`+91${digits}`);
    if (!r.ok) return setError(r.error);
    router.push({ pathname: '/otp', params: { existing: r.value?.existing ? '1' : '0' } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[st.wrap, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <IconButton icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
        <T v="display" style={{ marginTop: 24 }}>
          What's your mobile number?
        </T>
        <T v="caption" style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
          We'll send a one-time code to verify it's you. Each number can have only one Local Guy account.
        </T>

        <View style={[st.inputRow, error ? { borderColor: C.tomato } : null]}>
          <View style={st.cc}>
            <T style={st.flag}>🇮🇳</T>
            <T style={st.ccText}>+91</T>
          </View>
          <TextInput
            value={digits}
            onChangeText={(t) => {
              setDigits(t.replace(/\D/g, '').slice(0, 10));
              setError('');
            }}
            placeholder="98765 43210"
            placeholderTextColor={C.faint}
            keyboardType="number-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            autoFocus
            maxLength={10}
            style={st.input}
            onSubmitEditing={submit}
            accessibilityLabel="Mobile number"
          />
          {valid && <Ionicons name="checkmark-circle" size={22} color={C.moss} />}
        </View>
        {!!error && <T style={st.error}>{error}</T>}

        <View style={{ marginTop: 'auto', gap: 12 }}>
          <View style={st.note}>
            <Ionicons name="lock-closed-outline" size={16} color={C.muted} />
            <T v="caption" style={{ flex: 1 }}>
              Your number is never shown on your profile. Other people only see your name and area.
            </T>
          </View>
          <Button title="Send OTP" onPress={submit} disabled={digits.length < 10} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 20, backgroundColor: C.paper },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 32, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, borderRadius: R.lg, paddingRight: 14, height: 62 },
  cc: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRightWidth: 1, borderRightColor: C.line, height: '60%' },
  flag: { fontSize: 18 },
  ccText: { fontFamily: F.semibold, fontSize: 18, color: C.ink },
  input: { flex: 1, fontFamily: F.semibold, fontSize: 20, letterSpacing: 1.5, color: C.ink, paddingHorizontal: 14 },
  error: { fontFamily: F.medium, fontSize: 13, color: C.tomatoDeep, marginTop: 8 },
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4 },
});
