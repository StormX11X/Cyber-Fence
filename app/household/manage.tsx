import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, spacing, textStyles } from '@/theme';

export default function HouseholdManagementScreen() {
  const currentUser = useCyberFenceStore((state) => state.currentUser());
  const currentNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());
  const membership = useCyberFenceStore((state) => state.currentMembership());
  const users = useCyberFenceStore((state) => state.users);
  const memberships = useCyberFenceStore((state) => state.networkMemberships);
  const accessRequests = useCyberFenceStore((state) => state.accessRequests);
  const inviteCodes = useCyberFenceStore((state) => state.inviteCodes);
  const generateInviteCode = useCyberFenceStore((state) => state.generateInviteCode);
  const approveAccessRequest = useCyberFenceStore((state) => state.approveAccessRequest);
  const rejectAccessRequest = useCyberFenceStore((state) => state.rejectAccessRequest);
  const revokeMembership = useCyberFenceStore((state) => state.revokeMembership);

  const [latestCode, setLatestCode] = useState<string | undefined>();
  const [feedback, setFeedback] = useState<string | undefined>();

  const activeMembers = useMemo(() => {
    if (!currentNetwork) return [];
    return memberships.filter((entry) => entry.networkId === currentNetwork.id && entry.status === 'active');
  }, [currentNetwork, memberships]);

  const pendingRequests = useMemo(() => {
    if (!currentNetwork) return [];
    return accessRequests.filter((entry) => entry.networkId === currentNetwork.id && entry.status === 'pending');
  }, [accessRequests, currentNetwork]);

  const activeCodes = useMemo(() => {
    if (!currentNetwork) return [];
    return inviteCodes.filter(
      (entry) => entry.networkId === currentNetwork.id && entry.status === 'active' && new Date(entry.expiresAt).getTime() > Date.now()
    );
  }, [currentNetwork, inviteCodes]);

  const memberSlotsUsed = activeMembers.length;
  const memberSlotsTotal = currentNetwork?.maxUsers ?? 4;
  const householdLimitReached = memberSlotsUsed >= memberSlotsTotal;

  const userName = (userId: string) => {
    const user = users.find((entry) => entry.id === userId);
    if (!user) return 'Unknown user';
    return `${user.firstName} ${user.lastName}`.trim();
  };

  const onGenerateCode = () => {
    const result = generateInviteCode();
    setFeedback(result.message);
    if (result.code) setLatestCode(result.code);
  };

  const onApprove = (requestId: string) => {
    const result = approveAccessRequest(requestId);
    setFeedback(result.message);
  };

  const onReject = (requestId: string) => {
    const result = rejectAccessRequest(requestId);
    setFeedback(result.message);
  };

  const onRemove = (membershipId: string) => {
    const result = revokeMembership(membershipId);
    setFeedback(result.message);
  };

  if (!currentNetwork || !currentUser || !membership) {
    return (
      <Screen scroll contentContainerStyle={styles.container}>
        <ScreenHeader title="Household Management" subtitle="No protected network context found." />
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Protected network required</Text>
          <Text style={textStyles.body}>Connect to your protected network and try again.</Text>
          <PrimaryButton label="Back to Dashboard" onPress={() => router.replace('/(tabs)/home')} />
        </Card>
      </Screen>
    );
  }

  if (membership.role !== 'admin') {
    return (
      <Screen scroll contentContainerStyle={styles.container}>
        <ScreenHeader title="Household Management" subtitle="Admin access required." />
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Admin only</Text>
          <Text style={textStyles.body}>Only the household admin can manage members and approvals.</Text>
          <PrimaryButton label="Back to Settings" onPress={() => router.replace('/(tabs)/settings')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader title="Household Management" subtitle={`${currentNetwork.networkName} • ${memberSlotsUsed}/${memberSlotsTotal} linked users`} />

      <Card style={styles.heroCard}>
        <Text style={styles.sectionTitle}>Trusted access</Text>
        <Text style={textStyles.body}>Invite up to 3 additional users. Total users on this network are capped at 4.</Text>
        {householdLimitReached ? <Text style={styles.limitText}>Household limit reached.</Text> : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Invite code</Text>
        <Text style={textStyles.body}>Generate a code and share it with trusted household members.</Text>
        <PrimaryButton label="Generate Invite Code" onPress={onGenerateCode} disabled={householdLimitReached} />
        {latestCode ? (
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>Latest code</Text>
            <Text style={styles.codeValue}>{latestCode}</Text>
          </View>
        ) : null}
        {activeCodes.length ? (
          <Text style={textStyles.caption}>Active codes: {activeCodes.map((entry) => entry.code).join(', ')}</Text>
        ) : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Members ({memberSlotsUsed}/{memberSlotsTotal})</Text>
        {activeMembers.map((entry) => (
          <View key={entry.id} style={styles.memberRow}>
            <View style={styles.memberMeta}>
              <Text style={styles.memberName}>{userName(entry.userId)}</Text>
              <Text style={textStyles.caption}>{entry.role === 'admin' ? 'Admin' : 'Member'}</Text>
            </View>
            {entry.role === 'member' ? (
              <PrimaryButton
                label="Remove"
                variant="ghost"
                onPress={() =>
                  Alert.alert('Remove member?', 'This user will lose protected access on this network.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Remove', style: 'destructive', onPress: () => onRemove(entry.id) },
                  ])
                }
              />
            ) : null}
          </View>
        ))}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Pending requests</Text>
        {pendingRequests.length ? (
          pendingRequests.map((entry) => (
            <View key={entry.id} style={styles.requestCard}>
              <Text style={styles.memberName}>{userName(entry.requesterUserId)}</Text>
              <View style={styles.requestActions}>
                <PrimaryButton label="Approve" onPress={() => onApprove(entry.id)} disabled={householdLimitReached} />
                <PrimaryButton label="Reject" variant="secondary" onPress={() => onReject(entry.id)} />
              </View>
            </View>
          ))
        ) : (
          <Text style={textStyles.caption}>No pending requests.</Text>
        )}
      </Card>

      {feedback ? (
        <Card>
          <Text style={textStyles.body}>{feedback}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  heroCard: {
    gap: spacing.xs,
    borderColor: '#D8E3F6',
    backgroundColor: '#F8FBFF',
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  limitText: {
    ...textStyles.caption,
    color: colors.warning,
  },
  codeBox: {
    borderWidth: 1,
    borderColor: '#D3DEEE',
    borderRadius: 12,
    padding: spacing.sm,
    backgroundColor: '#F6FAFF',
    gap: 4,
  },
  codeLabel: {
    ...textStyles.caption,
  },
  codeValue: {
    ...textStyles.title,
    color: colors.primary,
    letterSpacing: 1.2,
  },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    backgroundColor: '#FCFDFF',
  },
  memberMeta: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    ...textStyles.body,
    fontWeight: '600',
  },
  requestCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    backgroundColor: '#FCFDFF',
    gap: spacing.sm,
  },
  requestActions: {
    gap: spacing.xs,
  },
});
