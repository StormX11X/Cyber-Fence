import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';

export default function ClaimedSuccessScreen() {
  const network = useCyberFenceStore((state) => state.currentProtectedNetwork());

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader title="Protected Network Enabled" subtitle="Cyber Fence household access is now active." />

      <Card style={styles.heroCard}>
        <Text style={styles.title}>Cyber Fence is now managing this network.</Text>
        <Text style={textStyles.body}>{network ? `${network.networkName} has been claimed to your account.` : 'This network has been claimed to your account.'}</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.title}>Next step</Text>
        <Text style={textStyles.body}>Invite trusted household members. Up to 4 total users are supported on this protected network.</Text>
      </Card>

      <PrimaryButton label="Manage Household" onPress={() => router.replace('/household/manage')} />
      <PrimaryButton label="Open Dashboard" variant="secondary" onPress={() => router.replace('/(tabs)/home')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  heroCard: {
    gap: spacing.sm,
    borderColor: '#D8E3F6',
    backgroundColor: '#F8FBFF',
  },
  section: {
    gap: spacing.sm,
  },
  title: {
    ...textStyles.h3,
    color: colors.primary,
  },
});
