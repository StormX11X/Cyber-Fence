import type { EnrichedDevice } from '@/types/network';

export interface DisconnectAttemptResult {
  supported: boolean;
  title: string;
  description: string;
}

export const requestDeviceDisconnect = async (_device: EnrichedDevice): Promise<DisconnectAttemptResult> => {
  return {
    supported: false,
    title: 'Router integration required',
    description:
      'Direct device blocking needs router-level integrations. Cyber Fence currently provides guided steps while full router support is in development.',
  };
};
