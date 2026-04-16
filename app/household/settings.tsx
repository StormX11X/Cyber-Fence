import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';

export default function ProtectedNetworkSettingsScreen() {
  const networkContext = useCyberFenceStore((state) => state.networkContext);
  const currentNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());
  const currentMembership = useCyberFenceStore((state) => state.currentMembership());
  const memberships = useCyberFenceStore((state) => state.networkMemberships);
  const users = useCyberFenceStore((state) => state.users);
  const leaveCurrentNetwork = useCyberFenceStore((state) => state.leaveCurrentNetwork);

  if (!currentNetwork || !currentMembership) {
    return (
      <Screen scroll contentContainerStyle={styles.container}>
        <ScreenHeader title="Protected Network Settings" subtitle="No active protected network." />
        <Card>
          <Text style={styles.sectionTitle}>No linked household found</Text>
          <Text style={textStyles.body}>Connect to a protected network to view ownership and membership details.</Text>
          <PrimaryButton label="Back to Settings" onPress={() => router.replace('/(tabs)/settings')} />
        </Card>
      </Screen>
    );
  }

  const activeMembers = memberships.filter((entry) => entry.networkId === currentNetwork.id && entry.status === 'active');
  const adminUser = users.find((entry) => entry.id === currentNetwork.adminUserId);
  const slotsUsed = activeMembers.length;

  const leaveNetwork = () => {
    const response = leaveCurrentNetwork();
    Alert.alert(response.ok ? 'Network updated' : 'Unable to leave', response.message);
    if (response.ok) {
      router.replace('/(tabs)/settings');
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader title="Protected Network Settings" subtitle={`${currentNetwork.networkName} • ${slotsUsed}/${currentNetwork.maxUsers} users`} />

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Ownership</Text>
        <InfoRow label="Admin" value={adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Unknown'} />
        <InfoRow label="Protection status" value="Protected" />
        <InfoRow label="Your role" value={currentMembership.role === 'admin' ? 'Admin' : 'Member'} />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Network identity</Text>
        <InfoRow label="Network name" value={currentNetwork.networkName} />
        <InfoRow label="Fingerprint hash" value={currentNetwork.fingerprintHash} />
        <InfoRow label="Gateway" value={currentNetwork.gatewayIp || 'Unavailable'} />
        <InfoRow label="Subnet" value={currentNetwork.subnet || 'Unavailable'} />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Membership policy</Text>
        <Text style={textStyles.body}>4 total users supported on this network. This limit is fixed in the current MVP.</Text>
        <Text style={textStyles.caption}>Future subscription-based expansion can be added without changing this structure.</Text>
      </Card>

      {currentMembership.role === 'admin' ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Admin controls</Text>
          <PrimaryButton label="Manage Household" onPress={() => router.push('/household/manage')} />
          <Text style={textStyles.caption}>Ownership transfer is planned for a future release.</Text>
        </Card>
      ) : (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Membership</Text>
          <Text style={textStyles.body}>You can leave this protected network from your account.</Text>
          <PrimaryButton label="Leave This Network" variant="secondary" onPress={leaveNetwork} />
        </Card>
      )}

      {networkContext.detectionMessage ? (
        <Card style={styles.warningCard}>
          <Text style={styles.sectionTitle}>Network detection</Text>
          <Text style={textStyles.body}>{networkContext.detectionMessage}</Text>
        </Card>
      ) : null}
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
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoValue: {
    ...textStyles.body,
    textAlign: 'right',
    flexShrink: 1,
    fontSize: 14,
  },
  warningCard: {
    borderColor: '#F6D6AA',
    backgroundColor: '#FFF8EE',
    gap: spacing.xs,
  },
});
