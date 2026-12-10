import { useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { C, F, R, type IconName } from '../../theme';
import { businesses, businessVotes, customerPhotos, enquiries, MAX_PHOTOS_PER_CUSTOMER, me as getMe, useApp, userById } from '../../store/store';
import { cat, subcat } from '../../store/categories';
import { compact, distanceKm, formatKm, longDate, timeAgo } from '../../lib/format';
import { directionsUrl } from '../../lib/location';
import type { CustomerPhoto, Enquiry } from '../../store/types';
import { Avatar, Button, CategoryPill, Empty, Header, IconButton, T, Verified } from '../../components/ui';

export default function BusinessDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const s = useApp();
  const me = getMe(s)!;
  const [viewer, setViewer] = useState<number | null>(null);
  const b = s.businesses.find((x) => x.id === id);

  if (!b) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Business" />
        <View style={{ padding: 20 }}>
          <Empty icon="storefront-outline" title="This listing is no longer available" />
        </View>
      </View>
    );
  }

  const c = cat(b.category);
  const sc = subcat(b.category, b.subcategory);
  const owner = userById(s, b.ownerId);
  const mine = b.ownerId === me.id;
  const voted = b.voters.includes(me.id);
  const votes = businessVotes(b);
  const dist = formatKm(distanceKm(me.coords, b.coords));
  const canSee = b.status === 'approved' || mine || me.isAdmin;
  const live = b.status === 'approved';
  const photos = s.customerPhotos.filter((p) => p.businessId === b.id).sort((x, y) => y.createdAt - x.createdAt);
  const myOpenEnquiry = s.enquiries.find((e) => e.businessId === b.id && e.fromId === me.id && e.status !== 'closed');
  const newEnquiries = mine ? s.enquiries.filter((e) => e.businessId === b.id && e.status === 'new').length : 0;
  const takesEnquiries = live && !b.isPublicPlace;

  if (!canSee) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper }}>
        <Header title="Business" />
        <View style={{ padding: 20 }}>
          <Empty icon="time-outline" title="Not live yet" body="This business is waiting for approval." />
        </View>
      </View>
    );
  }

  const vote = () => {
    const r = businesses.toggleVote(b.id);
    if (!r.ok) return Alert.alert('Vote', r.error);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const share = () =>
    Share.share({
      message: `${b.name}${sc ? ` (${sc.label})` : ''}, ${b.area}. ${compact(votes)} verified votes on Local Guy.\n${directionsUrl(b.coords)}`,
    }).catch(() => {});

  const addPhotos = () => {
    const pick = async (camera: boolean) => {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return Alert.alert('Camera', 'Camera permission is needed to take a photo.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
      const r = camera
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync({ ...opts, allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS_PER_CUSTOMER });
      if (r.canceled) return;
      const res = customerPhotos.add(b.id, r.assets.map((a) => a.uri));
      if (!res.ok) Alert.alert('Photos', res.error);
    };
    Alert.alert('Add photos', `Share real photos from your visit (up to ${MAX_PHOTOS_PER_CUSTOMER}).`, [
      { text: 'Take photo', onPress: () => pick(true) },
      { text: 'Choose from gallery', onPress: () => pick(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Hero */}
        <View style={[st.hero, { backgroundColor: c.bg, paddingTop: insets.top }]}>
          {b.photos[0] ? (
            <Image source={{ uri: b.photos[0] }} style={StyleSheet.absoluteFill} />
          ) : (
            <>
              <View style={[st.blob, { backgroundColor: c.fg }]} />
              <Ionicons name={c.icon} size={96} color={c.fg} style={{ position: 'absolute', right: 28, bottom: 26, opacity: 0.85 }} />
            </>
          )}
          <View style={st.heroBar}>
            <IconButton icon="chevron-back" label="Back" bg={C.card} onPress={() => router.back()} />
            <IconButton icon="paper-plane-outline" label="Share" bg={C.card} onPress={share} />
          </View>
        </View>

        <View style={{ padding: 20, gap: 14 }}>
          {!live && (
            <View style={[st.banner, b.status === 'pending' ? { backgroundColor: C.sunSoft } : { backgroundColor: C.tomatoSoft }]}>
              <Ionicons name={b.status === 'pending' ? 'time-outline' : 'alert-circle-outline'} size={18} color={b.status === 'pending' ? '#8A5A00' : C.tomatoDeep} />
              <T v="caption" style={{ flex: 1, color: C.ink }}>
                {b.status === 'pending'
                  ? `Under review. Our team will decide by ${longDate(b.reviewDueAt)}. It isn't visible to others yet.`
                  : `Not approved${b.rejectReason ? `: ${b.rejectReason}` : ''}. Edit and resubmit.`}
              </T>
            </View>
          )}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <CategoryPill id={b.category} />
            {sc && (
              <View style={[st.subPill, { borderColor: c.fg }]}>
                <T style={[st.subPillText, { color: c.fg }]}>{sc.label}</T>
              </View>
            )}
            {live && (
              <View style={st.verifiedPill}>
                <Ionicons name={b.isPublicPlace ? 'flag' : 'shield-checkmark'} size={13} color={C.moss} />
                <T style={st.verifiedText}>{b.isPublicPlace ? 'Public place' : 'Verified business'}</T>
              </View>
            )}
          </View>

          <T v="display" style={{ fontSize: 30, lineHeight: 34 }}>
            {b.name}
          </T>

          {/* Votes block */}
          <View style={st.voteCard}>
            <View style={{ flex: 1 }}>
              <T style={st.voteNum}>{compact(votes)}</T>
              <T v="caption">verified votes from OTP-verified locals</T>
            </View>
            {!mine && live && (
              <Pressable onPress={vote} style={[st.voteBtn, voted && st.voteBtnOn]} accessibilityRole="button" accessibilityState={{ selected: voted }}>
                <Ionicons name={voted ? 'arrow-up-circle' : 'arrow-up-circle-outline'} size={22} color={voted ? C.white : C.moss} />
                <T style={[st.voteBtnText, voted && { color: C.white }]}>{voted ? 'Voted' : 'Vote'}</T>
              </Pressable>
            )}
          </View>
          {mine && <T v="caption">You can't vote for your own business. Ask your genuine customers to vote instead.</T>}

          {/* Owner: enquiries inbox */}
          {mine && live && (
            <Pressable onPress={() => router.push({ pathname: '/business/enquiries', params: { id: b.id } })} style={st.inboxRow}>
              <Ionicons name="mail-unread-outline" size={22} color={C.ink} />
              <View style={{ flex: 1 }}>
                <T v="label">Enquiries & callbacks</T>
                <T v="caption">{newEnquiries ? `${newEnquiries} new, waiting for you` : 'No new enquiries'}</T>
              </View>
              {newEnquiries > 0 && (
                <View style={st.count}>
                  <T style={st.countText}>{newEnquiries}</T>
                </View>
              )}
              <Ionicons name="chevron-forward" size={16} color={C.faint} />
            </Pressable>
          )}

          {/* Customer: open enquiry status */}
          {myOpenEnquiry && <EnquiryStatus e={myOpenEnquiry} />}

          <T style={{ fontSize: 16, lineHeight: 24, color: C.ink }}>{b.description}</T>

          <View style={st.info}>
            <Info icon="location-outline" label={b.address} sub={`${b.area} · ${dist} away`} />
            <Info icon="time-outline" label={b.hours || 'Hours not added'} />
            {!!b.phone && <Info icon="call-outline" label={b.phone} />}
            {!!b.gstin && <Info icon="document-text-outline" label={`GSTIN ${b.gstin}`} />}
          </View>

          {b.photos.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {b.photos.map((p) => (
                <Image key={p} source={{ uri: p }} style={{ width: 140, height: 110, borderRadius: R.md }} />
              ))}
            </ScrollView>
          )}

          {/* Customer photos */}
          {live && (
            <View style={{ gap: 10, marginTop: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T v="heading" style={{ flex: 1 }}>
                  Photos from customers{photos.length ? ` · ${photos.length}` : ''}
                </T>
                {!mine && (
                  <Pressable onPress={addPhotos} hitSlop={8} style={st.addLink}>
                    <Ionicons name="camera-outline" size={17} color={C.moss} />
                    <T style={st.addLinkText}>Add</T>
                  </Pressable>
                )}
              </View>
              {photos.length === 0 ? (
                <Pressable onPress={mine ? undefined : addPhotos} style={st.photoEmpty}>
                  <Ionicons name="images-outline" size={26} color={C.muted} />
                  <T v="caption" style={{ textAlign: 'center' }}>
                    {mine ? 'Photos your customers add will show up here.' : 'No photos yet. Been here? Be the first to add one.'}
                  </T>
                </Pressable>
              ) : (
                <View style={st.photoGrid}>
                  {photos.slice(0, 6).map((p, i) => (
                    <Pressable key={p.id} onPress={() => setViewer(i)} style={st.photoCell} accessibilityLabel={`Photo ${i + 1}`}>
                      <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} />
                      {i === 5 && photos.length > 6 && (
                        <View style={st.more}>
                          <T style={st.moreText}>+{photos.length - 6}</T>
                        </View>
                      )}
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}

          {!b.isPublicPlace && owner && (
            <Pressable onPress={() => !mine && router.push(`/user/${owner.id}`)} style={st.owner}>
              <Avatar user={owner} size={40} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <T v="label">{mine ? 'You' : owner.name}</T>
                  <Verified size={13} />
                </View>
                <T v="caption">Owner · {owner.area}</T>
              </View>
              {!mine && <Ionicons name="chevron-forward" size={16} color={C.faint} />}
            </Pressable>
          )}

          {mine && (
            <Button title={b.status === 'rejected' ? 'Edit & resubmit' : 'Edit details'} v="ghost" icon="create-outline" onPress={() => router.push({ pathname: '/business/register', params: { edit: b.id } })} />
          )}
        </View>
      </ScrollView>

      {/* Action bar */}
      <View style={[st.actions, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {takesEnquiries && !mine && (
          <Button
            title={myOpenEnquiry ? 'Enquiry sent' : 'Enquire'}
            icon={myOpenEnquiry ? 'checkmark' : 'chatbox-ellipses-outline'}
            v={myOpenEnquiry ? 'soft' : 'primary'}
            onPress={() => (myOpenEnquiry ? Alert.alert('Enquiry sent', 'You already have an open enquiry with this business. You can withdraw it from the status card.') : router.push({ pathname: '/business/enquire', params: { id: b.id } }))}
            style={{ flex: 1 }}
          />
        )}
        {!!b.phone && !mine && <Button title="Call" icon="call" v="dark" onPress={() => Linking.openURL(`tel:${b.phone}`)} style={{ flex: takesEnquiries ? 0 : 1, paddingHorizontal: 18 }} />}
        {takesEnquiries && !mine ? (
          <Pressable onPress={() => Linking.openURL(directionsUrl(b.coords))} style={st.dirBtn} accessibilityLabel="Directions">
            <Ionicons name="navigate" size={20} color={C.ink} />
          </Pressable>
        ) : (
          <Button title="Directions" icon="navigate" v={mine ? 'dark' : 'primary'} onPress={() => Linking.openURL(directionsUrl(b.coords))} style={{ flex: 1 }} />
        )}
      </View>

      <PhotoViewer photos={photos} index={viewer} onClose={() => setViewer(null)} onIndex={setViewer} />
    </View>
  );
}

const WHEN_LABEL = { now: 'as soon as possible', morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening' } as const;

function EnquiryStatus({ e }: { e: Enquiry }) {
  const contacted = e.status === 'contacted';
  return (
    <View style={[st.enqCard, contacted && { backgroundColor: C.mossSoft }]}>
      <Ionicons name={contacted ? 'checkmark-circle' : 'time-outline'} size={20} color={contacted ? C.moss : '#8A5A00'} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="label">{contacted ? 'The business has contacted you' : e.kind === 'callback' ? 'Callback requested' : 'Question sent'}</T>
        <T v="caption">
          {e.kind === 'callback' ? `They'll call you ${WHEN_LABEL[e.preferredTime]}` : 'They will reply by phone'} · sent {timeAgo(e.createdAt)} ago
        </T>
        <Pressable
          onPress={() =>
            Alert.alert('Withdraw enquiry?', 'The business will no longer see it as open.', [
              { text: 'Keep', style: 'cancel' },
              { text: 'Withdraw', style: 'destructive', onPress: () => enquiries.setStatus(e.id, 'closed') },
            ])
          }
        >
          <T style={{ fontFamily: F.semibold, fontSize: 13, color: C.tomatoDeep, marginTop: 4 }}>{contacted ? 'Close' : 'Withdraw'}</T>
        </Pressable>
      </View>
    </View>
  );
}

function PhotoViewer({ photos, index, onClose, onIndex }: { photos: CustomerPhoto[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const s = useApp();
  const me = getMe(s);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (index === null || !photos[index]) return null;
  const p = photos[index];
  const by = userById(s, p.uploaderId);
  const canDelete = !!me && (p.uploaderId === me.id || !!me.isAdmin);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <View style={[st.viewerBar, { paddingTop: insets.top + 8 }]}>
          <IconButton icon="close" color={C.white} label="Close" onPress={onClose} />
          <T style={{ color: C.white, fontFamily: F.semibold, flex: 1, textAlign: 'center' }}>
            {index + 1} / {photos.length}
          </T>
          {canDelete ? (
            <IconButton
              icon="trash-outline"
              color={C.white}
              label="Delete photo"
              onPress={() =>
                Alert.alert('Delete photo?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      customerPhotos.remove(p.id);
                      if (photos.length <= 1) onClose();
                      else onIndex(Math.max(0, index - 1));
                    },
                  },
                ])
              }
            />
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>
        <Pressable style={{ flex: 1, justifyContent: 'center' }} onPress={() => onIndex((index + 1) % photos.length)}>
          <Image source={{ uri: p.uri }} style={{ width, height: width * 1.2 }} resizeMode="contain" />
        </Pressable>
        <View style={[st.viewerFoot, { paddingBottom: insets.bottom + 16 }]}>
          <Avatar user={by} size={32} />
          <View style={{ flex: 1 }}>
            <T style={{ color: C.white, fontFamily: F.semibold }}>{by?.id === me?.id ? 'You' : by?.name ?? 'A customer'}</T>
            <T style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>Added {timeAgo(p.createdAt)} ago · tap photo for next</T>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Info({ icon, label, sub }: { icon: IconName; label: string; sub?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 10 }}>
      <Ionicons name={icon} size={20} color={C.muted} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <T>{label}</T>
        {sub && <T v="caption">{sub}</T>}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { height: 260, overflow: 'hidden' },
  blob: { position: 'absolute', left: -60, bottom: -90, width: 240, height: 240, borderRadius: 120, opacity: 0.2 },
  heroBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8 },
  banner: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: R.md, alignItems: 'center' },
  subPill: { borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4 },
  subPillText: { fontFamily: F.semibold, fontSize: 12 },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.mossSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: R.pill },
  verifiedText: { fontFamily: F.semibold, fontSize: 12, color: C.moss },
  voteCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 16 },
  voteNum: { fontFamily: F.display, fontSize: 32, color: C.moss, lineHeight: 36 },
  voteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: C.moss, borderRadius: R.pill, paddingHorizontal: 16, height: 46 },
  voteBtnOn: { backgroundColor: C.moss },
  voteBtnText: { fontFamily: F.semibold, fontSize: 15, color: C.moss },
  inboxRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: R.lg, backgroundColor: C.sunSoft },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: C.tomato, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countText: { color: C.white, fontFamily: F.bold, fontSize: 12 },
  enqCard: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: R.lg, backgroundColor: C.sunSoft },
  info: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, paddingHorizontal: 14, paddingVertical: 4 },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addLinkText: { fontFamily: F.semibold, fontSize: 14, color: C.moss },
  photoEmpty: { alignItems: 'center', gap: 8, padding: 20, borderRadius: R.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  photoCell: { width: '32.4%', aspectRatio: 1, borderRadius: R.sm, overflow: 'hidden', backgroundColor: C.line },
  more: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  moreText: { color: C.white, fontFamily: F.display, fontSize: 22 },
  owner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: C.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  dirBtn: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  viewerBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  viewerFoot: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
});
