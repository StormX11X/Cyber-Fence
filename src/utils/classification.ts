import type { DeviceType, DiscoveredDevice } from '@/types/network';

const PHONE_HINTS = ['iphone', 'pixel', 'android', 'mobile', 'galaxy', 'oneplus'];
const TABLET_HINTS = ['ipad', 'tablet', 'tab s', 'kindle', 'surface go'];
const TV_HINTS = ['tv', 'roku', 'chromecast', 'firetv', 'apple tv', 'lg', 'samsung'];
const PRINTER_HINTS = ['printer', 'epson', 'hp', 'brother', 'canon'];
const ROUTER_HINTS = ['router', 'gateway', 'tp-link', 'asus', 'netgear', 'ubiquiti'];
const LAPTOP_HINTS = ['macbook', 'dell', 'lenovo', 'surface', 'pc', 'desktop', 'intel'];
const IOT_HINTS = ['nest', 'ring', 'thermostat', 'camera', 'light', 'switchbot', 'echo', 'alexa'];

const hasHint = (value: string, hints: string[]) => hints.some((hint) => value.includes(hint));

export const inferDeviceType = (hostname?: string | null, vendor?: string | null): DeviceType => {
  const combined = `${hostname ?? ''} ${vendor ?? ''}`.toLowerCase();

  if (hasHint(combined, PHONE_HINTS)) return 'phone';
  if (hasHint(combined, TABLET_HINTS)) return 'tablet';
  if (hasHint(combined, TV_HINTS)) return 'tv';
  if (hasHint(combined, PRINTER_HINTS)) return 'printer';
  if (hasHint(combined, ROUTER_HINTS)) return 'router';
  if (hasHint(combined, LAPTOP_HINTS)) return 'laptop';
  if (hasHint(combined, IOT_HINTS)) return 'iot';
  return 'unknown';
};

export const getDisplayName = (device: Pick<DiscoveredDevice, 'hostname'> & { nickname?: string }) =>
  device.nickname?.trim() || device.hostname?.trim() || 'Unnamed device';
