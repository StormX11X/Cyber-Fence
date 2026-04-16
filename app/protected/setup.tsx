import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles } from '@/theme';

export default function ProtectedSetupScreen() {
  const networkContext = useCyberFenceStore((state) => state.networkContext);
  const claimCurrentNetwork = useCyberFenceStore((state) => state.claimCurrentNetwork);
  const refreshNetworkContext = useCyberFenceStore((state) => state.refreshNetworkContext);

  const [localPasswordConfirmation, setLocalPasswordConfirmation] = useState('');
  const [feedback, setFeedback] = useState<string | undefined>();

  const detected = networkContext.detectedNetwork;
  const canClaim = networkContext.protectionState === 'unclaimed' && Boolean(detected);

  const networkLabel = useMemo(() => detected?.networkName || 'Current Network', [detected?.networkName]);

  const protect = () => {
    const result = claimCurrentNetwork();
    setFeedback(result.message);
    if (result.ok) {
      router.replace('/protected/claimed-success');
    }
  };

  if (networkContext.protectionState === 'claimed-by-other') {
    return (
      <Screen scroll contentContainerStyle={styles.container}>
        <ScreenHeader title="Network Already Managed" subtitle="This network already has a Cyber Fence admin." />
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>This network is already managed by Cyber Fence.</Text>
          <Text style={textStyles.body}>You can continue in basic mode or request household access.</Text>
          <PrimaryButton label="Open Access Options" onPress={() => router.replace('/protected/already-managed')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader title="Protect This Network" subtitle="Claim household ownership for trusted app access." />

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Detected network</Text>
        <InfoRow label="Network" value={networkLabel} />
        <InfoRow label="Gateway" value={detected?.gatewayIp || 'Unavailable'} />
        <InfoRow label="Subnet" value={detected?.subnet || 'Unavailable'} />
        <InfoRow label="Fingerprint quality" value={detected?.quality || 'Unavailable'} />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>What protected mode does</Text>
        <Text style={textStyles.body}>One admin claims this network, invites trusted members, and controls household access in Cyber Fence.</Text>
        <Text style={styles.caption}>4 total users supported on this network: 1 admin + 3 members.</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Optional local Wi-Fi confirmation</Text>
        <Text style={textStyles.body}>Optional: enter your Wi-Fi password as a local confirmation step. It is never stored by Cyber Fence.</Text>
        <TextInput
          value={localPasswordConfirmation}
          onChangeText={setLocalPasswordConfirmation}
          secureTextEntry
          placeholder="Wi-Fi password (optional)"
          style={styles.input}
          placeholderTextColor="#94A3B8"
        />
      </Card>

      {networkContext.detectionMessage ? (
        <Card style={styles.warningCard}>
          <Text style={styles.sectionTitle}>Network identification</Text>
          <Text style={textStyles.body}>{networkContext.detectionMessage}</Text>
          <PrimaryButton label="Refresh Detection" variant="secondary" onPress={() => void refreshNetworkContext()} />
        </Card>
      ) : null}

      {feedback ? (
        <Card>
          <Text style={textStyles.body}>{feedback}</Text>
        </Card>
      ) : null}

      <PrimaryButton label="Protect This Network" onPress={protect} disabled={!canClaim} />
      <PrimaryButton label="Back" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={textStyles.caption}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  caption: {
    ...textStyles.caption,
    color: colors.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoValue: {
    ...textStyles.body,
    fontSize: 14,
    textAlign: 'right',
    flexShrink: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: '#FCFDFE',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    fontSize: 14,
  },
  warningCard: {
    borderColor: '#F6D6AA',
    backgroundColor: '#FFF8EE',
    gap: spacing.xs,
  },
});
