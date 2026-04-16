import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  background: '#F8FAFC',
  backgroundAlt: '#F2F6FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F7FB',
  primary: '#0B1F3A',
  primarySoft: '#16325C',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  border: '#E2E8F0',
  success: '#4D7C5F',
  warning: '#B88832',
  danger: '#B14A4A',
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  round: 999,
};

export const typography = {
  display: Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: 'System' }),
  body: Platform.select({ ios: 'Avenir Next', android: 'sans-serif', default: 'System' }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};

export const shadows = {
  card: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.055,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  } as ViewStyle,
  floating: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 14 },
    elevation: 6,
  } as ViewStyle,
};

export const textStyles = {
  hero: {
    fontFamily: typography.display,
    fontSize: 34,
    lineHeight: 40,
    color: colors.textPrimary,
    letterSpacing: -0.8,
  } as TextStyle,
  title: {
    fontFamily: typography.display,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    letterSpacing: -0.25,
  } as TextStyle,
  h3: {
    fontFamily: typography.display,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textPrimary,
  } as TextStyle,
  body: {
    fontFamily: typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  } as TextStyle,
  caption: {
    fontFamily: typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  } as TextStyle,
};
