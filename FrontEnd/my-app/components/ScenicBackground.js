import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { useColorScheme } from 'nativewind';

export default function ScenicBackground({ source, variant = 'light' }) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark' || variant === 'dark';

  const overlayColor =
    variant === 'dark'
      ? 'rgba(10, 15, 28, 0.58)'
      : isDark
      ? 'rgba(15, 23, 42, 0.78)'
      : 'rgba(250, 248, 255, 0.68)';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={source}
        style={{ width: '100%', height: '100%' }}
        resizeMode="cover"
        blurRadius={variant === 'dark' ? 2 : 1}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: overlayColor },
        ]}
      />
    </View>
  );
}
