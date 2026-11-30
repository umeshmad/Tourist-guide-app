import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { COLORS, SHADOWS } from '../constants/theme';

const TABS = [
  { key: 'Home', label: 'Home', icon: 'home', route: 'Home' },
  { key: 'Explore', label: 'Explore', icon: 'explore', route: 'Explore' },
  { key: 'Schedule', label: 'Schedule', icon: 'calendar-month', route: 'Tour Planing' },
  { key: 'Profile', label: 'Profile', icon: 'account-circle', route: 'Profile' },
];

export default function FloatingBottomNav({ activeTab = 'Home' }) {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: 16,
        left: 20,
        right: 20,
        zIndex: 50,
        alignItems: 'center',
      }}
    >
      <View
        style={[
          {
            width: '100%',
            maxWidth: 440,
            height: 64,
            borderRadius: 9999,
            backgroundColor: isDark ? 'rgba(19, 27, 46, 0.92)' : 'rgba(255, 255, 255, 0.92)',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.8)',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            paddingHorizontal: 6,
          },
          SHADOWS.floating,
        ]}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                if (!isActive) navigation.navigate(tab.route);
              }}
              activeOpacity={0.8}
              style={{
                minWidth: 64,
                height: 48,
                borderRadius: 9999,
                paddingHorizontal: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isActive
                  ? isDark
                    ? 'rgba(55, 85, 195, 0.25)'
                    : 'rgba(30, 64, 175, 0.10)'
                  : 'transparent',
                position: 'relative',
              }}
            >
              {isActive && (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer,
                  }}
                />
              )}
              <MaterialIcons
                name={tab.icon}
                size={22}
                color={
                  isActive
                    ? isDark
                      ? COLORS.primaryFixedDim
                      : COLORS.primaryContainer
                    : isDark
                    ? '#94A3B8'
                    : COLORS.onSurfaceVariant
                }
              />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: isActive ? '700' : '600',
                  marginTop: 2,
                  color: isActive
                    ? isDark
                      ? COLORS.primaryFixedDim
                      : COLORS.primaryContainer
                    : isDark
                    ? '#94A3B8'
                    : COLORS.onSurfaceVariant,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
