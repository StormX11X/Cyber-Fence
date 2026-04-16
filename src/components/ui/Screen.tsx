import { PropsWithChildren, ReactElement } from 'react';
import {
  RefreshControl,
  RefreshControlProps,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenTransition } from '@/components/motion/ScreenTransition';
import { colors, spacing } from '@/theme';

interface BaseScreenProps {
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  withTopInset?: boolean;
  withBottomInset?: boolean;
  horizontalPadding?: number;
}

interface ScrollScreenProps extends BaseScreenProps {
  scroll?: true;
  refreshControl?: ReactElement<RefreshControlProps>;
  scrollProps?: Omit<ScrollViewProps, 'contentContainerStyle' | 'style'>;
}

interface ViewScreenProps extends BaseScreenProps {
  scroll: false;
  viewProps?: Omit<ViewProps, 'style'>;
}

type ScreenProps = PropsWithChildren<ScrollScreenProps | ViewScreenProps>;

export const Screen = ({
  children,
  backgroundColor = colors.background,
  style,
  contentContainerStyle,
  withTopInset = true,
  withBottomInset = true,
  horizontalPadding = spacing.lg,
  ...rest
}: ScreenProps) => {
  const insets = useSafeAreaInsets();

  const baseContentStyle = {
    paddingTop: (withTopInset ? insets.top : 0) + spacing.lg,
    paddingBottom: (withBottomInset ? insets.bottom : 0) + spacing.xxl,
    paddingHorizontal: horizontalPadding,
    gap: spacing.md,
  };

  if (rest.scroll === false) {
    return (
      <View style={[styles.base, { backgroundColor }, style]} {...rest.viewProps}>
        <ScreenTransition style={[baseContentStyle, styles.flex, contentContainerStyle]}>{children}</ScreenTransition>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.base, { backgroundColor }, style]}
      contentContainerStyle={[baseContentStyle, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={rest.refreshControl}
      {...rest.scrollProps}
    >
      <ScreenTransition>{children}</ScreenTransition>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  base: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
});
