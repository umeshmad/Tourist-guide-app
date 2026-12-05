import React, { useState, useEffect, useCallback } from 'react';
import { Text, Image, View, ScrollView, FlatList, TextInput, TouchableOpacity, Alert, ActivityIndicator, Modal, Linking } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { SAVED_PLACES_KEY } from './SavedPlaces';
import Foggy from '../assets/Foggy.png';
import Clear from '../assets/Clear.png';
import stormy from '../assets/stormy.png';
import PartlyCloudy from '../assets/PartlyCloudy.png';
import Showers from '../assets/Showers.png';
import Snow from '../assets/Snow.png';
import rainy from '../assets/rainy.png';
import logo from '../assets/search.png';
import setting from '../assets/settings 1.png';
import star from '../assets/star.png';
import wifi from '../assets/wifi.png';
import fork from '../assets/fork-and-knife.png';
import pool from '../assets/swimming-pool.png';
import parking from '../assets/parking.png';
import location from '../assets/location-pin.png';
import drop from '../assets/drop.png';
import dropw from '../assets/drop-w.png';
import beach from '../assets/beach.png';
import air from '../assets/airconditioning.png';
import kitchen from '../assets/kitchen.png';
import family from '../assets/family.png';
import garden from '../assets/park.png';
import cultural from '../assets/cultural.png';
import sparkle from '../assets/sparkle.png';
import BASE_URL from '../../../BackEnd/config.js';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUserEmail } from '../utils/prefUtils';
import '../global.css';
import { openGoogleReviews } from '../utils/reviewUtils';
import { getBookingUrl } from '../utils/bookingUtils';
import { MaterialIcons } from '@expo/vector-icons';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const proxyImage = (rawUrl) => {
    if (!rawUrl) return null;
    let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
    if (!url || url === 'undefined' || url === 'null') return null;
    if (url.startsWith('//')) url = 'https:' + url;
    return url;
};

const parseAttractionPlaces = (str) => {
    if (!str) return [];
    return str.split(';').map((part) => part.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
};

const HOTEL_ATTRACTION_RADIUS_KM = 10;

const isHotelRecord = (value) => (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.hotel_name === 'string'
);

const readHotelList = async (response) => {
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data?.error || `Hotel request failed with status ${response.status}`);
    }
    if (!Array.isArray(data) || data.some((hotel) => !isHotelRecord(hotel))) {
        throw new Error('The server returned an invalid hotel list.');
    }
    return data;
};

const getDistanceFromHotelKm = (hotelLatitude, hotelLongitude, attraction) => {
    const attractionLatitude = Number.parseFloat(attraction.latitude);
    const attractionLongitude = Number.parseFloat(attraction.longitude);
    if (!Number.isFinite(attractionLatitude) || !Number.isFinite(attractionLongitude)) return null;

    const toRadians = (degrees) => degrees * Math.PI / 180;
    const latitudeDelta = toRadians(attractionLatitude - hotelLatitude);
    const longitudeDelta = toRadians(attractionLongitude - hotelLongitude);
    const a = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(toRadians(hotelLatitude)) * Math.cos(toRadians(attractionLatitude))
        * Math.sin(longitudeDelta / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const keepAttractionsNearHotel = (attractions, hotelLatitude, hotelLongitude) => (
    Array.isArray(attractions)
        ? attractions
            .map((attraction) => {
                const distanceKm = getDistanceFromHotelKm(hotelLatitude, hotelLongitude, attraction);
                return distanceKm === null ? null : { ...attraction, distanceKm };
            })
            .filter((attraction) => attraction && attraction.distanceKm <= HOTEL_ATTRACTION_RADIUS_KM)
            .sort((a, b) => a.distanceKm - b.distanceKm)
            .map((attraction) => ({ ...attraction, distanceKm: Number(attraction.distanceKm.toFixed(1)) }))
        : []
);

const parseHotelPrice = (price) => {
    const parsedPrice = Number.parseFloat(String(price ?? '').replace(/[^\d.]/g, ''));
    return Number.isFinite(parsedPrice) ? parsedPrice : null;
};

const formatHotelPrice = (hotel) => {
    if (hotel?.price_per_night_usd != null && hotel.price_per_night_usd !== '') {
        const str = String(hotel.price_per_night_usd);
        return str.includes('$') ? str : `$${str}`;
    }
    return hotel?.search_price_text || 'Check rates';
};

const getWeatherImage = (code) => {
    if (code === 0) return Clear;
    if (code <= 3) return PartlyCloudy;
    if (code <= 48) return Foggy;
    if (code <= 67) return rainy;
    if (code <= 77) return Snow;
    if (code <= 82) return Showers;
    return stormy;
};

const getWeatherDescription = (code) => {
    if (code === 0) return 'Clear Sky';
    if (code <= 3) return 'Partly Cloudy';
    if (code <= 48) return 'Foggy';
    if (code <= 67) return 'Rainy';
    if (code <= 77) return 'Snowfall';
    if (code <= 82) return 'Showers';
    return 'Stormy';
};

const fetaturesIcon = {
    "Free WiFi": wifi,
    "Swimming Pool": pool,
    "Free Parking": parking,
    "Restaurant On-site": fork,
    "Air Conditioning": air,
    "Beach Access": beach,
    "Full Kitchen": kitchen,
    "Family Friendly": family,
    "Garden": garden,
    "Heritage Property": cultural,
};

const Hotel_SLots = [
    { key: 'All Day', label: 'All-Day' },
    { key: 'Breakfast', label: 'breakfast' },
    { key: 'Lunch', label: 'lunch' },
    { key: 'Dinner', label: 'Dinner' }
]

export default function Hotel() {
    const [selected, setSelected] = useState(1);
    const Route = useRoute();
    const [expand, setExpand] = useState(null);
    const [hotels, setHotels] = useState([]);
    const [search, setsearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [nearbymap, setNearByMap] = useState({});
    const [nearbyLoading, setNearbyLoading] = useState({});
    const [weatherMap, setWeatherMap] = useState({});
    const [savedIds, setSavedIds] = useState(new Set());
    const [originalHotels, setOriginalHotels] = useState([]);
    const navigation = useNavigation();
    const singleHotel = Route.params?.hotel;
    const [slotModelFor, setSlotModelFor] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState({});
    const [rideHotel, setRideHotel] = useState(null);
    const getSlot = (index) => selectedSlot[index] || 'All Day'

    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const suggestedHotels = new Set(
        (Array.isArray(hotels) ? hotels : [])
            .filter(hotel => hotel.preferenceMatch || (hotel.preferenceScore != null && hotel.preferenceScore > 0))
            .slice(0, 10)
    );

    useEffect(() => {
        (async () => {
            try {
                const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
                const list = data ? JSON.parse(data) : [];
                setSavedIds(new Set(list.map(p => String(p._id || p.hotel_name || p.attraction_name))));
            } catch (e) { }
        })();
    }, []);

    const toggleSave = useCallback(async (hotel) => {
        try {
            const id = String(hotel._id || hotel.hotel_name);
            const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
            const list = data ? JSON.parse(data) : [];
            const exists = list.some(p => String(p._id || p.hotel_name || p.attraction_name) === id);
            let updated;
            if (exists) {
                updated = list.filter(p => String(p._id || p.hotel_name || p.attraction_name) !== id);
            } else {
                updated = [
                    ...list,
                    {
                        ...hotel,
                        _id: hotel._id || id,
                        attraction_name: hotel.hotel_name,
                        category: hotel.room_type || 'Hotels',
                        rating: hotel.star_rating || hotel.rating_value || '4.5',
                        savedAt: new Date().toISOString(),
                    },
                ];
            }
            await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(updated));
            setSavedIds(new Set(updated.map(p => String(p._id || p.hotel_name || p.attraction_name))));
        } catch (err) {
            Alert.alert('Error', 'Could not update saved places');
        }
    }, []);

    const handleOpenMap = useCallback((hotel) => {
        const lat = parseFloat(hotel.latitude);
        const lon = parseFloat(hotel.longitude);
        const url = hotel.google_maps_url
            || (Number.isFinite(lat) && Number.isFinite(lon)
                ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hotel.hotel_name}, ${hotel.city || 'Sri Lanka'}`)}`);
        Linking.openURL(url).catch(() => Alert.alert('Unable to open map', 'Please try again.'));
    }, []);

    const handleBookHotel = useCallback((hotel) => {
        const url = getBookingUrl(hotel);
        Linking.openURL(url).catch(() => Alert.alert('Unable to open Booking.com', 'Please try again.'));
    }, []);

    const fetchWeather = useCallback(async (lat, lon, index) => {
        if (!lat || !lon || weatherMap[index]) return;
        try {
            const res = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}`);
            const data = await res.json();
            if (data && data.temperature_2m !== undefined) {
                setWeatherMap(prev => ({ ...prev, [index]: data }));
            }
        } catch (err) {
            console.error('Failed to fetch hotel weather:', err);
        }
    }, [weatherMap]);

    useEffect(() => {
        const hotelParam = Route.params?.hotel || Route.params?.hotels;
        if (hotelParam) {
            const hotelsArray = Array.isArray(hotelParam) ? hotelParam : [hotelParam];
            if (hotelsArray.some((hotel) => !isHotelRecord(hotel))) {
                console.error('Navigation provided invalid hotel data.');
                setHotels([]);
                setOriginalHotels([]);
            } else {
                setHotels(hotelsArray);
                setOriginalHotels(hotelsArray);
            }
        } else {
            const fetchAllHotels = async () => {
                try {
                    setLoading(true);
                    const email = await getUserEmail();
                    const emailParam = email ? `?email=${encodeURIComponent(email)}` : '';
                    const res = await fetch(`${BASE_URL}/Hotels${emailParam}`);
                    const data = await readHotelList(res);
                    setHotels(data);
                    setOriginalHotels(data);
                } catch (err) {
                    console.error(err);
                    setHotels([]);
                    setOriginalHotels([]);
                } finally {
                    setLoading(false);
                }
            };
            fetchAllHotels();
        }
    }, [Route.params]);

    const fetchSearchResults = async (query) => {
        if (singleHotel) return;
        try {
            if (!query) { setHotels([]); return; }
            setLoading(true);
            const email = await getUserEmail();
            const emailParam = email ? `&email=${encodeURIComponent(email)}` : '';
            const res = await fetch(`${BASE_URL}/Hotels?q=${encodeURIComponent(query)}${emailParam}`);
            const data = await readHotelList(res);
            setHotels(data);
            setOriginalHotels(data);
        } catch (err) {
            console.error(err);
            setHotels([]);
            setOriginalHotels([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchNearbyAtrractionPlaces = async (hotel, index) => {
        if (nearbymap[index]) return;
        const names = parseAttractionPlaces(hotel.nearby_attractions);
        const hotelLatitude = Number.parseFloat(hotel.latitude);
        const hotelLongitude = Number.parseFloat(hotel.longitude);
        const hasHotelCoordinates = Number.isFinite(hotelLatitude) && Number.isFinite(hotelLongitude);
        if (!hasHotelCoordinates) {
            setNearByMap((prev) => ({ ...prev, [index]: [] }));
            return;
        }
        try {
            setNearbyLoading((prev) => ({ ...prev, [index]: true }));
            let url;
            if (names.length > 0) {
                const query = names.join(",");
                url = `${BASE_URL}/Attraction/Names?names=${encodeURIComponent(query)}&hotelLat=${hotelLatitude}&hotelLon=${hotelLongitude}&radius=10`;
            } else {
                url = `${BASE_URL}/Attractions/nearby?latitude=${hotelLatitude}&longitude=${hotelLongitude}&radius=10&strict=true`;
            }
            let res = await fetch(url);
            let data = keepAttractionsNearHotel(
                JSON.parse(await res.text()),
                hotelLatitude,
                hotelLongitude
            );
            if (data.length === 0) {
                res = await fetch(`${BASE_URL}/Attractions/nearby?latitude=${hotelLatitude}&longitude=${hotelLongitude}&radius=10&strict=true`);
                data = keepAttractionsNearHotel(
                    JSON.parse(await res.text()),
                    hotelLatitude,
                    hotelLongitude
                );
            }
            setNearByMap((prev) => ({ ...prev, [index]: data }));
        } catch (err) {
            console.error('Failed to fetch nearby attractions:', err);
        } finally {
            setNearbyLoading((prev) => ({ ...prev, [index]: false }));
        }
    };

    const handleExpand = (hotel, index) => {
        const isOpening = expand !== index;
        setExpand(isOpening ? index : null);
        if (isOpening) {
            fetchNearbyAtrractionPlaces(hotel, index);
            fetchWeather(hotel.latitude, hotel.longitude, index);
        }
    };

    const addHotel = async (hotel) => {
        try {
            const dayID = Route.params?.dayID || 1;
            const storageKey = `task_day_${dayID}`;
            const saved = await AsyncStorage.getItem(storageKey);
            const tasks = saved ? JSON.parse(saved) : [];
            const exists = tasks.some(t => t.hotel_name === hotel.hotel_name);
            if (!exists) {
                tasks.push(hotel);
                await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
            }
            navigation.replace('Tour Planing');
        } catch (err) {
            console.error(err);
        }
    };

    const addHotelAndAttractions = async (hotel, index) => {
        try {
            const dayID = Route.params?.dayID || 1;
            const storageKey = `task_day_${dayID}`;
            const saved = await AsyncStorage.getItem(storageKey);
            let tasks = saved ? JSON.parse(saved) : [];

            const hotelExists = tasks.some(t => t.hotel_name === hotel.hotel_name);
            if (!hotelExists) {
                tasks.push({ ...hotel, slot: getSlot(index) });
            }
            const attractions = nearbymap[index] || [];
            attractions.forEach(attr => {
                const attrExists = tasks.some(t => t.attraction_name === attr.attraction_name);
                if (!attrExists) {
                    tasks.push(attr);
                }
            });

            await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
            navigation.replace('Tour Planing');
        } catch (err) {
            console.error('Failed to save hotel and attractions:', err);
        }
    };

    const openSlotPicker = (hotel, index) => setSlotModelFor({ hotel, index });

    const confermSlot = (slotKey) => {
        const { hotel, index } = slotModelFor;
        setSelectedSlot(prev => ({ ...prev, [index]: slotKey }))
        setSlotModelFor(null);
        addHotel({ ...hotel, slot: slotKey });
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'right', 'left']}>
                <ScenicBackground source={STITCH_IMAGES.boutiquePool} />
                <ScreenHeader title="Hotels & Stays" subtitle="Voyage Ceylon" mode="stack" />

                {/* Search Bar */}
                <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 }}>
                    <View
                        style={[
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                borderRadius: 9999,
                                backgroundColor: isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.92)',
                                borderWidth: 1,
                                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
                                paddingHorizontal: 16,
                                paddingVertical: 11,
                                gap: 10,
                            },
                            SHADOWS.card,
                        ]}
                    >
                        <MaterialIcons name="travel-explore" size={21} color={COLORS.primary} />
                        <TextInput
                            placeholder="Search villas, tea estates, coastal stays..."
                            placeholderTextColor={COLORS.outline}
                            style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                            value={search}
                            onChangeText={(text) => { setsearch(text); fetchSearchResults(text); }}
                        />
                        {search ? (
                            <TouchableOpacity onPress={() => { setsearch(''); fetchSearchResults(''); }}>
                                <MaterialIcons name="close" size={18} color={COLORS.outline} />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>

                {hotels.length === 0 && search.length > 0 && !loading && (
                    <Text className="text-gray-500 px-5 mt-1 text-sm">No hotels found in this area.</Text>
                )}
                {loading && (
                    <ActivityIndicator size="large" color={COLORS.primaryContainer} className="mt-4" />
                )}

                {/* Filter Pills */}
                <View style={{ flexShrink: 0 }}>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ flexGrow: 0, flexShrink: 0 }}
                        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 6, gap: 8, alignItems: 'center' }}
                    >
                    <TouchableOpacity
                        onPress={() => { setSelected(1); setHotels([...originalHotels]); }}
                        style={[
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 6,
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderRadius: 9999,
                                backgroundColor: selected === 1 ? COLORS.primary : isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                            },
                            SHADOWS.subtle,
                        ]}
                    >
                        <MaterialIcons name="tune" size={15} color={selected === 1 ? '#ffffff' : COLORS.primary} />
                        <Text style={{ fontSize: 12, fontWeight: '700', color: selected === 1 ? '#ffffff' : isDark ? '#F8FAFC' : COLORS.onSurface }}>
                            All Filters
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => {
                            setSelected(2);
                            setHotels(price => [...price].sort((a, b) => {
                                const priceA = parseHotelPrice(a?.price_per_night_usd);
                                const priceB = parseHotelPrice(b?.price_per_night_usd);
                                if (priceA === null) return priceB === null ? 0 : 1;
                                if (priceB === null) return -1;
                                return priceA - priceB;
                            }));
                        }}
                        style={[
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderRadius: 9999,
                                backgroundColor: selected === 2 ? COLORS.primary : isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                            },
                            SHADOWS.subtle,
                        ]}
                    >
                        <MaterialIcons name="payments" size={15} color={selected === 2 ? '#ffffff' : COLORS.primaryContainer} />
                        <Text style={{ fontSize: 12, fontWeight: '700', color: selected === 2 ? '#ffffff' : isDark ? '#F8FAFC' : COLORS.onSurface }}>
                            Price: Low–High
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => {
                            setSelected(3);
                            setHotels(ratings => [...ratings].sort((b, c) => parseFloat(c.star_rating) - parseFloat(b.star_rating)));
                        }}
                        style={[
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderRadius: 9999,
                                backgroundColor: selected === 3 ? COLORS.primary : isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                            },
                            SHADOWS.subtle,
                        ]}
                    >
                        <MaterialIcons name="star" size={15} color={selected === 3 ? '#ffffff' : COLORS.secondaryContainer} />
                        <Text style={{ fontSize: 12, fontWeight: '700', color: selected === 3 ? '#ffffff' : isDark ? '#F8FAFC' : COLORS.onSurface }}>
                            Top Rated
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
                </View>

                {/* Results Meta Header */}
                <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View>
                        <Text style={{ fontSize: 19, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                            Available Stays
                        </Text>
                        <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                            {hotels.length} boutique sanctuaries found
                        </Text>
                    </View>
                </View>

                {hotels.length > 0 && (
                    <FlatList
                        data={hotels}
                        keyExtractor={(item, index) => item._id ? item._id.toString() : index.toString()}
                        showsVerticalScrollIndicator={false}
                        removeClippedSubviews={false}
                        initialNumToRender={5}
                        maxToRenderPerBatch={5}
                        windowSize={5}
                        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }}
                        renderItem={({ item: hotel, index }) => {
                            const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
                            const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';
                            const hotelId = String(hotel._id || hotel.hotel_name);
                            const isSaved = savedIds.has(hotelId);
                            const weatherInfo = weatherMap[index];
                            const priceText = formatHotelPrice(hotel);
                            const locationText = hotel.address_text || [hotel.city || hotel.nearest_cities, hotel.district].filter(Boolean).join(', ');

                            return (
                                <View style={{ marginBottom: 14 }}>

                                    {/* Collapsed Card (Attraction Style) */}
                                    {expand !== index && (
                                        <TouchableOpacity
                                            onPress={() => handleExpand(hotel, index)}
                                            style={[
                                                {
                                                    backgroundColor: cardBg,
                                                    borderRadius: 22,
                                                    borderWidth: 1,
                                                    borderColor,
                                                    overflow: 'hidden',
                                                },
                                                !isDark && SHADOWS.card,
                                            ]}
                                            activeOpacity={0.92}
                                        >
                                            <View style={{ position: 'relative', width: '100%', height: 156, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}>
                                                <ImageWithFallback
                                                    source={{ uri: proxyImage(hotel.image_url) }}
                                                    style={{ width: '100%', height: 156 }}
                                                    resizeMode="cover"
                                                />
                                                <View style={{ position: 'absolute', top: 12, left: 12, zIndex: 10, gap: 6, alignItems: 'flex-start' }}>
                                                    {hotel.room_type ? (
                                                        <View style={{
                                                            backgroundColor: COLORS.secondaryContainer,
                                                            borderRadius: 999,
                                                            paddingHorizontal: 10,
                                                            paddingVertical: 4,
                                                        }}>
                                                            <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{hotel.room_type}</Text>
                                                        </View>
                                                    ) : null}
                                                    {suggestedHotels.has(hotel) && (
                                                        <View style={{
                                                            backgroundColor: COLORS.primaryContainer,
                                                            borderRadius: 999,
                                                            paddingHorizontal: 10,
                                                            paddingVertical: 4,
                                                            flexDirection: 'row',
                                                            alignItems: 'center',
                                                            gap: 4,
                                                        }}>
                                                            <MaterialIcons name="auto-awesome" size={11} color="#fff" />
                                                            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Suggested for you</Text>
                                                        </View>
                                                    )}
                                                </View>
                                                <TouchableOpacity
                                                    onPress={(e) => {
                                                        e.stopPropagation?.();
                                                        openGoogleReviews(hotel.hotel_name, hotel.city || hotel.nearest_cities, hotel.latitude, hotel.longitude);
                                                    }}
                                                    activeOpacity={0.7}
                                                    style={[
                                                        {
                                                            position: 'absolute',
                                                            top: 12,
                                                            right: 12,
                                                            backgroundColor: isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.94)',
                                                            borderRadius: 999,
                                                            paddingHorizontal: 10,
                                                            paddingVertical: 5,
                                                            flexDirection: 'row',
                                                            alignItems: 'center',
                                                            gap: 4,
                                                        },
                                                        !isDark && SHADOWS.subtle,
                                                    ]}
                                                >
                                                    <MaterialIcons name="star" size={14} color="#F59E0B" />
                                                    <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }}>
                                                        {hotel.star_rating || hotel.rating_value || '4.5'}
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>

                                            <View style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <View style={{ flex: 1, paddingRight: 12 }}>
                                                    <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
                                                        {hotel.hotel_name}
                                                    </Text>
                                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }} numberOfLines={1}>
                                                        {hotel.description || locationText}
                                                    </Text>
                                                    <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, marginTop: 4 }}>
                                                        ({hotel.review_count || 0} reviews) · {priceText}/night{hotel.distanceKm != null ? ` · ${hotel.distanceKm} km away` : ''}
                                                    </Text>
                                                </View>
                                                <View style={{
                                                    backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                                    borderRadius: 999,
                                                    paddingHorizontal: 14,
                                                    paddingVertical: 8,
                                                }}>
                                                    <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 12, fontWeight: '800' }}>View</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    )}

                                    {/* Expanded Card (Attraction Style) */}
                                    {expand === index && (
                                        <View style={[
                                            {
                                                backgroundColor: cardBg,
                                                borderRadius: 24,
                                                borderWidth: 1,
                                                borderColor,
                                                overflow: 'hidden',
                                            },
                                            !isDark && SHADOWS.card,
                                        ]}>
                                            <View style={{ position: 'relative' }}>
                                                <ImageWithFallback
                                                    source={{ uri: proxyImage(hotel.image_url) }}
                                                    style={{ width: '100%', height: 210, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}
                                                    resizeMode="cover"
                                                />
                                                <TouchableOpacity
                                                    onPress={() => setExpand(null)}
                                                    style={{
                                                        position: 'absolute',
                                                        right: 14,
                                                        top: 14,
                                                        backgroundColor: 'rgba(19,27,46,0.6)',
                                                        borderRadius: 999,
                                                        width: 36,
                                                        height: 36,
                                                        justifyContent: 'center',
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    <MaterialIcons name="keyboard-arrow-up" size={22} color="#fff" />
                                                </TouchableOpacity>

                                                {hotel.room_type ? (
                                                    <View style={{
                                                        position: 'absolute',
                                                        top: 14,
                                                        left: 14,
                                                        backgroundColor: COLORS.secondaryContainer,
                                                        borderRadius: 999,
                                                        paddingHorizontal: 12,
                                                        paddingVertical: 5,
                                                    }}>
                                                        <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{hotel.room_type}</Text>
                                                    </View>
                                                ) : null}
                                                {suggestedHotels.has(hotel) && (
                                                    <View style={{
                                                        position: 'absolute',
                                                        top: hotel.room_type ? 48 : 14,
                                                        left: 14,
                                                        backgroundColor: COLORS.primaryContainer,
                                                        borderRadius: 999,
                                                        paddingHorizontal: 10,
                                                        paddingVertical: 4,
                                                        flexDirection: 'row',
                                                        alignItems: 'center',
                                                        gap: 4,
                                                    }}>
                                                        <MaterialIcons name="auto-awesome" size={11} color="#fff" />
                                                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Suggested for you</Text>
                                                    </View>
                                                )}
                                            </View>

                                            <View style={{ padding: 18 }}>
                                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                                                    <Text style={{ flex: 1, fontSize: 20, color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800' }}>
                                                        {hotel.hotel_name}
                                                    </Text>
                                                    <TouchableOpacity
                                                        onPress={() => toggleSave(hotel)}
                                                        style={{
                                                            width: 38,
                                                            height: 38,
                                                            borderRadius: 19,
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            backgroundColor: isSaved ? COLORS.error : (isDark ? '#334155' : COLORS.surfaceContainerHigh),
                                                        }}
                                                        activeOpacity={0.8}
                                                    >
                                                        <MaterialIcons
                                                            name={isSaved ? 'favorite' : 'favorite-border'}
                                                            size={19}
                                                            color={isSaved ? '#fff' : (isDark ? '#cbd5e1' : COLORS.onSurfaceVariant)}
                                                        />
                                                    </TouchableOpacity>
                                                </View>

                                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
                                                    <TouchableOpacity
                                                        onPress={() => openGoogleReviews(hotel.hotel_name, hotel.city || hotel.nearest_cities, hotel.latitude, hotel.longitude)}
                                                        activeOpacity={0.7}
                                                        style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}
                                                    >
                                                        <MaterialIcons name="star" size={16} color="#F59E0B" />
                                                        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                                                            {hotel.star_rating || hotel.rating_value || '4.5'}
                                                        </Text>
                                                        <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : COLORS.outline }}>
                                                            ({hotel.review_count || 0} reviews){hotel.distanceKm != null ? ` · ${hotel.distanceKm} km away` : ''}
                                                        </Text>
                                                    </TouchableOpacity>

                                                    <View style={{
                                                        backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                                        borderRadius: 999,
                                                        paddingHorizontal: 10,
                                                        paddingVertical: 4,
                                                    }}>
                                                        <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 12, fontWeight: '800' }}>
                                                            {priceText}/night
                                                        </Text>
                                                    </View>
                                                </View>

                                                {(locationText || weatherInfo) ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 8 }}>
                                                        {locationText ? (
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                                                                <MaterialIcons name="location-on" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                                <Text style={{ fontSize: 13, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, flex: 1 }}>
                                                                    {locationText}
                                                                </Text>
                                                            </View>
                                                        ) : <View style={{ flex: 1 }} />}

                                                        {weatherInfo ? (
                                                            <View style={{
                                                                flexDirection: 'row',
                                                                alignItems: 'center',
                                                                backgroundColor: isDark ? '#0f172a' : COLORS.surfaceContainerLow,
                                                                borderRadius: 12,
                                                                paddingHorizontal: 8,
                                                                paddingVertical: 4,
                                                                borderWidth: 1,
                                                                borderColor,
                                                            }}>
                                                                <Image
                                                                    source={getWeatherImage(weatherInfo.weathercode)}
                                                                    style={{ width: 20, height: 20 }}
                                                                    resizeMode="contain"
                                                                />
                                                                <View style={{ marginLeft: 5 }}>
                                                                    <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                                                                        {Math.round(weatherInfo.temperature_2m)}°C
                                                                    </Text>
                                                                    <Text style={{ fontSize: 9, color: isDark ? '#94a3b8' : COLORS.outline }}>
                                                                        {getWeatherDescription(weatherInfo.weathercode)}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        ) : null}
                                                    </View>
                                                ) : null}

                                                {hotel.description ? (
                                                    <Text style={{ fontSize: 13.5, lineHeight: 20, color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, marginTop: 12 }}>
                                                        {hotel.description}
                                                    </Text>
                                                ) : null}

                                                {/* View Full Details CTA (Attraction Style) */}
                                                <TouchableOpacity
                                                    onPress={() => navigation.navigate('HotelDetails', {
                                                        hotel: { ...hotel, weatherInfo },
                                                        nearbyAttractions: nearbymap[index] || [],
                                                        dayID: Route.params?.dayID,
                                                    })}
                                                    style={{
                                                        marginTop: 14,
                                                        flexDirection: 'row',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        borderRadius: 14,
                                                        borderWidth: 1,
                                                        borderColor: isDark ? 'rgba(184,196,255,0.25)' : 'rgba(0,40,142,0.18)',
                                                        backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                                                        paddingHorizontal: 14,
                                                        paddingVertical: 12,
                                                    }}
                                                >
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                        <MaterialIcons name="menu-book" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                        <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                                                            View full hotel details
                                                        </Text>
                                                    </View>
                                                    <MaterialIcons name="chevron-right" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                </TouchableOpacity>

                                                {/* Weather Advisory */}
                                                {weatherInfo?.alert && (
                                                    <View
                                                        style={{
                                                            flexDirection: 'row',
                                                            alignItems: 'flex-start',
                                                            borderRadius: 14,
                                                            padding: 12,
                                                            marginTop: 12,
                                                            backgroundColor: weatherInfo.alert.level === 'red'
                                                                ? (isDark ? 'rgba(127,29,29,0.35)' : COLORS.errorContainer)
                                                                : (isDark ? 'rgba(120,53,15,0.35)' : COLORS.secondaryFixed),
                                                        }}
                                                    >
                                                        <MaterialIcons
                                                            name="warning"
                                                            size={18}
                                                            color={weatherInfo.alert.level === 'red' ? COLORS.error : COLORS.secondary}
                                                            style={{ marginRight: 8, marginTop: 2 }}
                                                        />
                                                        <View style={{ flex: 1 }}>
                                                            <Text style={{
                                                                fontSize: 12,
                                                                fontWeight: '800',
                                                                color: weatherInfo.alert.level === 'red'
                                                                    ? (isDark ? '#fca5a5' : COLORS.onErrorContainer)
                                                                    : (isDark ? '#fcd34d' : COLORS.onSecondaryFixed),
                                                            }}>
                                                                Weather Advisory ({weatherInfo.alert.level?.toUpperCase()})
                                                            </Text>
                                                            <Text style={{
                                                                fontSize: 11,
                                                                marginTop: 3,
                                                                lineHeight: 16,
                                                                color: weatherInfo.alert.level === 'red'
                                                                    ? (isDark ? '#fecaca' : COLORS.onErrorContainer)
                                                                    : (isDark ? '#fde68a' : COLORS.onSecondaryFixedVariant),
                                                            }}>
                                                                {weatherInfo.alert.message}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                )}

                                                {/* Amenities Pills */}
                                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, gap: 8 }}>
                                                    {hotel.features ? hotel.features.split(";").map((features, idx) => {
                                                        const name = features.trim();
                                                        if (!name) return null;
                                                        const icon = fetaturesIcon[name];
                                                        return (
                                                            <View key={idx} style={{
                                                                flexDirection: 'row',
                                                                alignItems: 'center',
                                                                backgroundColor: isDark ? 'rgba(0,86,58,0.28)' : COLORS.tertiaryFixed,
                                                                borderRadius: 999,
                                                                paddingHorizontal: 10,
                                                                paddingVertical: 5,
                                                                gap: 5,
                                                            }}>
                                                                {icon && (<Image source={icon} style={{ width: 14, height: 14 }} />)}
                                                                <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.onTertiaryFixedVariant, fontSize: 11, fontWeight: '700' }}>
                                                                    {name}
                                                                </Text>
                                                            </View>
                                                        );
                                                    }) : null}
                                                </View>

                                                <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 16 }} />

                                                {/* Nearby Attraction Places */}
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                                    <MaterialIcons name="place" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                    <Text style={{ fontSize: 16, color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800' }}>
                                                        Nearby Attraction Places
                                                    </Text>
                                                </View>

                                                {nearbyLoading[index] ? (
                                                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />
                                                ) : (
                                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                        <View style={{ flexDirection: 'row', paddingVertical: 8, gap: 12 }}>
                                                            {(nearbymap[index] && nearbymap[index].length > 0) ? nearbymap[index].map((attraction, i) => (
                                                                <TouchableOpacity
                                                                    key={i}
                                                                    activeOpacity={0.88}
                                                                    onPress={() => navigation.navigate('AttractionDetails', { place: attraction, dayID: Route.params?.dayID })}
                                                                    style={{
                                                                        backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainerLow,
                                                                        width: 240,
                                                                        borderRadius: 18,
                                                                        overflow: 'hidden',
                                                                        borderWidth: 1,
                                                                        borderColor,
                                                                    }}
                                                                >
                                                                    <ImageWithFallback source={{ uri: proxyImage(attraction.image_url) }} style={{ width: '100%', height: 126 }} resizeMode="cover" />
                                                                    <View style={{ padding: 12 }}>
                                                                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '800' }} numberOfLines={1}>
                                                                            {attraction.attraction_name}
                                                                        </Text>
                                                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                                                                            <MaterialIcons name="star" size={14} color="#F59E0B" />
                                                                            <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#fff' : COLORS.onSurface }}>{attraction.rating}</Text>
                                                                            {attraction.distanceKm != null && (
                                                                                <Text style={{ fontSize: 11, color: isDark ? '#94a3b8' : COLORS.outline }}>· {attraction.distanceKm} km away</Text>
                                                                            )}
                                                                        </View>
                                                                        <Text style={{ fontSize: 12, lineHeight: 17, color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, marginTop: 6 }} numberOfLines={3}>
                                                                            {attraction.description}
                                                                        </Text>
                                                                    </View>
                                                                </TouchableOpacity>
                                                            )) : (
                                                                <Text style={{ fontSize: 13, color: isDark ? '#94a3b8' : COLORS.outline }}>
                                                                    No attractions within {HOTEL_ATTRACTION_RADIUS_KM} km of this hotel.
                                                                </Text>
                                                            )}
                                                        </View>
                                                    </ScrollView>
                                                )}

                                                <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 16 }} />

                                                {/* Attraction-style Action Buttons */}
                                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                                    <TouchableOpacity
                                                        onPress={() => handleOpenMap(hotel)}
                                                        style={{
                                                            flex: 1,
                                                            borderWidth: 1.5,
                                                            borderColor: isDark ? COLORS.primaryFixedDim : COLORS.primary,
                                                            borderRadius: 999,
                                                            paddingVertical: 12,
                                                            flexDirection: 'row',
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            gap: 6,
                                                        }}
                                                    >
                                                        <MaterialIcons name="directions" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                        <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800' }}>Get Direction</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => openSlotPicker(hotel, index)}
                                                        style={{
                                                            flex: 1,
                                                            backgroundColor: COLORS.primary,
                                                            borderRadius: 999,
                                                            paddingVertical: 12,
                                                            flexDirection: 'row',
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            gap: 6,
                                                        }}
                                                    >
                                                        <MaterialIcons name="add-circle-outline" size={18} color="#fff" />
                                                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>Add to Plan</Text>
                                                    </TouchableOpacity>
                                                </View>

                                                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                                                    <TouchableOpacity
                                                        onPress={() => handleBookHotel(hotel)}
                                                        activeOpacity={0.85}
                                                        style={{
                                                            flex: 1,
                                                            backgroundColor: COLORS.tertiary,
                                                            borderRadius: 999,
                                                            paddingVertical: 11,
                                                            flexDirection: 'row',
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            gap: 6,
                                                        }}
                                                    >
                                                        <MaterialIcons name="hotel" size={18} color="#fff" />
                                                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>
                                                            Book Now
                                                        </Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => setRideHotel(hotel)}
                                                        activeOpacity={0.85}
                                                        style={{
                                                            flex: 1,
                                                            backgroundColor: isDark ? 'rgba(245,158,11,0.2)' : COLORS.secondaryFixed,
                                                            borderRadius: 999,
                                                            paddingVertical: 11,
                                                            flexDirection: 'row',
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            gap: 6,
                                                        }}
                                                    >
                                                        <MaterialIcons name="local-taxi" size={18} color={isDark ? '#FCD34D' : COLORS.secondary} />
                                                        <Text style={{ color: isDark ? '#FCD34D' : COLORS.onSecondaryFixed, fontSize: 13, fontWeight: '800' }}>
                                                            Book Uber
                                                        </Text>
                                                    </TouchableOpacity>
                                                </View>

                                                {(nearbymap[index] && nearbymap[index].length > 0) && (
                                                    <TouchableOpacity
                                                        onPress={() => addHotelAndAttractions(hotel, index)}
                                                        style={{
                                                            marginTop: 10,
                                                            backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                                            borderRadius: 999,
                                                            paddingVertical: 11,
                                                            flexDirection: 'row',
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                            gap: 7,
                                                        }}
                                                    >
                                                        <MaterialIcons name="playlist-add" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                        <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                                                            Add Stay & Nearby Attractions
                                                        </Text>
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                    )}

                                </View>
                            );
                        }}
                    />
                )}

            </SafeAreaView>
            <Modal visible={!!slotModelFor} transparent animationType='fade' onRequestClose={() => setSlotModelFor(null)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(19,27,46,0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <View style={[
                        {
                            backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainerLowest,
                            borderRadius: 24,
                            padding: 22,
                            width: 300,
                            borderWidth: 1,
                            borderColor: isDark ? 'rgba(255,255,255,0.1)' : COLORS.outlineVariant,
                        },
                        SHADOWS.floating,
                    ]}>
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 17, marginBottom: 14 }}>
                            When is this stay for?
                        </Text>
                        {Hotel_SLots.map((s) => (
                            <TouchableOpacity
                                key={s.key}
                                onPress={() => confermSlot(s.key)}
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    paddingVertical: 11,
                                    paddingHorizontal: 12,
                                    borderRadius: 14,
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : COLORS.surfaceContainerLow,
                                    marginBottom: 8,
                                }}
                            >
                                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: COLORS.secondaryContainer, marginRight: 12 }} />
                                <Text style={{ color: isDark ? '#e2e8f0' : COLORS.onSurface, fontSize: 14, fontWeight: '600' }}>{s.label}</Text>
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity onPress={() => setSlotModelFor(null)} style={{ marginTop: 8, paddingVertical: 8 }}>
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <BookRideSheet
                visible={!!rideHotel}
                onClose={() => setRideHotel(null)}
                destination={rideHotel ? {
                    name: rideHotel.hotel_name,
                    latitude: rideHotel.latitude ?? null,
                    longitude: rideHotel.longitude ?? null,
                } : null}
                isDark={isDark}
            />
        </SafeAreaProvider>

    );
}