import { ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C, R } from '../theme';
import { TERMS_VERSION, VINNORA_NOTE } from '../lib/terms';
import { Header, T } from '../components/ui';

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '1. Your account',
    body: [
      'One mobile number can have only one Local Guy account. We verify your number with a one-time code (OTP) when you create the account.',
      'Use your real name. Fake accounts, and accounts made to add votes, will be removed.',
    ],
  },
  {
    title: '2. Votes, questions and answers',
    body: [
      'Only verified users can vote, and each person gets one vote. Vote only for places you have actually visited and answers you believe are right.',
      'Paid, traded or fake votes are not allowed and will be removed.',
    ],
  },
  {
    title: '3. Businesses',
    body: [
      'Businesses are listed only after an admin approves them, usually within 3 days. The name and pinned location must be genuine. GST details are optional.',
      'Owners cannot vote for their own business.',
    ],
  },
  {
    title: '4. Privacy',
    body: [
      'Your mobile number is not shown to other users. A business sees it only when you ask for a callback and choose to share it.',
      'We use your area or location to show what is near you. Photos and posts you add are visible to other users. You can delete your posts and your account at any time from Profile.',
    ],
  },
  {
    title: '6. What you post',
    body: ['Be kind and honest. Do not post hate, threats, private information about others, or news you know is false. Posts that break these rules may be removed.'],
  },
];

export default function Terms() {
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Header title="Terms & Privacy" sub={`Last updated ${TERMS_VERSION}`} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 22 }}>
        <T v="caption">These terms apply to everyone who uses Local Guy, an app by Vinnora. By creating an account you agree to them.</T>
        {SECTIONS.slice(0, 4).map((s) => (
          <Section key={s.title} {...s} />
        ))}

        <View style={{ gap: 10 }}>
          <T v="heading">5. News: a note from Vinnora</T>
          <View style={st.note}>
            <Ionicons name="warning-outline" size={18} color="#8A5A00" style={{ marginTop: 1 }} />
            <T style={{ flex: 1, color: C.ink, lineHeight: 22 }}>{VINNORA_NOTE}</T>
          </View>
        </View>

        <Section {...SECTIONS[4]} />
      </ScrollView>
    </View>
  );
}

function Section({ title, body }: { title: string; body: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      <T v="heading">{title}</T>
      {body.map((p) => (
        <T key={p} style={{ lineHeight: 22 }}>
          {p}
        </T>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  note: { flexDirection: 'row', gap: 10, backgroundColor: C.sunSoft, padding: 14, borderRadius: R.md, borderWidth: 1, borderColor: '#EED9A4' },
});
