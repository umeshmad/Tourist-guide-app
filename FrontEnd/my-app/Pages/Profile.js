import React, { useState, useCallback } from 'react';
import '../global.css';
import { View, Text, Image, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Women from '../assets/Women.jpg';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAVED_PLACES_KEY } from './SavedPlaces';
import ScreenHeader from '../components/ScreenHeader';
import FloatingBottomNav from '../components/FloatingBottomNav';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Profile() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [savedCount, setSavedCount] = useState(0);
  const [userEmail, setUserEmail] = useState('umesh1234@gmail.com');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
          const list = data ? JSON.parse(data) : [];
          setSavedCount(list.length);
          const email = await AsyncStorage.getItem('userEmail');
          if (email) setUserEmail(email);
        } catch (err) {}
      })();
    }, [])
  );

  const menuItem = (iconName, iconColor, iconBg, label, description, onPress, isLast = false) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.78}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196, 197, 213, 0.25)',
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: iconBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={iconName} size={20} color={iconColor} />
      </View>
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
          {label}
        </Text>
        {description ? (
          <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
            {description}
          </Text>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={20} color={COLORS.outline} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'right', 'left']}>
        <ScenicBackground source={STITCH_IMAGES.highlandsTea} />

        <ScreenHeader
          title="Traveler Profile"
          subtitle="Voyage Ceylon"
          mode="tab"
          rightAction={
            <TouchableOpacity
              onPress={() => navigation.navigate('AppSettings')}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="settings" size={20} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
            </TouchableOpacity>
          }
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 112, gap: 18 }}
        >
          {/* Profile Hero Card */}
          <View
            style={[
              {
                borderRadius: 24,
                backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                padding: 20,
                alignItems: 'center',
              },
              SHADOWS.card,
            ]}
          >
            <View style={{ position: 'relative', marginBottom: 12 }}>
              <View
                style={[
                  {
                    width: 96,
                    height: 96,
                    borderRadius: 48,
                    padding: 3,
                    backgroundColor: COLORS.primaryContainer,
                  },
                  SHADOWS.floating,
                ]}
              >
                <Image source={Women} style={{ width: '100%', height: '100%', borderRadius: 48 }} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 2,
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: COLORS.primaryContainer,
                  borderWidth: 2,
                  borderColor: '#ffffff',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="verified" size={15} color="#ffffff" />
              </View>
            </View>

            <View className="flex-row items-center gap-1.5">
              <Text style={{ fontSize: 20, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                Sarah Jhon
              </Text>
              <MaterialIcons name="workspace-premium" size={19} color={COLORS.secondaryContainer} />
            </View>
            <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 3 }}>
              {userEmail}
            </Text>

            <View
              style={{
                marginTop: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 9999,
                backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : 'rgba(30,64,175,0.08)',
                borderWidth: 1,
                borderColor: 'rgba(30,64,175,0.2)',
              }}
            >
              <Text style={{ color: '#F59E0B', fontSize: 12, fontWeight: '700' }}>✦</Text>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer,
                }}
              >
                Elite Travel Explorer · Tier III
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.88}
              style={[
                {
                  marginTop: 16,
                  height: 46,
                  width: '100%',
                  borderRadius: 14,
                  backgroundColor: COLORS.primaryContainer,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                },
                SHADOWS.subtle,
              ]}
            >
              <MaterialIcons name="tune" size={18} color="#ffffff" />
              <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Travel Milestones 3-Col Row */}
          <View>
            <View className="flex-row items-center justify-between px-1 mb-2.5">
              <Text style={{ fontSize: 15, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                Travel Milestones
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                2026 Season
              </Text>
            </View>

            <View className="flex-row gap-2.5">
              {[
                { icon: 'favorite', color: '#F43F5E', bg: '#FFF1F2', count: String(savedCount), label: 'Saved Places', route: 'SavedPlaces' },
                { icon: 'calendar-month', color: COLORS.primaryContainer, bg: '#EFF6FF', count: '4', label: 'Trip Plans', route: 'Tour Planing' },
                { icon: 'star', color: '#F59E0B', bg: '#FFFBEB', count: '12', label: 'Reviews', route: null },
              ].map((item, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => item.route && navigation.navigate(item.route)}
                  activeOpacity={item.route ? 0.8 : 1}
                  style={[
                    {
                      flex: 1,
                      borderRadius: 18,
                      backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                      padding: 12,
                      alignItems: 'center',
                    },
                    SHADOWS.subtle,
                  ]}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: item.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <MaterialIcons name={item.icon} size={19} color={item.color} />
                  </View>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                    {item.count}
                  </Text>
                  <Text style={{ fontSize: 10, fontWeight: '600', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Account & Travel Preferences */}
          <View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginBottom: 8, paddingHorizontal: 4 }}>
              Account & Travel Preferences
            </Text>
            <View
              style={[
                {
                  borderRadius: 20,
                  overflow: 'hidden',
                  backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                },
                SHADOWS.card,
              ]}
            >
              {menuItem('tune', COLORS.primaryContainer, COLORS.primaryFixed, 'App Settings & Theme', 'Dark mode, currency & preferences', () => navigation.navigate('AppSettings'))}
              {menuItem('bookmark', '#E11D48', '#FFE4E6', 'Offline Saved Guides', 'Your bookmarked places and guides', () => navigation.navigate('SavedPlaces'))}
              {menuItem('notifications', COLORS.secondary, COLORS.secondaryFixed, 'Travel Notifications', 'Train schedules and weather alerts', () => Alert.alert('Travel notifications', 'Weather and travel alerts appear on your Home screen.'), true)}
            </View>
          </View>

          {/* Support & Safety */}
          <View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginBottom: 8, paddingHorizontal: 4 }}>
              Support & Safety
            </Text>
            <View
              style={[
                {
                  borderRadius: 20,
                  overflow: 'hidden',
                  backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                },
                SHADOWS.card,
              ]}
            >
              {menuItem('support-agent', COLORS.tertiaryContainer, COLORS.tertiaryFixed, '24/7 Ceylon Concierge', 'Chat with local travel support', () => navigation.navigate('ContactSupport'))}
              {menuItem('local-police', COLORS.error, COLORS.errorContainer, 'Tourist Police & SOS Hotline', '24/7 Tourist Police Hotline · 1912', () => Alert.alert('Tourist Police', 'Call 1912 for Sri Lanka tourist police support.'))}
              {menuItem('description', COLORS.onSurfaceVariant, COLORS.surfaceContainer, 'Terms & Privacy', 'Review your privacy and terms', () => navigation.navigate('TermsPrivacy'), true)}
            </View>
          </View>

          {/* Log Out */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.85}
            style={{
              backgroundColor: COLORS.errorContainer,
              borderRadius: 16,
              paddingVertical: 15,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <MaterialIcons name="logout" size={19} color={COLORS.error} />
            <Text style={{ color: COLORS.error, fontSize: 15, fontWeight: '700' }}>Log Out</Text>
          </TouchableOpacity>
        </ScrollView>

        <FloatingBottomNav activeTab="Profile" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
