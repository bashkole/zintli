import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Hook to get the bottom padding needed for content containers
 * Accounts for tab bar height (60px) + safe area bottom inset + extra padding
 */
export function useBottomContentPadding(): number {
  const insets = useSafeAreaInsets();
  const tabBarHeight = 60;
  const extraPadding = 10; // Extra padding for better UX
  return tabBarHeight + insets.bottom + extraPadding;
}

/**
 * Constant for minimum bottom padding when safe area insets aren't available
 */
export const MIN_BOTTOM_PADDING = 70; // 60px tab bar + 10px extra
