import React, { useEffect, useState, useCallback, useRef } from 'react';
import { SAVED_PLACES_KEY } from './SavedPlaces';
import { Text, View, TouchableOpacity, Image, ScrollView, TextInput, FlatList, Linking } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import '../global.css';
import { useRoute } from '@react-navigation/native';
import BASE_URL from '../../../BackEnd/config.js';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Foggy from '../assets/Foggy.png';
import Clear from '../assets/Clear.png';
import stormy from '../assets/stormy.png';
import PartlyCloudy from '../assets/PartlyCloudy.png';
import Showers from '../assets/Showers.png';
import Snow from '../assets/Snow.png';
import rainy from '../assets/rainy.png';
import { openGoogleReviews } from '../utils/reviewUtils';
import { getUserEmail } from '../utils/prefUtils';
import { isLocationEnable } from './locationPref';
import { getSearchRadius } from './searchRadius';
import { MaterialIcons } from '@expo/vector-icons';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const proxyImage = (rawUrl) => {
    if (!rawUrl) return null;
    let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
    if (url.startsWith('//')) url = 'https:' + url;
    return url;
};

const isSameAttraction = (first, second) => {
    const sameId = first._id != null && second._id != null &&
        String(first._id) === String(second._id);
    const firstName = (first.attraction_name || '').trim().toLowerCase();
    const sameName = firstName && firstName === (second.attraction_name || '').trim().toLowerCase();
    return sameId || sameName;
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

const AttractionCard = ({
    item,
    index,
    isRecommended,
    isExpanded,
    onExpand,
    onFetchWeather,
    onLogClick,
    onAddToTasks,
    onDetails,
    onOpenMap,
    isDark,
    isSaved,
    onSave,
    onBookRide
}) => {
    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    return (
        <View style={{ marginBottom: 14 }}>
            {/* Collapsed Card */}
            {!isExpanded && (
                <TouchableOpacity
                    onPress={() => {
                        onLogClick(item);
                        onExpand(item._id);
                        if (!item.weatherInfo) {
                            onFetchWeather(item.latitude, item.longitude, item._id, item.attraction_name);
                        }
                    }}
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
                            source={{ uri: proxyImage(item.image_url) }}
                            style={{ width: '100%', height: 156 }}
                            resizeMode="cover"
                        />
                        <View style={{ position: 'absolute', top: 12, left: 12, zIndex: 10, gap: 6, alignItems: 'flex-start' }}>
                            {item.famous_or_hidden_gem && /hidden\s*gem/i.test(String(item.famous_or_hidden_gem)) ? (
                                <View style={{
                                    backgroundColor: COLORS.secondaryContainer,
                                    borderRadius: 999,
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                }}>
                                    <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{item.famous_or_hidden_gem}</Text>
                                </View>
                            ) : null}
                            {(isRecommended || item._isRecommended) && (
                                <View style={{
                                    backgroundColor: COLORS.primaryContainer,
                                    borderRadius: 999,
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                }}>
                                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Suggested for you</Text>
                                </View>
                            )}
                        </View>
                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation?.();
                                openGoogleReviews(item.attraction_name, item.city, item.latitude, item.longitude);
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
                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }}>{item.rating}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1, paddingRight: 12 }}>
                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>
                                {item.attraction_name}
                            </Text>
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }} numberOfLines={1}>
                                {item.description}
                            </Text>
                            <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, marginTop: 4 }}>
                                ({item.num_reviews} reviews){item.distanceKm != null ? ` · ${item.distanceKm} km away${item.outsideRadius ? ' (outside radius)' : ''}` : ''}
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
            {isExpanded && (
                <View
                    style={[
                        {
                            backgroundColor: cardBg,
                            borderRadius: 24,
                            borderWidth: 1,
                            borderColor,
                            overflow: 'hidden',
                        },
                        !isDark && SHADOWS.card,
                    ]}
                >
                    <View style={{ position: 'relative' }}>
                        <ImageWithFallback
                            source={{ uri: proxyImage(item.image_url) }}
                            style={{ width: '100%', height: 210, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}
                            resizeMode="cover"
                        />
                        <TouchableOpacity
                            onPress={() => onExpand(null)}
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

                        {item.famous_or_hidden_gem && /hidden\s*gem/i.test(String(item.famous_or_hidden_gem)) ? (
                            <View style={{
                                position: 'absolute',
                                top: 14,
                                left: 14,
                                backgroundColor: COLORS.secondaryContainer,
                                borderRadius: 999,
                                paddingHorizontal: 12,
                                paddingVertical: 5,
                            }}>
                                <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{item.famous_or_hidden_gem}</Text>
                            </View>
                        ) : null}
                        {(isRecommended || item._isRecommended) && (
                            <View style={{
                                position: 'absolute',
                                top: 48,
                                left: 14,
                                backgroundColor: COLORS.primaryContainer,
                                borderRadius: 999,
                                paddingHorizontal: 10,
                                paddingVertical: 4,
                            }}>
                                <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Suggested for you</Text>
                            </View>
                        )}
                    </View>

                    <View style={{ padding: 18 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <View style={{ flex: 1, paddingRight: 10 }}>
                                <Text style={{ fontSize: 20, color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800' }}>
                                    {item.attraction_name}
                                </Text>
                                <TouchableOpacity
                                    onPress={() => openGoogleReviews(item.attraction_name, item.city, item.latitude, item.longitude)}
                                    activeOpacity={0.7}
                                    style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, alignSelf: 'flex-start', gap: 5 }}
                                >
                                    <MaterialIcons name="star" size={16} color="#F59E0B" />
                                    <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>{item.rating}</Text>
                                    <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : COLORS.outline }}>({item.num_reviews} reviews)</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 6 }}>
                                <TouchableOpacity
                                    onPress={() => onSave(item)}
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
                                <View style={{
                                    backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                    borderRadius: 999,
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                }}>
                                    <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 11, fontWeight: '700' }}>
                                        {item.attraction_type}
                                    </Text>
                                </View>
                                {item.weatherInfo ? (
                                    <View style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        backgroundColor: isDark ? '#0f172a' : COLORS.surfaceContainerLow,
                                        borderRadius: 12,
                                        paddingHorizontal: 8,
                                        paddingVertical: 5,
                                        borderWidth: 1,
                                        borderColor,
                                    }}>
                                        <Image
                                            source={getWeatherImage(item.weatherInfo.weathercode)}
                                            style={{ width: 22, height: 22 }}
                                            resizeMode="contain"
                                        />
                                        <View style={{ marginLeft: 5 }}>
                                            <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                                                {Math.round(item.weatherInfo.temperature_2m)}°C
                                            </Text>
                                            <Text style={{ fontSize: 9, color: isDark ? '#94a3b8' : COLORS.outline }}>
                                                {getWeatherDescription(item.weatherInfo.weathercode)}
                                            </Text>
                                        </View>
                                    </View>
                                ) : null}
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 6 }}>
                            <MaterialIcons name="location-on" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                            <Text style={{ fontSize: 13, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, flex: 1 }}>
                                {item.city}, {item.district}, {item.province}
                            </Text>
                        </View>

                        <Text style={{ fontSize: 13.5, lineHeight: 20, color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, marginTop: 12 }}>
                            {item.description}
                        </Text>

                        <TouchableOpacity
                            onPress={() => onDetails(item)}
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
                                    Open full travel guide
                                </Text>
                            </View>
                            <MaterialIcons name="chevron-right" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                        </TouchableOpacity>

                        {/* Place-Specific Weather Alert */}
                        {item.weatherInfo?.alert && (
                            <View
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'flex-start',
                                    borderRadius: 14,
                                    padding: 12,
                                    marginTop: 12,
                                    backgroundColor: item.weatherInfo.alert.level === 'red'
                                        ? (isDark ? 'rgba(127,29,29,0.35)' : COLORS.errorContainer)
                                        : (isDark ? 'rgba(120,53,15,0.35)' : COLORS.secondaryFixed),
                                }}
                            >
                                <MaterialIcons
                                    name="warning"
                                    size={18}
                                    color={item.weatherInfo.alert.level === 'red' ? COLORS.error : COLORS.secondary}
                                    style={{ marginRight: 8, marginTop: 2 }}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '800',
                                        color: item.weatherInfo.alert.level === 'red'
                                            ? (isDark ? '#fca5a5' : COLORS.onErrorContainer)
                                            : (isDark ? '#fcd34d' : COLORS.onSecondaryFixed),
                                    }}>
                                        Weather Advisory ({item.weatherInfo.alert.level?.toUpperCase()})
                                    </Text>
                                    <Text style={{
                                        fontSize: 11,
                                        marginTop: 3,
                                        lineHeight: 16,
                                        color: item.weatherInfo.alert.level === 'red'
                                            ? (isDark ? '#fecaca' : COLORS.onErrorContainer)
                                            : (isDark ? '#fde68a' : COLORS.onSecondaryFixedVariant),
                                    }}>
                                        {item.weatherInfo.alert.message}
                                    </Text>
                                    <Text style={{ fontSize: 10, marginTop: 4, color: isDark ? '#94a3b8' : COLORS.outline }}>
                                        {item.weatherInfo.wind_speed_10m?.toFixed(1)} km/h wind · {(item.weatherInfo.rain || 0).toFixed(1)} mm rain
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Tourist Safety Level */}
                        {item.safety_level ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
                                <View style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 6,
                                    borderRadius: 999,
                                    paddingHorizontal: 12,
                                    paddingVertical: 6,
                                    backgroundColor: item.safety_level === 'Safe'
                                        ? (isDark ? 'rgba(0,86,58,0.35)' : COLORS.tertiaryFixed)
                                        : (isDark ? 'rgba(133,83,0,0.35)' : COLORS.secondaryFixed),
                                }}>
                                    <MaterialIcons
                                        name="verified-user"
                                        size={15}
                                        color={item.safety_level === 'Safe' ? (isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary) : COLORS.secondary}
                                    />
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '800',
                                        color: item.safety_level === 'Safe' ? (isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary) : COLORS.onSecondaryFixed,
                                    }}>
                                        Tourist Safety Level: {item.safety_level}
                                    </Text>
                                </View>
                            </View>
                        ) : null}

                        <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 16 }} />

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity
                                onPress={() => onOpenMap(item.google_maps_url)}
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
                                onPress={() => onAddToTasks(item)}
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

                        <TouchableOpacity
                            onPress={() => onBookRide(item)}
                            activeOpacity={0.85}
                            style={{
                                marginTop: 10,
                                backgroundColor: isDark ? 'rgba(245,158,11,0.2)' : COLORS.secondaryFixed,
                                borderRadius: 999,
                                paddingVertical: 11,
                                flexDirection: 'row',
                                justifyContent: 'center',
                                alignItems: 'center',
                                gap: 7,
                            }}
                        >
                            <MaterialIcons name="local-taxi" size={18} color={isDark ? '#FCD34D' : COLORS.secondary} />
                            <Text style={{ color: isDark ? '#FCD34D' : COLORS.onSecondaryFixed, fontSize: 13, fontWeight: '800' }}>
                                Book Uber
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
};

export default function Attraction() {
    const [selected, setSelected] = useState('All');
    const [attraction, setAttraction] = useState([]);
    const Route = useRoute();
    const navigation = useNavigation();
    const [search, setSearch] = useState(Route.params?.search || '');
    const singlePlace = Route.params?.place;
    const [expandId, setExpandId] = useState(null);
    const [savedIds, setSavedIds] = useState(new Set());
    const [recommendedAttractions, setRecommendedAttractions] = useState([]);
    const [ridePlace, setRidePlace] = useState(null);
    const attractionListRef = useRef(null);
    const selectedPlace = singlePlace || Route.params?.selectAttraction;

    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    // Load saved place IDs from AsyncStorage on mount
    useEffect(() => {
        (async () => {
            try {
                const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
                const list = data ? JSON.parse(data) : [];
                setSavedIds(new Set(list.map(p => String(p._id))));
            } catch (err) { }
        })();
    }, []);

    const toggleSave = useCallback(async (place) => {
        try {
            const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
            let list = data ? JSON.parse(data) : [];
            const idStr = String(place._id);
            const alreadySaved = list.some(p => String(p._id) === idStr);
            if (alreadySaved) {
                list = list.filter(p => String(p._id) !== idStr);
                setSavedIds(prev => { const next = new Set(prev); next.delete(idStr); return next; });
            } else {
                list.push({ ...place, savedAt: new Date().toISOString() });
                setSavedIds(prev => new Set([...prev, idStr]));
            }
            await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(list));
        } catch (err) {
            console.error('Failed to toggle save:', err);
        }
    }, []);


    const addToTasks = useCallback(async (place) => {
        try {
            const dayID = Route.params?.dayID || 1;
            const storageKey = `task_day_${dayID}`;
            const saved = await AsyncStorage.getItem(storageKey);
            const tasks = saved ? JSON.parse(saved) : [];
            const exists = tasks.some(
                t => t.attraction_name === place.attraction_name
            );
            if (!exists) {
                tasks.push(place);
                await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
            }
            navigation.replace('Tour Planing');
        } catch (err) {
            console.error('Failed to save attraction task:', err);
        }
    }, [navigation, Route.params?.dayID]);

    const fetchAttraction = async () => {
        try {
            let url = `${BASE_URL}/Attraction`;
            if (search && selected !== 'All') {
                url += `?q=${search}&category=${selected}`;
            } else if (search) {
                url += `?q=${search}`;
            } else if (selected !== 'All') {
                url += `?category=${selected}`;
            }
            const res = await fetch(url);
            const text = await res.text();
            const data = JSON.parse(text);
            setAttraction(data);
        } catch (err) {
            console.error(err);
        }
    };

    const populerDestination = Array.isArray(attraction) ? attraction.filter(
        item => item.num_reviews >= 5000
    ) : [];
    const recommendedAttractionIds = new Set(
        recommendedAttractions
            .filter(place => place._id != null)
            .map(place => String(place._id))
    );
    const recommendedAttractionNames = new Set(
        recommendedAttractions
            .map(place => (place.attraction_name || '').trim().toLowerCase())
            .filter(Boolean)
    );
    const isRecommendedAttraction = (place) =>
        (place._id != null && recommendedAttractionIds.has(String(place._id))) ||
        recommendedAttractionNames.has((place.attraction_name || '').trim().toLowerCase());
    const prioritizedAttractions = selectedPlace
        ? attraction
        : (() => {
            const topRecommended = recommendedAttractions
                .map((recommended) => {
                    const matched = attraction.find((place) => isSameAttraction(place, recommended));
                    if (matched) {
                        return {
                            ...matched,
                            distanceKm: recommended.distanceKm ?? matched.distanceKm,
                            outsideRadius: recommended.outsideRadius ?? matched.outsideRadius,
                            _isRecommended: true,
                        };
                    }
                    return !search && selected === 'All'
                        ? { ...recommended, _isRecommended: true }
                        : null;
                })
                .filter(Boolean);

            const rest = attraction
                .filter((place) => !isRecommendedAttraction(place))
                .map((place) => ({ ...place, _isRecommended: false }));

            return [...topRecommended, ...rest];
        })();

    const handleOpenMap = useCallback((link) => {
        Linking.openURL(link).catch(() => {
            Alert.alert("Error", "Could not open map link");
        });
    }, []);

    const logClick = useCallback(async (attraction) => {
        try {
            await fetch(`${BASE_URL}/log/click`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    attraction_id: attraction._id,
                    attraction_name: attraction.attraction_name,
                })
            });
        } catch (err) { }
    }, []);

    const routePlacesParam = Route.params?.routePlaces;

    useEffect(() => {
        if (Array.isArray(routePlacesParam) && routePlacesParam.length > 0) {
            setAttraction(routePlacesParam);
        } else if (selectedPlace) {
            const places = Array.isArray(selectedPlace) ? selectedPlace : [selectedPlace];
            setAttraction(places);
            setExpandId(places[0]?._id);
        } else {
            fetchAttraction();
        }
    }, [routePlacesParam, selectedPlace, search, selected]);

    useEffect(() => {
        if (Route.params?.search !== undefined) {
            setSearch(Route.params.search);
        }
    }, [Route.params?.search]);

    const fetchWeather = useCallback(async (lat, lon, id, name) => {
        try {
            const encodedName = encodeURIComponent(name || '');
            const res = await fetch(`${BASE_URL}/weather/place-alert?lat=${lat}&lon=${lon}&name=${encodedName}`);
            const data = await res.json();
            setAttraction(prev => prev.map(place =>
                place._id === id ? { ...place, weatherInfo: data } : place
            ));
        } catch (err) { }
    }, []);

    useEffect(() => {
        if (Array.isArray(routePlacesParam) && routePlacesParam.length > 0) {
            setRecommendedAttractions([]);
            return;
        }

        let isCurrentRequest = true;

        const fetchRecommendations = async () => {
            try {
                const email = await getUserEmail();
                let locationQuery = '';

                try {
                    if (await isLocationEnable()) {
                        const { status } = await Location.requestForegroundPermissionsAsync();
                        if (status === 'granted') {
                            const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
                            const { latitude, longitude } = location.coords;
                            if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
                                const radius = Math.min(Math.max(Number(await getSearchRadius()) || 10, 1), 100);
                                locationQuery = `&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&radius=${encodeURIComponent(radius)}`;
                                try {
                                    const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
                                    const address = addresses?.[0];
                                    const area = address?.city || address?.district || address?.subregion || address?.region;
                                    if (area) locationQuery += `&area=${encodeURIComponent(area)}`;
                                } catch (error) {
                                    console.warn('Could not identify the area for attraction recommendations:', error);
                                }
                            }
                        }
                    }
                } catch (error) {
                    console.warn('Could not get the current location for attraction recommendations:', error);
                }

                if (!isCurrentRequest) return;
                if (!email && !locationQuery) {
                    setRecommendedAttractions([]);
                    return;
                }

                const response = await fetch(
                    `${BASE_URL}/recommendations/personal?email=${encodeURIComponent(email || '')}${locationQuery}`
                );
                if (!response.ok) throw new Error(`Recommendations request failed (${response.status})`);
                const recommendations = await response.json();
                if (isCurrentRequest) {
                    setRecommendedAttractions(Array.isArray(recommendations) ? recommendations : []);
                }
            } catch (error) {
                console.error('Failed to load attraction recommendations:', error);
            }
        };

        fetchRecommendations();
        return () => {
            isCurrentRequest = false;
        };
    }, [routePlacesParam]);

    const openPopularDestination = useCallback((place) => {
        setExpandId(place._id);
        logClick(place);
        if (!place.weatherInfo) {
            fetchWeather(place.latitude, place.longitude, place._id, place.attraction_name);
        }

        const index = prioritizedAttractions.findIndex(item => String(item._id) === String(place._id));
        if (index >= 0) {
            setTimeout(() => {
                attractionListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
            }, 100);
        }
    }, [prioritizedAttractions, fetchWeather, logClick]);

    const renderItem = useCallback(({ item, index }) => (
        <AttractionCard
            item={item}
            index={index}
            isRecommended={isRecommendedAttraction(item)}
            isExpanded={expandId === item._id}
            onExpand={setExpandId}
            onFetchWeather={fetchWeather}
            onLogClick={logClick}
            onAddToTasks={addToTasks}
            onDetails={(place) => navigation.navigate('AttractionDetails', { place, dayID: Route.params?.dayID })}
            onOpenMap={handleOpenMap}
            isDark={isDark}
            isSaved={savedIds.has(String(item._id))}
            onSave={toggleSave}
            onBookRide={setRidePlace}
        />
    ), [expandId, fetchWeather, logClick, addToTasks, handleOpenMap, isDark, savedIds, toggleSave, recommendedAttractionIds, recommendedAttractionNames]);

    const categoryChips = [
        { key: 'All', label: 'All', icon: 'auto-awesome' },
        { key: 'Cultural', label: 'Cultural & Ancient', icon: 'temple-buddhist' },
        { key: 'Nature', label: 'Wildlife & Nature', icon: 'park' },
        { key: 'Entertain', label: 'Scenic & Leisure', icon: 'landscape' },
    ];

    return (
        <SafeAreaProvider>
            <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'right', 'left', 'bottom']}>
                <ScenicBackground source={STITCH_IMAGES.culturalTriangle} />
                <ScreenHeader title="Attractions" subtitle="Voyage Ceylon" mode="stack" />

                <FlatList
                    ref={attractionListRef}
                    data={prioritizedAttractions}
                    extraData={`${expandId}-${recommendedAttractions.length}-${attraction.length}`}
                    keyExtractor={(item, index) => `${item._id ? item._id.toString() : (item.attraction_name || 'attraction')}-${item._isRecommended ? 'rec' : 'all'}-${index}`}
                    renderItem={renderItem}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    initialNumToRender={4}
                    updateCellsBatchingPeriod={100}
                    showsVerticalScrollIndicator={false}
                    onScrollToIndexFailed={({ index, averageItemLength }) => {
                        attractionListRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: true });
                        setTimeout(() => {
                            attractionListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
                        }, 100);
                    }}
                    contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 96 }}
                    ListHeaderComponent={
                        <View style={{ paddingTop: 14 }}>
                            {/* Editorial Header Intro */}
                            <View className="flex-row items-center justify-between mb-2">
                                <View className="flex-row items-center gap-1.5">
                                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(254,166,25,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                                        <MaterialIcons name="explore" size={14} color={COLORS.secondary} />
                                    </View>
                                    <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.secondary, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                                        Wanderlust Sri Lanka
                                    </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, backgroundColor: isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.85)' }}>
                                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#10B981' }} />
                                    <Text style={{ fontSize: 10, fontWeight: '700', color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                                        {prioritizedAttractions.length} Curated Sites
                                    </Text>
                                </View>
                            </View>

                            <Text style={{ fontSize: 25, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, letterSpacing: -0.4, lineHeight: 31, marginBottom: 14 }}>
                                Sacred Wonders &{'\n'}Untamed Sanctuaries
                            </Text>

                            {/* Frosted Search Bar */}
                            <View
                                style={[
                                    {
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        backgroundColor: isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.92)',
                                        borderRadius: 18,
                                        paddingHorizontal: 14,
                                        paddingVertical: 10,
                                        gap: 10,
                                        borderWidth: 1,
                                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
                                    },
                                    SHADOWS.card,
                                ]}
                            >
                                <MaterialIcons name="search" size={21} color={COLORS.primaryContainer} />
                                <TextInput
                                    value={search}
                                    placeholder="Search heritage sites, waterfalls, temples..."
                                    placeholderTextColor={COLORS.outline}
                                    style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                                    onChangeText={setSearch}
                                />
                                {search ? (
                                    <TouchableOpacity onPress={() => setSearch('')}>
                                        <MaterialIcons name="close" size={18} color={COLORS.outline} />
                                    </TouchableOpacity>
                                ) : null}
                            </View>

                            {/* Category Pills */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={{ marginHorizontal: -18, marginTop: 14 }}
                                contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingVertical: 4 }}
                            >
                                {categoryChips.map((chip) => {
                                    const active = selected === chip.key;
                                    return (
                                        <TouchableOpacity
                                            key={chip.key}
                                            onPress={() => setSelected(chip.key)}
                                            activeOpacity={0.85}
                                            style={[
                                                {
                                                    flexDirection: 'row',
                                                    alignItems: 'center',
                                                    gap: 6,
                                                    paddingHorizontal: 14,
                                                    paddingVertical: 8,
                                                    borderRadius: 9999,
                                                    backgroundColor: active
                                                        ? COLORS.primary
                                                        : isDark
                                                        ? 'rgba(30,41,59,0.88)'
                                                        : 'rgba(255,255,255,0.9)',
                                                    borderWidth: 1,
                                                    borderColor: active ? COLORS.primary : 'rgba(255,255,255,0.85)',
                                                },
                                                SHADOWS.subtle,
                                            ]}
                                        >
                                            <MaterialIcons
                                                name={chip.icon}
                                                size={15}
                                                color={active ? '#ffffff' : COLORS.primaryContainer}
                                            />
                                            <Text
                                                style={{
                                                    fontSize: 12,
                                                    fontWeight: '700',
                                                    color: active ? '#ffffff' : isDark ? '#E2E8F0' : COLORS.onSurfaceVariant,
                                                }}
                                            >
                                                {chip.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>

                            {/* Popular Destinations Spotlight */}
                            {populerDestination.length > 0 && (
                                <View style={{ marginTop: 18 }}>
                                    <View className="flex-row items-center justify-between mb-3">
                                        <View>
                                            <Text style={{ fontSize: 19, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                                                Popular Destinations
                                            </Text>
                                            <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                                                Top-rated historical & coastal marvels
                                            </Text>
                                        </View>
                                    </View>

                                    <FlatList
                                        horizontal
                                        data={populerDestination}
                                        keyExtractor={(item, index) => item._id ? `pop-${item._id}` : `pop-${index}`}
                                        initialNumToRender={3}
                                        maxToRenderPerBatch={3}
                                        showsHorizontalScrollIndicator={false}
                                        style={{ marginHorizontal: -18 }}
                                        contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}
                                        renderItem={({ item }) => (
                                            <TouchableOpacity
                                                onPress={() => openPopularDestination(item)}
                                                activeOpacity={0.9}
                                                style={[
                                                    {
                                                        width: 232,
                                                        height: 174,
                                                        borderRadius: 20,
                                                        overflow: 'hidden',
                                                        backgroundColor: '#E2E8F0',
                                                    },
                                                    SHADOWS.card,
                                                ]}
                                            >
                                                <ImageWithFallback source={{ uri: proxyImage(item.image_url) }} style={{ position: 'absolute', width: '100%', height: 174 }} resizeMode="cover" />
                                                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19, 27, 46, 0.36)', justifyContent: 'space-between', padding: 12 }}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.88)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9999 }}>
                                                            <MaterialIcons name="star" size={13} color="#F59E0B" />
                                                            <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.onSurface }}>{item.rating}</Text>
                                                        </View>
                                                    </View>
                                                    <View>
                                                        <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: COLORS.secondaryFixed, textTransform: 'uppercase' }}>
                                                            {item.city || item.province}
                                                        </Text>
                                                        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '800', color: '#ffffff', marginTop: 1 }}>
                                                            {item.attraction_name}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        )}
                                    />
                                </View>
                            )}

                            <View className="pt-5 pb-3">
                                <Text style={{ fontSize: 19, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                                    All Attractions
                                </Text>
                                <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                                    {prioritizedAttractions.length} places found
                                </Text>
                            </View>
                        </View>
                    }
                />

                <TouchableOpacity
                    onPress={() => handleOpenMap('https://www.google.com/maps/search/?api=1&query=Sri+Lanka+attractions')}
                    activeOpacity={0.9}
                    style={[
                        {
                            position: 'absolute',
                            bottom: 16,
                            left: 20,
                            right: 20,
                            height: 50,
                            borderRadius: 9999,
                            backgroundColor: COLORS.primaryContainer,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                        },
                        SHADOWS.floating,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Launch explorer map"
                >
                    <MaterialIcons name="map" size={19} color="#ffffff" />
                    <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '700' }}>Launch Explorer Map</Text>
                </TouchableOpacity>

                <BookRideSheet
                    visible={!!ridePlace}
                    onClose={() => setRidePlace(null)}
                    destination={ridePlace ? {
                        name: ridePlace.attraction_name,
                        latitude: ridePlace.latitude ?? null,
                        longitude: ridePlace.longitude ?? null,
                    } : null}
                    isDark={isDark}
                />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}