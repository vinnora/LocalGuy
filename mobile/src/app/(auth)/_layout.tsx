import { Redirect, Stack } from 'expo-router';
import { useApp } from '../../store/store';
import { C } from '../../theme';

export default function AuthLayout() {
  const { meId } = useApp();
  if (meId) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.paper } }} />;
}
