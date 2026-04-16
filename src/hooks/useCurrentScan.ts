import { useCyberFenceStore } from '@/store/useCyberFenceStore';

export const useCurrentScan = () => useCyberFenceStore((state) => state.currentScan());
