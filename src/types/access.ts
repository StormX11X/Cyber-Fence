export type HouseholdRole = 'admin' | 'member';

export type NetworkMembershipStatus = 'active' | 'pending' | 'revoked';

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export type InviteCodeStatus = 'active' | 'redeemed' | 'revoked';

export type ProtectedNetworkStatus = 'protected';

export type EffectiveAccessLevel = 'full' | 'basic';

export type ProtectionState = 'unknown' | 'unclaimed' | 'claimed-by-you' | 'claimed-by-household' | 'claimed-by-other';

export type NetworkDetectionStatus = 'idle' | 'loading' | 'ready' | 'unavailable' | 'error';

export type FingerprintQuality = 'high' | 'medium' | 'low';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface NetworkFingerprint {
  networkName: string;
  ssid?: string;
  bssid?: string;
  gatewayIp?: string;
  subnet?: string;
  localIp?: string;
  connectionType?: string;
  fingerprintHash: string;
  quality: FingerprintQuality;
  fieldsUsed: string[];
}

export interface ProtectedNetwork {
  id: string;
  networkName: string;
  fingerprintHash: string;
  ssid?: string;
  bssid?: string;
  gatewayIp?: string;
  subnet?: string;
  adminUserId: string;
  maxUsers: number;
  createdAt: string;
  protectionStatus: ProtectedNetworkStatus;
}

export interface NetworkMembership {
  id: string;
  networkId: string;
  userId: string;
  role: HouseholdRole;
  invitedAt?: string;
  joinedAt?: string;
  status: NetworkMembershipStatus;
}

export interface AccessRequest {
  id: string;
  networkId: string;
  requesterUserId: string;
  status: AccessRequestStatus;
  createdAt: string;
}

export interface NetworkInviteCode {
  id: string;
  networkId: string;
  code: string;
  status: InviteCodeStatus;
  createdAt: string;
  expiresAt: string;
  createdByUserId: string;
  redeemedAt?: string;
  redeemedByUserId?: string;
}

export interface NetworkAccessContext {
  detectionStatus: NetworkDetectionStatus;
  detectionMessage?: string;
  detectedAt?: string;
  detectedNetwork?: NetworkFingerprint;
  isLikelyPrivateNetwork: boolean;
  protectionState: ProtectionState;
  accessLevel: EffectiveAccessLevel;
  activeNetworkId?: string;
  membershipRole?: HouseholdRole;
}

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface AccessMutationResult {
  ok: boolean;
  message: string;
}
