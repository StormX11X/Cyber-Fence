import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, TextInput } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles } from '@/theme';

export default function NetworkAlreadyManagedScreen() {
  const requestAccessToCurrentNetwork = useCyberFenceStore((state) => state.requestAccessToCurrentNetwork);
  const redeemInviteCode = useCyberFenceStore((state) => state.redeemInviteCode);
  const currentNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());

  const [inviteCode, setInviteCode] = useState('');
  const [feedback, setFeedback] = useState<string | undefined>();

  const requestAccess = () => {
    const result = requestAccessToCurrentNetwork();
    setFeedback(result.message);
  };

  const enterCode = () => {
    const result = redeemInviteCode(inviteCode);
    setFeedback(result.message);
    if (result.ok) {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader
        title="Network Access"
        subtitle={currentNetwork ? `${currentNetwork.networkName} is protected` : 'Protected network detected'}
      />

      <Card style={styles.heroCard}>
        <Text style={styles.heroTitle}>This network is already managed by Cyber Fence.</Text>
        <Text style={textStyles.body}>
          Continue in basic mode, request admin approval, or enter a valid invite code from the household admin.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Access actions</Text>
        <PrimaryButton label="Continue in Basic Mode" onPress={() => router.replace('/(tabs)/home')} />
        <PrimaryButton label="Request Access" variant="secondary" onPress={requestAccess} />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Enter Invite Code</Text>
        <TextInput
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="characters"
          placeholder="ABCD2345"
          style={styles.input}
          placeholderTextColor="#94A3B8"
        />
        <PrimaryButton label="Join Household" onPress={enterCode} />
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
    gap: spacing.sm,
    borderColor: '#D8E4F6',
    backgroundColor: '#F8FBFF',
  },
  heroTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...textStyles.h3,
    color: colors.primary,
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
});
