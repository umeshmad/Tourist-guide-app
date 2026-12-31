import "../global.css";
import React, { useEffect, useState } from 'react';
import { Text, View, TextInput, Image, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from "@react-navigation/native";
import * as Location from 'expo-location';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import {
  Bus,
  Banknote,
  MessageSquare,
  Compass,
  BedDouble,
  UtensilsCrossed,
  Landmark,
  Camera,
  PartyPopper,
  ChevronRight,
} from 'lucide-react-native';
import Foggy from '../assets/Foggy.png';
import Clear from '../assets/Clear.png';
import stormy from '../assets/stormy.png';
import PartlyCloudy from '../assets/PartlyCloudy.png';
import Showers from '../assets/Showers.png';
import Snow from '../assets/Snow.png';
import rainy from '../assets/rainy.png';
import crisis from '../assets/crisis.png';
import BASE_URL from '../../../BackEnd/config.js';
import { openGoogleReviews } from '../utils/reviewUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import FloatingBottomNav from '../components/FloatingBottomNav';
import ScenicBackground from '../components/ScenicBackground';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const FEATURED = [
  {
    name: 'Sigiriya Rock Fortress',
    province: 'Dambulla Province',
    badge: 'UNESCO Site',
    rating: '4.9',
    reviews: '1.8k',
    price: '$30',
    searchKey: 'Sigiriya',
    image: STITCH_IMAGES.sigiriya,
  },
  {
    name: 'Nine Arch Bridge',
    province: 'Ella Hill Country',
    badge: 'Iconic Train',
    rating: '4.9',
    reviews: '2.4k',
    price: 'Free',
    searchKey: 'Nine Arch',
    image: STITCH_IMAGES.pidurangala,
  },
  {
    name: 'Mirissa Blue Whales',
    province: 'Southern Coast',
    badge: 'Ocean Safari',
    rating: '4.8',
    reviews: '920',
    price: '$45',
    searchKey: 'Mirissa',
    image: STITCH_IMAGES.dalawellaBeach,
  },
  {
    name: 'Yala National Park',
    province: 'Hambantota',
    badge: 'Wildlife Safari',
    rating: '4.9',
    reviews: '1.5k',
    price: '$35',
    searchKey: 'Yala',
    image: STITCH_IMAGES.yalaSafari,
  },
];

function WeatherAlertBanner({ alerts, alertsExpanded, setAlertsExpanded, showAllAlerts, setShowAllAlerts, isDark }) {
  if (!alerts || alerts.length === 0) return null;

  const topLevel = alerts[0]?.level;
  const borderColor = topLevel === 'red' ? '#FCA5A5' : topLevel === 'amber' ? '#FCD34D' : '#FDE68A';
  const bgColor = isDark
    ? (topLevel === 'red' ? 'rgba(127,29,29,0.55)' : topLevel === 'amber' ? 'rgba(120,53,15,0.55)' : 'rgba(113,63,18,0.55)')
    : (topLevel === 'red' ? 'rgba(254, 242, 242, 0.92)' : topLevel === 'amber' ? 'rgba(255, 251, 235, 0.92)' : 'rgba(254, 252, 232, 0.92)');

  if (!alertsExpanded) {
    return (
      <TouchableOpacity
        onPress={() => setAlertsExpanded(true)}
        activeOpacity={0.8}
        style={[
          {
            marginTop: 4,
            borderRadius: 16,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor,
            backgroundColor: bgColor,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
          SHADOWS.subtle,
        ]}
      >
        <View className="flex-row items-center flex-1 min-w-0 mr-2">
          <Image source={crisis} style={{ width: 16, height: 16, flexShrink: 0 }} />
          <Text className="ml-2 font-bold text-xs text-gray-800 dark:text-gray-100" numberOfLines={1} style={{ flexShrink: 1 }}>
            Weather Alerts · Sri Lanka
          </Text>
          <View className={`ml-2 px-2 py-0.5 rounded-full shrink-0 ${topLevel === 'red' ? 'bg-red-500' : topLevel === 'amber' ? 'bg-amber-500' : 'bg-yellow-400'}`}>
            <Text className="text-white text-[10px] font-bold">{alerts.length} districts</Text>
          </View>
        </View>
        <View className="flex-row items-center shrink-0">
          <Text style={{ color: COLORS.primaryContainer }} className="text-xs font-bold mr-1">View Alerts</Text>
          <MaterialIcons name="expand-more" size={16} color={COLORS.primaryContainer} />
        </View>
      </TouchableOpacity>
    );
  }

  const displayedAlerts = showAllAlerts ? alerts : alerts.slice(0, 5);

  return (
    <View
      style={[
        {
          marginTop: 4,
          borderRadius: 20,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor,
          backgroundColor: bgColor,
        },
        SHADOWS.card,
      ]}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 border-b gap-2" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
        <View className="flex-row items-center flex-1 min-w-0">
          <Image source={crisis} style={{ width: 18, height: 18, flexShrink: 0 }} />
          <Text className="ml-2 font-bold text-sm text-gray-800 dark:text-gray-100" numberOfLines={1} style={{ flexShrink: 1 }}>Weather Alerts · Sri Lanka</Text>
          <View className={`ml-2 px-2 py-0.5 rounded-full shrink-0 ${topLevel === 'red' ? 'bg-red-500' : topLevel === 'amber' ? 'bg-amber-500' : 'bg-yellow-400'}`}>
            <Text className="text-white text-[10px] font-bold">{alerts.length} district{alerts.length !== 1 ? 's' : ''}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setAlertsExpanded(false)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.7}
          className="flex-row items-center bg-black/5 dark:bg-white/10 px-2.5 py-1 rounded-full shrink-0"
        >
          <Text className="text-gray-600 dark:text-gray-300 text-xs font-semibold mr-1">Hide</Text>
          <MaterialIcons name="close" size={13} color={isDark ? '#D1D5DB' : '#4B5563'} />
        </TouchableOpacity>
      </View>

      <ScrollView
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
        style={showAllAlerts ? { maxHeight: 240 } : undefined}
      >
        {displayedAlerts.map((alert, i) => (
          <View
            key={i}
            className="flex-row items-start px-4 py-2.5"
            style={i < displayedAlerts.length - 1 ? { borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' } : {}}
          >
            <View className={`rounded-full px-2 py-0.5 mr-3 mt-0.5 ${alert.level === 'red' ? 'bg-red-500' : alert.level === 'amber' ? 'bg-amber-500' : 'bg-yellow-400'}`}>
              <Text className="text-white text-[9px] font-bold uppercase">{alert.level}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-gray-800 dark:text-gray-100 text-xs font-bold">{alert.district}</Text>
              <Text className="text-gray-500 dark:text-gray-400 text-[11px] leading-4 mt-0.5">{alert.message}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {alerts.length > 5 && (
        <TouchableOpacity
          onPress={() => setShowAllAlerts(prev => !prev)}
          activeOpacity={0.7}
          className="px-4 py-2.5 border-t flex-row items-center justify-between"
          style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: 'rgba(0,0,0,0.02)' }}
        >
          <Text style={{ color: COLORS.primaryContainer }} className="text-xs font-bold">
            {showAllAlerts ? '▲ Show fewer (top 5)' : `▼ Read all warnings (${alerts.length} districts)`}
          </Text>
          <Text className="text-gray-500 dark:text-gray-400 text-[11px] font-medium">
            {showAllAlerts ? 'Showing all' : `+${alerts.length - 5} more`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function Home() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [attraction, setAttraction] = useState([]);
  const [showUberSheet, setShowUberSheet] = useState(false);
  const [lkrAmount, setLkrAmount] = useState('3,025.00');
  const [foreignAmount, setForeignAmount] = useState('10');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [weather, setweather] = useState({ temp: '--', weathercode: undefined, city: 'Loading...' });
  const [bookmarked, setBookmarked] = useState({});

  const getWeatherLabel = (code) => {
    if (code === 0) return Clear;
    if (code <= 3) return PartlyCloudy;
    if (code <= 48) return Foggy;
    if (code <= 67) return rainy;
    if (code <= 77) return Snow;
    if (code <= 82) return Showers;
    return stormy;
  };

  const exchangeRates = {
    USD: 302.50,
    EUR: 330.15,
    GBP: 395.80,
    AUD: 198.40,
  };

  const [alerts, setAlerts] = useState([]);
  const [alertsExpanded, setAlertsExpanded] = useState(true);
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  const handleLkrChange = (val) => {
    const clean = val.replace(/,/g, '');
    setLkrAmount(val);
    const num = parseFloat(clean);
    if (!isNaN(num)) {
      setForeignAmount((num / exchangeRates[selectedCurrency]).toFixed(2));
    } else {
      setForeignAmount('');
    }
  };

  const handleForeignChange = (val) => {
    setForeignAmount(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      const total = num * exchangeRates[selectedCurrency];
      setLkrAmount(total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    } else {
      setLkrAmount('');
    }
  };

  const handleCurrencyChange = (cur) => {
    setSelectedCurrency(cur);
    const num = parseFloat(foreignAmount);
    if (!isNaN(num)) {
      const total = num * exchangeRates[cur];
      setLkrAmount(total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    }
  };

  useEffect(() => {
    (async () => {
      let lat = 6.9271;
      let lon = 79.8612;
      let city = 'Colombo';

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
          if (!loc) {
            loc = await Location.getLastKnownPositionAsync({}).catch(() => null);
          }
          if (loc) {
            lat = loc.coords.latitude;
            lon = loc.coords.longitude;
            city = 'Your Location';
            const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }).catch(() => null);
            if (geo && geo[0]) {
              city = geo[0].city || geo[0].district || geo[0].subregion || geo[0].region || geo[0].name || 'Your Location';
            }
          }
        }
      } catch (err) {
        console.warn("Location error:", err);
      }

      fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}`)
        .then(t => t.json())
        .then(data => setweather({
          temp: Math.round(data.temperature_2m),
          weathercode: data.weathercode,
          city
        }))
        .catch(() => { });

      fetch(`${BASE_URL}/weather/district-alerts`)
        .then(t => t.json())
        .then(data => setAlerts(data.alerts || []))
        .catch(() => { });

      fetch(`${BASE_URL}/Attraction`)
        .then(t => t.json())
        .then(data => {
          if (Array.isArray(data)) {
            setAttraction(data);
          }
        })
        .catch(() => { });
    })();
  }, []);

  const populerDestination = Array.isArray(attraction)
    ? attraction.filter(item => item.num_reviews >= 5000).slice(0, 10)
    : [];

  const categories = [
    { label: 'Places to stay', Icon: BedDouble, route: 'Hotels' },
    { label: 'Food', Icon: UtensilsCrossed, route: 'Resturants' },
    { label: 'Sacred sites', Icon: Landmark, route: 'Attraction' },
    { label: 'Photo spots', Icon: Camera, route: 'PhotoSpots' },
    { label: 'Festivals', Icon: PartyPopper, route: 'Festivals' },
  ];

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.culturalTriangle} />

        <ScreenHeader
          title="Home"
          subtitle="Voyage Ceylon"
          mode="tab"
          onNotificationPress={() => setAlertsExpanded(prev => !prev)}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 110, gap: 20 }}
        >
          {/* Header Greeting & Micro-Weather Glance */}
          <View>
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text
                  style={{
                    fontSize: 21,
                    fontWeight: '800',
                    color: isDark ? '#F8FAFC' : COLORS.onSurface,
                    letterSpacing: -0.4,
                  }}
                >
                  Ayubowan, Explorer!
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '500',
                    color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant,
                    marginTop: 2,
                  }}
                >
                  Where does your journey take you today?
                </Text>
              </View>

              {/* Micro-Weather Pill */}
              <View
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 9999,
                    backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                  },
                  SHADOWS.subtle,
                ]}
              >
                {weather.weathercode !== undefined ? (
                  <Image source={getWeatherLabel(weather.weathercode)} style={{ width: 20, height: 20 }} resizeMode="contain" />
                ) : (
                  <MaterialIcons name="wb-sunny" size={18} color="#F59E0B" />
                )}
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                    {weather.temp}°C
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '600', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, maxWidth: 80 }}>
                    {weather.city}
                  </Text>
                </View>
              </View>
            </View>

            {/* Frosted Glass Search Bar */}
            <TouchableOpacity
              onPress={() => navigation.navigate("Search")}
              activeOpacity={0.88}
              style={[
                {
                  marginTop: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.9)',
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.8)',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  gap: 10,
                },
                SHADOWS.card,
              ]}
            >
              <MaterialIcons name="search" size={22} color={COLORS.primaryContainer} />
              <Text style={{ flex: 1, fontSize: 14, color: COLORS.outline }}>
                Search places, heritage, food, safari...
              </Text>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="mic" size={19} color={isDark ? '#94A3B8' : COLORS.onSurfaceVariant} />
              </View>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: COLORS.primaryContainer,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="tune" size={18} color="#ffffff" />
              </View>
            </TouchableOpacity>
          </View>

          {/* District Weather Alert Banner */}
          <WeatherAlertBanner
            alerts={alerts}
            alertsExpanded={alertsExpanded}
            setAlertsExpanded={setAlertsExpanded}
            showAllAlerts={showAllAlerts}
            setShowAllAlerts={setShowAllAlerts}
            isDark={isDark}
          />

          {/* Featured Wonderlands Carousel */}
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primaryContainer }} />
                <Text style={{ fontSize: 18, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  Featured Wonderlands
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate("Attraction")}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                className="flex-row items-center gap-0.5"
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                  See all
                </Text>
                <MaterialIcons name="arrow-forward" size={15} color={isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer} />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingBottom: 6 }}
            >
              {FEATURED.map((item, i) => {
                const isSaved = !!bookmarked[i];
                return (
                  <TouchableOpacity
                    key={i}
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate("Attraction", { search: item.searchKey })}
                    style={[
                      {
                        width: 264,
                        borderRadius: 20,
                        overflow: 'hidden',
                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                      },
                      SHADOWS.card,
                    ]}
                  >
                    <View style={{ height: 172, width: '100%', position: 'relative' }}>
                      <Image source={item.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      <View
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor: 'rgba(15, 23, 42, 0.28)',
                        }}
                      />
                      {/* Top Badge & Bookmark */}
                      <View
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 10,
                          right: 10,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <View
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 9999,
                            backgroundColor: 'rgba(255, 255, 255, 0.88)',
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.onSurface }}>
                            {item.badge}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setBookmarked(prev => ({ ...prev, [i]: !prev[i] }))}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: 'rgba(0, 0, 0, 0.35)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <MaterialIcons
                            name={isSaved ? 'bookmark' : 'bookmark-border'}
                            size={18}
                            color={isSaved ? COLORS.secondaryContainer : '#ffffff'}
                          />
                        </TouchableOpacity>
                      </View>

                      {/* Bottom Overlay Text */}
                      <View style={{ position: 'absolute', bottom: 10, left: 12, right: 12 }}>
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '700',
                            color: COLORS.tertiaryFixed,
                            textTransform: 'uppercase',
                            letterSpacing: 0.8,
                          }}
                        >
                          {item.province}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{ fontSize: 17, fontWeight: '800', color: '#ffffff', marginTop: 1 }}
                        >
                          {item.name}
                        </Text>
                      </View>
                    </View>

                    {/* Footer Rating */}
                    <View
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 11,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                      }}
                    >
                      <View className="flex-row items-center gap-1">
                        <MaterialIcons name="star" size={16} color={COLORS.secondaryContainer} />
                        <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                          {item.rating}
                        </Text>
                        <Text style={{ fontSize: 12, color: COLORS.onSurfaceVariant }}>
                          ({item.reviews})
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Bus Destination Alert Banner (slightly more prominent) */}
          <TouchableOpacity
            onPress={() => navigation.navigate("BusDestinationAlert")}
            activeOpacity={0.85}
            style={[
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 16,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              SHADOWS.subtle,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 36, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Bus size={24} color="#E8B866" strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                  Bus Stop Alert
                </Text>
                <Text style={{ fontSize: 12, color: isDark ? '#CBD5E1' : '#475569', marginTop: 2 }}>
                  Set your destination — alarm rings at 5 km & 2 km
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color="#E8B866" strokeWidth={1.75} />
          </TouchableOpacity>

          {/* Nearby ATMs Compact Row */}
          <TouchableOpacity
            onPress={() => navigation.navigate("NearbyATMs")}
            activeOpacity={0.85}
            style={[
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.84)',
                borderRadius: 16,
                paddingHorizontal: 14,
                paddingVertical: 11,
                marginBottom: 8,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.07)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              SHADOWS.subtle,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 32, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Banknote size={20} color="#E8B866" strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                  Nearby ATMs
                </Text>
                <Text style={{ fontSize: 11.5, color: isDark ? '#CBD5E1' : '#475569', marginTop: 1 }}>
                  Find cash machines & banks around your location
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#E8B866" strokeWidth={1.75} />
          </TouchableOpacity>

          {/* Messages Compact Row */}
          <TouchableOpacity
            onPress={() => navigation.navigate("ChatList")}
            activeOpacity={0.85}
            style={[
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.84)',
                borderRadius: 16,
                paddingHorizontal: 14,
                paddingVertical: 11,
                marginBottom: 8,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.07)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              SHADOWS.subtle,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 32, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <MessageSquare size={20} color="#E8B866" strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                  Messages
                </Text>
                <Text style={{ fontSize: 11.5, color: isDark ? '#CBD5E1' : '#475569', marginTop: 1 }}>
                  Chat with your guides, hotels & support
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#E8B866" strokeWidth={1.75} />
          </TouchableOpacity>

          {/* Tour Guides & Companies Compact Row */}
          <TouchableOpacity
            onPress={() => navigation.navigate("Guides")}
            activeOpacity={0.85}
            style={[
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.84)',
                borderRadius: 16,
                paddingHorizontal: 14,
                paddingVertical: 11,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.07)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              SHADOWS.subtle,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 32, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Compass size={20} color="#E8B866" strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                  Tour Guides & Companies
                </Text>
                <Text style={{ fontSize: 11.5, color: isDark ? '#CBD5E1' : '#475569', marginTop: 1 }}>
                  Browse & book a tour company or individual guide
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#E8B866" strokeWidth={1.75} />
          </TouchableOpacity>

          {/* Explore Sri Lanka Vertical List */}
          <View
            style={[
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.76)' : 'rgba(255, 255, 255, 0.86)',
                borderRadius: 22,
                padding: 14,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)',
              },
              SHADOWS.subtle,
            ]}
          >
            <View className="px-1 mb-2">
              <Text style={{ fontSize: 17, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                Explore Sri Lanka
              </Text>
            </View>

            <View>
              {categories.map((cat, index) => {
                const IconComponent = cat.Icon;
                return (
                  <TouchableOpacity
                    key={cat.label}
                    onPress={() => navigation.navigate(cat.route)}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      paddingHorizontal: 6,
                      borderBottomWidth: index < categories.length - 1 ? 1 : 0,
                      borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <View style={{ width: 32, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                        <IconComponent size={20} color="#E8B866" strokeWidth={1.75} />
                      </View>
                      <Text
                        style={{
                          fontSize: 14.5,
                          fontWeight: '600',
                          color: isDark ? '#F8FAFC' : COLORS.onSurface,
                        }}
                      >
                        {cat.label}
                      </Text>
                    </View>
                    <ChevronRight size={18} color="#E8B866" strokeWidth={1.75} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Dedicated Uber Rides Section */}
          <TouchableOpacity
            onPress={() => setShowUberSheet(true)}
            activeOpacity={0.88}
            style={[
              {
                backgroundColor: isDark ? 'rgba(17,24,39,0.92)' : '#111827',
                borderRadius: 22,
                padding: 16,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#1F2937',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              },
              SHADOWS.card,
            ]}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 15,
                backgroundColor: 'rgba(255,255,255,0.12)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="directions-car" size={26} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                  Uber Rides
                </Text>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}>
                  <Text style={{ fontSize: 9, fontWeight: '700', color: '#E2E8F0', textTransform: 'uppercase' }}>
                    Instant Pickup
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: '#CBD5E1', marginTop: 3 }}>
                Select a place or type pickup & destination to open Uber
              </Text>
            </View>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 7,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#111827' }}>Book</Text>
            </View>
          </TouchableOpacity>

          {/* Smart Currency Converter Card */}
          <View
            style={[
              {
                backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                borderRadius: 24,
                padding: 16,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.85)',
                gap: 14,
              },
              SHADOWS.card,
            ]}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: '#FEF3C7',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="currency-exchange" size={18} color={COLORS.secondary} />
                </View>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                    Smart Currency Converter
                  </Text>
                  <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                    Live mid-market rates for travelers
                  </Text>
                </View>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                  borderRadius: 9999,
                  backgroundColor: '#D1FAE5',
                }}
              >
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#059669' }} />
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#065F46' }}>Live</Text>
              </View>
            </View>

            {/* Currency Tabs */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: isDark ? 'rgba(15,23,42,0.6)' : '#F1F5F9',
                borderRadius: 12,
                padding: 4,
                gap: 4,
              }}
            >
              {['USD', 'EUR', 'GBP', 'AUD'].map((cur) => {
                const active = selectedCurrency === cur;
                return (
                  <TouchableOpacity
                    key={cur}
                    onPress={() => handleCurrencyChange(cur)}
                    style={{
                      flex: 1,
                      paddingVertical: 7,
                      borderRadius: 9,
                      alignItems: 'center',
                      backgroundColor: active ? COLORS.primaryContainer : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#ffffff' : isDark ? '#94A3B8' : COLORS.onSurfaceVariant,
                      }}
                    >
                      {cur}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Amount Inputs */}
            <View className="flex-row items-center gap-2">
              <View
                style={{
                  flex: 1,
                  backgroundColor: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.95)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  borderRadius: 16,
                  padding: 10,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.outline, textTransform: 'uppercase' }}>
                  {selectedCurrency} Amount
                </Text>
                <TextInput
                  value={foreignAmount}
                  onChangeText={handleForeignChange}
                  keyboardType="numeric"
                  style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: isDark ? '#F8FAFC' : COLORS.onSurface,
                    marginTop: 2,
                    padding: 0,
                  }}
                />
              </View>

              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="sync-alt" size={18} color={COLORS.primary} />
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.95)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  borderRadius: 16,
                  padding: 10,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.outline, textTransform: 'uppercase' }}>
                  LKR Equivalent
                </Text>
                <TextInput
                  value={lkrAmount}
                  onChangeText={handleLkrChange}
                  keyboardType="numeric"
                  style={{
                    fontSize: 18,
                    fontWeight: '700',
                    color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer,
                    marginTop: 2,
                    padding: 0,
                  }}
                />
              </View>
            </View>

            <View className="flex-row items-center justify-between px-1">
              <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                1 {selectedCurrency} ≈ {exchangeRates[selectedCurrency].toFixed(2)} LKR
              </Text>
              <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                Mid-market rate
              </Text>
            </View>
          </View>

          {/* ETA Visa & Travel Guidelines Sapphire Banner */}
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Sri Lanka Travel Guidelines',
                'Most travelers require an ETA visa prior to arrival (eta.gov.lk). Carry LKR cash for rural temples and local transport.'
              )
            }
            activeOpacity={0.9}
            style={[
              {
                borderRadius: 20,
                backgroundColor: COLORS.primaryContainer,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              SHADOWS.floating,
            ]}
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="flight-takeoff" size={22} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff' }}>
                  ETA Visa & Travel Guidelines
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.onPrimaryContainer, marginTop: 2 }}>
                  Check official entry passes, QR customs & currency rules
                </Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={22} color="#ffffff" />
          </TouchableOpacity>

          {/* Popular Destinations (Live from MongoDB) */}
          {populerDestination.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-3">
                <Text style={{ fontSize: 18, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  Popular Destinations
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate("Attraction")}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                    View all
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 10 }}>
                {populerDestination.map((item, i) => (
                  <TouchableOpacity
                    key={item._id || i}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate("AttractionDetails", { place: item })}
                    style={[
                      {
                        backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.88)',
                        padding: 12,
                        borderRadius: 18,
                        flexDirection: 'row',
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.85)',
                      },
                      SHADOWS.subtle,
                    ]}
                  >
                    <ImageWithFallback
                      source={{ uri: item.image_url }}
                      style={{ width: 64, height: 64, borderRadius: 14, marginRight: 12 }}
                      resizeMode="cover"
                    />
                    <View className="flex-1 pr-2">
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: 15, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}
                      >
                        {item.attraction_name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}
                      >
                        {item.city}, {item.province}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => openGoogleReviews(item.attraction_name, item.city, item.latitude, item.longitude)}
                      style={{
                        backgroundColor: COLORS.secondaryFixed,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 9999,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <MaterialIcons name="star" size={13} color={COLORS.secondary} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.onSecondaryFixed }}>
                        {item.rating}
                      </Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        <FloatingBottomNav activeTab="Home" />

        <BookRideSheet
          visible={showUberSheet}
          onClose={() => setShowUberSheet(false)}
          isDark={isDark}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
