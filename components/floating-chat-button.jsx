import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter, useSegments } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function FloatingChatButton() {
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const insets = useSafeAreaInsets();

  if (pathname === '/chat') {
    return null;
  }

  const inTabs = segments[0] === '(tabs)';
  const bottom = inTabs ? insets.bottom + 84 : insets.bottom + 24;

  return (
    <Pressable
      onPress={() => router.push('/chat')}
      style={({ pressed }) => [styles.button, { bottom }, pressed && styles.pressed]}>
      <Ionicons name="chatbubble-ellipses-outline" size={24} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    width: 58,
    height: 58,
    borderRadius: 999,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 1000,
  },
  pressed: {
    opacity: 0.86,
  },
});
