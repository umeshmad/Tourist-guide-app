import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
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
import { getBookingUrl } from '../utils/bookingUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const STAY_HIGHLIGHTS = [
  { icon: 'hotel', label: 'Curated Stay', bg: COLORS.primaryFixed, color: COLORS.primary },
  { icon: 'verified-user', label: 'Verified Property', bg: COLORS.tertiaryFixed, color: COLORS.tertiary },
  { icon: 'room-service', label: 'Guest Comfort', bg: COLORS.surfaceContainerHigh, color: COLORS.primaryContainer },
  { icon: 'wb-sunny', label: 'Scenic Surroundings', bg: COLORS.secondaryFixed, color: COLORS.secondary },
];

const proxyImage = (rawUrl) => {
  if (!rawUrl) return null;
  let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
  if (!url || url === 'undefined' || url === 'null') return null;
  if (url.startsWith('//')) url = 'https:' + url;
  return url;
};

const parseListField = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim()).filter(Boolean);
  return String(raw)
    .split(/[;,]/)
    .map((v) => v.trim())
    .filter(Boolean);
};

function FloatingActions({ onDirections, onBookRide, onBookHotel, onAdd, isDark }) {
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
          paddingHorizontal: 16,
          backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(250,248,255,0.95)',
          borderTopWidth: 1,
          borderTopColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.8)',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        },
        SHADOWS.floating,
      ]}
    >
      <TouchableOpacity
        onPress={onDirections}
        activeOpacity={0.85}
        style={{
          flex: 0.9,
          height: 48,
          borderRadius: 9999,
          backgroundColor: isDark ? '#1E293B' : COLORS.surfaceContainerHigh,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <MaterialIcons name="near-me" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
        <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>Map</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onBookRide}
        activeOpacity={0.85}
        style={{
          flex: 0.9,
          height: 48,
          borderRadius: 9999,
          backgroundColor: isDark ? 'rgba(245,158,11,0.2)' : COLORS.secondaryFixed,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <MaterialIcons name="local-taxi" size={16} color={isDark ? '#FCD34D' : COLORS.secondary} />
        <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#FCD34D' : COLORS.onSecondaryFixed }}>Ride</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onBookHotel}
        activeOpacity={0.85}
        style={{
          flex: 1,
          height: 48,
          borderRadius: 9999,
          backgroundColor: COLORS.tertiary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <MaterialIcons name="hotel" size={16} color="#ffffff" />
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>Book</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onAdd}
        activeOpacity={0.85}
        style={{
          flex: 1.15,
          height: 48,
          borderRadius: 9999,
          backgroundColor: COLORS.primaryContainer,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <MaterialIcons name="add-circle-outline" size={16} color="#ffffff" />
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>Plan</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function HotelDetails() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const hotel = route.params?.hotel || {};
  const nearbyAttractions = route.params?.nearbyAttractions || [];
  const title = hotel.hotel_name || hotel.name || 'Boutique Stay';
  const city = hotel.city || hotel.nearest_cities || 'Sri Lanka';
  const district = hotel.district || '';
  const province = hotel.province || '';
  const locationLabel = hotel.address_text || [city, district, province].filter(Boolean).join(', ');
  const hotelId = String(hotel._id || title);
  const hotelActivities = parseListField(hotel.activities_at_hotel);
  const nearbyActivities = parseListField(hotel.activities_at_nearby_places);
  const propertyFacts = [
    hotel.room_type ? { icon: 'king-bed', label: 'Stay Type', value: hotel.room_type } : null,
    hotel.max_guests ? { icon: 'group', label: 'Max Guests', value: `${hotel.max_guests} Guests` } : null,
    hotel.scene_type ? { icon: 'landscape', label: 'Setting', value: hotel.scene_type } : null,
    hotel.nearest_cities ? { icon: 'location-city', label: 'Nearest City', value: hotel.nearest_cities } : null,
    province ? { icon: 'map', label: 'Province', value: province } : null,
    hotel.rating_value ? { icon: 'thumb-up', label: 'Guest Score', value: `${hotel.rating_value}/10${hotel.review_label ? ` · ${hotel.review_label}` : ''}` } : null,
  ].filter(Boolean);

  const [liveWeather, setLiveWeather] = useState(hotel.weatherInfo || null);
  const [saved, setSaved] = useState(false);
  const [showRideSheet, setShowRideSheet] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [appReviews, setAppReviews] = useState([]);
  const heroScrollRef = useRef(null);

  const subscoresEntries = hotel.subscores && typeof hotel.subscores === 'object'
    ? Object.entries(hotel.subscores).filter(([, v]) => v !== undefined && v !== null && v !== '')
    : [];
  const storedGuestReviews = Array.isArray(hotel.guest_reviews) ? hotel.guest_reviews : [];
  const combinedReviews = [
    ...storedGuestReviews.map((r, idx) => ({
      id: `guest-${idx}`,
      author: r.reviewer || r.author || 'Verified Guest',
      meta: r.country || 'Booking.com Guest',
      text: r.text || '',
      rating: r.rating || null,
    })),
    ...appReviews.map((r, idx) => ({
      id: `app-${r._id || idx}`,
      author: r.author_name || r.reviewer || 'Traveler',
      meta: r.relative_time_description || 'Voyage Ceylon Review',
      text: r.text || '',
      rating: r.rating || null,
    })),
  ].filter((r) => r.text);

  const galleryImages = Array.isArray(hotel.images) && hotel.images.length > 0
    ? hotel.images.map(proxyImage).filter(Boolean)
    : hotel.image_url
    ? [proxyImage(hotel.image_url)].filter(Boolean)
    : [];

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

  const priceDisplay = hotel.price_per_night_usd != null && hotel.price_per_night_usd !== ''
    ? (String(hotel.price_per_night_usd).includes('$') ? hotel.price_per_night_usd : `$${hotel.price_per_night_usd}`)
    : (hotel.search_price_text || 'Check rates');

  useEffect(() => {
    let active = true;
    const lat = parseFloat(hotel.latitude);
    const lon = parseFloat(hotel.longitude);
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
  }, [hotel.latitude, hotel.longitude]);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_URL}/reviews/${encodeURIComponent(title)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.reviews)) {
          setAppReviews(data.reviews);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [title]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SAVED_PLACES_KEY)
      .then((stored) => {
        const list = stored ? JSON.parse(stored) : [];
        if (active) {
          setSaved(list.some((item) => String(item._id || item.hotel_name || item.attraction_name) === hotelId));
        }
      })
      .catch((error) => console.error('Failed to load saved hotel:', error));

    return () => {
      active = false;
    };
  }, [hotelId]);

  const toggleSaved = async () => {
    try {
      const stored = await AsyncStorage.getItem(SAVED_PLACES_KEY);
      const list = stored ? JSON.parse(stored) : [];
      const exists = list.some((item) => String(item._id || item.hotel_name || item.attraction_name) === hotelId);
      const updated = exists
        ? list.filter((item) => String(item._id || item.hotel_name || item.attraction_name) !== hotelId)
        : [
            ...list,
            {
              ...hotel,
              _id: hotel._id || hotelId,
              hotel_name: title,
              attraction_name: title,
              city,
              district,
              image_url: hotel.image_url || galleryImages[0] || null,
              category: hotel.room_type || 'Hotels',
              rating: hotel.star_rating || hotel.rating_value || '4.5',
              savedAt: new Date().toISOString(),
            },
          ];
      await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(updated));
      setSaved(!exists);
    } catch (error) {
      console.error('Failed to update saved hotel:', error);
      Alert.alert('Unable to save hotel', 'Please try again.');
    }
  };

  const openDirections = () => {
    const lat = parseFloat(hotel.latitude);
    const lon = parseFloat(hotel.longitude);
    const url =
      hotel.google_maps_url ||
      (Number.isFinite(lat) && Number.isFinite(lon)
        ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, ${city}, Sri Lanka`)}`);
    Linking.openURL(url).catch(() => Alert.alert('Unable to open map', 'Please try again.'));
  };

  const addToPlan = async () => {
    try {
      const dayID = route.params?.dayID || 1;
      const storageKey = `task_day_${dayID}`;
      const stored = await AsyncStorage.getItem(storageKey);
      const tasks = stored ? JSON.parse(stored) : [];
      if (!tasks.some((task) => task.hotel_name === title)) {
        tasks.push({
          ...hotel,
          hotel_name: title,
          city,
          district,
          slot: hotel.slot || 'All Day',
        });
        await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
      }
      navigation.navigate('Tour Planing');
    } catch (error) {
      console.error('Failed to add hotel to itinerary:', error);
      Alert.alert('Unable to add stay', 'Please try again.');
    }
  };

  const shareHotel = () => {
    Share.share({ message: `${title} — ${locationLabel}, Sri Lanka (${priceDisplay}/night)` }).catch(() => {});
  };

  const openBooking = () => {
    const url = getBookingUrl(hotel);
    Linking.openURL(url).catch(() => Alert.alert('Unable to open Booking.com', 'Please try again.'));
  };

  const featuresList = hotel.features
    ? hotel.features.split(';').map((f) => f.trim()).filter(Boolean)
    : ['Free WiFi', 'Air Conditioning', 'Family Friendly'];

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScreenHeader
          title="Hotel Details"
          subtitle="Voyage Ceylon"
          mode="stack"
          rightAction={
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={shareHotel}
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
            {galleryImages.length > 1 ? (
              <ScrollView
                ref={heroScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                  setActiveImageIndex(idx);
                }}
              >
                {galleryImages.map((uri, idx) => (
                  <ImageWithFallback
                    key={idx}
                    source={{ uri }}
                    style={{ width: SCREEN_WIDTH, height: 290 }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            ) : galleryImages.length === 1 ? (
              <ImageWithFallback
                source={{ uri: galleryImages[0] }}
                style={{ width: '100%', height: 290 }}
                resizeMode="cover"
              />
            ) : (
              <Image source={STITCH_IMAGES.boutiquePool} style={{ width: '100%', height: 290 }} resizeMode="cover" />
            )}
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,27,46,0.22)' }} />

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
                {(hotel.preferenceMatch || (hotel.preferenceScore != null && hotel.preferenceScore > 0)) && (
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
                )}
                {hotel.review_label ? (
                  <View
                    style={{
                      backgroundColor: 'rgba(0, 86, 58, 0.9)',
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 9999,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#ffffff', textTransform: 'uppercase' }}>
                      {hotel.review_label}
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
                  {hotel.room_type || 'Hotel'}
                </Text>
              </View>
            </View>

            {galleryImages.length > 1 && (
              <View
                style={{
                  position: 'absolute',
                  bottom: 28,
                  right: 16,
                  backgroundColor: 'rgba(15,23,42,0.72)',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>
                  {activeImageIndex + 1} / {galleryImages.length}
                </Text>
              </View>
            )}
          </View>

          {/* Photo Thumbnails Strip */}
          {galleryImages.length > 1 && (
            <View style={{ paddingTop: 10, paddingBottom: 22, backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
              >
                {galleryImages.map((uri, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.85}
                      onPress={() => {
                        setActiveImageIndex(idx);
                        heroScrollRef.current?.scrollTo({ x: idx * SCREEN_WIDTH, animated: true });
                      }}
                      style={{
                        width: 66,
                        height: 50,
                        borderRadius: 10,
                        overflow: 'hidden',
                        borderWidth: isActive ? 2.5 : 1,
                        borderColor: isActive ? COLORS.primary : (isDark ? 'rgba(255,255,255,0.15)' : COLORS.outlineVariant),
                      }}
                    >
                      <ImageWithFallback
                        source={{ uri }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Information Container */}
          <View style={{ paddingHorizontal: 20, marginTop: -18, gap: 16 }}>
            {/* Headline, Price & Weather Card */}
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
                      {locationLabel}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => openGoogleReviews(title, city, hotel.latitude, hotel.longitude)}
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
                      {hotel.star_rating || hotel.rating_value || '4.5'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 10, color: COLORS.outline, marginTop: 4 }}>
                    {hotel.review_count || '0'} reviews
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Price & Room Info Strip */}
              <View
                style={{
                  marginTop: 14,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                    Nightly Rate
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 2 }}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                      {priceDisplay}
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#94A3B8' : COLORS.outline, marginLeft: 4 }}>
                      / night
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                    {hotel.room_type || 'Hotel'}
                  </Text>
                  {hotel.max_guests ? (
                    <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
                      Up to {hotel.max_guests} guests
                    </Text>
                  ) : null}
                </View>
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

            {/* About the Stay */}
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
                  About the Stay
                </Text>
                <View style={{ backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.surfaceContainer, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>Voyage Stay</Text>
                </View>
              </View>
              <Text style={{ fontSize: 14, lineHeight: 21, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                {hotel.description ||
                  `A welcoming Sri Lankan stay in ${city} offering comfortable accommodations, warm hospitality, and convenient access to nearby attractions.`}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {STAY_HIGHLIGHTS.map((item) => (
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

            {/* Guest Info & Booking Link */}
            <View
              style={{
                borderRadius: 20,
                backgroundColor: isDark ? 'rgba(120,53,15,0.4)' : 'rgba(255, 221, 184, 0.55)',
                padding: 16,
                gap: 8,
              }}
            >
              <View className="flex-row items-center gap-2">
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name="info" size={16} color={COLORS.onSecondaryContainer} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.secondary, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                  Stay Info & Booking
                </Text>
              </View>
              <Text style={{ fontSize: 13, color: isDark ? '#FDE68A' : COLORS.onSecondaryFixed, lineHeight: 19 }}>
                {liveWeather?.alert?.message ||
                  `Located in ${city}${district ? `, ${district}` : ''}. ${hotel.rating_value ? `Guest score: ${hotel.rating_value}/10` : `Rated ${hotel.star_rating || '4.5'} stars`}.`}
              </Text>
              <TouchableOpacity
                onPress={openBooking}
                style={{
                  alignSelf: 'flex-start',
                  marginTop: 4,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: COLORS.secondaryContainer,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 9999,
                }}
              >
                <MaterialIcons name="open-in-new" size={14} color={COLORS.onSecondaryFixed} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.onSecondaryFixed }}>
                  Book on Booking.com
                </Text>
              </TouchableOpacity>
            </View>

            {/* Amenities & Features */}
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
                Amenities & Features
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {featuresList.map((feat, idx) => (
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
                    <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#E2E8F0' : COLORS.onSurface }}>{feat}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Property Overview (DB Fields) */}
            {propertyFacts.length > 0 && (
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
                <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  Property Overview
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {propertyFacts.map((fact) => (
                    <View
                      key={fact.label}
                      style={{
                        width: '48%',
                        backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                        borderRadius: 14,
                        padding: 12,
                        gap: 4,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <MaterialIcons name={fact.icon} size={15} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                        <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                          {fact.label}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                        {fact.value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Activities at Hotel */}
            {hotelActivities.length > 0 && (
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
                  Activities at the Stay
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {hotelActivities.map((act, idx) => (
                    <View
                      key={idx}
                      style={{
                        backgroundColor: isDark ? 'rgba(0,86,58,0.28)' : COLORS.tertiaryFixed,
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 9999,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <MaterialIcons name="local-activity" size={14} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? COLORS.tertiaryFixedDim : COLORS.onTertiaryFixedVariant }}>{act}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Activities at Nearby Places */}
            {nearbyActivities.length > 0 && (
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
                  Nearby Experiences & Activities
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {nearbyActivities.map((act, idx) => (
                    <View
                      key={idx}
                      style={{
                        backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 9999,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <MaterialIcons name="explore" size={14} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>{act}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Guest Reviews & Subscores */}
            {(subscoresEntries.length > 0 || combinedReviews.length > 0) && (
              <View
                style={[
                  {
                    borderRadius: 20,
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    padding: 18,
                    gap: 14,
                  },
                  SHADOWS.card,
                ]}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <MaterialIcons name="rate-review" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                    <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                      Guest Reviews
                    </Text>
                  </View>
                  {hotel.rating_value ? (
                    <View style={{ backgroundColor: COLORS.secondaryFixed, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.onSecondaryFixed }}>
                        {hotel.rating_value}/10{hotel.review_label ? ` · ${hotel.review_label}` : ''}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {subscoresEntries.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {subscoresEntries.map(([label, score]) => (
                      <View
                        key={label}
                        style={{
                          backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                          paddingHorizontal: 11,
                          paddingVertical: 6,
                          borderRadius: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>{label}</Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>{score}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {combinedReviews.slice(0, 6).map((rev) => (
                  <View
                    key={rev.id}
                    style={{
                      backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                      borderRadius: 14,
                      padding: 13,
                      gap: 6,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                          {rev.author}
                        </Text>
                        <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.outline }}>
                          {rev.meta}
                        </Text>
                      </View>
                      {rev.rating ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.secondaryFixed, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                          <MaterialIcons name="star" size={12} color={COLORS.secondary} />
                          <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.onSecondaryFixed }}>{rev.rating}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 13, lineHeight: 19, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                      {rev.text}
                    </Text>
                  </View>
                ))}

                <TouchableOpacity
                  onPress={() => openGoogleReviews(title, city, hotel.latitude, hotel.longitude)}
                  style={{
                    alignSelf: 'flex-start',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 9999,
                    backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                  }}
                >
                  <MaterialIcons name="open-in-new" size={15} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                    Read more on Google Reviews
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Nearby Attractions */}
            {nearbyAttractions.length > 0 && (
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
                <View className="flex-row items-center gap-2">
                  <MaterialIcons name="place" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                  <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                    Nearby Attractions
                  </Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {nearbyAttractions.map((attr, idx) => (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.88}
                      onPress={() => navigation.navigate('AttractionDetails', { place: attr, dayID: route.params?.dayID })}
                      style={{
                        width: 210,
                        borderRadius: 16,
                        overflow: 'hidden',
                        backgroundColor: isDark ? '#0F172A' : COLORS.surfaceContainerLow,
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)',
                      }}
                    >
                      <ImageWithFallback
                        source={{ uri: proxyImage(attr.image_url) }}
                        style={{ width: '100%', height: 112 }}
                        resizeMode="cover"
                      />
                      <View style={{ padding: 10 }}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                          {attr.attraction_name}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                          <MaterialIcons name="star" size={13} color="#F59E0B" />
                          <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#fff' : COLORS.onSurface }}>{attr.rating}</Text>
                          {attr.distanceKm != null && (
                            <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.outline }}>· {attr.distanceKm} km</Text>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </ScrollView>

        <FloatingActions
          onDirections={openDirections}
          onBookRide={() => setShowRideSheet(true)}
          onBookHotel={openBooking}
          onAdd={addToPlan}
          isDark={isDark}
        />

        <BookRideSheet
          visible={showRideSheet}
          onClose={() => setShowRideSheet(false)}
          destination={{
            name: title,
            latitude: hotel.latitude ?? null,
            longitude: hotel.longitude ?? null,
          }}
          isDark={isDark}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
