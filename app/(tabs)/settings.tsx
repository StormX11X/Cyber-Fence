import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles } from '@/theme';

export default function SettingsScreen() {
  const scannerBaseUrl = useCyberFenceStore((state) => state.scannerBaseUrl);
  const setScannerBaseUrl = useCyberFenceStore((state) => state.setScannerBaseUrl);
  const allowMockFallback = useCyberFenceStore((state) => state.allowMockFallback);
  const setAllowMockFallback = useCyberFenceStore((state) => state.setAllowMockFallback);
  const lastScanSource = useCyberFenceStore((state) => state.lastScanSource);
  const scanWarning = useCyberFenceStore((state) => state.scanWarning);
  const scanError = useCyberFenceStore((state) => state.scanError);
  const resetHistory = useCyberFenceStore((state) => state.resetHistory);
  const resetTrustedDevices = useCyberFenceStore((state) => state.resetTrustedDevices);
  const refreshNetworkContext = useCyberFenceStore((state) => state.refreshNetworkContext);
  const networkContext = useCyberFenceStore((state) => state.networkContext);
  const currentNetwork = useCyberFenceStore((state) => state.currentProtectedNetwork());
  const currentMembership = useCyberFenceStore((state) => state.currentMembership());
  const currentUser = useCyberFenceStore((state) => state.currentUser());
  const leaveCurrentNetwork = useCyberFenceStore((state) => state.leaveCurrentNetwork);

  const [inputUrl, setInputUrl] = useState(scannerBaseUrl);

  useEffect(() => {
    void refreshNetworkContext();
  }, [refreshNetworkContext]);

  const confirmReset = (title: string, action: () => void) => {
    Alert.alert(title, 'This action only affects local app data.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: 'destructive', onPress: action },
    ]);
  };

  const confirmLeaveNetwork = () => {
    const response = leaveCurrentNetwork();
    Alert.alert(response.ok ? 'Network updated' : 'Unable to leave', response.message);
  };

  const testScannerConnection = async () => {
    const baseUrl = inputUrl.trim() || scannerBaseUrl;
    if (!baseUrl) {
      Alert.alert('Scanner URL required', 'Enter a scanner service URL first.');
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/health`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Scanner returned ${response.status}`);
      }

      Alert.alert('Scanner reachable', 'Live scanner connection looks good.');
    } catch (error) {
      Alert.alert(
        'Scanner unreachable',
        error instanceof Error
          ? `${error.message}\n\nMake sure scanner-service is running and your phone and computer are on the same Wi-Fi.`
          : 'Make sure scanner-service is running and your phone and computer are on the same Wi-Fi.'
      );
    } finally {
      clearTimeout(timeout);
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <ScreenHeader title="Settings" subtitle="Household access, scanner setup, and local controls" />

      {currentUser ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Text style={textStyles.body}>
            {currentUser.firstName} {currentUser.lastName}
          </Text>
          <Text style={textStyles.caption}>{currentUser.email}</Text>
          {currentUser.phone ? <Text style={textStyles.caption}>{currentUser.phone}</Text> : null}
        </Card>
      ) : null}

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Protected network access</Text>
        {currentNetwork ? (
          <>
            <Text style={styles.description}>{currentNetwork.networkName}</Text>
            <Text style={textStyles.caption}>
              Role: {currentMembership?.role === 'admin' ? 'Admin' : currentMembership?.role === 'member' ? 'Member' : 'Basic access'}
            </Text>
            <Text style={textStyles.caption}>4 total users supported on this network</Text>
          </>
        ) : (
          <Text style={styles.description}>No protected household is currently linked from this device.</Text>
        )}

        {networkContext.accessLevel === 'basic' && currentNetwork ? (
          <>
            <PrimaryButton label="Request Access" onPress={() => router.push('/protected/already-managed')} />
            <PrimaryButton label="Enter Invite Code" variant="secondary" onPress={() => router.push('/protected/already-managed')} />
          </>
        ) : null}

        {currentMembership?.role === 'admin' ? (
          <>
            <PrimaryButton label="Manage Household" onPress={() => router.push('/household/manage')} />
            <PrimaryButton label="Protected Network Settings" variant="secondary" onPress={() => router.push('/household/settings')} />
          </>
        ) : null}

        {currentMembership?.role === 'member' ? (
          <>
            <PrimaryButton label="Protected Network Settings" variant="secondary" onPress={() => router.push('/household/settings')} />
            <PrimaryButton label="Leave This Network" variant="ghost" onPress={confirmLeaveNetwork} />
          </>
        ) : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Scanner service address</Text>
        <Text style={styles.description}>Use your computer’s LAN IP so your phone can reach the scanner on Wi-Fi.</Text>
        <TextInput
          value={inputUrl}
          onChangeText={setInputUrl}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="http://192.168.1.10:4111"
          style={styles.input}
        />
        <PrimaryButton label="Save Scanner URL" variant="secondary" onPress={() => setScannerBaseUrl(inputUrl)} />
        <PrimaryButton label="Test Scanner Connection" variant="secondary" onPress={() => void testScannerConnection()} />
        <Text style={textStyles.caption}>Last scan source: {lastScanSource === 'scanner' ? 'Live scanner' : lastScanSource === 'mock' ? 'Simulated fallback' : 'No scans yet'}</Text>
        {scanWarning ? <Text style={styles.warningText}>{scanWarning}</Text> : null}
        {scanError ? <Text style={styles.errorText}>{scanError}</Text> : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Scan mode</Text>
        <Text style={styles.description}>
          Live-only mode prevents simulated fallback so failed scans are explicit and you never confuse old/mock data for current network data.
        </Text>
        <PrimaryButton
          label={allowMockFallback ? 'Disable Simulated Fallback (Recommended)' : 'Enable Simulated Fallback'}
          variant="secondary"
          onPress={() => setAllowMockFallback(!allowMockFallback)}
        />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Data controls</Text>
        <PrimaryButton label="Reset scan history" variant="secondary" onPress={() => confirmReset('Reset scan history?', resetHistory)} />
        <View style={{ height: spacing.sm }} />
        <PrimaryButton
          label="Reset trusted devices"
          variant="secondary"
          onPress={() => confirmReset('Reset trusted devices?', resetTrustedDevices)}
        />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>About Cyber Fence</Text>
        <Text style={styles.description}>Cyber Fence protects household app access on your network with clear role-based permissions.</Text>
      </Card>
    </Screen>
  );
}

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
  description: {
    ...textStyles.body,
    color: colors.textSecondary,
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
  warningText: {
    ...textStyles.caption,
    color: colors.warning,
  },
  errorText: {
    ...textStyles.caption,
    color: colors.danger,
  },
});
