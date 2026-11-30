import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function ScreenHeader({
  title,
  subtitle = 'Voyage Ceylon',
  mode = 'tab', // 'tab' | 'stack'
  onSearchPress,
  onFilterPress,
  onNotificationPress,
  rightAction,
}) {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View
      style={[
        {
          height: 60,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: isDark ? 'rgba(19, 27, 46, 0.88)' : 'rgba(250, 248, 255, 0.88)',
          borderBottomWidth: 1,
          borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
          zIndex: 40,
        },
        SHADOWS.subtle,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0 }}>
        {mode === 'stack' ? (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            style={{
              width: 40,
              height: 40,
              marginLeft: -8,
              marginRight: 6,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.75)',
            }}
          >
            <MaterialIcons name="arrow-back" size={22} color={isDark ? '#F8FAFC' : COLORS.onSurface} />
          </TouchableOpacity>
        ) : (
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: COLORS.primaryContainer,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 10,
            }}
          >
            <MaterialIcons name="explore" size={20} color="#ffffff" />
          </View>
        )}

        <View style={{ flex: 1, minWidth: 0 }}>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={{
                fontSize: 10,
                fontWeight: '700',
                letterSpacing: 1,
                textTransform: 'uppercase',
                color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer,
              }}
            >
              {subtitle}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: isDark ? '#F8FAFC' : COLORS.onSurface,
              letterSpacing: -0.3,
            }}
          >
            {title}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {onSearchPress && (
          <TouchableOpacity
            onPress={onSearchPress}
            activeOpacity={0.75}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)',
            }}
          >
            <MaterialIcons name="search" size={20} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        )}

        {onFilterPress && (
          <TouchableOpacity
            onPress={onFilterPress}
            activeOpacity={0.75}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)',
            }}
          >
            <MaterialIcons name="tune" size={20} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        )}

        {onNotificationPress && (
          <TouchableOpacity
            onPress={onNotificationPress}
            activeOpacity={0.75}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)',
              position: 'relative',
            }}
          >
            <MaterialIcons name="notifications-none" size={20} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
            <View
              style={{
                position: 'absolute',
                top: 8,
                right: 9,
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: COLORS.primaryContainer,
              }}
            />
          </TouchableOpacity>
        )}

        {rightAction || (
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.8}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              padding: 2,
              backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.85)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.95)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={STITCH_IMAGES.highlandsTea}
              style={{ width: 32, height: 32, borderRadius: 16 }}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
