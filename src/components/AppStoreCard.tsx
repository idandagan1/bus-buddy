import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { APP_STORE_URL, useAppStore } from '@/install';
import { colors, PressableScale, shadow } from '@/ui';
import { track } from '@/analytics';

// On the iPhone website, a card sending riders to the App Store app, and for those who have it, a link that
// opens it with the routes saved here (an App Store install can't carry them).
export function AppStoreCard() {
  const { show, openWithRoutes, dismiss } = useAppStore();
  if (!show) return null;

  return (
    <Animated.View entering={FadeIn.duration(250)} style={[styles.card, shadow]}>
      <View style={styles.row}>
        <Text style={styles.icon}>🎉</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Bus Buddy is on the App Store</Text>
          <Text style={styles.body}>New in the app: an alarm that wakes you as your bus nears your stop, using your location.</Text>
        </View>
        <PressableScale onPress={() => (track('app_store_card_dismissed'), dismiss())} hitSlop={10} accessibilityLabel="Not now">
          <Text style={styles.close}>✕</Text>
        </PressableScale>
      </View>
      <PressableScale
        onPress={() => {
          track('app_store_card_tapped');
          Linking.openURL(APP_STORE_URL);
        }}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Get the app</Text>
      </PressableScale>
      {openWithRoutes && (
        <PressableScale
          onPress={() => {
            track('app_store_card_open_with_routes');
            Linking.openURL(openWithRoutes);
          }}
          hitSlop={6}
        >
          <Text style={styles.link}>Already have it? Open it with my routes</Text>
        </PressableScale>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { fontSize: 26 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 13, marginTop: 2 },
  close: { color: colors.muted, fontSize: 16, padding: 4 },
  button: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  link: { color: colors.primary, fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
