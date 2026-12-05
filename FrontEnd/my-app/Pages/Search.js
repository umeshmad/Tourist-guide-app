import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import '../global.css';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import { isLocationEnable } from './locationPref';
import { getSearchRadius } from './searchRadius';
import { getUserEmail, logBehaviour } from '../utils/prefUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export default function Search() {
    const navigation = useNavigation();
    const route = useRoute();
    const dayID = route.params?.dayID;
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [search, setsearch] = useState('');
    const [searchResults, setSearchResults] = useState({ attractions: [], hotels: [], restaurants: [] });
    const [loading, setLoading] = useState(false);
    const [popular, setPopular] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [userEmail, setUserEmail] = useState(null);
    const [searchFocused, setSearchFocused] = useState(false);
    const [suggestionsLoading, setSuggestionsLoading] = useState(true);
    const [usingCurrentLocation, setUsingCurrentLocation] = useState(false);
    const [suggestionLocation, setSuggestionLocation] = useState(null);
    const [suggestionRadius, setSuggestionRadius] = useState(10);
    const [suggestionError, setSuggestionError] = useState(null);
    const [locationNotice, setLocationNotice] = useState(null);
    const recommendationRequestId = useRef(0);
    const travelAreaRef = useRef('');

    const loadRecommendations = useCallback(async () => {
        const requestId = ++recommendationRequestId.current;
        const isCurrentRequest = () => recommendationRequestId.current === requestId;

        setSuggestionsLoading(true);
        setSuggestions([]);
        setSuggestionError(null);
        setUsingCurrentLocation(false);
        setSuggestionLocation(null);
        setLocationNotice(null);
        travelAreaRef.current = '';

        try {
            const email = await getUserEmail();
            if (!isCurrentRequest()) return;
            setUserEmail(email);

            let locationQuery = '';
            let locationName = null;
            let locationMessage = null;
            let radius = 10;

            try {
                const enabled = await isLocationEnable();
                if (enabled) {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
                        const latitude = loc?.coords?.latitude;
                        const longitude = loc?.coords?.longitude;

                        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
                            radius = Math.min(Math.max(Number(await getSearchRadius()) || 10, 1), 100);
                            if (!isCurrentRequest()) return;
                            setUsingCurrentLocation(true);
                            setSuggestionRadius(radius);

                            try {
                                const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
                                const address = addresses?.[0];
                                locationName = address?.city || address?.district || address?.subregion || address?.region || '';
                            } catch (error) {
                                console.warn('Could not identify the current area for recommendations:', error);
                                locationName = '';
                            }
                            if (!isCurrentRequest()) return;
                            travelAreaRef.current = locationName;
                            setSuggestionLocation(locationName || 'your location');
                            locationQuery = `&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&radius=${encodeURIComponent(radius)}`;
                            if (locationName) locationQuery += `&area=${encodeURIComponent(locationName)}`;
                        }
                    } else {
                        locationMessage = 'Allow location access to see recommendations near you.';
                    }
                } else {
                    locationMessage = 'Turn on Location Services in app settings to see nearby recommendations.';
                }
            } catch (error) {
                console.warn('Could not get the current location for recommendations:', error);
                locationMessage = 'Could not get your location. Check location permission and try again.';
            }

            if (!isCurrentRequest()) return;

            if (locationQuery || email) {
                const response = await fetch(
                    `${BASE_URL}/recommendations/personal?email=${encodeURIComponent(email || '')}${locationQuery}`
                );
                if (!response.ok) throw new Error(`Recommendations request failed (${response.status})`);
                const data = await response.json();
                if (isCurrentRequest()) {
                    const list = Array.isArray(data) ? data : [];
                    const sorted = [...list].sort((a, b) => {
                        const aSug = Boolean(a?.preferenceMatch || (a?.preferenceScore != null && a.preferenceScore > 0));
                        const bSug = Boolean(b?.preferenceMatch || (b?.preferenceScore != null && b.preferenceScore > 0));
                        return Number(bSug) - Number(aSug);
                    });
                    setSuggestions(sorted);
                }
            } else {
                setLocationNotice(locationMessage || 'Enable location access to see places near you.');
            }
        } catch (error) {
            console.error('Failed to load recommendations:', error);
            if (isCurrentRequest()) {
                setSuggestions([]);
                setSuggestionError('Could not load recommendations. Please try again.');
            }
        } finally {
            if (isCurrentRequest()) setSuggestionsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        fetch(`${BASE_URL}/popular`)
            .then(res => res.json())
            .then(data => {
                if (isMounted) setPopular(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (isMounted) setPopular([]);
            });

        loadRecommendations();
        return () => {
            isMounted = false;
            recommendationRequestId.current += 1;
        };
    }, [loadRecommendations]);

    const fetchSearchResults = async (query) => {
        try {
            if (!query) {
                setSearchResults({ attractions: [], hotels: [], restaurants: [] });
                return;
            }
            const emailParam = userEmail ? `&email=${encodeURIComponent(userEmail)}` : '';
            const areaParam = travelAreaRef.current ? `&area=${encodeURIComponent(travelAreaRef.current)}` : '';
            const res = await fetch(`${BASE_URL}/Search/All?q=${encodeURIComponent(query)}${emailParam}${areaParam}`);
            const data = await res.json();
            setSearchResults(data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchHotelsNearMe = async () => {
        try {
            const Enable = await isLocationEnable();
            if (!Enable) {
                Alert.alert(
                    "Location Service off",
                    "Turn on Location Services in Permissions & Privacy to find hotels near you.",
                    [
                        { text: "Cancel", style: "cancel" },
                        { text: "Go to Settings", onPress: () => navigation.navigate("AppSettings") }
                    ]
                );
                return;
            }
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Denied", "Allow location access to find hotels near you.");
                return;
            }
            setLoading(true);
            const locationData = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { longitude, latitude } = locationData.coords;
            const radius = await getSearchRadius();
            const res = await fetch(`${BASE_URL}/Hotels/nearby?longitude=${longitude}&latitude=${latitude}&radius=${radius}`);
            const data = await res.json();
            navigation.navigate("Hotels", { hotels: data, dayID });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchResturantsNearMe = async () => {
        try {
            const Enable = await isLocationEnable();
            if (!Enable) {
                Alert.alert(
                    "Location Service off",
                    "Turn on Location Services in Permissions & Privacy to find restaurants near you.",
                    [
                        { text: "Cancel", style: "cancel" },
                        { text: "Go to Settings", onPress: () => navigation.navigate("AppSettings") }
                    ]
                );
                return;
            }
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Denied", "Allow location access to find restaurants near you.");
                return;
            }
            setLoading(true);
            const locationData = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { longitude, latitude } = locationData.coords;
            const radius = await getSearchRadius();
            const res = await fetch(`${BASE_URL}/Resturants/nearby?longitude=${longitude}&latitude=${latitude}&radius=${radius}`);
            const data = await res.json();
            navigation.navigate("Resturants", { resturant: data, dayID });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchAttractionsNearMe = async () => {
        try {
            const Enable = await isLocationEnable();
            if (!Enable) {
                Alert.alert(
                    "Location Service off",
                    "Turn on Location Services in Permissions & Privacy to find attractions near you.",
                    [
                        { text: "Cancel", style: "cancel" },
                        { text: "Go to Settings", onPress: () => navigation.navigate("AppSettings") }
                    ]
                );
                return;
            }
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Denied", "Allow location access to find attractions near you.");
                return;
            }
            setLoading(true);
            const locationData = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { longitude, latitude } = locationData.coords;
            const radius = Math.min(Math.max(Number(await getSearchRadius()) || 10, 1), 100);
            const res = await fetch(`${BASE_URL}/Attractions/nearby?longitude=${longitude}&latitude=${latitude}&radius=${radius}`);
            if (!res.ok) throw new Error(`Nearby attractions request failed (${res.status})`);
            const data = await res.json();
            if (!Array.isArray(data)) throw new Error('Nearby attractions response was not a list');
            if (data.length === 0) {
                Alert.alert("No attractions found", "There are no attractions with location data available nearby.");
                return;
            }
            navigation.navigate("Attraction", { place: data, dayID });
        } catch (err) {
            console.error('Failed to find attractions near the user:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleAttractionTap = (place) => {
        setSearchFocused(false);
        logBehaviour(userEmail, place, 'attraction', travelAreaRef.current);
        navigation.navigate("Attraction", { place, dayID });
    };

    const handleHotelTap = (hotel) => {
        logBehaviour(userEmail, hotel, 'hotel', travelAreaRef.current);
        navigation.navigate("Hotels", { hotels: [hotel], dayID });
    };

    const handleRestaurantTap = (r) => {
        logBehaviour(userEmail, r, 'restaurant', travelAreaRef.current);
        navigation.navigate("Resturants", { resturant: [r], dayID });
    };

    const hasResults =
        searchResults.attractions?.length > 0 ||
        searchResults.hotels?.length > 0 ||
        searchResults.restaurants?.length > 0;
    const showNearbySuggestions = searchFocused && !search.trim();

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.tropicalCoastline} />
                <ScreenHeader title="Discover" subtitle="SEARCH SRI LANKA" mode="stack" />

                {/* Header and Search */}
                <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                        Discover Paradise
                    </Text>
                    <Text style={{ marginTop: 2, marginBottom: 12, fontSize: 13, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant }}>
                        Find your next Sri Lankan escape
                    </Text>
                    <View style={[
                        {
                            flexDirection: 'row',
                            alignItems: 'center',
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor,
                            backgroundColor: cardBg,
                            paddingHorizontal: 16,
                            paddingVertical: 11,
                        },
                        !isDark && SHADOWS.subtle,
                    ]}>
                        <MaterialIcons name="search" size={20} color={isDark ? '#94a3b8' : COLORS.outline} />
                        <TextInput
                            placeholder="Search places, hotels, foods..."
                            placeholderTextColor={isDark ? '#94a3b8' : COLORS.outline}
                            style={{ paddingLeft: 10, fontSize: 14, flex: 1, color: isDark ? '#fff' : COLORS.onSurface }}
                            value={search}
                            onFocus={() => {
                                setSearchFocused(true);
                                loadRecommendations();
                            }}
                            onChangeText={(text) => {
                                setsearch(text);
                                fetchSearchResults(text);
                            }}
                        />
                        {search.length > 0 && (
                            <TouchableOpacity onPress={() => { setsearch(''); fetchSearchResults(''); }}>
                                <MaterialIcons name="close" size={18} color={isDark ? '#94a3b8' : COLORS.outline} />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* Search Results Dropdown */}
                {(hasResults || showNearbySuggestions) && (
                    <ScrollView
                        style={[
                            {
                                position: 'absolute',
                                top: 186,
                                left: 16,
                                right: 16,
                                zIndex: 50,
                                maxHeight: 310,
                                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                                borderRadius: 20,
                                borderWidth: 1,
                                borderColor,
                                paddingHorizontal: 10,
                            },
                            SHADOWS.floating,
                        ]}
                        keyboardShouldPersistTaps="handled"
                    >
                        {showNearbySuggestions && !hasResults && (
                            <View style={{ paddingHorizontal: 8, paddingTop: 12, paddingBottom: 8 }}>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase', marginBottom: 8 }}>
                                    {usingCurrentLocation
                                        ? `Near ${suggestionLocation || 'your location'}`
                                        : userEmail ? 'Suggested for you' : 'Nearby suggestions'}
                                </Text>
                                {usingCurrentLocation && suggestions[0]?.outsideRadius && (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginBottom: 6 }}>
                                        No attractions in range; showing the closest places outside {suggestionRadius} km.
                                    </Text>
                                )}
                                {suggestionsLoading ? (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 8 }}>Finding places near you...</Text>
                                ) : suggestions.length > 0 ? (
                                    suggestions.slice(0, 5).map((place, index) => (
                                        <TouchableOpacity
                                            key={`nearby-${place._id || index}`}
                                            onPress={() => handleAttractionTap(place)}
                                            style={{ borderBottomWidth: 1, borderBottomColor: borderColor, paddingVertical: 10 }}
                                        >
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '700' }}>
                                                {place.attraction_name}
                                            </Text>
                                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 12, marginTop: 2 }}>
                                                {place.city}
                                                {place.distanceKm != null
                                                    ? ` · ${place.distanceKm} km away${place.outsideRadius ? ` · outside ${suggestionRadius} km` : ''}`
                                                    : ''}
                                            </Text>
                                        </TouchableOpacity>
                                    ))
                                ) : suggestionError ? (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 8 }}>{suggestionError}</Text>
                                ) : usingCurrentLocation ? (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 8 }}>
                                        No attractions found within {suggestionRadius} km of {suggestionLocation || 'your location'}.
                                    </Text>
                                ) : (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 8 }}>
                                        {locationNotice || 'Enable location access to see places near you.'}
                                    </Text>
                                )}
                            </View>
                        )}

                        {searchResults.attractions?.length > 0 && (
                            <View style={{ paddingHorizontal: 8, paddingTop: 10 }}>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.secondary, textTransform: 'uppercase', marginBottom: 4 }}>Places</Text>
                                {searchResults.attractions.map((place, index) => (
                                    <TouchableOpacity
                                        key={`a-${index}`}
                                        onPress={() => handleAttractionTap(place)}
                                        style={{ borderBottomWidth: 1, borderBottomColor: borderColor, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '700' }}>{place.attraction_name}</Text>
                                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 12 }}>{place.city}</Text>
                                        </View>
                                        {place.preferenceMatch && (
                                            <View style={{ backgroundColor: COLORS.primaryFixed, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                                <MaterialIcons name="auto-awesome" size={11} color={COLORS.primary} />
                                                <Text style={{ color: COLORS.primary, fontSize: 10, fontWeight: '800' }}>For you</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {searchResults.hotels?.length > 0 && (
                            <View style={{ paddingHorizontal: 8, paddingTop: 10 }}>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase', marginBottom: 4 }}>Hotels</Text>
                                {searchResults.hotels.map((hotel, index) => (
                                    <TouchableOpacity
                                        key={`h-${index}`}
                                        onPress={() => handleHotelTap(hotel)}
                                        style={{ borderBottomWidth: 1, borderBottomColor: borderColor, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '700' }}>{hotel.hotel_name}</Text>
                                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 12 }}>{hotel.nearest_cities}</Text>
                                        </View>
                                        {hotel.preferenceMatch && (
                                            <View style={{ backgroundColor: COLORS.primaryFixed, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                                <MaterialIcons name="auto-awesome" size={11} color={COLORS.primary} />
                                                <Text style={{ color: COLORS.primary, fontSize: 10, fontWeight: '800' }}>For you</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {searchResults.restaurants?.length > 0 && (
                            <View style={{ paddingHorizontal: 8, paddingTop: 10, paddingBottom: 10 }}>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.tertiary, textTransform: 'uppercase', marginBottom: 4 }}>Food</Text>
                                {searchResults.restaurants.map((r, index) => (
                                    <TouchableOpacity
                                        key={`r-${index}`}
                                        onPress={() => handleRestaurantTap(r)}
                                        style={{ borderBottomWidth: 1, borderBottomColor: borderColor, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 14, fontWeight: '700' }}>{r.restaurant_name}</Text>
                                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 12 }}>{r.cuisine_type} · {r.city}</Text>
                                        </View>
                                        {r.preferenceMatch && (
                                            <View style={{ backgroundColor: COLORS.tertiaryFixed, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                                <MaterialIcons name="auto-awesome" size={11} color={COLORS.tertiary} />
                                                <Text style={{ color: COLORS.tertiary, fontSize: 10, fontWeight: '800' }}>For you</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </ScrollView>
                )}

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                    {/* Category Buttons */}
                    <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, gap: 10 }}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate("Hotels", { dayID })}>
                            <View style={{
                                backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                                height: 60,
                                borderRadius: 18,
                                justifyContent: 'center',
                                alignItems: 'center',
                                flexDirection: 'row',
                                gap: 6,
                            }}>
                                <MaterialIcons name="hotel" size={22} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800' }}>Hotels</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate("Resturants", { dayID })}>
                            <View style={{
                                backgroundColor: isDark ? 'rgba(0,86,58,0.28)' : COLORS.tertiaryFixed,
                                height: 60,
                                borderRadius: 18,
                                justifyContent: 'center',
                                alignItems: 'center',
                                flexDirection: 'row',
                                gap: 6,
                            }}>
                                <MaterialIcons name="restaurant" size={22} color={isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary} />
                                <Text style={{ color: isDark ? COLORS.tertiaryFixedDim : COLORS.tertiary, fontSize: 13, fontWeight: '800' }}>Foods</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate("Attraction", { dayID })}>
                            <View style={{
                                backgroundColor: isDark ? 'rgba(133,83,0,0.28)' : COLORS.secondaryFixed,
                                height: 60,
                                borderRadius: 18,
                                justifyContent: 'center',
                                alignItems: 'center',
                                flexDirection: 'row',
                                gap: 6,
                            }}>
                                <MaterialIcons name="place" size={22} color={isDark ? COLORS.secondaryFixedDim : COLORS.secondary} />
                                <Text style={{ color: isDark ? COLORS.secondaryFixedDim : COLORS.onSecondaryFixed, fontSize: 13, fontWeight: '800' }}>Places</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Popular Searches */}
                    <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>Popular Searches</Text>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                        <View style={{ flexDirection: 'row', paddingHorizontal: 16 }}>
                            {popular.map((place, index) => (
                                <TouchableOpacity
                                    key={index}
                                    onPress={() => handleAttractionTap(place)}
                                    style={[
                                        {
                                            borderRadius: 20,
                                            overflow: 'hidden',
                                            marginRight: 12,
                                            width: 176,
                                            height: 152,
                                        },
                                        !isDark && SHADOWS.card,
                                    ]}
                                >
                                    <ImageWithFallback
                                        source={{ uri: place.image_url }}
                                        style={{ width: '100%', height: 152 }}
                                        resizeMode="cover"
                                    />
                                    {(place.preferenceMatch || (place.preferenceScore != null && place.preferenceScore > 0)) && (
                                        <View style={{
                                            position: 'absolute',
                                            top: 10,
                                            left: 10,
                                            backgroundColor: COLORS.secondaryContainer,
                                            paddingHorizontal: 8,
                                            paddingVertical: 4,
                                            borderRadius: 999,
                                            zIndex: 10,
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 3,
                                        }}>
                                            <MaterialIcons name="auto-awesome" size={11} color={COLORS.onSecondaryFixed} />
                                            <Text style={{ color: COLORS.onSecondaryFixed, fontSize: 10, fontWeight: '800' }}>Suggested</Text>
                                        </View>
                                    )}
                                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,27,46,0.42)', justifyContent: 'flex-end', padding: 12 }}>
                                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
                                            {place.attraction_name}
                                        </Text>
                                        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 }}>{place.city}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </ScrollView>

                    {/* Explore Quickly */}
                    <View style={{ paddingHorizontal: 16, paddingTop: 22 }}>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, marginBottom: 12 }}>
                            Explore Quickly
                        </Text>
                    </View>

                    <View style={{ paddingHorizontal: 16 }}>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                            {[
                                { label: 'Hotels near me', icon: 'hotel', color: COLORS.primary, bg: COLORS.primaryFixed, onPress: fetchHotelsNearMe },
                                { label: 'Attractions near me', icon: 'explore', color: COLORS.tertiary, bg: COLORS.tertiaryFixed, onPress: fetchAttractionsNearMe },
                                { label: 'Restaurants near me', icon: 'restaurant', color: COLORS.secondary, bg: COLORS.secondaryFixed, onPress: fetchResturantsNearMe },
                                { label: 'Photography spots', icon: 'photo-camera', color: COLORS.primaryContainer, bg: COLORS.surfaceContainerHigh, onPress: () => navigation.navigate("PhotoSpots", { dayID }) },
                            ].map((item, idx) => (
                                <TouchableOpacity key={idx} onPress={item.onPress} style={{ width: '48.5%', marginBottom: 10 }}>
                                    <View style={[
                                        {
                                            height: 60,
                                            backgroundColor: cardBg,
                                            borderWidth: 1,
                                            borderColor,
                                            borderRadius: 18,
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            paddingHorizontal: 12,
                                        },
                                        !isDark && SHADOWS.subtle,
                                    ]}>
                                        <View style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : item.bg, borderRadius: 12, width: 38, height: 38, justifyContent: 'center', alignItems: 'center' }}>
                                            <MaterialIcons name={item.icon} size={20} color={isDark ? '#e2e8f0' : item.color} />
                                        </View>
                                        <Text style={{ color: isDark ? '#e2e8f0' : COLORS.onSurface, fontSize: 13, paddingLeft: 10, fontWeight: '700', flex: 1 }} numberOfLines={2}>
                                            {item.label}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Location-aware suggestions */}
                    <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, flex: 1 }}>
                                {usingCurrentLocation
                                    ? `Near ${suggestionLocation || 'your location'}`
                                    : userEmail ? 'Suggested for you' : 'Nearby recommendations'}
                            </Text>
                            {usingCurrentLocation && (
                                <View style={{ backgroundColor: isDark ? 'rgba(30,64,175,0.3)' : COLORS.primaryFixed, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <MaterialIcons name="my-location" size={12} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                    <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 10, fontWeight: '800' }}>
                                        {`${suggestionRadius} km radius${userEmail ? ' · active' : ''}`}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    <View style={{ paddingHorizontal: 16 }}>
                        {suggestionsLoading ? (
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 12 }}>
                                {usingCurrentLocation ? 'Finding places near you...' : 'Loading suggestions...'}
                            </Text>
                        ) : suggestionError ? (
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 12 }}>{suggestionError}</Text>
                        ) : suggestions.length > 0 ? (
                            <>
                                {suggestions[0]?.outsideRadius && (
                                    <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12.5, marginBottom: 10 }}>
                                        No attractions within {suggestionRadius} km. Showing the closest places instead.
                                    </Text>
                                )}
                                {suggestions.map((place, index) => (
                                    <TouchableOpacity
                                        key={place._id || index}
                                        style={{ marginBottom: 12 }}
                                        activeOpacity={0.85}
                                        onPress={() => handleAttractionTap(place)}
                                    >
                                        <View style={[
                                            {
                                                width: '100%',
                                                backgroundColor: cardBg,
                                                borderWidth: 1,
                                                borderColor,
                                                borderRadius: 20,
                                                flexDirection: 'row',
                                                padding: 12,
                                                alignItems: 'center',
                                            },
                                            !isDark && SHADOWS.card,
                                        ]}>
                                            <View style={{ position: 'relative' }}>
                                                {place.image_url ? (
                                                    <ImageWithFallback
                                                        source={{ uri: place.image_url }}
                                                        style={{ width: 64, height: 64, borderRadius: 14 }}
                                                        resizeMode="cover"
                                                    />
                                                ) : (
                                                    <View style={{ height: 64, width: 64, borderRadius: 14, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer, justifyContent: 'center', alignItems: 'center' }}>
                                                        <MaterialIcons name="place" size={26} color={isDark ? '#64748b' : COLORS.outline} />
                                                    </View>
                                                )}
                                                {(place.preferenceMatch || (place.preferenceScore != null && place.preferenceScore > 0)) && (
                                                    <View style={{ position: 'absolute', top: 4, left: 4, backgroundColor: COLORS.secondaryContainer, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                                        <MaterialIcons name="auto-awesome" size={9} color={COLORS.onSecondaryFixed} />
                                                    </View>
                                                )}
                                            </View>
                                            <View style={{ flex: 1, paddingLeft: 12, justifyContent: 'center' }}>
                                                <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 15 }} numberOfLines={1}>
                                                    {place.attraction_name}
                                                </Text>
                                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }}>
                                                    {place.category} · {place.city}
                                                    {place.distanceKm != null
                                                        ? ` · ${place.distanceKm} km away${place.outsideRadius ? ` · outside radius` : ''}`
                                                        : ''}
                                                </Text>
                                                {place.preferenceMatch && (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                                                        <MaterialIcons name="auto-awesome" size={12} color={COLORS.secondary} />
                                                        <Text style={{ color: COLORS.secondary, fontSize: 11, fontWeight: '700' }}>Suggested for you</Text>
                                                    </View>
                                                )}
                                            </View>
                                            <View style={{ alignItems: 'center', backgroundColor: isDark ? 'rgba(133,83,0,0.28)' : COLORS.secondaryFixed, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 }}>
                                                <MaterialIcons name="star" size={14} color="#F59E0B" />
                                                <Text style={{ color: isDark ? COLORS.secondaryFixedDim : COLORS.onSecondaryFixed, fontWeight: '800', fontSize: 12, marginTop: 1 }}>
                                                    {place.rating || 'N/A'}
                                                </Text>
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </>
                        ) : usingCurrentLocation ? (
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 12 }}>
                                No attractions found within {suggestionRadius} km of {suggestionLocation || 'your location'}. Increase the search radius in Settings to see more nearby places.
                            </Text>
                        ) : (
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, paddingVertical: 12 }}>
                                {locationNotice || 'Enable location access to see places near you.'}
                            </Text>
                        )}
                    </View>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
