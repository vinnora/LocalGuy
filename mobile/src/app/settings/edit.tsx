import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { C } from '../../theme';
import { me as getMe, updateMe, useApp } from '../../store/store';
import { CATEGORIES, CHENNAI_AREAS } from '../../store/categories';
import { locateMe } from '../../lib/location';
import type { CategoryId, Coords } from '../../store/types';
import { Avatar, Button, Chip, Field, Header, T } from '../../components/ui';

export default function EditProfile() {
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [avatar, setAvatar] = useState(me.avatar);
  const [area, setArea] = useState(me.area);
  const [coords, setCoords] = useState<Coords>(me.coords);
  const [interests, setInterests] = useState<CategoryId[]>(me.interests);
  const [locating, setLocating] = useState(false);

  const valid = name.trim().length >= 2 && interests.length > 0;

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!r.canceled) setAvatar(r.assets[0].uri);
  };

  const gps = async () => {
    setLocating(true);
    const r = await locateMe();
    setLocating(false);
    if (!r.ok) return Alert.alert('Location', r.reason);
    setCoords(r.coords);
    setArea(r.area);
  };

  const save = () => {
    if (!valid) return;
    updateMe({ name: name.trim(), bio: bio.trim(), avatar, area, coords, interests });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Header title="Edit profile" right={<Button title="Save" small onPress={save} disabled={!valid} />} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10 }}>
          <Pressable onPress={pick} accessibilityLabel="Change photo">
            <Avatar user={{ ...me, name, avatar }} size={92} />
            <View style={st.cam}>
              <Ionicons name="camera" size={15} color={C.white} />
            </View>
          </Pressable>
          {avatar && (
            <Pressable onPress={() => setAvatar(undefined)}>
              <T v="caption">Remove photo</T>
            </Pressable>
          )}
        </View>

        <Field label="Name" value={name} onChangeText={setName} maxLength={40} />
        <Field label="Bio" value={bio} onChangeText={setBio} multiline maxLength={160} placeholder="A line about you and your neighbourhood." hint={`${bio.length}/160`} />

        <View style={{ gap: 10 }}>
          <T v="label">Area</T>
          <Button title={locating ? 'Finding you…' : 'Use my current location'} icon="locate" v="soft" small loading={locating} onPress={gps} />
          <View style={st.wrap}>
            {CHENNAI_AREAS.map((a) => (
              <Chip
                key={a.name}
                label={a.name}
                on={area === a.name}
                onPress={() => {
                  setArea(a.name);
                  setCoords({ lat: a.lat, lng: a.lng });
                }}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <T v="label">Interests</T>
          <View style={st.wrap}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.short} icon={c.icon} on={interests.includes(c.id)} onPress={() => setInterests((xs) => (xs.includes(c.id) ? xs.filter((x) => x !== c.id) : [...xs, c.id]))} />
            ))}
          </View>
          {interests.length === 0 && <T v="caption">Pick at least one.</T>}
        </View>

        <T v="caption">Your mobile number can't be changed here. It's tied to your verified account.</T>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  cam: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.paper },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
