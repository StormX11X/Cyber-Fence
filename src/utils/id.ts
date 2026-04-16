export const createId = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

export const normalizeMac = (mac?: string | null) =>
  mac
    ? mac
        .toUpperCase()
        .replace(/-/g, ':')
        .replace(/[^0-9A-F:]/g, '')
    : undefined;
