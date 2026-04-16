import { useEffect } from 'react';
import { router } from 'expo-router';

import { useCyberFenceStore } from '@/store/useCyberFenceStore';

export const useRequireFullAccess = () => {
  const accessLevel = useCyberFenceStore((state) => state.networkContext.accessLevel);

  useEffect(() => {
    if (accessLevel !== 'full') {
      router.replace('/protected/already-managed');
    }
  }, [accessLevel]);

  return accessLevel === 'full';
};
