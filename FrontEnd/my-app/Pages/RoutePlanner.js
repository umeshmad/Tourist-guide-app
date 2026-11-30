import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView, TextInput,
    FlatList, ActivityIndicator, Alert, Linking, Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import '../global.css';
import BASE_URL from '../../../BackEnd/config.js';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import ImageWithFallback from '../components/ImageWithFallback';
import BookRideSheet from '../components/BookRideSheet';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// ── Helpers ──────────────────────────────────────────────────────────────────
const proxyImage = (raw) => {
    if (!raw) return null;
    const u = String(raw).replace(/^["']|["']$/g, '').trim();
    return u.startsWith('//') ? 'https:' + u : u || null;
};

const TYPE_META = {
    attraction: { icon: 'place',      color: COLORS.primary,   bg: COLORS.primaryFixed,   darkColor: '#93C5FD', darkBg: 'rgba(30,64,175,0.28)'  },
    hotel:      { icon: 'hotel',      color: COLORS.tertiary,  bg: COLORS.tertiaryFixed,  darkColor: '#6EE7B7', darkBg: 'rgba(0,86,58,0.28)'    },
    restaurant: { icon: 'restaurant', color: COLORS.secondary, bg: COLORS.secondaryFixed, darkColor: '#FCD34D', darkBg: 'rgba(133,83,0,0.28)'   },
};

const getMeta = (type, isDark) => {
    const m = TYPE_META[type] || TYPE_META.attraction;
    return { icon: m.icon, color: isDark ? m.darkColor : m.color, bg: isDark ? m.darkBg : m.bg };
};

const formatDuration = (min) => {
    if (!min) return '';
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60), m = min % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const getPlaceName = (item) =>
    item.attraction_name || item.hotel_name || item.restaurant_name || '—';

// ── Autocomplete Dropdown ─────────────────────────────────────────────────────
function AutocompleteInput({ value, placeholder, dotIcon, dotColor, isDark, onSelect, onTextChange, onClear }) {
    const [text, setText] = useState(value?.name || '');
    const [suggestions, setSuggestions] = useState([]);
    const [busy, setBusy] = useState(false);
    const timer = useRef(null);
    const cardBg  = isDark ? 'rgba(30,41,59,0.95)' : '#fff';
    const border   = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(196,197,213,0.4)';

    const search = (q) => {
        setText(q);
        onTextChange?.(q);
        if (q.trim().length < 2) { setSuggestions([]); return; }
        clearTimeout(timer.current);
        timer.current = setTimeout(async () => {
            setBusy(true);
            try {
                const r = await fetch(`${BASE_URL}/route/search?q=${encodeURIComponent(q.trim())}`);
                const d = await r.json();
                setSuggestions(Array.isArray(d) ? d : []);
            } catch { setSuggestions([]); }
            finally { setBusy(false); }
        }, 300);
    };

    const pick = (item) => {
        setText(item.name);
        setSuggestions([]);
        onSelect(item);
    };

    const clear = () => { setText(''); setSuggestions([]); onClear(); };

    return (
        <View>
            <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 10,
                backgroundColor: cardBg, borderRadius: 14,
                borderWidth: 1, borderColor: border,
                paddingHorizontal: 12, paddingVertical: 10,
            }}>
                <MaterialIcons name={dotIcon} size={20} color={dotColor} />
                <TextInput
                    value={text}
                    onChangeText={search}
                    onSubmitEditing={() => setSuggestions([])}
                    onBlur={() => setTimeout(() => setSuggestions([]), 180)}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.outline}
                    style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                    returnKeyType="search"
                />
                {busy && <ActivityIndicator size="small" color={COLORS.primary} />}
                {text.length > 0 && !busy && (
                    <TouchableOpacity onPress={clear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <MaterialIcons name="close" size={16} color={COLORS.outline} />
                    </TouchableOpacity>
                )}
            </View>

            {suggestions.length > 0 && (
                <View style={[{
                    backgroundColor: cardBg, borderRadius: 14, marginTop: 3, maxHeight: 210,
                    borderWidth: 1, borderColor: border, overflow: 'hidden', zIndex: 99,
                }, SHADOWS.card]}>
                    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                        {suggestions.map((item) => {
                            const m = getMeta(item.type, isDark);
                            return (
                                <TouchableOpacity
                                    key={String(item._id)}
                                    onPress={() => pick(item)}
                                    style={{
                                        flexDirection: 'row', alignItems: 'center', gap: 10,
                                        paddingHorizontal: 14, paddingVertical: 10,
                                        borderBottomWidth: 1, borderBottomColor: border,
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <View style={{
                                        width: 30, height: 30, borderRadius: 15,
                                        backgroundColor: m.bg, alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <MaterialIcons name={m.icon} size={15} color={m.color} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                                            {item.name}
                                        </Text>
                                        <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                                            {item.city} · {item.type}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            )}
        </View>
    );
}

// ── Compact Place Card (vertical list, 5 visible) ────────────────────────────
function PlaceCard({ item, type, rank, isDark, isAdded, onOpenPlace, onAddToPlan, onBookRide }) {
    const m = getMeta(type, isDark);
    const name   = getPlaceName(item);
    const image  = proxyImage(item.image_url || item.image_url_1);
    const rating = item.rating || item.star_rating;
    const border  = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.35)';
    const cardBg  = isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.95)';

    const openMap = () => {
        const lat = item.latitude, lon = item.longitude;
        if (lat && lon) Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`);
    };

    return (
        <View style={[{
            backgroundColor: cardBg, borderRadius: 16, borderWidth: 1, borderColor: border,
            flexDirection: 'row', alignItems: 'center', marginBottom: 8, overflow: 'hidden',
        }, !isDark && SHADOWS.subtle]}>
            {/* Tappable area: Rank + Thumbnail + Info → redirects to expanded view */}
            <TouchableOpacity
                onPress={() => onOpenPlace?.(item, type)}
                activeOpacity={0.8}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
            >
                <View style={{
                    width: 34, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: m.bg, alignSelf: 'stretch',
                }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: m.color }}>{rank}</Text>
                </View>

                {image ? (
                    <ImageWithFallback
                        source={{ uri: image }}
                        style={{ width: 64, height: 68 }}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={{ width: 64, height: 68, backgroundColor: m.bg, alignItems: 'center', justifyContent: 'center' }}>
                        <MaterialIcons name={m.icon} size={26} color={m.color} />
                    </View>
                )}

                <View style={{ flex: 1, paddingHorizontal: 9, paddingVertical: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                        {name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                        {rating && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                <MaterialIcons name="star" size={12} color="#F59E0B" />
                                <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#E2E8F0' : COLORS.onSurface }}>{rating}</Text>
                            </View>
                        )}
                        {item.distFromRouteKm != null && (
                            <Text style={{ fontSize: 11, color: isDark ? '#64748B' : COLORS.outline }}>
                                · {item.distFromRouteKm} km
                            </Text>
                        )}
                    </View>
                    {item.city && (
                        <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }} numberOfLines={1}>
                            {item.city}
                        </Text>
                    )}
                </View>
            </TouchableOpacity>

            {/* Add to Plan, Ride & Map buttons */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 6, gap: 2 }}>
                <TouchableOpacity
                    onPress={() => onAddToPlan?.(item, type)}
                    style={{
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: isAdded
                            ? (isDark ? 'rgba(16,185,129,0.22)' : '#D1FAE5')
                            : (isDark ? 'rgba(30,64,175,0.3)' : COLORS.primaryFixed),
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 2,
                    }}
                    activeOpacity={0.75}
                >
                    <MaterialIcons
                        name={isAdded ? 'check' : 'add'}
                        size={14}
                        color={isAdded ? '#059669' : (isDark ? COLORS.primaryFixedDim : COLORS.primary)}
                    />
                    <Text style={{ fontSize: 10, fontWeight: '800', color: isAdded ? '#059669' : (isDark ? COLORS.primaryFixedDim : COLORS.primary) }}>
                        {isAdded ? 'Added' : 'Plan'}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => onBookRide?.({ name, latitude: item.latitude, longitude: item.longitude })}
                    style={{ padding: 6, justifyContent: 'center' }}
                    activeOpacity={0.7}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                >
                    <MaterialIcons name="local-taxi" size={18} color={COLORS.secondary} />
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={openMap}
                    style={{ padding: 6, justifyContent: 'center' }}
                    activeOpacity={0.7}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                >
                    <MaterialIcons name="directions" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function RoutePlanner() {
    const navigation = useNavigation();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    // stops[0] = origin, stops[-1] = destination, middle ones are waypoints
    const [stops, setStops] = useState([
        { name: '', latitude: null, longitude: null, city: null, type: null },
        { name: '', latitude: null, longitude: null, city: null, type: null },
    ]);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [activeTab, setActiveTab] = useState('attractions');
    const [bufferKm, setBufferKm] = useState(10);
    const [rideTarget, setRideTarget] = useState(null);
    const [addedPlanNames, setAddedPlanNames] = useState(new Set());

    useEffect(() => {
        AsyncStorage.getItem('task_day_1')
            .then((saved) => {
                const tasks = saved ? JSON.parse(saved) : [];
                setAddedPlanNames(new Set(tasks.map((t) => getPlaceName(t)).filter(Boolean)));
            })
            .catch(() => {});
    }, []);

    const addToScheduler = useCallback(async (item) => {
        try {
            const storageKey = 'task_day_1';
            const saved = await AsyncStorage.getItem(storageKey);
            const tasks = saved ? JSON.parse(saved) : [];
            const name = getPlaceName(item);
            if (!tasks.some((t) => getPlaceName(t) === name)) {
                tasks.push(item);
                await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
            }
            setAddedPlanNames((prev) => new Set([...prev, name]));
        } catch (err) {
            Alert.alert('Error', 'Could not add place to schedule.');
        }
    }, []);

    const openPlaceExpanded = useCallback((item, type) => {
        if (type === 'hotel') {
            navigation.navigate('Hotels', { hotel: item });
        } else if (type === 'restaurant') {
            navigation.navigate('Resturants', { resturant: item });
        } else {
            navigation.navigate('Attraction', { selectAttraction: item });
        }
    }, [navigation]);

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.93)';
    const border  = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    // Update a stop at a specific index
    const updateStop = useCallback((index, data) => {
        setStops(prev => prev.map((s, i) => i === index ? { ...s, ...data } : s));
    }, []);

    // Insert a new empty stop BEFORE the last stop (destination)
    const insertStopBefore = (beforeIndex) => {
        setStops(prev => [
            ...prev.slice(0, beforeIndex),
            { name: '', latitude: null, longitude: null, city: null, type: null },
            ...prev.slice(beforeIndex),
        ]);
    };

    // Remove a middle stop
    const removeStop = (index) => {
        if (stops.length <= 2) return;
        setStops(prev => prev.filter((_, i) => i !== index));
    };

    const planRoute = async () => {
        const valid = stops
            .filter(s => s.name && s.name.trim())
            .map(s => ({ ...s, name: s.name.trim() }));
        if (valid.length < 2) {
            Alert.alert('Add stops', 'Please enter at least a start and end stop.');
            return;
        }
        setLoading(true);
        setResult(null);
        try {
            const r = await fetch(`${BASE_URL}/route/plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ stops: valid, bufferKm }),
            });
            const data = await r.json();
            if (!r.ok) throw new Error(data.error || 'Route planning failed');
            setResult(data);
        } catch (err) {
            Alert.alert('Route error', err.message);
        } finally {
            setLoading(false);
        }
    };

    const activePlaces  = result ? result.placesAlongRoute[activeTab] : [];
    const tabCounts = result ? {
        attractions: result.placesAlongRoute.attractions.length,
        hotels:      result.placesAlongRoute.hotels.length,
        restaurants: result.placesAlongRoute.restaurants.length,
    } : {};

    // Dot styles for each stop row
    const dotIcon  = (i) => i === 0 ? 'trip-origin' : i === stops.length - 1 ? 'location-on' : 'radio-button-on';
    const dotColor = (i) => i === 0 ? COLORS.primary : i === stops.length - 1 ? COLORS.error : COLORS.secondary;

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={{ flex: 1, backgroundColor: isDark ? '#0F172A' : '#FAF8FF' }}
                edges={['top', 'left', 'right', 'bottom']}
            >
                <ScenicBackground source={STITCH_IMAGES.sigiriya} />
                <ScreenHeader title="Route Planner" subtitle="Plan your journey" mode="stack" />

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 100 }}
                >
                    {/* ── Stops builder ── */}
                    <View style={[{
                        backgroundColor: cardBg, borderRadius: 22, borderWidth: 1,
                        borderColor: border, padding: 14, marginBottom: 12,
                    }, !isDark && SHADOWS.card]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                            <MaterialIcons name="alt-route" size={19} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                            <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                                Your Stops
                            </Text>
                            <View style={{
                                marginLeft: 'auto', backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3,
                            }}>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                                    {stops.length} stops
                                </Text>
                            </View>
                        </View>

                        {stops.map((stop, index) => (
                            <View key={index}>
                                {/* Stop input row */}
                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 0 }}>
                                    {/* Timeline */}
                                    <View style={{ alignItems: 'center', paddingTop: 12, width: 20 }}>
                                        <MaterialIcons name={dotIcon(index)} size={18} color={dotColor(index)} />
                                        {index < stops.length - 1 && (
                                            <View style={{ width: 2, flex: 1, minHeight: 16, backgroundColor: 'rgba(30,64,175,0.2)', marginTop: 4 }} />
                                        )}
                                    </View>

                                    {/* Input + remove button */}
                                    <View style={{ flex: 1, marginBottom: 4 }}>
                                        <AutocompleteInput
                                            value={stop}
                                            placeholder={
                                                index === 0 ? 'Start — search a place…'
                                                : index === stops.length - 1 ? 'End — search a place…'
                                                : `Stop ${index} — search a place…`
                                            }
                                            dotIcon={dotIcon(index)}
                                            dotColor={dotColor(index)}
                                            isDark={isDark}
                                            onSelect={(data) => updateStop(index, data)}
                                            onTextChange={(txt) => updateStop(index, { name: txt, latitude: null, longitude: null, city: null, type: null })}
                                            onClear={() => updateStop(index, { name: '', latitude: null, longitude: null, city: null, type: null })}
                                        />
                                    </View>

                                    {/* Remove button for middle stops only */}
                                    {index > 0 && index < stops.length - 1 ? (
                                        <TouchableOpacity
                                            onPress={() => removeStop(index)}
                                            style={{
                                                width: 30, height: 30, borderRadius: 15, marginTop: 8,
                                                backgroundColor: isDark ? 'rgba(239,68,68,0.15)' : '#FEF2F2',
                                                alignItems: 'center', justifyContent: 'center',
                                            }}
                                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                            <MaterialIcons name="remove" size={16} color={COLORS.error} />
                                        </TouchableOpacity>
                                    ) : (
                                        <View style={{ width: 30 }} />
                                    )}
                                </View>

                                {/* ➕ Add stop button between this stop and the next */}
                                {index < stops.length - 1 && (
                                    <TouchableOpacity
                                        onPress={() => insertStopBefore(index + 1)}
                                        activeOpacity={0.75}
                                        style={{
                                            flexDirection: 'row', alignItems: 'center', gap: 6,
                                            paddingVertical: 5, paddingLeft: 28, marginBottom: 4,
                                        }}
                                    >
                                        <View style={{
                                            width: 22, height: 22, borderRadius: 11,
                                            backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                            alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <MaterialIcons name="add" size={15} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                        </View>
                                        <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                                            Add stop here
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        ))}
                    </View>

                    {/* ── Buffer radius row ── */}
                    <View style={[{
                        backgroundColor: cardBg, borderRadius: 16, borderWidth: 1, borderColor: border,
                        padding: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8,
                    }, !isDark && SHADOWS.subtle]}>
                        <MaterialIcons name="radar" size={17} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                        <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#E2E8F0' : COLORS.onSurface }}>
                            Radius
                        </Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                            style={{ marginLeft: 'auto' }}
                            contentContainerStyle={{ gap: 6, flexDirection: 'row' }}>
                            {[5, 10, 15, 20].map(km => (
                                <TouchableOpacity
                                    key={km} onPress={() => setBufferKm(km)}
                                    style={{
                                        paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999,
                                        backgroundColor: bufferKm === km ? COLORS.primary
                                            : isDark ? 'rgba(255,255,255,0.1)' : COLORS.surfaceContainerHigh,
                                    }}
                                >
                                    <Text style={{ fontSize: 12, fontWeight: '700', color: bufferKm === km ? '#fff' : isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                                        {km} km
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* ── Plan button ── */}
                    <TouchableOpacity
                        onPress={planRoute}
                        disabled={loading}
                        activeOpacity={0.88}
                        style={[{
                            backgroundColor: COLORS.primary, borderRadius: 999, paddingVertical: 14,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                            gap: 8, marginBottom: 20, opacity: loading ? 0.75 : 1,
                        }, SHADOWS.floating]}
                    >
                        {loading
                            ? <ActivityIndicator size="small" color="#fff" />
                            : <MaterialIcons name="alt-route" size={19} color="#fff" />
                        }
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>
                            {loading ? 'Planning route…' : 'Find Route & Places'}
                        </Text>
                    </TouchableOpacity>

                    {/* ── Results ── */}
                    {result && (
                        <>
                            {/* Route summary pill */}
                            <View style={[{
                                backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                                borderRadius: 18, padding: 14, marginBottom: 14,
                                borderWidth: 1, borderColor: isDark ? 'rgba(184,196,255,0.2)' : 'rgba(0,40,142,0.15)',
                            }, !isDark && SHADOWS.card]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                                            Total Route
                                        </Text>
                                        <Text style={{ fontSize: 20, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginTop: 2 }}>
                                            {result.route.totalDistanceKm} km · {formatDuration(result.route.totalDurationMin)}
                                        </Text>
                                    </View>
                                    <View style={{ gap: 3, alignItems: 'flex-end' }}>
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                                            📍 {result.placesAlongRoute.attractions.length} attractions
                                        </Text>
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary }}>
                                            🏨 {result.placesAlongRoute.hotels.length} hotels
                                        </Text>
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.secondaryContainer : COLORS.secondary }}>
                                            🍽️ {result.placesAlongRoute.restaurants.length} restaurants
                                        </Text>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setRideTarget({
                                        pickup: result.stops?.[0],
                                        destination: result.stops?.[result.stops.length - 1],
                                    })}
                                    activeOpacity={0.85}
                                    style={{
                                        marginTop: 12,
                                        backgroundColor: isDark ? 'rgba(15,23,42,0.75)' : '#FFFFFF',
                                        borderRadius: 12,
                                        paddingVertical: 9,
                                        paddingHorizontal: 14,
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 7,
                                    }}
                                >
                                    <MaterialIcons name="local-taxi" size={17} color={COLORS.secondary} />
                                    <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                                        Book Uber
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Stop breakdown */}
                            <View style={[{
                                backgroundColor: cardBg, borderRadius: 18, borderWidth: 1,
                                borderColor: border, padding: 14, marginBottom: 14,
                            }, !isDark && SHADOWS.card]}>
                                <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginBottom: 10 }}>
                                    Journey Breakdown
                                </Text>
                                {result.stops.map((stop, i) => (
                                    <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: i < result.stops.length - 1 ? 0 : 0 }}>
                                        <View style={{ alignItems: 'center', width: 22 }}>
                                            <View style={{
                                                width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
                                                backgroundColor: i === 0 ? COLORS.primary : i === result.stops.length - 1 ? COLORS.error : COLORS.secondary,
                                            }}>
                                                <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{i + 1}</Text>
                                            </View>
                                            {i < result.stops.length - 1 && (
                                                <View style={{ width: 2, flex: 1, minHeight: 28, backgroundColor: 'rgba(30,64,175,0.18)', marginVertical: 3 }} />
                                            )}
                                        </View>
                                        <View style={{ flex: 1, paddingBottom: 2 }}>
                                            <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                                                {stop.name}
                                            </Text>
                                            {stop.legDistanceKm != null && (
                                                <Text style={{ fontSize: 11, color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontWeight: '700', marginTop: 2, marginBottom: 4 }}>
                                                    ↓ {stop.legDistanceKm} km · {formatDuration(stop.legDurationMin)}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                ))}
                            </View>

                            {/* Tab bar */}
                            <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface, marginBottom: 10 }}>
                                Places Along Your Route
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
                                {[
                                    { key: 'attractions', label: 'Attractions', icon: 'place' },
                                    { key: 'hotels',      label: 'Hotels',      icon: 'hotel' },
                                    { key: 'restaurants', label: 'Dining',      icon: 'restaurant' },
                                ].map(tab => {
                                    const active = activeTab === tab.key;
                                    const count  = tabCounts[tab.key] ?? 0;
                                    const m = getMeta(tab.key.replace('s', '').replace('attraction', 'attraction'), isDark);
                                    return (
                                        <TouchableOpacity
                                            key={tab.key}
                                            onPress={() => setActiveTab(tab.key)}
                                            activeOpacity={0.85}
                                            style={[{
                                                flex: 1, borderRadius: 999, paddingVertical: 8,
                                                flexDirection: 'row', alignItems: 'center',
                                                justifyContent: 'center', gap: 4,
                                                backgroundColor: active ? COLORS.primary
                                                    : isDark ? 'rgba(30,41,59,0.88)' : 'rgba(255,255,255,0.9)',
                                                borderWidth: 1,
                                                borderColor: active ? COLORS.primary : border,
                                            }, SHADOWS.subtle]}
                                        >
                                            <MaterialIcons name={tab.icon} size={13} color={active ? '#fff' : isDark ? '#94A3B8' : COLORS.onSurfaceVariant} />
                                            <Text style={{ fontSize: 11, fontWeight: '800', color: active ? '#fff' : isDark ? '#E2E8F0' : COLORS.onSurfaceVariant }}>
                                                {tab.label}
                                            </Text>
                                            <View style={{
                                                backgroundColor: active ? 'rgba(255,255,255,0.25)' : isDark ? 'rgba(255,255,255,0.1)' : COLORS.surfaceContainerHigh,
                                                borderRadius: 999, paddingHorizontal: 5, paddingVertical: 1,
                                                minWidth: 20, alignItems: 'center',
                                            }}>
                                                <Text style={{ fontSize: 10, fontWeight: '800', color: active ? '#fff' : isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                                                    {count}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {/* ── Vertical place list — 5 cards visible, scrollable ── */}
                            {activePlaces.length === 0 ? (
                                <View style={[{
                                    backgroundColor: cardBg, borderRadius: 18, borderWidth: 1,
                                    borderColor: border, padding: 28, alignItems: 'center',
                                }, !isDark && SHADOWS.card]}>
                                    <MaterialIcons name="search-off" size={34} color={COLORS.outline} />
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 10, textAlign: 'center' }}>
                                        No {activeTab} found within {bufferKm} km of this route.{'\n'}Try a larger radius.
                                    </Text>
                                </View>
                            ) : (
                                /* Fixed-height scroll box showing exactly 5 cards */
                                <View style={{
                                    height: 5 * 84,          // 5 cards × 84px each
                                    borderRadius: 18,
                                    overflow: 'hidden',
                                    borderWidth: 1,
                                    borderColor: border,
                                    backgroundColor: isDark ? 'rgba(15,23,42,0.5)' : 'rgba(255,255,255,0.4)',
                                }}>
                                    <ScrollView
                                        showsVerticalScrollIndicator={true}
                                        contentContainerStyle={{ padding: 8 }}
                                        nestedScrollEnabled={true}
                                    >
                                        {activePlaces.map((item, i) => {
                                            const cardType = activeTab === 'attractions' ? 'attraction' : activeTab === 'hotels' ? 'hotel' : 'restaurant';
                                            return (
                                                <PlaceCard
                                                    key={String(item._id) + i}
                                                    item={item}
                                                    type={cardType}
                                                    rank={i + 1}
                                                    isDark={isDark}
                                                    isAdded={addedPlanNames.has(getPlaceName(item))}
                                                    onOpenPlace={openPlaceExpanded}
                                                    onAddToPlan={addToScheduler}
                                                    onBookRide={(dest) => setRideTarget({ pickup: result.stops?.[0], destination: dest })}
                                                />
                                            );
                                        })}
                                    </ScrollView>
                                </View>
                            )}
                        </>
                    )}
                </ScrollView>

                <BookRideSheet
                    visible={!!rideTarget}
                    onClose={() => setRideTarget(null)}
                    pickup={rideTarget?.pickup}
                    destination={rideTarget?.destination}
                    isDark={isDark}
                />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
