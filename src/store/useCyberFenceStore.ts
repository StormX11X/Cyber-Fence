import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { detectCurrentNetwork } from '@/services/networkIdentity';
import { fetchScan, getDefaultScannerBaseUrl } from '@/services/scannerApi';
import { runNetworkSpeedTest } from '@/services/speedTest';
import type {
  AccessMutationResult,
  AccessRequest,
  CreateUserInput,
  NetworkAccessContext,
  NetworkFingerprint,
  NetworkInviteCode,
  NetworkMembership,
  ProtectedNetwork,
  User,
} from '@/types/access';
import type {
  DeviceProfile,
  EnrichedDevice,
  Recommendation,
  ScanSnapshot,
  ScannerResponse,
  SpeedTestResult,
  SpeedTestState,
} from '@/types/network';
import { getDisplayName } from '@/utils/classification';
import { createId, normalizeMac } from '@/utils/id';
import { buildRecommendations, calculateHealthScore, createDiagnosis } from '@/utils/networkAnalysis';

const storeName = 'cyber-fence-state-v3';
const HOUSEHOLD_MAX_USERS = 4;
const INVITE_CODE_EXPIRY_HOURS = 72;

const initialSpeedTestState: SpeedTestState = {
  status: 'idle',
  progress: 0,
};

const initialAccessContext: NetworkAccessContext = {
  detectionStatus: 'idle',
  isLikelyPrivateNetwork: false,
  protectionState: 'unknown',
  accessLevel: 'full',
};

const getProfileKey = (mac?: string | null, ip?: string) => normalizeMac(mac) || ip || 'unknown-device';

const computeStatus = (trusted: boolean, firstSeen: string, scannedAt: string): EnrichedDevice['status'] => {
  if (trusted) return 'known';
  return firstSeen === scannedAt ? 'new' : 'unknown';
};

const summarize = (devices: EnrichedDevice[], recommendations: Recommendation[]) => {
  const knownDevices = devices.filter((device) => device.trusted).length;
  const unknownDevices = devices.length - knownDevices;
  const potentialIssues = recommendations.filter((item) => item.severity !== 'info').length;

  return {
    totalDevices: devices.length,
    knownDevices,
    unknownDevices,
    potentialIssues,
  };
};

const buildSnapshot = (
  payload: ScannerResponse,
  source: 'scanner' | 'mock',
  profiles: Record<string, DeviceProfile>
): { snapshot: ScanSnapshot; profiles: Record<string, DeviceProfile> } => {
  const nextProfiles = { ...profiles };

  const devices: EnrichedDevice[] = payload.devices.map((device) => {
    const profileKey = getProfileKey(device.mac, device.ip);
    const existing = nextProfiles[profileKey];
    const firstSeen = existing?.firstSeen ?? payload.scannedAt;
    const trusted = existing?.trusted ?? false;

    nextProfiles[profileKey] = {
      key: profileKey,
      trusted,
      nickname: existing?.nickname,
      notes: existing?.notes,
      firstSeen,
      lastSeen: payload.scannedAt,
    };

    return {
      ...device,
      profileKey,
      trusted,
      nickname: existing?.nickname,
      notes: existing?.notes,
      firstSeen,
      lastSeen: payload.scannedAt,
      status: computeStatus(trusted, firstSeen, payload.scannedAt),
      displayName: getDisplayName({ hostname: device.hostname, nickname: existing?.nickname }),
    };
  });

  const healthScore = calculateHealthScore(devices, payload.partial);
  const recommendations = buildRecommendations(devices, healthScore);

  const snapshot: ScanSnapshot = {
    id: createId('scan'),
    networkName: payload.networkName,
    scannedAt: payload.scannedAt,
    devices,
    partial: payload.partial,
    networkInfo: payload.networkInfo,
    healthScore,
    diagnosis: createDiagnosis(healthScore, devices.filter((device) => !device.trusted).length),
    summary: summarize(devices, recommendations),
    recommendations,
    source,
  };

  return { snapshot, profiles: nextProfiles };
};

const refreshSnapshot = (snapshot: ScanSnapshot, profiles: Record<string, DeviceProfile>): ScanSnapshot => {
  const devices = snapshot.devices.map((device) => {
    const profile = profiles[device.profileKey];
    const trusted = profile?.trusted ?? false;
    const nickname = profile?.nickname;
    const notes = profile?.notes;
    const firstSeen = profile?.firstSeen ?? device.firstSeen;
    const lastSeen = profile?.lastSeen ?? device.lastSeen;

    return {
      ...device,
      trusted,
      nickname,
      notes,
      firstSeen,
      lastSeen,
      status: computeStatus(trusted, firstSeen, snapshot.scannedAt),
      displayName: getDisplayName({ hostname: device.hostname, nickname }),
    };
  });

  const healthScore = calculateHealthScore(devices, snapshot.partial);
  const recommendations = buildRecommendations(devices, healthScore);

  return {
    ...snapshot,
    devices,
    healthScore,
    diagnosis: createDiagnosis(healthScore, devices.filter((device) => !device.trusted).length),
    summary: summarize(devices, recommendations),
    recommendations,
  };
};

const refreshAllSnapshots = (scans: ScanSnapshot[], profiles: Record<string, DeviceProfile>) =>
  scans.map((scan) => refreshSnapshot(scan, profiles));

const findProfileKeyByDeviceId = (scans: ScanSnapshot[], deviceId: string) => {
  for (const scan of scans) {
    const device = scan.devices.find((candidate) => candidate.id === deviceId);
    if (device) return device.profileKey;
  }
  return undefined;
};

const normalizeInviteCode = (value: string) => value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

const createInviteCodeValue = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
};

const activeMembershipsForNetwork = (memberships: NetworkMembership[], networkId: string) =>
  memberships.filter((membership) => membership.networkId === networkId && membership.status === 'active');

const getNetworkByFingerprint = (protectedNetworks: ProtectedNetwork[], fingerprint?: NetworkFingerprint) => {
  if (!fingerprint) return undefined;
  return protectedNetworks.find(
    (network) => network.fingerprintHash === fingerprint.fingerprintHash && network.protectionStatus === 'protected'
  );
};

interface AccessContextInputs {
  currentUserId?: string;
  protectedNetworks: ProtectedNetwork[];
  networkMemberships: NetworkMembership[];
  detectedNetwork?: NetworkFingerprint;
  detectionStatus: NetworkAccessContext['detectionStatus'];
  detectionMessage?: string;
  detectedAt?: string;
  isLikelyPrivateNetwork: boolean;
}

const deriveAccessContext = (inputs: AccessContextInputs): NetworkAccessContext => {
  const {
    currentUserId,
    protectedNetworks,
    networkMemberships,
    detectedNetwork,
    detectionStatus,
    detectionMessage,
    detectedAt,
    isLikelyPrivateNetwork,
  } = inputs;

  if (!detectedNetwork) {
    return {
      detectionStatus,
      detectionMessage,
      detectedAt,
      detectedNetwork: undefined,
      isLikelyPrivateNetwork,
      protectionState: 'unknown',
      accessLevel: 'full',
    };
  }

  const protectedNetwork = getNetworkByFingerprint(protectedNetworks, detectedNetwork);
  if (!protectedNetwork) {
    return {
      detectionStatus,
      detectionMessage,
      detectedAt,
      detectedNetwork,
      isLikelyPrivateNetwork,
      protectionState: 'unclaimed',
      accessLevel: 'full',
    };
  }

  if (!currentUserId) {
    return {
      detectionStatus,
      detectionMessage,
      detectedAt,
      detectedNetwork,
      isLikelyPrivateNetwork,
      protectionState: 'claimed-by-other',
      accessLevel: 'basic',
      activeNetworkId: protectedNetwork.id,
    };
  }

  const membership = networkMemberships.find(
    (entry) => entry.networkId === protectedNetwork.id && entry.userId === currentUserId && entry.status === 'active'
  );

  if (!membership) {
    return {
      detectionStatus,
      detectionMessage,
      detectedAt,
      detectedNetwork,
      isLikelyPrivateNetwork,
      protectionState: 'claimed-by-other',
      accessLevel: 'basic',
      activeNetworkId: protectedNetwork.id,
    };
  }

  return {
    detectionStatus,
    detectionMessage,
    detectedAt,
    detectedNetwork,
    isLikelyPrivateNetwork,
    protectionState: membership.role === 'admin' ? 'claimed-by-you' : 'claimed-by-household',
    accessLevel: 'full',
    activeNetworkId: protectedNetwork.id,
    membershipRole: membership.role,
  };
};

interface CyberFenceState {
  scans: ScanSnapshot[];
  profiles: Record<string, DeviceProfile>;
  currentScanId?: string;
  scannerBaseUrl: string;
  allowMockFallback: boolean;
  isScanning: boolean;
  scanError?: string;
  scanWarning?: string;
  lastScanSource?: 'scanner' | 'mock';
  speedTest: SpeedTestState;

  users: User[];
  currentUserId?: string;
  protectedNetworks: ProtectedNetwork[];
  networkMemberships: NetworkMembership[];
  accessRequests: AccessRequest[];
  inviteCodes: NetworkInviteCode[];
  networkContext: NetworkAccessContext;

  runScan: () => Promise<ScanSnapshot | undefined>;
  setScannerBaseUrl: (url: string) => void;
  setAllowMockFallback: (value: boolean) => void;
  runSpeedTest: () => Promise<SpeedTestResult | undefined>;
  updateDeviceProfile: (deviceId: string, patch: Partial<Pick<DeviceProfile, 'nickname' | 'notes' | 'trusted'>>) => void;
  resetHistory: () => void;
  resetTrustedDevices: () => void;
  currentScan: () => ScanSnapshot | undefined;
  findDeviceById: (deviceId: string) => EnrichedDevice | undefined;

  createUserAccount: (payload: CreateUserInput) => AccessMutationResult;
  refreshNetworkContext: () => Promise<void>;
  claimCurrentNetwork: () => AccessMutationResult;
  requestAccessToCurrentNetwork: () => AccessMutationResult;
  generateInviteCode: () => { ok: boolean; message: string; code?: string };
  redeemInviteCode: (code: string) => AccessMutationResult;
  approveAccessRequest: (requestId: string) => AccessMutationResult;
  rejectAccessRequest: (requestId: string) => AccessMutationResult;
  revokeMembership: (membershipId: string) => AccessMutationResult;
  leaveCurrentNetwork: () => AccessMutationResult;

  currentUser: () => User | undefined;
  currentProtectedNetwork: () => ProtectedNetwork | undefined;
  currentMembership: () => NetworkMembership | undefined;
  activeMembersForNetwork: (networkId: string) => NetworkMembership[];
  pendingRequestsForNetwork: (networkId: string) => AccessRequest[];
}

export const useCyberFenceStore = create<CyberFenceState>()(
  persist(
    (set, get) => ({
      scans: [],
      profiles: {},
      scannerBaseUrl: getDefaultScannerBaseUrl(),
      allowMockFallback: false,
      isScanning: false,
      speedTest: initialSpeedTestState,

      users: [],
      protectedNetworks: [],
      networkMemberships: [],
      accessRequests: [],
      inviteCodes: [],
      networkContext: initialAccessContext,

      runScan: async () => {
        set({ isScanning: true, scanError: undefined, scanWarning: undefined });

        try {
          const state = get();
          const result = await fetchScan(state.scannerBaseUrl, { allowMockFallback: state.allowMockFallback });
          const built = buildSnapshot(result.payload, result.source, state.profiles);

          set((latest) => ({
            scans: [built.snapshot, ...latest.scans],
            profiles: built.profiles,
            currentScanId: built.snapshot.id,
            scannerBaseUrl: result.baseUrl,
            isScanning: false,
            scanWarning: result.warning,
            lastScanSource: result.source,
            scanError: undefined,
          }));

          void get().refreshNetworkContext();
          return built.snapshot;
        } catch (error) {
          set({
            isScanning: false,
            scanError: error instanceof Error ? error.message : 'Unable to complete scan.',
          });
          return undefined;
        }
      },
      setScannerBaseUrl: (url) => {
        const trimmed = url.trim();
        if (!trimmed) {
          set({ scannerBaseUrl: getDefaultScannerBaseUrl() });
          return;
        }
        set({ scannerBaseUrl: trimmed });
      },
      setAllowMockFallback: (value) => {
        set({ allowMockFallback: value });
      },
      runSpeedTest: async () => {
        set((state) => ({
          speedTest: {
            ...state.speedTest,
            status: 'running',
            progress: 0.06,
            stageLabel: 'Initializing speed test...',
            error: undefined,
            warning: undefined,
          },
        }));

        try {
          const response = await runNetworkSpeedTest((stage) => {
            set((state) => ({
              speedTest: {
                ...state.speedTest,
                status: 'running',
                progress: stage.progress,
                stageLabel: stage.label,
              },
            }));
          }, {
            scannerBaseUrl: get().scannerBaseUrl,
          });

          set((state) => ({
            speedTest: {
              ...state.speedTest,
              status: 'complete',
              progress: 1,
              stageLabel: 'Speed test complete',
              result: response.result,
              warning: response.warning,
            },
          }));

          return response.result;
        } catch (error) {
          set((state) => ({
            speedTest: {
              ...state.speedTest,
              status: 'failed',
              progress: 0,
              stageLabel: 'Unable to run speed test',
              error: error instanceof Error ? error.message : 'Speed test failed.',
            },
          }));
          return undefined;
        }
      },
      updateDeviceProfile: (deviceId, patch) => {
        set((state) => {
          const profileKey = findProfileKeyByDeviceId(state.scans, deviceId);
          if (!profileKey) return state;

          const existing = state.profiles[profileKey] ?? {
            key: profileKey,
            trusted: false,
            firstSeen: new Date().toISOString(),
            lastSeen: new Date().toISOString(),
          };

          const nextProfiles = {
            ...state.profiles,
            [profileKey]: {
              ...existing,
              ...patch,
            },
          };

          return {
            profiles: nextProfiles,
            scans: refreshAllSnapshots(state.scans, nextProfiles),
          };
        });
      },
      resetHistory: () =>
        set({
          scans: [],
          currentScanId: undefined,
          scanError: undefined,
          scanWarning: undefined,
        }),
      resetTrustedDevices: () => {
        set((state) => {
          const nextProfiles: Record<string, DeviceProfile> = {};

          Object.entries(state.profiles).forEach(([key, profile]) => {
            nextProfiles[key] = {
              ...profile,
              trusted: false,
            };
          });

          return {
            profiles: nextProfiles,
            scans: refreshAllSnapshots(state.scans, nextProfiles),
          };
        });
      },
      currentScan: () => {
        const state = get();
        if (state.currentScanId) {
          const byId = state.scans.find((scan) => scan.id === state.currentScanId);
          if (byId) return byId;
        }
        return state.scans[0];
      },
      findDeviceById: (deviceId) => {
        const state = get();
        for (const scan of state.scans) {
          const device = scan.devices.find((candidate) => candidate.id === deviceId);
          if (device) return device;
        }
        return undefined;
      },

      createUserAccount: (payload) => {
        const firstName = payload.firstName.trim();
        const lastName = payload.lastName.trim();
        const email = payload.email.trim().toLowerCase();
        const phone = payload.phone.trim();

        if (!firstName || !lastName || !email) {
          return { ok: false, message: 'Please complete your name and email to continue.' };
        }

        const now = new Date().toISOString();
        const state = get();
        const existing = state.users.find((user) => user.email.toLowerCase() === email);

        if (existing) {
          set((latest) => ({
            currentUserId: existing.id,
            networkContext: deriveAccessContext({
              currentUserId: existing.id,
              protectedNetworks: latest.protectedNetworks,
              networkMemberships: latest.networkMemberships,
              detectedNetwork: latest.networkContext.detectedNetwork,
              detectionStatus: latest.networkContext.detectionStatus,
              detectionMessage: latest.networkContext.detectionMessage,
              detectedAt: latest.networkContext.detectedAt,
              isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
            }),
          }));
          void get().refreshNetworkContext();
          return { ok: true, message: 'Welcome back. Account restored on this device.' };
        }

        const user: User = {
          id: createId('user'),
          firstName,
          lastName,
          email,
          phone,
          createdAt: now,
        };

        set((latest) => ({
          users: [user, ...latest.users],
          currentUserId: user.id,
          networkContext: deriveAccessContext({
            currentUserId: user.id,
            protectedNetworks: latest.protectedNetworks,
            networkMemberships: latest.networkMemberships,
            detectedNetwork: latest.networkContext.detectedNetwork,
            detectionStatus: latest.networkContext.detectionStatus,
            detectionMessage: latest.networkContext.detectionMessage,
            detectedAt: latest.networkContext.detectedAt,
            isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
          }),
        }));

        void get().refreshNetworkContext();
        return { ok: true, message: 'Account created. Let’s secure your network.' };
      },
      refreshNetworkContext: async () => {
        set((state) => ({
          networkContext: {
            ...state.networkContext,
            detectionStatus: 'loading',
            detectionMessage: undefined,
          },
        }));

        const currentScan = get().currentScan();
        const result = await detectCurrentNetwork(currentScan);
        const nextDetectionStatus: NetworkAccessContext['detectionStatus'] = result.fingerprint ? 'ready' : 'unavailable';
        const detectedNetwork = result.fingerprint ?? get().networkContext.detectedNetwork;
        const detectedAt = new Date().toISOString();

        set((state) => ({
          networkContext: deriveAccessContext({
            currentUserId: state.currentUserId,
            protectedNetworks: state.protectedNetworks,
            networkMemberships: state.networkMemberships,
            detectedNetwork,
            detectionStatus: nextDetectionStatus,
            detectionMessage: result.warning,
            detectedAt,
            isLikelyPrivateNetwork: result.isLikelyPrivateNetwork,
          }),
        }));
      },
      claimCurrentNetwork: () => {
        const state = get();
        const userId = state.currentUserId;
        if (!userId) {
          return { ok: false, message: 'Create an account before protecting this network.' };
        }

        const detected = state.networkContext.detectedNetwork;
        if (!detected) {
          return { ok: false, message: 'We could not fully identify this network yet.' };
        }

        const existing = getNetworkByFingerprint(state.protectedNetworks, detected);
        if (existing) {
          const existingMembership = state.networkMemberships.find(
            (entry) => entry.networkId === existing.id && entry.userId === userId && entry.status === 'active'
          );
          if (!existingMembership) {
            return { ok: false, message: 'This network is already managed by Cyber Fence.' };
          }
          return { ok: true, message: 'This network is already linked to your account.' };
        }

        const now = new Date().toISOString();
        const protectedNetwork: ProtectedNetwork = {
          id: createId('network'),
          networkName: detected.networkName,
          fingerprintHash: detected.fingerprintHash,
          ssid: detected.ssid,
          bssid: detected.bssid,
          gatewayIp: detected.gatewayIp,
          subnet: detected.subnet,
          adminUserId: userId,
          maxUsers: HOUSEHOLD_MAX_USERS,
          createdAt: now,
          protectionStatus: 'protected',
        };

        const adminMembership: NetworkMembership = {
          id: createId('membership'),
          networkId: protectedNetwork.id,
          userId,
          role: 'admin',
          invitedAt: now,
          joinedAt: now,
          status: 'active',
        };

        set((latest) => ({
          protectedNetworks: [protectedNetwork, ...latest.protectedNetworks],
          networkMemberships: [adminMembership, ...latest.networkMemberships],
          networkContext: deriveAccessContext({
            currentUserId: latest.currentUserId,
            protectedNetworks: [protectedNetwork, ...latest.protectedNetworks],
            networkMemberships: [adminMembership, ...latest.networkMemberships],
            detectedNetwork: latest.networkContext.detectedNetwork,
            detectionStatus: latest.networkContext.detectionStatus,
            detectionMessage: latest.networkContext.detectionMessage,
            detectedAt: latest.networkContext.detectedAt,
            isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
          }),
        }));

        return { ok: true, message: 'Cyber Fence is now managing this network.' };
      },
      requestAccessToCurrentNetwork: () => {
        const state = get();
        const userId = state.currentUserId;
        const networkId = state.networkContext.activeNetworkId;

        if (!userId) return { ok: false, message: 'Create an account before requesting access.' };
        if (!networkId) return { ok: false, message: 'No protected network was detected for this request.' };

        const activeMembership = state.networkMemberships.find(
          (entry) => entry.networkId === networkId && entry.userId === userId && entry.status === 'active'
        );
        if (activeMembership) return { ok: true, message: 'You already have access to this network.' };

        const existingRequest = state.accessRequests.find(
          (entry) => entry.networkId === networkId && entry.requesterUserId === userId && entry.status === 'pending'
        );
        if (existingRequest) return { ok: false, message: 'Your access request is already pending approval.' };

        const nextRequest: AccessRequest = {
          id: createId('request'),
          networkId,
          requesterUserId: userId,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };

        set((latest) => ({
          accessRequests: [nextRequest, ...latest.accessRequests],
        }));

        return { ok: true, message: 'Access request sent to the household admin.' };
      },
      generateInviteCode: () => {
        const state = get();
        const userId = state.currentUserId;
        const networkId = state.networkContext.activeNetworkId;

        if (!userId || !networkId) {
          return { ok: false, message: 'Connect to your protected network to generate an invite code.' };
        }

        const membership = state.networkMemberships.find(
          (entry) => entry.networkId === networkId && entry.userId === userId && entry.status === 'active'
        );
        if (!membership || membership.role !== 'admin') {
          return { ok: false, message: 'Only the admin can generate invite codes.' };
        }

        const network = state.protectedNetworks.find((entry) => entry.id === networkId);
        if (!network) return { ok: false, message: 'Protected network record was not found.' };

        const activeMembers = activeMembershipsForNetwork(state.networkMemberships, networkId);
        if (activeMembers.length >= network.maxUsers) {
          return { ok: false, message: 'Household limit reached.' };
        }

        const now = new Date();
        const inviteCode: NetworkInviteCode = {
          id: createId('invite'),
          networkId,
          code: createInviteCodeValue(),
          status: 'active',
          createdAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + INVITE_CODE_EXPIRY_HOURS * 60 * 60 * 1000).toISOString(),
          createdByUserId: userId,
        };

        set((latest) => ({
          inviteCodes: [inviteCode, ...latest.inviteCodes],
        }));

        return {
          ok: true,
          message: 'Invite code generated. Share it with a trusted household member.',
          code: inviteCode.code,
        };
      },
      redeemInviteCode: (rawCode) => {
        const state = get();
        const userId = state.currentUserId;
        if (!userId) return { ok: false, message: 'Create an account before entering an invite code.' };

        const code = normalizeInviteCode(rawCode);
        if (!code) return { ok: false, message: 'Enter a valid invite code.' };

        const invite = state.inviteCodes.find((entry) => entry.code === code && entry.status === 'active');
        if (!invite) return { ok: false, message: 'Invite code not found or no longer active.' };

        if (new Date(invite.expiresAt).getTime() < Date.now()) {
          set((latest) => ({
            inviteCodes: latest.inviteCodes.map((entry) =>
              entry.id === invite.id
                ? {
                    ...entry,
                    status: 'revoked',
                  }
                : entry
            ),
          }));
          return { ok: false, message: 'This invite code has expired.' };
        }

        const targetNetwork = state.protectedNetworks.find((entry) => entry.id === invite.networkId);
        if (!targetNetwork) return { ok: false, message: 'The protected network for this invite was not found.' };

        const currentDetected = state.networkContext.detectedNetwork;
        if (currentDetected && currentDetected.fingerprintHash !== targetNetwork.fingerprintHash) {
          return { ok: false, message: 'This invite code is for a different protected network.' };
        }

        const existingMembership = state.networkMemberships.find(
          (entry) => entry.networkId === targetNetwork.id && entry.userId === userId && entry.status === 'active'
        );
        if (existingMembership) return { ok: true, message: 'You already have access to this network.' };

        const activeMembers = activeMembershipsForNetwork(state.networkMemberships, targetNetwork.id);
        if (activeMembers.length >= targetNetwork.maxUsers) {
          return { ok: false, message: 'Household limit reached.' };
        }

        const now = new Date().toISOString();
        const member: NetworkMembership = {
          id: createId('membership'),
          networkId: targetNetwork.id,
          userId,
          role: 'member',
          invitedAt: invite.createdAt,
          joinedAt: now,
          status: 'active',
        };

        set((latest) => {
          const nextMemberships = [member, ...latest.networkMemberships];
          const nextProtectedNetworks = latest.protectedNetworks;

          return {
            networkMemberships: nextMemberships,
            inviteCodes: latest.inviteCodes.map((entry) =>
              entry.id === invite.id
                ? {
                    ...entry,
                    status: 'redeemed',
                    redeemedAt: now,
                    redeemedByUserId: userId,
                  }
                : entry
            ),
            accessRequests: latest.accessRequests.map((entry) =>
              entry.networkId === targetNetwork.id && entry.requesterUserId === userId && entry.status === 'pending'
                ? {
                    ...entry,
                    status: 'approved',
                  }
                : entry
            ),
            networkContext: deriveAccessContext({
              currentUserId: latest.currentUserId,
              protectedNetworks: nextProtectedNetworks,
              networkMemberships: nextMemberships,
              detectedNetwork: latest.networkContext.detectedNetwork,
              detectionStatus: latest.networkContext.detectionStatus,
              detectionMessage: latest.networkContext.detectionMessage,
              detectedAt: latest.networkContext.detectedAt,
              isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
            }),
          };
        });

        return { ok: true, message: 'You now have household access on this network.' };
      },
      approveAccessRequest: (requestId) => {
        const state = get();
        const currentUserId = state.currentUserId;
        if (!currentUserId) return { ok: false, message: 'Sign in to manage requests.' };

        const request = state.accessRequests.find((entry) => entry.id === requestId);
        if (!request || request.status !== 'pending') return { ok: false, message: 'Request was not found.' };

        const adminMembership = state.networkMemberships.find(
          (entry) => entry.networkId === request.networkId && entry.userId === currentUserId && entry.status === 'active'
        );
        if (!adminMembership || adminMembership.role !== 'admin') {
          return { ok: false, message: 'Only the network admin can approve requests.' };
        }

        const network = state.protectedNetworks.find((entry) => entry.id === request.networkId);
        if (!network) return { ok: false, message: 'Protected network was not found.' };

        const activeMembers = activeMembershipsForNetwork(state.networkMemberships, request.networkId);
        if (activeMembers.length >= network.maxUsers) return { ok: false, message: 'Household limit reached.' };

        const existingMembership = state.networkMemberships.find(
          (entry) => entry.networkId === request.networkId && entry.userId === request.requesterUserId
        );
        const now = new Date().toISOString();

        set((latest) => {
          const nextMemberships: NetworkMembership[] = existingMembership
            ? latest.networkMemberships.map((entry) =>
                entry.id === existingMembership.id
                  ? {
                      ...entry,
                      role: entry.role === 'admin' ? 'admin' : 'member',
                      status: 'active' as const,
                      joinedAt: now,
                      invitedAt: entry.invitedAt ?? now,
                    }
                  : entry
              )
            : [
                {
                  id: createId('membership'),
                  networkId: request.networkId,
                  userId: request.requesterUserId,
                  role: 'member',
                  invitedAt: now,
                  joinedAt: now,
                  status: 'active',
                },
                ...latest.networkMemberships,
              ];

          return {
            networkMemberships: nextMemberships,
            accessRequests: latest.accessRequests.map((entry) =>
              entry.id === requestId
                ? {
                    ...entry,
                    status: 'approved',
                  }
                : entry
            ),
            networkContext: deriveAccessContext({
              currentUserId: latest.currentUserId,
              protectedNetworks: latest.protectedNetworks,
              networkMemberships: nextMemberships,
              detectedNetwork: latest.networkContext.detectedNetwork,
              detectionStatus: latest.networkContext.detectionStatus,
              detectionMessage: latest.networkContext.detectionMessage,
              detectedAt: latest.networkContext.detectedAt,
              isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
            }),
          };
        });

        return { ok: true, message: 'Request approved. Household member added.' };
      },
      rejectAccessRequest: (requestId) => {
        const state = get();
        const currentUserId = state.currentUserId;
        if (!currentUserId) return { ok: false, message: 'Sign in to manage requests.' };

        const request = state.accessRequests.find((entry) => entry.id === requestId);
        if (!request || request.status !== 'pending') return { ok: false, message: 'Request was not found.' };

        const adminMembership = state.networkMemberships.find(
          (entry) => entry.networkId === request.networkId && entry.userId === currentUserId && entry.status === 'active'
        );
        if (!adminMembership || adminMembership.role !== 'admin') {
          return { ok: false, message: 'Only the network admin can reject requests.' };
        }

        set((latest) => ({
          accessRequests: latest.accessRequests.map((entry) =>
            entry.id === requestId
              ? {
                  ...entry,
                  status: 'rejected',
                }
              : entry
          ),
        }));

        return { ok: true, message: 'Access request rejected.' };
      },
      revokeMembership: (membershipId) => {
        const state = get();
        const currentUserId = state.currentUserId;
        if (!currentUserId) return { ok: false, message: 'Sign in to manage household members.' };

        const membership = state.networkMemberships.find((entry) => entry.id === membershipId);
        if (!membership || membership.status !== 'active') return { ok: false, message: 'Member not found.' };
        if (membership.role === 'admin') return { ok: false, message: 'Admin ownership transfer is not available yet.' };

        const adminMembership = state.networkMemberships.find(
          (entry) => entry.networkId === membership.networkId && entry.userId === currentUserId && entry.status === 'active'
        );
        if (!adminMembership || adminMembership.role !== 'admin') {
          return { ok: false, message: 'Only the network admin can remove members.' };
        }

        set((latest) => {
          const nextMemberships: NetworkMembership[] = latest.networkMemberships.map((entry) =>
            entry.id === membershipId
              ? {
                  ...entry,
                  status: 'revoked' as const,
                }
              : entry
          );

          return {
            networkMemberships: nextMemberships,
            networkContext: deriveAccessContext({
              currentUserId: latest.currentUserId,
              protectedNetworks: latest.protectedNetworks,
              networkMemberships: nextMemberships,
              detectedNetwork: latest.networkContext.detectedNetwork,
              detectionStatus: latest.networkContext.detectionStatus,
              detectionMessage: latest.networkContext.detectionMessage,
              detectedAt: latest.networkContext.detectedAt,
              isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
            }),
          };
        });

        return { ok: true, message: 'Member removed from this household.' };
      },
      leaveCurrentNetwork: () => {
        const state = get();
        const currentUserId = state.currentUserId;
        const networkId = state.networkContext.activeNetworkId;
        if (!currentUserId || !networkId) return { ok: false, message: 'No protected network membership found.' };

        const membership = state.networkMemberships.find(
          (entry) => entry.networkId === networkId && entry.userId === currentUserId && entry.status === 'active'
        );
        if (!membership) return { ok: false, message: 'You are not an active member on this network.' };
        if (membership.role === 'admin') {
          return { ok: false, message: 'Admin ownership transfer is not available yet.' };
        }

        set((latest) => {
          const nextMemberships: NetworkMembership[] = latest.networkMemberships.map((entry) =>
            entry.id === membership.id
              ? {
                  ...entry,
                  status: 'revoked' as const,
                }
              : entry
          );

          return {
            networkMemberships: nextMemberships,
            networkContext: deriveAccessContext({
              currentUserId: latest.currentUserId,
              protectedNetworks: latest.protectedNetworks,
              networkMemberships: nextMemberships,
              detectedNetwork: latest.networkContext.detectedNetwork,
              detectionStatus: latest.networkContext.detectionStatus,
              detectionMessage: latest.networkContext.detectionMessage,
              detectedAt: latest.networkContext.detectedAt,
              isLikelyPrivateNetwork: latest.networkContext.isLikelyPrivateNetwork,
            }),
          };
        });

        return { ok: true, message: 'You left this protected network.' };
      },

      currentUser: () => {
        const state = get();
        if (!state.currentUserId) return undefined;
        return state.users.find((user) => user.id === state.currentUserId);
      },
      currentProtectedNetwork: () => {
        const state = get();
        if (!state.networkContext.activeNetworkId) return undefined;
        return state.protectedNetworks.find((network) => network.id === state.networkContext.activeNetworkId);
      },
      currentMembership: () => {
        const state = get();
        if (!state.currentUserId || !state.networkContext.activeNetworkId) return undefined;
        return state.networkMemberships.find(
          (entry) =>
            entry.networkId === state.networkContext.activeNetworkId &&
            entry.userId === state.currentUserId &&
            entry.status === 'active'
        );
      },
      activeMembersForNetwork: (networkId) => {
        const state = get();
        return activeMembershipsForNetwork(state.networkMemberships, networkId);
      },
      pendingRequestsForNetwork: (networkId) => {
        const state = get();
        return state.accessRequests.filter((entry) => entry.networkId === networkId && entry.status === 'pending');
      },
    }),
    {
      name: storeName,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        scans: state.scans,
        profiles: state.profiles,
        currentScanId: state.currentScanId,
        scannerBaseUrl: state.scannerBaseUrl,
        allowMockFallback: state.allowMockFallback,
        speedTest: {
          ...initialSpeedTestState,
          result: state.speedTest.result,
        },
        users: state.users,
        currentUserId: state.currentUserId,
        protectedNetworks: state.protectedNetworks,
        networkMemberships: state.networkMemberships,
        accessRequests: state.accessRequests,
        inviteCodes: state.inviteCodes,
      }),
    }
  )
);
