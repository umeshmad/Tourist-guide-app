import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import { COLORS, SHADOWS } from '../constants/theme';

export const OFFLINE_PACK_KEY = '@voyage_offline_ceylon_pack_v1';
const OFFLINE_META_KEY = '@voyage_offline_meta_v2';
const CHUNK_SIZE = 100;

async function saveChunkedArray(prefix, arr) {
  const chunkCount = Math.ceil(arr.length / CHUNK_SIZE);
  const pairs = [];
  for (let i = 0; i < chunkCount; i++) {
    const slice = arr.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    pairs.push([`${prefix}_${i}`, JSON.stringify(slice)]);
  }
  if (pairs.length > 0) {
    await AsyncStorage.multiSet(pairs);
  }
  return chunkCount;
}

async function loadChunkedArray(prefix, chunkCount) {
  if (!chunkCount) return [];
  const keys = Array.from({ length: chunkCount }, (_, i) => `${prefix}_${i}`);
  const entries = await AsyncStorage.multiGet(keys);
  const result = [];
  for (const [, val] of entries) {
    if (val) {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) result.push(...parsed);
    }
  }
  return result;
}

// Haversine distance (works 100% offline)
function calcDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getBearingLabel(lat1, lon1, lat2, lon2) {
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(dLon);
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export async function loadOfflinePackInfo() {
  try {
    await AsyncStorage.removeItem(OFFLINE_PACK_KEY).catch(() => {});
    const raw = await AsyncStorage.getItem(OFFLINE_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loadFullOfflinePack() {
  const metaRaw = await AsyncStorage.getItem(OFFLINE_META_KEY);
  if (!metaRaw) return null;
  const meta = JSON.parse(metaRaw);
  const [attractions, hotels, restaurants] = await Promise.all([
    loadChunkedArray('@voyage_off_attr', meta.attrChunks),
    loadChunkedArray('@voyage_off_hotel', meta.hotelChunks),
    loadChunkedArray('@voyage_off_rest', meta.restChunks),
  ]);
  return { downloadedAt: meta.downloadedAt, attractions, hotels, restaurants };
}

function trimOfflineItem(item) {
  return {
    _id: item._id,
    attraction_name: item.attraction_name,
    hotel_name: item.hotel_name,
    restaurant_name: item.restaurant_name,
    city: item.city,
    nearest_cities: item.nearest_cities,
    province: item.province,
    latitude: item.latitude,
    longitude: item.longitude,
    rating: item.rating,
    star_rating: item.star_rating,
    safety_level: item.safety_level,
    tourist_tips: item.tourist_tips ? String(item.tourist_tips).slice(0, 220) : undefined,
    emergency: item.emergency,
    google_maps_url: item.google_maps_url,
    description: item.description ? String(item.description).slice(0, 220) : undefined,
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function downloadOfflinePack() {
  const [attrResult, hotelResult, restResult] = await Promise.allSettled([
    fetchJsonWithTimeout(`${BASE_URL}/Attraction`, 15000),
    fetchJsonWithTimeout(`${BASE_URL}/Hotels`, 25000),
    fetchJsonWithTimeout(`${BASE_URL}/Resturants`, 15000),
  ]);

  const attractions =
    attrResult.status === 'fulfilled' && Array.isArray(attrResult.value)
      ? attrResult.value.map(trimOfflineItem)
      : [];
  const hotels =
    hotelResult.status === 'fulfilled' && Array.isArray(hotelResult.value)
      ? hotelResult.value.map(trimOfflineItem)
      : [];
  const restaurants =
    restResult.status === 'fulfilled' && Array.isArray(restResult.value)
      ? restResult.value.map(trimOfflineItem)
      : [];

  if (attractions.length === 0 && hotels.length === 0 && restaurants.length === 0) {
    const firstErr =
      attrResult.reason?.message ||
      hotelResult.reason?.message ||
      restResult.reason?.message ||
      'Server unreachable';
    throw new Error(firstErr);
  }

  await AsyncStorage.removeItem(OFFLINE_PACK_KEY).catch(() => {});

  const [attrChunks, hotelChunks, restChunks] = await Promise.all([
    saveChunkedArray('@voyage_off_attr', attractions),
    saveChunkedArray('@voyage_off_hotel', hotels),
    saveChunkedArray('@voyage_off_rest', restaurants),
  ]);

  const meta = {
    downloadedAt: new Date().toISOString(),
    attractionsCount: attractions.length,
    hotelsCount: hotels.length,
    restaurantsCount: restaurants.length,
    attrChunks,
    hotelChunks,
    restChunks,
  };

  await AsyncStorage.setItem(OFFLINE_META_KEY, JSON.stringify(meta));
  return meta;
}

export default function OfflineMapModal({ visible, onClose, isDark, onPackUpdated }) {
  const [pack, setPack] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState('attractions'); // 'attractions' | 'hotels' | 'restaurants'
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('Locating GPS…');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoading(true);
    loadFullOfflinePack()
      .then((loaded) => {
        if (active && loaded) setPack(loaded);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    // GPS works offline via satellite without cellular data
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (active) setGpsStatus('Location permission not granted');
          return;
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (active && pos?.coords) {
          setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          setGpsStatus(`GPS Locked (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
        }
      } catch {
        if (active) setGpsStatus('GPS unavailable — showing all saved places');
      }
    })();

    return () => {
      active = false;
    };
  }, [visible]);

  const handleRefreshPack = async () => {
    setDownloading(true);
    try {
      const info = await downloadOfflinePack();
      const loaded = await loadFullOfflinePack();
      if (loaded) setPack(loaded);
      onPackUpdated?.(info);
      Alert.alert(
        'Offline Map Updated',
        `Saved ${info.attractionsCount} attractions, ${info.hotelsCount} hotels, and ${info.restaurantsCount} restaurants for offline use.`
      );
    } catch (err) {
      Alert.alert('Download Failed', err.message || 'Check your internet connection to update the offline pack.');
    } finally {
      setDownloading(false);
    }
  };

  const items = useMemo(() => {
    if (!pack) return [];
    const list = pack[tab] || [];
    const q = query.trim().toLowerCase();

    const mapped = list
      .filter((item) => {
        if (!q) return true;
        const name = (item.attraction_name || item.hotel_name || item.restaurant_name || '').toLowerCase();
        const city = (item.city || item.nearest_cities || '').toLowerCase();
        const province = (item.province || '').toLowerCase();
        return name.includes(q) || city.includes(q) || province.includes(q);
      })
      .map((item) => {
        const lat = parseFloat(item.latitude);
        const lon = parseFloat(item.longitude);
        const validCoords = Number.isFinite(lat) && Number.isFinite(lon);
        const distanceKm =
          coords && validCoords ? calcDistanceKm(coords.latitude, coords.longitude, lat, lon) : null;
        const bearing =
          coords && validCoords ? getBearingLabel(coords.latitude, coords.longitude, lat, lon) : null;
        return { ...item, _distanceKm: distanceKm, _bearing: bearing };
      });

    if (coords) {
      mapped.sort((a, b) => {
        if (a._distanceKm == null) return 1;
        if (b._distanceKm == null) return -1;
        return a._distanceKm - b._distanceKm;
      });
    }
    return mapped.slice(0, 60);
  }, [pack, tab, query, coords]);

  const bg = isDark ? '#0F172A' : '#FAF8FF';
  const cardBg = isDark ? 'rgba(30,41,59,0.92)' : '#FFFFFF';
  const border = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(196,197,213,0.45)';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: bg, paddingTop: 48 }}>
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 18,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: border,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
              Offline Ceylon Map & Guide
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <MaterialIcons name="gps-fixed" size={13} color="#10B981" />
              <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                {gpsStatus}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={handleRefreshPack}
            disabled={downloading}
            style={{
              marginRight: 8,
              backgroundColor: isDark ? 'rgba(30,64,175,0.3)' : COLORS.primaryFixed,
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 999,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {downloading ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <MaterialIcons name="sync" size={15} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
            )}
            <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
              Sync
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : COLORS.surfaceContainerHigh,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="close" size={19} color={isDark ? '#F8FAFC' : COLORS.onSurface} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : !pack ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 }}>
            <MaterialIcons name="cloud-download" size={52} color={COLORS.primary} />
            <Text style={{ fontSize: 17, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginTop: 14, textAlign: 'center' }}>
              No Offline Pack Downloaded Yet
            </Text>
            <Text style={{ fontSize: 13, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 6, textAlign: 'center', lineHeight: 19 }}>
              Download Sri Lanka attractions, hotels, restaurants, coordinates, and safety tips so you can navigate even without mobile signal.
            </Text>
            <TouchableOpacity
              onPress={handleRefreshPack}
              disabled={downloading}
              style={{
                marginTop: 20,
                backgroundColor: COLORS.primary,
                borderRadius: 999,
                paddingHorizontal: 24,
                paddingVertical: 13,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {downloading ? <ActivityIndicator size="small" color="#fff" /> : <MaterialIcons name="download" size={18} color="#fff" />}
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>
                {downloading ? 'Downloading…' : 'Download Offline Pack'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
            {/* Search offline */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: cardBg,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: border,
                paddingHorizontal: 12,
                paddingVertical: 9,
                marginBottom: 10,
              }}
            >
              <MaterialIcons name="search" size={18} color={COLORS.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search offline places, cities, provinces…"
                placeholderTextColor={COLORS.outline}
                style={{ flex: 1, fontSize: 13, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <MaterialIcons name="close" size={16} color={COLORS.outline} />
                </TouchableOpacity>
              )}
            </View>

            {/* Tabs */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {[
                { key: 'attractions', label: 'Attractions', count: pack.attractions?.length || 0 },
                { key: 'hotels', label: 'Hotels', count: pack.hotels?.length || 0 },
                { key: 'restaurants', label: 'Dining', count: pack.restaurants?.length || 0 },
              ].map((t) => {
                const active = tab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => {
                      setTab(t.key);
                      setSelectedItem(null);
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 999,
                      alignItems: 'center',
                      backgroundColor: active ? COLORS.primary : cardBg,
                      borderWidth: 1,
                      borderColor: active ? COLORS.primary : border,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: active ? '#fff' : isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                      {t.label} ({t.count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Selected place offline detail card */}
            {selectedItem && (
              <View
                style={[
                  {
                    backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                    borderRadius: 18,
                    padding: 14,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(184,196,255,0.25)' : 'rgba(0,40,142,0.18)',
                  },
                  SHADOWS.subtle,
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                      {selectedItem.attraction_name || selectedItem.hotel_name || selectedItem.restaurant_name}
                    </Text>
                    <Text style={{ fontSize: 11, color: isDark ? COLORS.primaryFixedDim : COLORS.primary, marginTop: 2 }}>
                      {selectedItem.city || selectedItem.nearest_cities} · GPS: {selectedItem.latitude}, {selectedItem.longitude}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedItem(null)}>
                    <MaterialIcons name="close" size={18} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
                  </TouchableOpacity>
                </View>
                {selectedItem.description ? (
                  <Text style={{ fontSize: 12, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant, marginTop: 6, lineHeight: 17 }} numberOfLines={3}>
                    {selectedItem.description}
                  </Text>
                ) : null}
                {selectedItem.tourist_tips ? (
                  <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 5 }}>
                    Tip: {selectedItem.tourist_tips}
                  </Text>
                ) : null}
                {selectedItem.emergency ? (
                  <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.error, marginTop: 4 }}>
                    Emergency: {selectedItem.emergency}
                  </Text>
                ) : null}
                <TouchableOpacity
                  onPress={() => {
                    const url =
                      selectedItem.google_maps_url ||
                      `https://www.google.com/maps/search/?api=1&query=${selectedItem.latitude},${selectedItem.longitude}`;
                    Linking.openURL(url).catch(() => {});
                  }}
                  style={{
                    marginTop: 10,
                    backgroundColor: COLORS.primary,
                    borderRadius: 999,
                    paddingVertical: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <MaterialIcons name="directions" size={16} color="#fff" />
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Open Coordinates in Maps</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Offline sorted list */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32, gap: 8 }}>
              {items.map((item, idx) => {
                const name = item.attraction_name || item.hotel_name || item.restaurant_name;
                return (
                  <TouchableOpacity
                    key={String(item._id || idx)}
                    onPress={() => setSelectedItem(item)}
                    activeOpacity={0.85}
                    style={{
                      backgroundColor: cardBg,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: border,
                      padding: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons
                        name={tab === 'hotels' ? 'hotel' : tab === 'restaurants' ? 'restaurant' : 'place'}
                        size={20}
                        color={isDark ? COLORS.primaryFixedDim : COLORS.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }} numberOfLines={1}>
                        {item.city || item.nearest_cities || 'Sri Lanka'}
                        {item.safety_level ? ` · ${item.safety_level}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      {item._distanceKm != null ? (
                        <>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                            {item._distanceKm.toFixed(1)} km
                          </Text>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.outline }}>
                            {item._bearing}
                          </Text>
                        </>
                      ) : (
                        <MaterialIcons name="chevron-right" size={18} color={COLORS.outline} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}
