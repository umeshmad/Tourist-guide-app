import React, { useEffect, useState, useCallback } from 'react';
import {
    View, Text, TouchableOpacity,
    FlatList, Alert
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import '../global.css';

import { openGoogleReviews } from '../utils/reviewUtils';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

export const SAVED_PLACES_KEY = 'savedPlaces';

const proxyImage = (rawUrl) => {
    if (!rawUrl) return null;
    let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
    if (url.startsWith('//')) url = 'https:' + url;
    return url;
};

export default function SavedPlaces() {
    const navigation = useNavigation();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [savedPlaces, setSavedPlaces] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadSavedPlaces = useCallback(async () => {
        try {
            const data = await AsyncStorage.getItem(SAVED_PLACES_KEY);
            setSavedPlaces(data ? JSON.parse(data) : []);
        } catch (err) {
            setSavedPlaces([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSavedPlaces();
    }, [loadSavedPlaces]);

    const removePlace = useCallback((id) => {
        Alert.alert(
            'Remove Place',
            'Remove this place from your saved list?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                        const updated = savedPlaces.filter(p => p._id !== id);
                        setSavedPlaces(updated);
                        await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(updated));
                    }
                }
            ]
        );
    }, [savedPlaces]);

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    const renderItem = useCallback(({ item }) => (
        <TouchableOpacity
            onPress={() => navigation.navigate('Attraction', { selectAttraction: item })}
            style={[
                {
                    flexDirection: 'row',
                    backgroundColor: cardBg,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor,
                    marginBottom: 12,
                    overflow: 'hidden',
                },
                !isDark && SHADOWS.card,
            ]}
            activeOpacity={0.88}
        >
            <View style={{ width: 96, height: 96, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}>
                {item.image_url ? (
                    <ImageWithFallback
                        source={{ uri: proxyImage(item.image_url) }}
                        style={{ width: 96, height: 96 }}
                        resizeMode="cover"
                    />
                ) : null}
            </View>

            <View style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'space-between' }}>
                <View>
                    <Text
                        style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 15 }}
                        numberOfLines={1}
                    >
                        {item.attraction_name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                        <MaterialIcons name="location-on" size={13} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                        <Text
                            style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, flex: 1 }}
                            numberOfLines={1}
                        >
                            {item.city}{item.district ? `, ${item.district}` : ''}
                        </Text>
                    </View>
                    {item.category ? (
                        <Text
                            style={{ color: isDark ? COLORS.secondaryFixedDim : COLORS.secondary, fontSize: 11, fontWeight: '700', marginTop: 3 }}
                            numberOfLines={1}
                        >
                            {item.category}
                        </Text>
                    ) : null}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                    <TouchableOpacity
                        onPress={() => openGoogleReviews(item.attraction_name, item.city, item.latitude, item.longitude)}
                        activeOpacity={0.7}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    >
                        <MaterialIcons name="star" size={14} color="#F59E0B" />
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }}>
                            {item.rating}
                        </Text>
                        {item.num_reviews ? (
                            <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11 }}>
                                ({item.num_reviews})
                            </Text>
                        ) : null}
                    </TouchableOpacity>
                    {item.savedAt ? (
                        <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 10 }}>
                            {new Date(item.savedAt).toLocaleDateString()}
                        </Text>
                    ) : null}
                </View>
            </View>

            <TouchableOpacity
                onPress={() => removePlace(item._id)}
                style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.7}
            >
                <MaterialIcons name="delete-outline" size={21} color={COLORS.error} />
            </TouchableOpacity>
        </TouchableOpacity>
    ), [isDark, cardBg, borderColor, navigation, removePlace]);

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }}
                edges={['top', 'right', 'left']}
            >
                <ScenicBackground source={STITCH_IMAGES.dalawellaBeach} />
                <ScreenHeader
                    title="Saved Places"
                    subtitle={`${savedPlaces.length} PLACE${savedPlaces.length !== 1 ? 'S' : ''} SAVED`}
                    mode="stack"
                />

                {loading ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 14 }}>Loading saved places...</Text>
                    </View>
                ) : savedPlaces.length === 0 ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 36 }}>
                        <View style={{
                            backgroundColor: isDark ? 'rgba(186,26,26,0.2)' : COLORS.errorContainer,
                            width: 88,
                            height: 88,
                            borderRadius: 44,
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginBottom: 18,
                        }}>
                            <MaterialIcons name="favorite-border" size={40} color={COLORS.error} />
                        </View>
                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 20, fontWeight: '800', textAlign: 'center', marginBottom: 8 }}>
                            No Saved Places Yet
                        </Text>
                        <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 13.5, textAlign: 'center', lineHeight: 20 }}>
                            Explore attractions and tap the heart icon on any place to save it to your collection.
                        </Text>
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Attraction')}
                            style={{
                                marginTop: 22,
                                backgroundColor: COLORS.primary,
                                borderRadius: 999,
                                paddingHorizontal: 28,
                                paddingVertical: 13,
                            }}
                            activeOpacity={0.85}
                        >
                            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>Explore Places</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <FlatList
                        data={savedPlaces}
                        keyExtractor={(item) => String(item._id)}
                        renderItem={renderItem}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                    />
                )}
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
