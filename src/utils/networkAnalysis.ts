import type { EnrichedDevice, Recommendation } from '@/types/network';

const clamp = (num: number, min = 0, max = 100) => Math.max(min, Math.min(max, num));

export const calculateHealthScore = (devices: EnrichedDevice[], partial = false) => {
  let score = 100;
  const unknownDevices = devices.filter((d) => !d.trusted).length;
  const poorMetadata = devices.filter((d) => !d.hostname && (!d.vendor || d.vendor.toLowerCase() === 'unknown')).length;
  const unreachable = devices.filter((d) => !d.isReachable).length;

  score -= Math.min(36, unknownDevices * 12);

  if (devices.length > 15) {
    score -= Math.min(20, (devices.length - 15) * 2);
  }

  if (poorMetadata >= Math.ceil(devices.length / 2) && devices.length > 3) {
    score -= 8;
  }

  score -= Math.min(10, unreachable * 2);

  if (partial) {
    score -= 10;
  }

  return clamp(score);
};

export const createDiagnosis = (healthScore: number, unknownDevices: number) => {
  if (healthScore >= 85 && unknownDevices === 0) return 'Your network looks healthy.';
  if (unknownDevices > 0) return `${unknownDevices} device${unknownDevices > 1 ? 's' : ''} need review.`;
  if (healthScore >= 70) return 'Your network is stable, with a few areas worth checking.';
  if (healthScore >= 50) return 'Your network may be under strain. A quick cleanup can help.';
  return 'Your network needs attention to improve security and reliability.';
};

export const buildRecommendations = (devices: EnrichedDevice[], healthScore: number): Recommendation[] => {
  const recommendations: Recommendation[] = [];
  const unknown = devices.filter((device) => !device.trusted);
  const routerCount = devices.filter((device) => device.deviceType === 'router').length;

  if (unknown.length > 0) {
    recommendations.push({
      id: 'unknown-review',
      title: 'Unknown device detected',
      description: 'Review unfamiliar devices and mark trusted ones you recognize.',
      severity: 'danger',
    });
  }

  if (devices.length > 18) {
    recommendations.push({
      id: 'too-many-devices',
      title: 'Many active devices',
      description: 'Busy homes can slow down at peak hours. Consider moving guests to a separate network.',
      severity: 'warning',
    });
  }

  if (healthScore < 70) {
    recommendations.push({
      id: 'router-restart',
      title: 'Restart your router',
      description: 'A quick restart can clear temporary congestion and improve stability.',
      severity: 'info',
    });
  }

  if (unknown.length > 0) {
    recommendations.push({
      id: 'change-password',
      title: 'Update your Wi-Fi password',
      description: 'If anything still looks unfamiliar, changing your Wi-Fi password is the safest next step.',
      severity: 'warning',
    });
  }

  if (routerCount > 1) {
    recommendations.push({
      id: 'double-router',
      title: 'Multiple routing devices found',
      description: 'A single primary router usually keeps home connections more stable.',
      severity: 'info',
    });
  }

  recommendations.push({
    id: 'guest-network',
    title: 'Use a guest network',
    description: 'Create a guest network for visitors and smart home devices.',
    severity: 'info',
  });

  return recommendations.slice(0, 5);
};
