import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles } from '@/theme';

export default function WelcomeScreen() {
  const currentUser = useCyberFenceStore((state) => state.currentUser());
  const createUserAccount = useCyberFenceStore((state) => state.createUserAccount);
  const refreshNetworkContext = useCyberFenceStore((state) => state.refreshNetworkContext);
  const networkContext = useCyberFenceStore((state) => state.networkContext);
  const currentProtectedNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [feedback, setFeedback] = useState<string | undefined>();

  useEffect(() => {
    if (currentUser) {
      void refreshNetworkContext();
    }
  }, [currentUser, refreshNetworkContext]);

  const createAccount = () => {
    const result = createUserAccount({ firstName, lastName, email, phone });
    setFeedback(result.message);
  };

  const openDashboard = () => {
    router.replace('/(tabs)/home');
  };

  const openClaimFlow = () => {
    router.push('/protected/setup');
  };

  const openBlockedFlow = () => {
    router.push('/protected/already-managed');
  };

  if (!currentUser) {
    return (
      <Screen scroll contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Cyber Fence</Text>
          </View>
          <Text style={textStyles.hero}>Protect this network with Cyber Fence.</Text>
          <Text style={styles.subtitle}>
            Create your household account, claim your home network once, and manage trusted access in one place.
          </Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.sectionTitle}>Create your account</Text>
          <TextInput value={firstName} onChangeText={setFirstName} placeholder="First name" style={styles.input} placeholderTextColor="#94A3B8" />
          <TextInput value={lastName} onChangeText={setLastName} placeholder="Last name" style={styles.input} placeholderTextColor="#94A3B8" />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            placeholderTextColor="#94A3B8"
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Phone (optional)"
            keyboardType="phone-pad"
            style={styles.input}
            placeholderTextColor="#94A3B8"
          />

          <PrimaryButton label="Continue" onPress={createAccount} />
          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Cyber Fence</Text>
        </View>
        <Text style={textStyles.hero}>Welcome, {currentUser.firstName}.</Text>
        <Text style={styles.subtitle}>We use your current network fingerprint to determine claim status and access level.</Text>
      </View>

      {networkContext.detectionStatus === 'loading' ? (
        <Card style={styles.loaderCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={textStyles.body}>Checking your current network…</Text>
        </Card>
      ) : null}

      {networkContext.detectionMessage ? (
        <Card style={styles.warningCard}>
          <Text style={styles.sectionTitle}>Network detection</Text>
          <Text style={textStyles.body}>{networkContext.detectionMessage}</Text>
        </Card>
      ) : null}

      {networkContext.protectionState === 'unclaimed' && networkContext.isLikelyPrivateNetwork ? (
        <Card style={styles.premiumCard}>
          <Text style={styles.sectionTitle}>Do you want to manage this network with Cyber Fence?</Text>
          <Text style={textStyles.body}>
            Claiming creates one household admin and prevents duplicate network claiming across Cyber Fence users.
          </Text>
          <PrimaryButton label="Start Protected Setup" onPress={openClaimFlow} />
          <PrimaryButton label="Continue Without Claiming" variant="secondary" onPress={openDashboard} />
        </Card>
      ) : null}

      {networkContext.protectionState === 'claimed-by-other' ? (
        <Card style={styles.premiumCard}>
          <Text style={styles.sectionTitle}>This network is already managed by Cyber Fence.</Text>
          <Text style={textStyles.body}>You can continue in basic mode, request access, or join with an invite code.</Text>
          <PrimaryButton label="Open Access Options" onPress={openBlockedFlow} />
          <PrimaryButton label="Continue in Basic Mode" variant="secondary" onPress={openDashboard} />
        </Card>
      ) : null}

      {(networkContext.protectionState === 'claimed-by-you' || networkContext.protectionState === 'claimed-by-household') &&
      currentProtectedNetwork ? (
        <Card style={styles.premiumCard}>
          <Text style={styles.sectionTitle}>{currentProtectedNetwork.networkName} is protected</Text>
          <Text style={textStyles.body}>
            {networkContext.membershipRole === 'admin'
              ? 'You are the admin for this household.'
              : 'You have approved household access on this network.'}
          </Text>
          <PrimaryButton label="Open Dashboard" onPress={openDashboard} />
        </Card>
      ) : null}

      {networkContext.protectionState === 'unknown' || (networkContext.protectionState === 'unclaimed' && !networkContext.isLikelyPrivateNetwork) ? (
        <Card>
          <Text style={styles.sectionTitle}>Network status not fully identified</Text>
          <Text style={textStyles.body}>We couldn’t fully identify this network yet. You can continue and refine setup later from Settings.</Text>
          <PrimaryButton label="Open Dashboard" onPress={openDashboard} />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  hero: {
    gap: spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8EEF7',
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  badgeText: {
    color: colors.primary,
    fontWeight: '600',
  },
  subtitle: {
    ...textStyles.body,
    color: colors.textSecondary,
    maxWidth: 340,
  },
  formCard: {
    gap: spacing.sm,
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
  sectionTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  feedback: {
    ...textStyles.caption,
    color: colors.primarySoft,
    marginTop: spacing.xs,
  },
  premiumCard: {
    gap: spacing.sm,
    borderColor: '#D9E4F5',
    backgroundColor: '#F9FBFF',
  },
  loaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  warningCard: {
    borderColor: '#F6D6AA',
    backgroundColor: '#FFF8EE',
    gap: spacing.xs,
  },
});
