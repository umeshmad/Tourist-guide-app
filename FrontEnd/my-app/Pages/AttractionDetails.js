import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';
import { SAVED_PLACES_KEY } from './SavedPlaces';
import BASE_URL from '../../../BackEnd/config.js';
import { openGoogleReviews } from '../utils/reviewUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const HIGHLIGHTS = [
  { icon: 'photo-camera', label: 'Scenic Photo Spot', bg: COLORS.primaryFixed, color: COLORS.primary },
  { icon: 'pool', label: 'Natural Beauty', bg: COLORS.surfaceContainerHigh, color: COLORS.primaryContainer },
  { icon: 'explore', label: 'Local Discovery', bg: COLORS.tertiaryFixed, color: COLORS.tertiary },
  { icon: 'wb-sunny', label: 'Golden Hour Views', bg: COLORS.secondaryFixed, color: COLORS.secondary },
];

function FloatingActions({ onDirections, onBookRide, onAdd, isDark }) {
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
          alignItems: 'center',
          gap: 10,
        },
        SHADOWS.floating,
      ]}
    >
      <TouchableOpacity
        onPress={onDirections}
        activeOpacity={0.85}
        style={{
          flex: 1,
          height: 48,
          borderRadius: 9999,
          backgroundColor: isDark ? '#1E293B' : COLORS.surfaceContainerHigh,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
        }}
      >
        <MaterialIcons name="near-me" size={17} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>Map</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onBookRide}
        activeOpacity={0.85}
        style={{
          flex: 1,
          height: 48,
          borderRadius: 9999,
          backgroundColor: isDark ? 'rgba(245,158,11,0.2)' : COLORS.secondaryFixed,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
        }}
      >
        <MaterialIcons name="local-taxi" size={17} color={isDark ? '#FCD34D' : COLORS.secondary} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#FCD34D' : COLORS.onSecondaryFixed }}>Ride</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onAdd}
        activeOpacity={0.85}
        style={{
          flex: 1.3,
          height: 48,
          borderRadius: 9999,
          backgroundColor: COLORS.primaryContainer,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
        }}
      >
        <MaterialIcons name="add-circle-outline" size={17} color="#ffffff" />
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff' }}>Add to Plan</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AttractionDetails() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const place = route.params?.place || {};
  const title = place.attraction_name || place.name || 'Dalawella Beach';
  const city = place.city || 'Unawatuna';
  const district = place.district || 'Galle District';
  const province = place.province || 'Southern Province';
  const placeId = String(place._id || title);
  const [liveWeather, setLiveWeather] = useState(place.weatherInfo || null);
  const weatherCode = liveWeather?.weathercode;
  const weatherCondition =
    weatherCode == null
      ? 'Loading...'
      : weatherCode === 0
      ? 'Clear Sky'
      : weatherCode <= 3
      ? 'Partly Cloudy'
      : weatherCode <= 48
      ? 'Foggy'
      : weatherCode <= 67
      ? 'Rainy'
      : weatherCode <= 82
      ? 'Showers'
      : 'Stormy';
  const temperature = Number.isFinite(Number(liveWeather?.temperature_2m))
    ? `${Math.round(Number(liveWeather.temperature_2m))}°C`
    : '--°C';
  const [saved, setSaved] = useState(false);
  const placeName = place.attraction_name || place.name || '';
  const [showRideSheet, setShowRideSheet] = useState(false);

  useEffect(() => {
    let active = true;
    const lat = parseFloat(place.latitude);
    const lon = parseFloat(place.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}`)
        .then((res) => res.json())
        .then((data) => {
          if (active && data && data.temperature_2m !== undefined) {
            setLiveWeather(data);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [place.latitude, place.longitude]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SAVED_PLACES_KEY)
      .then((stored) => {
        const list = stored ? JSON.parse(stored) : [];
        if (active) setSaved(list.some((item) => String(item._id || item.attraction_name) === placeId));
      })
      .catch((error) => console.error('Failed to load saved attraction:', error));

    return () => {
      active = false;
    };
  }, [placeId]);

  const toggleSaved = async () => {
    try {
      const stored = await AsyncStorage.getItem(SAVED_PLACES_KEY);
      const list = stored ? JSON.parse(stored) : [];
      const exists = list.some((item) => String(item._id || item.attraction_name) === placeId);
      const updated = exists
        ? list.filter((item) => String(item._id || item.attraction_name) !== placeId)
        : [
            ...list,
            {
              ...place,
              _id: place._id || placeId,
              attraction_name: title,
              city,
              district,
              province,
              image_url: place.image_url || null,
              category: place.category || 'Attractions',
              rating: place.rating || '4.9',
              savedAt: new Date().toISOString(),
            },
          ];
      await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(updated));
      setSaved(!exists);
    } catch (error) {
      console.error('Failed to update saved attraction:', error);
      Alert.alert('Unable to save place', 'Please try again.');
    }
  };

  const openDirections = () => {
    const url =
      place.google_maps_url ||
      place.google_maps_link ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, ${city}, Sri Lanka`)}`;
    Linking.openURL(url).catch(() => Alert.alert('Unable to open map', 'Please try again.'));
  };

  const addToPlan = async () => {
    try {
      const dayID = route.params?.dayID || 1;
      const storageKey = `task_day_${dayID}`;
      const stored = await AsyncStorage.getItem(storageKey);
      const tasks = stored ? JSON.parse(stored) : [];
      if (!tasks.some((task) => task.attraction_name === title)) {
        tasks.push({
          ...place,
          attraction_name: title,
          city,
          district,
          province,
          category: place.category || 'Attractions',
        });
        await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
      }
      navigation.navigate('Tour Planing');
    } catch (error) {
      console.error('Failed to add attraction to itinerary:', error);
      Alert.alert('Unable to add stop', 'Please try again.');
    }
  };

  const sharePlace = () => {
    Share.share({ message: `${title} — ${city}, Sri Lanka` }).catch(() => {});
  };

  const activities = place.suggested_activities
    ? place.suggested_activities.split(';').map((a) => a.trim()).filter(Boolean)
    : ['Scenic Sightseeing', 'Photography Walk', 'Local Cultural Experience'];

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScreenHeader
          title="Attraction Details"
          subtitle="Voyage Ceylon"
          mode="stack"
          rightAction={
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={sharePlace}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="share" size={19} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={toggleSaved}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons
                  name={saved ? 'favorite' : 'favorite-border'}
                  size={20}
                  color={saved ? COLORS.error : isDark ? '#CBD5E1' : COLORS.onSurfaceVariant}
                />
              </TouchableOpacity>
            </View>
          }
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          {/* Hero Gallery */}
          <View style={{ height: 290, width: '100%', position: 'relative' }}>
            {place.image_url ? (
              <ImageWithFallback
                source={{ uri: place.image_url }}
                style={{ width: '100%', height: 290 }}
                resizeMode="cover"
              />
            ) : (
              <Image source={STITCH_IMAGES.dalawellaBeach} style={{ width: '100%', height: 290 }} resizeMode="cover" />
            )}
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,27,46,0.28)' }} />

            <View
              style={{
                position: 'absolute',
                top: 14,
                left: 16,
                right: 16,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 9999,
                  }}
                >
                  <MaterialIcons name="auto-awesome" size={13} color={COLORS.secondaryContainer} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.primary }}>Suggested for you</Text>
                </View>
                {place.famous_or_hidden_gem && /hidden\s*gem/i.test(String(place.famous_or_hidden_gem)) ? (
                  <View
                    style={{
                      backgroundColor: 'rgba(0, 86, 58, 0.9)',
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 9999,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#ffffff', textTransform: 'uppercase' }}>
                      {place.famous_or_hidden_gem}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View
                style={{
                  backgroundColor: 'rgba(40, 48, 68, 0.72)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#ffffff', textTransform: 'uppercase' }}>
                  {place.category || 'Destination'}
                </Text>
              </View>
            </View>
          </View>

          {/* Information Container */}
          <View style={{ paddingHorizontal: 20, marginTop: -18, gap: 16 }}>
            {/* Headline & Weather Card */}
            <View
              style={[
                {
                  borderRadius: 20,
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  padding: 18,
                },
                SHADOWS.card,
              ]}
            >
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text style={{ fontSize: 22, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, flexShrink: 1 }}>
                      {title}
                    </Text>
                    <MaterialIcons name="verified" size={19} color={COLORS.primaryContainer} />
                  </View>
                  <View className="flex-row items-center gap-1 mt-1.5">
                    <MaterialIcons name="location-on" size={16} color={COLORS.primary} />
                    <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, flex: 1 }}>
                      {city}, {district}, {province}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => openGoogleReviews(title, city, place.latitude, place.longitude)}
                  style={{ alignItems: 'flex-end' }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: COLORS.secondaryFixed,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 9999,
                    }}
                  >
                    <MaterialIcons name="star" size={15} color={COLORS.secondary} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.onSecondaryFixed }}>
                      {place.rating || '4.9'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 10, color: COLORS.outline, marginTop: 4 }}>
                    {place.num_reviews || '1,200'} reviews
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Live Weather & Temperature Strip */}
              <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }}>
                <View className="flex-row items-center justify-between mb-2.5">
                  <View className="flex-row items-center gap-1.5">
                    <MaterialIcons name="thermostat" size={17} color={COLORS.primary} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                      Live Weather & Temperature
                    </Text>
                  </View>
                  <View style={{ backgroundColor: COLORS.primaryFixed, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.onPrimaryFixed }}>Live Update</Text>
                  </View>
                </View>

                <View className="flex-row gap-2.5">
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: isDark ? 'rgba(15,23,42,0.6)' : COLORS.surfaceContainerLow,
                    }}
                  >
                    <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.primaryFixed, alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name="wb-sunny" size={20} color={COLORS.primary} />
                    </View>
                    <View>
                      <Text style={{ fontSize: 10, fontWeight: '600', color: COLORS.onSurfaceVariant }}>Condition</Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>{weatherCondition}</Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: isDark ? 'rgba(15,23,42,0.6)' : COLORS.surfaceContainerLow,
                    }}
                  >
                    <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.secondaryFixed, alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name="thermostat" size={20} color={COLORS.secondary} />
                    </View>
                    <View>
                      <Text style={{ fontSize: 10, fontWeight: '600', color: COLORS.onSurfaceVariant }}>Live Temp</Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>{temperature}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* About the Destination */}
            <View
              style={[
                {
                  borderRadius: 20,
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  padding: 18,
                  gap: 12,
                },
                SHADOWS.card,
              ]}
            >
              <View className="flex-row items-center justify-between">
                <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  About the Destination
                </Text>
                <View style={{ backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.surfaceContainer, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>Voyage Guide</Text>
                </View>
              </View>
              <Text style={{ fontSize: 14, lineHeight: 21, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                {place.description ||
                  'A breathtaking Sri Lankan destination known for scenic landscapes, rich local heritage, and memorable experiences.'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {HIGHLIGHTS.map((item) => (
                  <View
                    key={item.label}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: item.bg,
                    }}
                  >
                    <MaterialIcons name={item.icon} size={16} color={item.color} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: COLORS.onSurface }}>{item.label}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Tourist Tips & Safety Advisory */}
            <View
              style={{
                borderRadius: 20,
                backgroundColor: isDark ? 'rgba(120,53,15,0.4)' : 'rgba(255, 221, 184, 0.55)',
                padding: 16,
                gap: 6,
              }}
            >
              <View className="flex-row items-center gap-2">
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name="warning" size={16} color={COLORS.onSecondaryContainer} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.secondary, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                  Traveler Advisory & Tips
                </Text>
              </View>
              <Text style={{ fontSize: 13, color: isDark ? '#FDE68A' : COLORS.onSecondaryFixed, lineHeight: 19, marginTop: 2 }}>
                {place.tourist_tips ||
                  place.weatherInfo?.alert?.message ||
                  `Best visited in early morning or late afternoon. Safety level: ${place.safety_level || 'Safe'}.`}
              </Text>
            </View>

            {/* Suggested Activities */}
            <View
              style={[
                {
                  borderRadius: 20,
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  padding: 18,
                  gap: 10,
                },
                SHADOWS.card,
              ]}
            >
              <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                Suggested Activities
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {activities.map((act, idx) => (
                  <View
                    key={idx}
                    style={{
                      backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 9999,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <MaterialIcons name="check-circle" size={14} color={isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#E2E8F0' : COLORS.onSurface }}>{act}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>

        <FloatingActions
          onDirections={openDirections}
          onBookRide={() => setShowRideSheet(true)}
          onAdd={addToPlan}
          isDark={isDark}
        />

        <BookRideSheet
          visible={showRideSheet}
          onClose={() => setShowRideSheet(false)}
          destination={{
            name: title,
            latitude: place.latitude ?? null,
            longitude: place.longitude ?? null,
          }}
          isDark={isDark}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
