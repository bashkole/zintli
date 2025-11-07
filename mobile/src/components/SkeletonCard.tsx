import { View, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import COLORS from '../constants/colors';

interface SkeletonCardProps {
  height?: number;
  style?: any;
}

export const SkeletonCard = ({ height = 100, style }: SkeletonCardProps) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View style={[styles.skeleton, { height, opacity }, style]} />
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

