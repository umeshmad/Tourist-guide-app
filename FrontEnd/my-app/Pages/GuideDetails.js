import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import { getUserEmail } from '../utils/prefUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import '../global.css';

function BottomActionBar({ onMessage, onHire, isDark }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: Math.max(insets.bottom, 14),
          paddingTop: 12,
          paddingHorizontal: 20,
          backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(250,248,255,0.95)',
          borderTopWidth: 1,
          borderTopColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.8)',
          flexDirection: 'row',
          gap: 12,
        },
        SHADOWS.floating,
      ]}
    >
      <TouchableOpacity
        onPress={onMessage}
        activeOpacity={0.85}
        style={{
          flex: 1,
          height: 48,
          borderRadius: 9999,
          backgroundColor: isDark ? '#1E293B' : COLORS.primaryFixed,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
        }}
      >
        <MaterialIcons name="chat-bubble-outline" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
          Message
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onHire}
        activeOpacity={0.85}
        style={{
          flex: 1.2,
          height: 48,
          borderRadius: 9999,
          backgroundColor: COLORS.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
        }}
      >
        <MaterialIcons name="event-available" size={18} color="#fff" />
        <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>
          Hire
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function GuideDetails() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const initialGuide = route.params?.guide || {};
  const [guide, setGuide] = useState(initialGuide);

  useEffect(() => {
    if (!initialGuide._id) return;
    fetch(`${BASE_URL}/Guides/${initialGuide._id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data._id) setGuide(data);
      })
      .catch(() => {});
  }, [initialGuide._id]);

  const isCompany = guide.guideType === 'company';

  const handleMessage = async () => {
    try {
      const email = await getUserEmail();
      if (!email) {
        Alert.alert('Sign in required', 'Please sign in to message this guide.');
        return;
      }
      const token = await AsyncStorage.getItem('authToken');
      const userName = (await AsyncStorage.getItem('userName')) || email;
      const res = await fetch(`${BASE_URL}/Conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          guideId: guide._id,
          touristEmail: email,
          touristName: userName,
        }),
      });
      const conv = await res.json();
      if (!res.ok) {
        Alert.alert('Error', conv.error || 'Could not start conversation');
        return;
      }
      navigation.navigate('Chat', { conversation: conv });
    } catch (err) {
      Alert.alert('Error', 'Could not open chat');
    }
  };

  const cardBg = isDark ? 'rgba(30,41,59,0.94)' : '#FFFFFF';

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.sigiriya} />
        <ScreenHeader title={isCompany ? 'Company Profile' : 'Guide Profile'} subtitle="Voyage Ceylon" mode="stack" />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18, paddingBottom: 100, gap: 14 }}>
          {/* Hero Profile Card */}
          <View style={[{ backgroundColor: cardBg, borderRadius: 22, padding: 18 }, SHADOWS.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <ImageWithFallback
                source={{ uri: guide.avatarUrl }}
                style={{ width: 82, height: 82, borderRadius: isCompany ? 18 : 41, backgroundColor: COLORS.surfaceContainer }}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, flexShrink: 1 }}>
                    {guide.name}
                  </Text>
                  {guide.verified && <MaterialIcons name="verified" size={18} color={COLORS.primaryContainer} />}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                  <View
                    style={{
                      backgroundColor: isCompany ? COLORS.tertiaryFixed : COLORS.primaryFixed,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: isCompany ? COLORS.tertiary : COLORS.primary }}>
                      {isCompany ? 'Tour Guide Company' : 'Individual Guide'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <MaterialIcons name="star" size={16} color="#F59E0B" />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                      {guide.rating || '4.8'}
                    </Text>
                    <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.outline }}>
                      ({guide.reviewCount || 0})
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 14,
                backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View>
                <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                  Daily Rate
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                  ${guide.pricePerDay || 50}
                  <Text style={{ fontSize: 12, fontWeight: '600' }}> / day</Text>
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  {guide.experienceYears || 1} years experience
                </Text>
                {isCompany && guide.teamSize ? (
                  <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
                    {guide.teamSize} licensed guides
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {/* Bio */}
          <View style={[{ backgroundColor: cardBg, borderRadius: 20, padding: 18, gap: 8 }, SHADOWS.card]}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>About</Text>
            <Text style={{ fontSize: 14, lineHeight: 21, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
              {guide.bio || 'Experienced Sri Lankan guide ready to tailor your journey.'}
            </Text>
          </View>

          {/* Languages & Areas */}
          <View style={[{ backgroundColor: cardBg, borderRadius: 20, padding: 18, gap: 12 }, SHADOWS.card]}>
            <View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 8 }}>
                Languages Spoken
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(guide.languages || ['English']).map((lang) => (
                  <View key={lang} style={{ backgroundColor: COLORS.secondaryFixed, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.onSecondaryFixed }}>{lang}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 8 }}>
                Areas Covered
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(guide.areas || [guide.city || 'Sri Lanka']).map((area) => (
                  <View key={area} style={{ backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#CBD5E1' : COLORS.onSurface }}>{area}</Text>
                  </View>
                ))}
              </View>
            </View>

            {Array.isArray(guide.specialties) && guide.specialties.length > 0 && (
              <View>
                <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 8 }}>
                  Specialties
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {guide.specialties.map((spec) => (
                    <View key={spec} style={{ backgroundColor: COLORS.tertiaryFixed, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.onTertiaryFixedVariant }}>{spec}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        <BottomActionBar
          onMessage={handleMessage}
          onHire={() => navigation.navigate('RequestBooking', {
            guide,
            ...(route.params?.startDate ? { startDate: route.params.startDate } : {}),
            ...(route.params?.endDate ? { endDate: route.params.endDate } : {}),
          })}
          isDark={isDark}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
