import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';
import { angleDelta, useHeading } from '../lib/heading';

/**
 * Live compass dial. The whole dial turns opposite to the phone's heading,
 * so the red-tipped needle and the "N" always point to real north.
 */
export function CompassDial({ size = 40, light = true }: { size?: number; light?: boolean }) {
  const heading = useHeading();
  const angle = useRef(new Animated.Value(0)).current;
  const shown = useRef(0); // cumulative angle, so 359°→1° turns 2° instead of spinning back

  useEffect(() => {
    if (!heading) return;
    const target = -heading.degrees;
    const next = shown.current + angleDelta(shown.current, target);
    shown.current = next;
    Animated.timing(angle, { toValue: next, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [heading, angle]);

  const rotate = angle.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'], extrapolate: 'extend' });
  const ring = light ? 'rgba(255,255,255,0.55)' : C.line;
  const mark = light ? C.white : C.ink;
  const needleW = Math.max(3, Math.round(size * 0.13));
  const needleH = Math.round(size * 0.28);

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, borderWidth: 1.5, borderColor: ring }]} />
      {/* N marker */}
      <Text style={[st.n, { color: mark, fontSize: Math.round(size * 0.22), top: -1 }]}>N</Text>
      {/* E / S / W ticks */}
      {[90, 180, 270].map((d) => (
        <View key={d} style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${d}deg` }], alignItems: 'center' }]}>
          <View style={{ width: 1.5, height: size * 0.1, backgroundColor: ring, marginTop: 2 }} />
        </View>
      ))}
      {/* Needle: north half (sun) and south half (white) */}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ width: 0, height: 0, borderLeftWidth: needleW, borderRightWidth: needleW, borderBottomWidth: needleH, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: C.sun }} />
        <View style={{ width: 0, height: 0, borderLeftWidth: needleW, borderRightWidth: needleW, borderTopWidth: needleH, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: light ? 'rgba(255,255,255,0.9)' : C.muted }} />
        <View style={[st.pin, { width: needleW + 2, height: needleW + 2, borderRadius: needleW, backgroundColor: light ? C.tomatoDeep : C.card }]} />
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  n: { position: 'absolute', alignSelf: 'center', fontFamily: F.bold },
  pin: { position: 'absolute', borderWidth: 1.5, borderColor: C.white },
});
