import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Alert, Linking, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { EntranceView } from '@/components/motion/EntranceView';
import { DeviceTypeIcon } from '@/components/ui/DeviceTypeIcon';
import { Card } from '@/components/ui/Card';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/ui/Screen';
import { StatusPill } from '@/components/ui/StatusPill';
import { useRequireFullAccess } from '@/hooks/useAccessGate';
import { requestDeviceDisconnect } from '@/services/routerControl';
import { useCyberFenceStore } from '@/store/useCyberFenceStore';
import { colors, radius, spacing, textStyles, typography } from '@/theme';
import { formatTimestamp } from '@/utils/date';

export default function DeviceDetailsScreen() {
  const canUseFullFeatures = useRequireFullAccess();
  const params = useLocalSearchParams<{ id: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const deviceId = decodeURIComponent(rawId ?? '');

  const device = useCyberFenceStore((state) => state.findDeviceById(deviceId));
  const currentScan = useCyberFenceStore((state) => state.currentScan());
  const updateDeviceProfile = useCyberFenceStore((state) => state.updateDeviceProfile);

  const [nickname, setNickname] = useState('');
  const [notes, setNotes] = useState('');
  const [trusted, setTrusted] = useState(false);
  const [showDisconnectSheet, setShowDisconnectSheet] = useState(false);
  const [disconnectMessage, setDisconnectMessage] = useState('');
  const sheetProgress = useSharedValue(0);

  useEffect(() => {
    if (device) {
      setNickname(device.nickname ?? '');
      setNotes(device.notes ?? '');
      setTrusted(device.trusted);
    }
  }, [device]);

  useEffect(() => {
    if (showDisconnectSheet) {
      sheetProgress.value = withTiming(1, { duration: 280 });
    }
  }, [sheetProgress, showDisconnectSheet]);

  const title = useMemo(() => device?.displayName ?? 'Device', [device]);

  const save = () => {
    if (!deviceId) return;
    updateDeviceProfile(deviceId, {
      nickname: nickname.trim(),
      notes: notes.trim(),
      trusted,
    });
  };

  const openDisconnectGuidance = async () => {
    if (!device) return;
    const response = await requestDeviceDisconnect(device);
    setDisconnectMessage(response.description);
    setShowDisconnectSheet(true);
  };

  const closeDisconnectSheet = () => {
    sheetProgress.value = withTiming(0, { duration: 220 });
    setTimeout(() => {
      setShowDisconnectSheet(false);
    }, 220);
  };

  const gatewayIp = currentScan?.networkInfo?.gatewayIp;

  const openRouterAdmin = async () => {
    if (!gatewayIp) {
      Alert.alert('Gateway unavailable', 'Run a fresh scan first so we can detect your router address.');
      return;
    }

    try {
      await Linking.openURL(`http://${gatewayIp}`);
    } catch {
      Alert.alert('Unable to open router page', `Open your browser and visit http://${gatewayIp}`);
    }
  };

  if (!canUseFullFeatures) {
    return null;
  }

  if (!device) {
    return (
      <Screen scroll withTopInset={false} contentContainerStyle={styles.container}>
        <EntranceView>
          <Card>
            <Text style={styles.title}>Device not available</Text>
            <Text style={textStyles.body}>This device may belong to an older scan. Run a new scan and try again.</Text>
          </Card>
        </EntranceView>
      </Screen>
    );
  }

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sheetProgress.value, [0, 1], [0, 1]),
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(sheetProgress.value, [0, 1], [42, 0]) }],
    opacity: interpolate(sheetProgress.value, [0, 1], [0.88, 1]),
  }));

  const switchRowStyle = useAnimatedStyle(() => ({
    backgroundColor: trusted ? 'rgba(222, 236, 255, 0.55)' : 'rgba(248, 250, 253, 0.8)',
    borderColor: trusted ? '#C7DBFB' : '#E4EAF2',
  }));

  return (
    <>
      <Screen scroll withTopInset={false} contentContainerStyle={styles.container}>
        <EntranceView>
          <Card style={styles.headerCard}>
            <View style={styles.headerLeft}>
              <DeviceTypeIcon type={device.deviceType} size={20} />
              <View style={styles.titleWrap}>
                <Text style={styles.title}>{title}</Text>
                <Text style={textStyles.caption}>IP {device.ip}</Text>
              </View>
            </View>
            <StatusPill status={device.status} />
          </Card>
        </EntranceView>

        <EntranceView index={1}>
          <Card style={styles.infoCard}>
            <InfoRow label="IP" value={device.ip} mono />
            <InfoRow label="MAC" value={device.mac ?? 'Unavailable'} mono />
            <InfoRow label="Vendor" value={device.vendor ?? 'Unknown'} />
            <InfoRow label="First seen" value={formatTimestamp(device.firstSeen)} />
            <InfoRow label="Last seen" value={formatTimestamp(device.lastSeen)} />
          </Card>
        </EntranceView>

        <EntranceView index={2}>
          <Card style={styles.editCard}>
            <Text style={styles.sectionTitle}>Nickname</Text>
            <TextInput
              value={nickname}
              onChangeText={setNickname}
              placeholder="Living room TV"
              style={styles.input}
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.sectionTitle}>Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional notes"
              style={[styles.input, styles.notesInput]}
              multiline
              numberOfLines={4}
              placeholderTextColor="#94A3B8"
            />

            <Animated.View style={[styles.switchRow, switchRowStyle]}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.sectionTitle}>Mark as trusted</Text>
                <Text style={textStyles.caption}>Trusted devices appear as known in future scans.</Text>
              </View>
              <Switch
                value={trusted}
                onValueChange={setTrusted}
                trackColor={{ true: '#A6C1E8' }}
                thumbColor={trusted ? colors.primary : '#FFFFFF'}
              />
            </Animated.View>

            <PrimaryButton label="Save device settings" onPress={save} />
          </Card>
        </EntranceView>

        <EntranceView index={3}>
          <Card style={styles.controlCard}>
            <Text style={styles.sectionTitle}>Disconnect / Block Device</Text>
            <Text style={styles.controlText}>
              Direct disconnect requires supported router integrations. We can guide you through the safest next steps.
            </Text>
            <PrimaryButton label="Disconnect / Block Device" variant="secondary" onPress={() => void openDisconnectGuidance()} />
          </Card>
        </EntranceView>
      </Screen>

      <Modal transparent visible={showDisconnectSheet} animationType="none" onRequestClose={closeDisconnectSheet}>
        <Animated.View style={[styles.modalOverlay, overlayStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDisconnectSheet} />
          <Animated.View style={[styles.modalSheet, sheetStyle]}>
            <Text style={styles.modalTitle}>Router integration required</Text>
            <Text style={styles.modalBody}>{disconnectMessage || 'Direct blocking is coming soon for supported routers.'}</Text>

            <View style={styles.modalActions}>
              <PrimaryButton label="Open router admin" variant="secondary" onPress={() => void openRouterAdmin()} />
              <PrimaryButton
                label="Change Wi-Fi password"
                variant="secondary"
                onPress={() => Alert.alert('Next step', 'Change your Wi-Fi password in your router settings to remove unknown devices.')}
              />
              <PrimaryButton
                label="Set up guest network"
                variant="secondary"
                onPress={() => Alert.alert('Next step', 'Move visitors and smart-home devices to a guest network to reduce risk.')}
              />
              <PrimaryButton label="Done" onPress={closeDisconnectSheet} />
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const InfoRow = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => (
  <View style={styles.infoRow}>
    <Text style={textStyles.caption}>{label}</Text>
    <Text style={[styles.infoValue, mono && { fontFamily: typography.mono }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  headerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    ...textStyles.title,
    fontSize: 24,
    lineHeight: 30,
    color: colors.primary,
  },
  infoCard: {
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoValue: {
    ...textStyles.body,
    maxWidth: 230,
    textAlign: 'right',
    fontSize: 14,
  },
  editCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...textStyles.h3,
    fontSize: 16,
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
    fontSize: 15,
  },
  notesInput: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  switchTextWrap: {
    flex: 1,
  },
  controlCard: {
    gap: spacing.sm,
  },
  controlText: {
    ...textStyles.body,
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.44)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  modalTitle: {
    ...textStyles.h3,
    color: colors.primary,
  },
  modalBody: {
    ...textStyles.body,
    color: colors.textSecondary,
  },
  modalActions: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
