import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { C, F, R } from '../../theme';
import { businesses, me as getMe, useApp } from '../../store/store';
import { BUSINESS_CATEGORIES, cat, ownerSubcatsOf, REVIEW_DAYS } from '../../store/categories';
import { isValidGstin, isValidIndianMobile } from '../../lib/format';
import { locateMe, mapUrl } from '../../lib/location';
import type { CategoryId, Coords } from '../../store/types';
import { Button, Chip, Field, Header, IconButton, T } from '../../components/ui';

const MAX_PHOTOS = 4;

export default function RegisterBusiness() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const existing = edit ? s.businesses.find((b) => b.id === edit && b.ownerId === me.id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<CategoryId | null>(existing?.category ?? null);
  const [subcategory, setSubcategory] = useState<string | undefined>(existing?.subcategory);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [phone, setPhone] = useState(existing?.phone.replace(/^\+91/, '') ?? me.phone.replace(/^\+91/, ''));
  const [address, setAddress] = useState(existing?.address ?? '');
  const [hours, setHours] = useState(existing?.hours ?? '');
  const [gstin, setGstin] = useState(existing?.gstin ?? '');
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [pin, setPin] = useState<{ coords: Coords; area: string } | undefined>(existing ? { coords: existing.coords, area: existing.area } : undefined);
  const [locating, setLocating] = useState(false);
  const [touched, setTouched] = useState(false);
  const [confirmed, setConfirmed] = useState(!!existing);

  const errors = {
    name: name.trim().length < 3 ? 'Enter the name exactly as it appears on your shop board.' : '',
    category: !category ? 'Choose a category.' : !subcategory ? `Choose what kind of ${cat(category).short.toLowerCase()} business it is.` : '',
    description: description.trim().length < 20 ? 'Tell people what you offer (20+ characters).' : '',
    phone: !isValidIndianMobile(phone) ? 'Enter a valid 10-digit mobile number.' : '',
    address: address.trim().length < 8 ? 'Add a full street address with a landmark.' : '',
    pin: !pin ? 'Pin your location while standing at the business.' : '',
    gstin: gstin && !isValidGstin(gstin) ? 'This GSTIN does not look right. Leave it empty if you do not have one.' : '',
    confirm: !confirmed ? 'Please confirm the details are genuine.' : '',
  };
  const valid = Object.values(errors).every((e) => !e);

  const pinHere = async () => {
    setLocating(true);
    const r = await locateMe();
    setLocating(false);
    if (!r.ok) return Alert.alert('Location needed', `${r.reason} A pinned location is required so customers can find you.`);
    setPin(r);
  };

  const addPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.6 });
    if (!r.canceled) setPhotos((p) => [...p, r.assets[0].uri].slice(0, MAX_PHOTOS));
  };

  const submit = () => {
    setTouched(true);
    if (!valid || !category || !pin) {
      Alert.alert('Almost there', 'Please fix the highlighted fields.');
      return;
    }
    const r = businesses.submit(
      {
        name: name.trim(),
        category,
        subcategory,
        description: description.trim(),
        phone: `+91${phone}`,
        address: address.trim(),
        area: pin.area,
        coords: pin.coords,
        hours: hours.trim(),
        gstin: gstin.trim() || undefined,
        photos,
      },
      existing?.id,
    );
    if (!r.ok) return Alert.alert('Could not submit', r.error);
    Alert.alert(
      'Submitted for approval',
      `Thanks! Our team will verify "${name.trim()}" and decide within ${REVIEW_DAYS} days. We'll notify you when it's live on Explore.`,
      [{ text: 'OK', onPress: () => router.replace(`/business/${r.value}`) }],
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title={existing ? 'Edit business' : 'Create business account'} sub={`Reviewed within ${REVIEW_DAYS} days`} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: insets.bottom + 120 }} keyboardShouldPersistTaps="handled">
        <View style={st.note}>
          <Ionicons name="shield-checkmark-outline" size={20} color={C.moss} />
          <T v="caption" style={{ flex: 1, color: C.ink }}>
            Every business is checked by the Local Guy team before it appears on Explore. Use your real shop name and pin the exact location.
          </T>
        </View>

        <Field label="Business name" value={name} onChangeText={setName} placeholder="e.g. Murugan Chaat Corner" maxLength={60} error={touched ? errors.name : ''} />

        <View style={{ gap: 8 }}>
          <T v="label">Category</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BUSINESS_CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                label={c.short}
                icon={c.icon}
                on={category === c.id}
                onPress={() => {
                  if (category !== c.id) setSubcategory(undefined);
                  setCategory(c.id);
                }}
              />
            ))}
          </View>
          {category && (
            <View style={st.subBox}>
              <T v="caption" style={{ fontFamily: F.semibold, color: C.ink }}>
                What kind of {cat(category).short.toLowerCase()}?
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ownerSubcatsOf(category).map((sc) => (
                  <Chip key={sc.id} label={sc.label} on={subcategory === sc.id} onPress={() => setSubcategory(sc.id)} />
                ))}
              </View>
            </View>
          )}
          {touched && !!errors.category && <T style={st.error}>{errors.category}</T>}
        </View>

        <Field label="What do you offer?" value={description} onChangeText={setDescription} placeholder="Your speciality, prices, anything customers should know." multiline maxLength={500} error={touched ? errors.description : ''} />

        {/* Pinned location */}
        <View style={{ gap: 8 }}>
          <T v="label">Pinned location</T>
          {pin ? (
            <View style={st.pin}>
              <View style={st.pinIcon}>
                <Ionicons name="location" size={22} color={C.white} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="label">{pin.area}, Chennai</T>
                <T v="caption">
                  {pin.coords.lat.toFixed(5)}, {pin.coords.lng.toFixed(5)}
                </T>
                <Pressable onPress={() => Linking.openURL(mapUrl(pin.coords))}>
                  <T style={st.link}>Check on Google Maps</T>
                </Pressable>
              </View>
              <IconButton icon="refresh" label="Re-pin" onPress={pinHere} />
            </View>
          ) : (
            <Button title={locating ? 'Getting GPS…' : "Pin my location (I'm at the business)"} icon="locate" v="soft" loading={locating} onPress={pinHere} />
          )}
          <T v="caption">Stand inside or at the entrance of your business so the pin is accurate.</T>
          {touched && !!errors.pin && <T style={st.error}>{errors.pin}</T>}
        </View>

        <Field label="Street address & landmark" value={address} onChangeText={setAddress} placeholder="e.g. Opp. Ambattur railway station, MTH Road" maxLength={120} error={touched ? errors.address : ''} />

        <View style={{ gap: 6 }}>
          <T v="label">Business phone</T>
          <View style={[st.phone, touched && !!errors.phone && { borderColor: C.tomato }]}>
            <T style={{ fontFamily: F.semibold, color: C.muted }}>+91</T>
            <Field value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 10))} keyboardType="number-pad" placeholder="98765 43210" style={{ borderWidth: 0, flex: 1, paddingHorizontal: 0 }} />
          </View>
          {touched && !!errors.phone && <T style={st.error}>{errors.phone}</T>}
        </View>

        <Field label="Opening hours" value={hours} onChangeText={setHours} placeholder="e.g. 9:00 am – 9:00 pm, closed Sunday" maxLength={80} />

        <Field
          label="GSTIN (optional)"
          value={gstin}
          onChangeText={(t) => setGstin(t.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15))}
          placeholder="33ABCDE1234F1Z5"
          autoCapitalize="characters"
          hint="Not mandatory. Adding it helps us verify you faster."
          error={touched ? errors.gstin : ''}
        />

        <View style={{ gap: 8 }}>
          <T v="label">Photos (optional)</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {photos.map((p) => (
              <View key={p}>
                <Image source={{ uri: p }} style={st.photo} />
                <Pressable onPress={() => setPhotos((xs) => xs.filter((x) => x !== p))} style={st.photoX} accessibilityLabel="Remove photo">
                  <Ionicons name="close" size={14} color={C.white} />
                </Pressable>
              </View>
            ))}
            {photos.length < MAX_PHOTOS && (
              <Pressable onPress={addPhoto} style={[st.photo, st.addPhoto]}>
                <Ionicons name="camera-outline" size={24} color={C.muted} />
                <T v="caption" style={{ fontSize: 12 }}>
                  Add
                </T>
              </Pressable>
            )}
          </ScrollView>
          <T v="caption">A photo of your shop board helps the team verify you faster.</T>
        </View>

        <Pressable onPress={() => setConfirmed((c) => !c)} style={st.confirm} accessibilityRole="checkbox" accessibilityState={{ checked: confirmed }}>
          <Ionicons name={confirmed ? 'checkbox' : 'square-outline'} size={22} color={confirmed ? C.moss : C.muted} />
          <T v="caption" style={{ flex: 1, color: C.ink }}>
            I confirm this is a genuine business that I own or manage, and the name and location are correct.
          </T>
        </Pressable>
        {touched && !!errors.confirm && <T style={st.error}>{errors.confirm}</T>}
      </ScrollView>

      <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title={existing ? 'Resubmit for approval' : 'Submit for approval'} icon="send" onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  note: { flexDirection: 'row', gap: 10, backgroundColor: C.mossSoft, padding: 14, borderRadius: R.md },
  error: { fontFamily: F.medium, fontSize: 12, color: C.tomatoDeep },
  subBox: { gap: 10, padding: 12, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, marginTop: 4 },
  pin: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 12 },
  pinIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center' },
  link: { fontFamily: F.semibold, fontSize: 13, color: C.moss, marginTop: 4 },
  phone: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.md, backgroundColor: C.white, paddingLeft: 14 },
  photo: { width: 96, height: 96, borderRadius: R.md },
  addPhoto: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center', gap: 2 },
  photoX: { position: 'absolute', right: 6, top: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: C.overlay, alignItems: 'center', justifyContent: 'center' },
  confirm: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.paper, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
});
