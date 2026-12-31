import React, { useState, useEffect } from 'react';
import '../global.css';
import { Image, Text, ScrollView, TextInput, View, TouchableOpacity, FlatList, Linking, Alert, Modal } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import logo from '../assets/search.png';
import star from '../assets/star.png';
import drop from '../assets/drop.png';
import dropw from '../assets/drop-w.png';
import location from '../assets/location-pin.png';
import { useRoute } from '@react-navigation/native';
import BASE_URL from '../../../BackEnd/config.js';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { openGoogleReviews } from '../utils/reviewUtils';
import { MaterialIcons } from '@expo/vector-icons';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Resturants() {

    const [resturant, setResturant] = useState([]);
    const [selected, setSelected] = useState('ALL');
    const Route = useRoute();
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [originalResturant, setOriginalResturant] = useState([]);
    const [expand, setExpand] = useState(null);
    const navigation = useNavigation();
    const [nearby, setNearBy] = useState([]);
    const [slotModelFor, setSlotModelFor] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState({});

    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const addToTasks = async (resturant) => {
        try {
            const dayID = Route.params?.dayID || 1;
            const storageKey = `task_day_${dayID}`;
            const saved = await AsyncStorage.getItem(storageKey);
            const tasks = saved ? JSON.parse(saved) : [];
            const exists = tasks.some(t => t.restaurant_name === resturant.restaurant_name);
            if (!exists) {
                tasks.push(resturant);
                await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
            }
            navigation.replace('Tour Planing');
        } catch (err) {
            console.error('Failed to save resturant task:', err);
        }
    };

    const openMap = (link) => {
        if (link) Linking.openURL(link).catch(() => Alert.alert('Error', 'Could not open map'));
    };

    const proxyImage = (rawUrl) => {
        if (!rawUrl) return null;
        let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
        if (!url || url === 'undefined' || url === 'null') return null;
        if (url.startsWith('//')) url = 'https:' + url;
        return url;
    };

    useEffect(() => {
        if (Route.params?.resturant) {
            const resturantParam = Route.params.resturant;
            setResturant(Array.isArray(resturantParam) ? resturantParam : [resturantParam]);
            if (Route.params?.filterLabel) {
                setSelected(Route.params.filterLabel);
            }
        } else {
            const fetchAllResturants = async () => {
                try {
                    setLoading(true);
                    const res = await fetch(`${BASE_URL}/Resturants${selected !== 'ALL' ? `?category=${selected}` : ''}`);
                    const data = await res.json();
                    setResturant(data);
                    setOriginalResturant(data);
                } catch (err) {
                    console.error(err);
                } finally {
                    setLoading(false);
                }
            };
            fetchAllResturants();
        }
    }, [Route.params, selected]);

    const fetchResturants = async (query, category = selected) => {
        try {
            let url = `${BASE_URL}/Resturants`;
            if (query && category !== 'ALL') {
                url += `?q=${query}&category=${category}`;
            } else if (query) {
                url += `?q=${query}`;
            } else if (category !== 'ALL') {
                url += `?category=${category}`;
            }
            setLoading(true);
            const res = await fetch(url);
            const text = await res.text();
            const data = JSON.parse(text);
            setResturant(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const populerResturants = resturant.filter(r => r.review_count >= 380);

    const fetchNearBY = async (nearbyString) => {
        try {
            if (!nearbyString) return;
            const names = nearbyString.split(';').map(t => t.trim()).join(',');
            const res = await fetch(`${BASE_URL}/Attraction/nearby?names=${encodeURIComponent(names)}`);
            const data = await res.json();
            setNearBy(data);
        } catch (err) {
            console.error(err);
        }
    };

    const Attraction_Slots = [
        { key: 'BreakFast', label: 'Breakfast' },
        { key: 'Lunch', label: 'Lunch' },
        { key: 'Dinner', label: 'Dinner' }
    ];

    const openSlotPicker = (resturant, index) => setSlotModelFor({ resturant, index });
    const confermSlot = (slotKey) => {
        const { resturant, index } = slotModelFor;
        setSelectedSlot(prev => ({ ...prev, [index]: slotKey }));
        setSlotModelFor(null);
        addToTasks({ ...resturant, slot: slotKey })
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'right', 'left']}>
                <ScenicBackground source={STITCH_IMAGES.sriLankanCuisine} />
                <ScreenHeader title="Dining & Cuisine" subtitle="Voyage Ceylon" mode="stack" />

                <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
                    <View className="flex-row items-center gap-1.5">
                        <MaterialIcons name="restaurant-menu" size={16} color={COLORS.secondary} />
                        <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.secondary, textTransform: 'uppercase', letterSpacing: 1.2 }}>
                            Flavors of the Island
                        </Text>
                    </View>
                    <Text style={{ fontSize: 24, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, letterSpacing: -0.4, marginTop: 2 }}>
                        Epicurean Journeys
                    </Text>
                    <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
                        Explore clay-pot curries, colonial tea lounges & oceanfront grills
                    </Text>
                </View>

                {/* Frosted Glass Search Bar */}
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
                        <MaterialIcons name="search" size={20} color={COLORS.primaryContainer} />
                        <TextInput
                            placeholder="Search restaurants, cuisine, dishes, city..."
                            placeholderTextColor={COLORS.outline}
                            style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                            value={search}
                            onChangeText={(text) => { setSearch(text); fetchResturants(text, selected); }}
                        />
                    </View>
                </View>

                {/* Cuisine Pills */}
                <View className="flex-row px-5 pb-3 w-full gap-2">
                    {['ALL', 'Italian', 'Chinese', 'Sri Lankan'].map((item) => {
                        const active = selected === item;
                        return (
                            <TouchableOpacity
                                key={item}
                                onPress={() => { setSelected(item); fetchResturants(search, item); }}
                                style={[
                                    {
                                        flex: 1,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        borderRadius: 9999,
                                        paddingVertical: 9,
                                        backgroundColor: active ? COLORS.secondary : isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                                    },
                                    SHADOWS.subtle,
                                ]}
                            >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#ffffff' : isDark ? '#E2E8F0' : COLORS.onSurfaceVariant }} numberOfLines={1}>
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <FlatList
                    data={resturant}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }}
                    ListHeaderComponent={
                        <View style={{ marginHorizontal: -16 }}>
                            {/* Popular Restaurants */}
                            {populerResturants.length > 0 && (
                                <View className="px-5 pb-2">
                                    <Text style={{ fontSize: 18, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginBottom: 10 }}>
                                        Popular Restaurants
                                    </Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                                        {populerResturants.map((r, index) => (
                                            <View
                                                key={index}
                                                style={[
                                                    {
                                                        width: 228,
                                                        height: 158,
                                                        borderRadius: 18,
                                                        overflow: 'hidden',
                                                        backgroundColor: '#E2E8F0',
                                                    },
                                                    SHADOWS.card,
                                                ]}
                                            >
                                                <ImageWithFallback source={{ uri: proxyImage(r.image_url_1) }} style={{ width: '100%', height: '100%', position: 'absolute' }} resizeMode="cover" />
                                                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,27,46,0.42)', justifyContent: 'flex-end', padding: 12 }}>
                                                    <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 15 }} numberOfLines={1}>
                                                        {r.restaurant_name.replace(/ Restaurant$/i, '')}
                                                    </Text>
                                                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 }}>
                                                        {r.amenity_type} • {r.dining_type}
                                                    </Text>
                                                    <View className="flex-row items-center mt-1 gap-1">
                                                        <MaterialIcons name="star" size={13} color={COLORS.secondaryContainer} />
                                                        <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>{r.rating}</Text>
                                                        <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>({r.review_count})</Text>
                                                    </View>
                                                </View>
                                            </View>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            {/* All Restaurants */}
                            <View className="px-5 pt-3 pb-2">
                                <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                                    All Restaurants
                                </Text>
                                <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                                    {resturant.length} restaurants found
                                </Text>
                            </View>
                        </View>
                    }
                    renderItem={({ item: resturant, index }) => {
                        const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
                        const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';
                        return (
                        <View style={{ marginBottom: 14 }}>

                            {/* Collapsed Card */}
                            {expand !== index && (
                                <TouchableOpacity
                                    onPress={() => { setExpand(index); fetchNearBY(resturant.nearby_attractions); }}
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
                                            source={{ uri: proxyImage(resturant.image_url_1) }}
                                            style={{ width: '100%', height: 156 }}
                                            resizeMode="cover"
                                        />
                                        <View style={{
                                            position: 'absolute',
                                            top: 12,
                                            left: 12,
                                            backgroundColor: COLORS.secondaryContainer,
                                            borderRadius: 999,
                                            paddingHorizontal: 10,
                                            paddingVertical: 4,
                                        }}>
                                            <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>
                                                {resturant.dining_type || resturant.amenity_type}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            onPress={(e) => {
                                                e.stopPropagation?.();
                                                openGoogleReviews(resturant.restaurant_name, resturant.city, resturant.latitude, resturant.longitude);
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
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }}>{resturant.rating}</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <View style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <View style={{ flex: 1, paddingRight: 12 }}>
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
                                                {resturant.restaurant_name}
                                            </Text>
                                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }} numberOfLines={1}>
                                                {resturant.amenity_type} · {resturant.cuisine_type}{resturant.distanceKm ? ` · ${resturant.distanceKm} km away` : ''}
                                            </Text>
                                            <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, marginTop: 4 }}>
                                                ({resturant.review_count} reviews)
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

                            {/* Expanded Card */}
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
                                            source={{ uri: proxyImage(resturant.image_url_1) }}
                                            resizeMode="cover"
                                            style={{ width: '100%', height: 210, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}
                                        />
                                        <TouchableOpacity
                                            onPress={() => { setExpand(null); setNearBy([]); }}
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
                                        <View style={{
                                            position: 'absolute',
                                            top: 14,
                                            left: 14,
                                            backgroundColor: COLORS.secondaryContainer,
                                            borderRadius: 999,
                                            paddingHorizontal: 12,
                                            paddingVertical: 5,
                                        }}>
                                            <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{resturant.dining_type}</Text>
                                        </View>
                                    </View>

                                    <View style={{ padding: 18 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <View style={{ flex: 1, paddingRight: 10 }}>
                                                <Text style={{ fontSize: 20, color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800' }}>
                                                    {resturant.restaurant_name}
                                                </Text>
                                                <TouchableOpacity
                                                    onPress={() => openGoogleReviews(resturant.restaurant_name, resturant.city)}
                                                    activeOpacity={0.7}
                                                    style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, alignSelf: 'flex-start', gap: 5 }}
                                                >
                                                    <MaterialIcons name="star" size={16} color="#F59E0B" />
                                                    <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>{resturant.rating}</Text>
                                                    <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : COLORS.outline }}>({resturant.review_count} reviews)</Text>
                                                </TouchableOpacity>
                                            </View>
                                            <View style={{
                                                backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                                borderRadius: 999,
                                                paddingHorizontal: 10,
                                                paddingVertical: 5,
                                            }}>
                                                <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 11, fontWeight: '700' }}>
                                                    {resturant.cuisine_type}
                                                </Text>
                                            </View>
                                        </View>

                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 6 }}>
                                            <MaterialIcons name="location-on" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                            <Text style={{ fontSize: 13, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, flex: 1 }}>
                                                {resturant.address}, {resturant.city}, {resturant.district}, {resturant.province}{resturant.distanceKm ? ` · ${resturant.distanceKm} km away` : ''}
                                            </Text>
                                        </View>

                                        {resturant.vegetarian_friendly === 'Yes' && (
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                                                <View style={{
                                                    flexDirection: 'row',
                                                    alignItems: 'center',
                                                    gap: 5,
                                                    backgroundColor: isDark ? 'rgba(0,86,58,0.3)' : COLORS.tertiaryFixed,
                                                    borderRadius: 999,
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 5,
                                                }}>
                                                    <MaterialIcons name="eco" size={14} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                                                    <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.onTertiaryFixedVariant, fontSize: 11, fontWeight: '700' }}>
                                                        Vegetarian Friendly
                                                    </Text>
                                                </View>
                                            </View>
                                        )}

                                        <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 16 }} />

                                        {(resturant.opening_hours || resturant.phone || resturant.website) && (
                                            <View style={{ gap: 8, marginBottom: 8 }}>
                                                {resturant.opening_hours ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                        <MaterialIcons name="schedule" size={16} color={isDark ? '#94a3b8' : COLORS.outline} />
                                                        <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onSurface, fontSize: 12, fontWeight: '600', flex: 1 }}>
                                                            {resturant.opening_hours}
                                                        </Text>
                                                    </View>
                                                ) : null}
                                                {resturant.phone ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                        <MaterialIcons name="phone" size={16} color={isDark ? '#94a3b8' : COLORS.outline} />
                                                        <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onSurface, fontSize: 12, fontWeight: '600' }}>
                                                            {resturant.phone}
                                                        </Text>
                                                    </View>
                                                ) : null}
                                                {resturant.website ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                        <MaterialIcons name="language" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                        <TouchableOpacity onPress={() => Linking.openURL(resturant.website)} style={{ flex: 1 }}>
                                                            <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
                                                                {resturant.website}
                                                            </Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                ) : null}
                                            </View>
                                        )}

                                        {nearby.length > 0 && (
                                            <View style={{ marginTop: 12 }}>
                                                <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 15, marginBottom: 10 }}>
                                                    Nearby Attractions
                                                </Text>
                                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                                        {nearby.map((place, idx) => (
                                                            <TouchableOpacity
                                                                key={idx}
                                                                onPress={() => navigation.navigate("Attraction", {
                                                                    selectAttraction: place,
                                                                    expand: true
                                                                })}
                                                                style={{
                                                                    width: 176,
                                                                    backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainerLow,
                                                                    borderRadius: 16,
                                                                    overflow: 'hidden',
                                                                    borderWidth: 1,
                                                                    borderColor,
                                                                }}
                                                            >
                                                                <ImageWithFallback source={{ uri: proxyImage(place.image_url) }} style={{ width: 176, height: 104 }} resizeMode="cover" />
                                                                <View style={{ padding: 10 }}>
                                                                    <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }} numberOfLines={1}>
                                                                        {place.attraction_name}
                                                                    </Text>
                                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                                                                        <MaterialIcons name="star" size={12} color="#F59E0B" />
                                                                        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#fff' : COLORS.onSurface }}>{place.rating}</Text>
                                                                    </View>
                                                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 11, marginTop: 4 }} numberOfLines={2}>
                                                                        {place.description}
                                                                    </Text>
                                                                </View>
                                                            </TouchableOpacity>
                                                        ))}
                                                    </View>
                                                </ScrollView>
                                            </View>
                                        )}

                                        <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 16 }} />

                                        <View style={{ flexDirection: 'row', gap: 10 }}>
                                            <TouchableOpacity
                                                onPress={() => openMap(resturant.google_maps_link)}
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
                                                <MaterialIcons name="map" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800' }}>Map</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => openSlotPicker(resturant, index)}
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
                                    </View>
                                </View>
                            )}

                        </View>
                        );
                    }}
                />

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
                            When is this dining for?
                        </Text>
                        {Attraction_Slots.map((s) => (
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
        </SafeAreaProvider>
    );
}