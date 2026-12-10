import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { C, F, R } from '../../theme';
import { auth, useApp } from '../../store/store';
import { CATEGORIES, CHENNAI_AREAS } from '../../store/categories';
import { locateMe } from '../../lib/location';
import type { CategoryId, Coords } from '../../store/types';
import { Avatar, Button, Chip, Field, T } from '../../components/ui';
import { TERMS_VERSION } from '../../lib/terms';

export default function Setup() {
  const insets = useSafeAreaInsets();
  const { otp } = useApp();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string>();
  const [area, setArea] = useState('');
  const [coords, setCoords] = useState<Coords>();
  const [locating, setLocating] = useState(false);
  const [interests, setInterests] = useState<CategoryId[]>([]);
  const [touched, setTouched] = useState(false);

  if (!otp?.verified) {
    return (
      <View style={{ flex: 1, padding: 24, paddingTop: insets.top + 40 }}>
        <T v="title">Please verify your number first.</T>
        <Button title="Verify number" onPress={() => router.replace('/phone')} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const pickAvatar = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!r.canceled) setAvatar(r.assets[0].uri);
  };

  const useGps = async () => {
    setLocating(true);
    const r = await locateMe();
    setLocating(false);
    if (!r.ok) return Alert.alert('Location', `${r.reason} You can pick your area from the list instead.`);
    setCoords(r.coords);
    setArea(r.area);
  };

  const pickArea = (a: (typeof CHENNAI_AREAS)[number]) => {
    setArea(a.name);
    setCoords({ lat: a.lat, lng: a.lng });
  };

  const [agreed, setAgreed] = useState(false);

  const toggle = (id: CategoryId) => setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  const errors = {
    name: name.trim().length < 2 ? 'Please enter your name.' : '',
    area: !area || !coords ? 'Choose your area so we can show what is near you.' : '',
    interests: interests.length === 0 ? 'Pick at least one interest.' : '',
    terms: !agreed ? 'Please agree to the Terms & Privacy to continue.' : '',
  };
  const valid = !errors.name && !errors.area && !errors.interests && !errors.terms;

  const submit = () => {
    setTouched(true);
    if (!valid || !coords) return;
    const r = auth.createAccount({ name: name.trim(), area, coords, interests, avatar, termsVersion: TERMS_VERSION });
    if (!r.ok) return Alert.alert('Could not create account', r.error, [{ text: 'OK', onPress: () => router.replace('/phone') }]);
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: 140, gap: 28 }} keyboardShouldPersistTaps="handled">
        <View>
          <View style={st.verifiedTag}>
            <Ionicons name="checkmark-circle" size={15} color={C.moss} />
            <T style={st.verifiedText}>{otp.phone} verified</T>
          </View>
          <T v="display" style={{ marginTop: 14 }}>
            Set up your profile
          </T>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={pickAvatar} accessibilityLabel="Add profile photo">
            <Avatar user={{ id: 'new', name: name || '?', avatar }} size={76} />
            <View style={st.cam}>
              <Ionicons name="camera" size={14} color={C.white} />
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Field label="Your name" value={name} onChangeText={setName} placeholder="As your neighbours know you" maxLength={40} error={touched ? errors.name : ''} />
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <T v="label">Your area in Chennai</T>
          <Button title={locating ? 'Finding you…' : 'Use my current location'} icon="locate" v="soft" onPress={useGps} loading={locating} />
          <View style={st.wrapRow}>
            {CHENNAI_AREAS.map((a) => (
              <Chip key={a.name} label={a.name} on={area === a.name} onPress={() => pickArea(a)} />
            ))}
          </View>
          {touched && !!errors.area && <T style={st.error}>{errors.area}</T>}
        </View>

        <View style={{ gap: 10 }}>
          <T v="label">What are you interested in?</T>
          <T v="caption">Your home feed puts these first, closest to you.</T>
          <View style={st.wrapRow}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.short} icon={c.icon} on={interests.includes(c.id)} onPress={() => toggle(c.id)} />
            ))}
          </View>
          {touched && !!errors.interests && <T style={st.error}>{errors.interests}</T>}
        </View>

        <View style={{ gap: 8 }}>
          <Pressable onPress={() => setAgreed((a) => !a)} style={st.agree} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
            <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={agreed ? C.moss : C.muted} />
            <T style={{ flex: 1, lineHeight: 21 }}>
              I have read and agree to the{' '}
              <T style={st.link} onPress={() => router.push('/terms')}>
                Terms & Privacy
              </T>
              , including the Note from Vinnora that news posted by users may or may not be true and that I should verify it on trusted sources.
            </T>
          </Pressable>
          {touched && !!errors.terms && <T style={st.error}>{errors.terms}</T>}
        </View>
      </ScrollView>

      <View style={[st.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button title="Join Local Guy" icon="arrow-forward" onPress={submit} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  agree: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  link: { fontFamily: F.semibold, color: C.moss, textDecorationLine: 'underline' },
  verifiedTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.mossSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: R.pill },
  verifiedText: { fontFamily: F.semibold, fontSize: 12, color: C.moss },
  cam: { position: 'absolute', right: 0, bottom: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.paper },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { fontFamily: F.medium, fontSize: 12, color: C.tomatoDeep },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.paper, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
});
