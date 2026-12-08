import "../global.css";
import React, { useEffect, useState, useCallback } from 'react';
import {
  Text,
  View,
  TextInput,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import BASE_URL from '../../../BackEnd/config.js';

const RADIUS_OPTIONS = [
  { label: '2 km', meters: 2000 },
  { label: '5 km', meters: 5000 },
  { label: '10 km', meters: 10000 },
];

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

const LOCAL_BANK_LOGOS = [
  { keywords: ['boc', 'bank of ceylon'], source: require('../assets/banks/boc.png') },
  { keywords: ["people's bank", 'peoples bank', 'people bank'], source: require('../assets/banks/peoples.png') },
  { keywords: ['commercial bank', 'combank'], source: require('../assets/banks/commercial.png') },
  { keywords: ['ndb', 'national development'], source: require('../assets/banks/ndb.png') },
  { keywords: ['pan asia', 'pabc'], source: require('../assets/banks/panasia.png') },
  { keywords: ['hatton national', 'hnb'], source: require('../assets/banks/hnb.png') },
];

const BANK_DOMAINS = [
  { keywords: ['sampath'], domain: 'sampath.lk' },
  { keywords: ['seylan'], domain: 'seylan.lk' },
  { keywords: ['national savings', 'nsb'], domain: 'nsb.lk' },
  { keywords: ['dfcc'], domain: 'dfcc.lk' },
  { keywords: ['nations trust', 'ntb'], domain: 'nationstrust.com' },
  { keywords: ['union bank'], domain: 'unionb.com' },
  { keywords: ['cargills'], domain: 'cargillsbank.com' },
  { keywords: ['amana'], domain: 'amanabank.lk' },
  { keywords: ['hsbc'], domain: 'hsbc.lk' },
  { keywords: ['standard chartered', 'scb'], domain: 'sc.com' },
  { keywords: ['sanasa', 'sdb'], domain: 'sdb.lk' },
  { keywords: ['hdfc'], domain: 'hdfc.lk' },
];

function getBankLogoSource(bankName) {
  const lower = (bankName || '').toLowerCase();
  const localMatch = LOCAL_BANK_LOGOS.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  if (localMatch) return localMatch.source;

  const domainMatch = BANK_DOMAINS.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  if (!domainMatch) return null;
  return { uri: `https://www.google.com/s2/favicons?domain=${domainMatch.domain}&sz=128` };
}

function BankLogo({ name, isDark }) {
  const [failed, setFailed] = useState(false);
  const logoSource = getBankLogoSource(name);

  if (!logoSource || failed) {
    return (
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : 'rgba(16,185,129,0.12)',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}
      >
        <MaterialIcons name="local-atm" size={26} color="#10B981" />
      </View>
    );
  }

  const lowerName = (name || '').toLowerCase();
  const isPeoplesBank =
    lowerName.includes("people's bank") ||
    lowerName.includes('peoples bank') ||
    lowerName.includes('people bank');
  const isBocOrCommercial =
    lowerName.includes('boc') ||
    lowerName.includes('bank of ceylon') ||
    lowerName.includes('commercial bank') ||
    lowerName.includes('combank');

  return (
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        overflow: 'hidden',
        padding: 3,
        paddingLeft: isPeoplesBank ? 8 : 3,
      }}
    >
      <Image
        source={logoSource}
        style={{
          width: '100%',
          height: '100%',
          transform: [{ scale: isBocOrCommercial ? 1.35 : 1 }],
        }}
        resizeMode="contain"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

export default function NearbyATMs() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const [locationLabel, setLocationLabel] = useState('Detecting live location...');
  const [coords, setCoords] = useState(null);
  const [isLiveMode, setIsLiveMode] = useState(true);
  const [atms, setAtms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchATMsAround = useCallback(async (lat, lon, radius) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch(
        `${BASE_URL}/api/atms/nearby?lat=${lat}&lon=${lon}&radius=${radius}`
      );
      const nearbyText = await response.text();
      let nearbyData;
      try {
        nearbyData = JSON.parse(nearbyText);
      } catch {
        throw new Error('ATM endpoint not found. Please restart your backend server.');
      }

      if (!response.ok || !nearbyData.success) {
        throw new Error(nearbyData.error || `Server returned ${response.status}`);
      }

      const list = Array.isArray(nearbyData.atms) ? nearbyData.atms : [];
      const withDistance = list
        .filter((item) => item.lat != null && item.lon != null)
        .map((item) => ({
          ...item,
          openingHours:
            item.openNow === true
              ? 'Open now'
              : item.openNow === false
              ? 'Closed'
              : null,
          distanceKm: getDistanceKm(lat, lon, item.lat, item.lon),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      setAtms(withDistance);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load nearby ATMs. Please check your connection and try again.');
      setAtms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLiveLocation = useCallback(async (radius = radiusMeters) => {
    setLoading(true);
    setErrorMsg(null);
    setIsLiveMode(true);
    setLocationLabel('Detecting live location...');

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission denied. You can still search for ATMs by typing a place name above.');
        setLocationLabel('Permission denied');
        setLoading(false);
        return;
      }

      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }).catch(() => null);

      if (!loc) {
        loc = await Location.getLastKnownPositionAsync({}).catch(() => null);
      }

      if (!loc) {
        setErrorMsg('Unable to detect your live GPS location. Try searching a place manually.');
        setLocationLabel('Location unavailable');
        setLoading(false);
        return;
      }

      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lon: longitude });

      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (places && places.length > 0) {
          const p = places[0];
          const label = [p.city || p.subregion || p.district, p.region]
            .filter(Boolean)
            .join(', ');
          setLocationLabel(label || 'Current Live Location');
        } else {
          setLocationLabel('Current Live Location');
        }
      } catch {
        setLocationLabel('Current Live Location');
      }

      await fetchATMsAround(latitude, longitude, radius);
    } catch {
      setErrorMsg('Failed to get live location.');
      setLoading(false);
    }
  }, [fetchATMsAround, radiusMeters]);

  useEffect(() => {
    loadLiveLocation(radiusMeters);
  }, []);

  const handleManualSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      Alert.alert('Enter a Place', 'Please type a city, town, or area name to search for ATMs.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setIsLiveMode(false);
    setLocationLabel(`Searching "${trimmed}"...`);

    try {
      const res = await fetch(
        `${BASE_URL}/api/atms/search?query=${encodeURIComponent(trimmed)}&radius=${radiusMeters}`
      );
      const searchText = await res.text();
      let searchData;
      try {
        searchData = JSON.parse(searchText);
      } catch {
        setErrorMsg('ATM endpoint not found. Please restart your backend server.');
        setLocationLabel('Server restart needed');
        setAtms([]);
        setLoading(false);
        return;
      }

      if (!res.ok || !searchData.success) {
        setErrorMsg(searchData.error || `No location found for "${trimmed}". Try a nearby city or town name.`);
        setLocationLabel('Place not found');
        setAtms([]);
        setLoading(false);
        return;
      }

      const lat = searchData.lat;
      const lon = searchData.lon;
      setCoords({ lat, lon });
      setLocationLabel(searchData.locationLabel || trimmed);

      const list = Array.isArray(searchData.atms) ? searchData.atms : [];
      const withDistance = list
        .filter((item) => item.lat != null && item.lon != null)
        .map((item) => ({
          ...item,
          openingHours:
            item.openNow === true
              ? 'Open now'
              : item.openNow === false
              ? 'Closed'
              : null,
          distanceKm: getDistanceKm(lat, lon, item.lat, item.lon),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);

      setAtms(withDistance);
    } catch {
      setErrorMsg('Could not search that place. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleRadiusChange = (newRadius) => {
    setRadiusMeters(newRadius);
    if (coords) {
      fetchATMsAround(coords.lat, coords.lon, newRadius);
    }
  };

  const openDirections = (lat, lon, label) => {
    const encodedLabel = encodeURIComponent(label);
    const url = Platform.select({
      ios: `maps:0,0?q=${encodedLabel}@${lat},${lon}`,
      android: `geo:${lat},${lon}?q=${lat},${lon}(${encodedLabel})`,
      default: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
    });
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`);
    });
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.culturalTriangle} />

        <ScreenHeader
          title="Nearby ATMs"
          subtitle="Live & Area Search"
          mode="stack"
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 16 }}
        >
          {/* Search & Live Location Card */}
          <View
            style={[
              {
                backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                borderRadius: 22,
                padding: 16,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.95)',
              },
              SHADOWS.subtle,
            ]}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#CBD5E1' : '#475569', marginBottom: 8 }}>
              Search ATMs in a specific area
            </Text>

            <View className="flex-row items-center gap-2">
              <View
                className="flex-1 flex-row items-center rounded-xl px-3 py-2.5"
                style={{
                  backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                }}
              >
                <MaterialIcons name="search" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleManualSearch}
                  returnKeyType="search"
                  placeholder="Type a place (e.g. Kandy, Galle)"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  style={{
                    flex: 1,
                    marginLeft: 8,
                    fontSize: 14,
                    color: isDark ? '#F8FAFC' : '#0F172A',
                  }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <MaterialIcons name="close" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={handleManualSearch}
                activeOpacity={0.85}
                style={{
                  backgroundColor: COLORS.primaryContainer,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Search</Text>
              </TouchableOpacity>
            </View>

            {/* Live Location Button + Active Location Badge */}
            <View className="flex-row items-center justify-between mt-3 pt-3" style={{ borderTopWidth: 1, borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
              <View className="flex-row items-center flex-1 mr-2">
                <MaterialIcons
                  name={isLiveMode ? 'my-location' : 'place'}
                  size={16}
                  color={isLiveMode ? '#10B981' : COLORS.primaryContainer}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    marginLeft: 6,
                    fontSize: 12,
                    fontWeight: '600',
                    color: isDark ? '#E2E8F0' : '#334155',
                    flex: 1,
                  }}
                >
                  {locationLabel}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  loadLiveLocation(radiusMeters);
                }}
                activeOpacity={0.8}
                className="flex-row items-center px-3 py-1.5 rounded-full"
                style={{
                  backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : 'rgba(16,185,129,0.12)',
                }}
              >
                <MaterialIcons name="gps-fixed" size={14} color="#10B981" />
                <Text style={{ marginLeft: 4, fontSize: 12, fontWeight: '700', color: '#10B981' }}>
                  Use Live
                </Text>
              </TouchableOpacity>
            </View>

            {/* Radius Selector */}
            <View className="flex-row items-center gap-2 mt-3">
              <Text style={{ fontSize: 12, fontWeight: '600', color: isDark ? '#94A3B8' : '#64748B' }}>
                Radius:
              </Text>
              {RADIUS_OPTIONS.map((opt) => {
                const active = radiusMeters === opt.meters;
                return (
                  <TouchableOpacity
                    key={opt.meters}
                    onPress={() => handleRadiusChange(opt.meters)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active
                        ? COLORS.primaryContainer
                        : isDark
                        ? 'rgba(15,23,42,0.75)'
                        : '#E2E8F0',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#334155',
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Results Section */}
          {loading ? (
            <View className="items-center justify-center py-14">
              <ActivityIndicator size="large" color={COLORS.primaryContainer} />
              <Text style={{ marginTop: 12, fontSize: 13, color: isDark ? '#94A3B8' : '#64748B' }}>
                Finding nearby ATMs...
              </Text>
            </View>
          ) : errorMsg ? (
            <View
              style={[
                {
                  backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                  borderRadius: 20,
                  padding: 20,
                  alignItems: 'center',
                },
                SHADOWS.subtle,
              ]}
            >
              <MaterialIcons name="error-outline" size={36} color="#EF4444" />
              <Text style={{ marginTop: 10, textAlign: 'center', fontSize: 14, color: isDark ? '#E2E8F0' : '#334155' }}>
                {errorMsg}
              </Text>
            </View>
          ) : atms.length === 0 ? (
            <View
              style={[
                {
                  backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                  borderRadius: 20,
                  padding: 24,
                  alignItems: 'center',
                },
                SHADOWS.subtle,
              ]}
            >
              <MaterialIcons name="local-atm" size={40} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text style={{ marginTop: 10, fontSize: 15, fontWeight: '700', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                No ATMs found nearby
              </Text>
              <Text style={{ marginTop: 4, textAlign: 'center', fontSize: 13, color: isDark ? '#94A3B8' : '#64748B' }}>
                Try increasing the search radius or searching a different area.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#CBD5E1' : '#475569', paddingHorizontal: 4 }}>
                {atms.length} {atms.length === 1 ? 'ATM' : 'ATMs'} found nearby
              </Text>

              {atms.map((atm) => (
                <View
                  key={atm.id}
                  style={[
                    {
                      backgroundColor: isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.92)',
                      borderRadius: 18,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)',
                    },
                    SHADOWS.subtle,
                  ]}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-row items-start flex-1 mr-3">
                      <BankLogo name={atm.atmTitle} isDark={isDark} />

                      <View className="flex-1">
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: '700',
                            color: isDark ? '#F8FAFC' : '#0F172A',
                          }}
                        >
                          {atm.atmTitle}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            color: isDark ? '#94A3B8' : '#64748B',
                            marginTop: 3,
                          }}
                        >
                          {atm.address}
                        </Text>
                        {atm.openingHours && (
                          <Text
                            style={{
                              fontSize: 11,
                              color: '#10B981',
                              fontWeight: '600',
                              marginTop: 4,
                            }}
                          >
                            Hours: {atm.openingHours}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View className="items-end">
                      <View
                        style={{
                          backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.1)',
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#3B82F6' }}>
                          {formatDistance(atm.distanceKm)}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => openDirections(atm.lat, atm.lon, atm.atmTitle)}
                        activeOpacity={0.8}
                        className="flex-row items-center mt-2.5 px-2.5 py-1.5 rounded-lg"
                        style={{ backgroundColor: COLORS.primaryContainer }}
                      >
                        <MaterialIcons name="directions" size={14} color="#FFFFFF" />
                        <Text style={{ marginLeft: 4, fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>
                          Go
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
