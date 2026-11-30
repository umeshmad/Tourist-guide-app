import React, { useState } from 'react';
import '../global.css';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Image, LayoutAnimation, Platform, UIManager, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import KandyEsalaPerahera from '../assets/KandyEsalaPerahera.jpg';
import KatharagamaFestival from '../assets/KatharagamaFestival.jpg';
import DuruthPerehara from '../assets/DuruthPerehara.jpg';
import GalleLittaraly from '../assets/GalleLittaraly.jpg';
import Posonpoya from '../assets/Posonpoya.jpg';
import VesakFestival from '../assets/VesakFestival.jpg';
import SinhalaTamilNewYear from '../assets/SinhalaTamilNewYear.jpg';
import NallurFestival from '../assets/NallurFestival.jpg';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const RELIGION_BADGE = {
    Buddhist: { bg: '#F5F0FF', text: '#6D28D9', darkBg: '#4C1D95', darkText: '#E9D5FF' },
    Hindu: { bg: '#FFF0F3', text: '#BE123C', darkBg: '#881337', darkText: '#FECDD3' },
    Cultural: { bg: '#ECFDF5', text: '#065F46', darkBg: '#064E3B', darkText: '#A7F3D0' },
    Secular: { bg: '#EFF6FF', text: '#1D4ED8', darkBg: '#1E3A8A', darkText: '#BFDBFE' },
    'Multi-faith': { bg: '#FDF4FF', text: '#86198F', darkBg: '#701A75', darkText: '#F5D0FE' },
};

const FESTIVAL_DATA = [
    {
        id: 'F001', name: 'Kandy Esala Perahera', local_name: 'Esala Perahera',
        religion: 'Buddhist', type: 'Religious Procession',
        location: 'Kandy, Central Province', venue: 'Temple of the Sacred Tooth Relic & Kandy streets',
        month: 'August', start: 'Aug 18', end: 'Aug 27', duration: '10 Days', peak: 'Final 5 nights',
        score: 4.9, crowd: 'Very High',
        desc: 'One of Asia\'s grandest Buddhist pageants — ornate elephants, fire dancers, and drummers parade through Kandy\'s historic streets for 10 spectacular nights.',
        best_for: 'Cultural travellers · Photographers · History lovers',
        dress_code: 'Modest — cover shoulders and knees.',
        photography: 'Best shots at night with torchlight. Use fast lens (f/1.8).',
        tips: 'Arrive at least 2 hours early to secure a good standing spot.',
        cuisine: 'Kandyan rice and curry, buffalo curd with kithul treacle.',
        attractions: ['Temple of the Tooth', 'Bahirawakanda Buddha', 'Kandy Lake'],
        image: KandyEsalaPerahera,
    },
    {
        id: 'F002', name: 'Vesak Poya Festival', local_name: 'Vesak',
        religion: 'Buddhist', type: 'Religious / Community',
        location: 'Islandwide', venue: 'Colombo, Kandy, Anuradhapura',
        month: 'May', start: 'May 01', end: 'May 02', duration: '7 Days', peak: 'Full moon night',
        score: 4.8, crowd: 'High',
        desc: 'The entire island glows with handmade lanterns, illuminated pandols, and free food stalls (Dansalas) celebrating the birth and enlightenment of the Buddha.',
        best_for: 'Cultural travellers · Spiritual seekers · Photographers',
        dress_code: 'Modestly dressed — white clothing is traditional.',
        photography: 'Night photography of lanterns and pandals with long exposures.',
        tips: 'Walk Colombo streets after dark and try free food from Dansalas.',
        cuisine: 'Vegetarian foods, kokis, kavum, and herbal tea.',
        attractions: ['Kelaniya Temple', 'Gangaramaya Temple', 'Beira Lake'],
        image: VesakFestival,
    },
    {
        id: 'F003', name: 'Sinhala & Tamil New Year', local_name: 'Aluth Avurudhu',
        religion: 'Cultural', type: 'Cultural / National',
        location: 'Islandwide', venue: 'Celebrated in every local home',
        month: 'April', start: 'Apr 13', end: 'Apr 14', duration: '2 Days', peak: 'April 13–14',
        score: 4.6, crowd: 'Medium',
        desc: 'A vibrant harvest celebration with oil lamp lighting, traditional village games, and an abundance of homemade sweets shared between families across Sri Lanka.',
        best_for: 'Families · Cultural travellers · Foodies',
        dress_code: 'Casual. New colorful clothes are traditional.',
        photography: 'Capture traditional village games and cooking rituals.',
        tips: 'Accept invitations to local homes — it\'s the best experience.',
        cuisine: 'Kiribath (milk rice), kavum, kokis, and aluwa.',
        attractions: ['Local villages', 'Kandy Botanical Gardens', 'Nuwara Eliya Hills'],
        image: SinhalaTamilNewYear,
    },
    {
        id: 'F004', name: 'Nallur Festival', local_name: 'Nallur Kandaswamy Kovil Festival',
        religion: 'Hindu', type: 'Religious Pilgrimage',
        location: 'Jaffna, Northern Province', venue: 'Nallur Kandaswamy Kovil, Jaffna',
        month: 'August', start: 'Aug 01', end: 'Aug 25', duration: '25 Days', peak: 'Final 3 days',
        score: 4.7, crowd: 'Very High',
        desc: 'A 25-day Hindu pilgrimage culminating in a magnificent golden chariot procession through the streets of Jaffna, drawing hundreds of thousands of devotees.',
        best_for: 'Cultural travellers · Spiritual seekers · Off-beat explorers',
        dress_code: 'Modest. Men must remove shirts inside the temple. No leather.',
        photography: 'Seek permission before photographing devotees. Dawn light is best.',
        tips: 'The final 3 days feature the iconic golden chariot procession.',
        cuisine: 'Jaffna crab curry, mutton rolls, and palmyra fruit sweets.',
        attractions: ['Jaffna Fort', 'Jaffna Library', 'Delft Island'],
        image: NallurFestival,
    },
    {
        id: 'F005', name: 'Poson Poya', local_name: 'Poson',
        religion: 'Buddhist', type: 'Religious Pilgrimage',
        location: 'Mihintale & Anuradhapura', venue: 'Mihintale Rock & Anuradhapura City',
        month: 'June', start: 'Jun 11', end: 'Jun 11', duration: '3 Days', peak: 'Full moon night',
        score: 4.5, crowd: 'High',
        desc: 'Thousands of white-clad pilgrims climb the ancient rock of Mihintale by candlelight to commemorate the arrival of Buddhism in Sri Lanka over 2,300 years ago.',
        best_for: 'Spiritual seekers · History lovers · Pilgrimage travellers',
        dress_code: 'White clothing strongly preferred. Cover all limbs.',
        photography: 'The nighttime candle-lit climb at Mihintale is extraordinary.',
        tips: 'Climb Mihintale after 8PM for the best atmosphere and candles.',
        cuisine: 'Simple village food — rice, dhal, and fresh king coconut.',
        attractions: ['Ruwanwelisaya', 'Isurumuniya', 'Mihintale Rock'],
        image: Posonpoya,
    },
    {
        id: 'F006', name: 'Duruthu Perahera', local_name: 'Duruthu Perahera',
        religion: 'Buddhist', type: 'Religious Procession',
        location: 'Kelaniya (near Colombo)', venue: 'Kelaniya Raja Maha Viharaya',
        month: 'January', start: 'Jan 08', end: 'Jan 10', duration: '3 Days', peak: 'Grand Final night',
        score: 4.3, crowd: 'Medium',
        desc: 'A beautifully accessible perahera just 30 minutes from Colombo — smaller in scale but rich in tradition, featuring dancers, drummers, and decorated elephants.',
        best_for: 'First-time visitors · Photographers · Colombo day-trippers',
        dress_code: 'Modest — cover shoulders and knees.',
        photography: 'Smaller scale allows closer access to dancers and elephants.',
        tips: 'Only 30 minutes from Colombo. Starts around 8PM.',
        cuisine: 'Local street foods, hoppers, and kottu roti.',
        attractions: ['Kelaniya Temple', 'Colombo Fort', 'Galle Face Green'],
        image: DuruthPerehara,
    },
    {
        id: 'F007', name: 'Kataragama Festival', local_name: 'Kataragama Esala Festival',
        religion: 'Multi-faith', type: 'Religious / Multi-faith',
        location: 'Kataragama, Hambantota', venue: 'Kataragama Sacred Town',
        month: 'July', start: 'Jul 15', end: 'Aug 05', duration: '15 Days', peak: 'Water-cutting ceremony',
        score: 4.7, crowd: 'Very High',
        desc: 'A rare multi-faith festival where Buddhist, Hindu, Muslim, and Vedda pilgrims gather in one sacred town — culminating in fire walking and a dramatic water-cutting ceremony.',
        best_for: 'Cultural travellers · Photographers · Spiritual seekers',
        dress_code: 'Modest. Remove shoes. No leather items.',
        photography: 'Ask permission before photographing intense penances.',
        tips: 'Sacred to Buddhist, Hindu, Muslim, and Vedda people simultaneously.',
        cuisine: 'Simple vegetarian pilgrimage food.',
        attractions: ['Yala Safari', 'Bundala Bird Sanctuary', 'Menik River'],
        image: KatharagamaFestival,
    },
    {
        id: 'F008', name: 'Galle Literary Festival', local_name: 'Galle Literary Festival',
        religion: 'Secular', type: 'Arts & Literature',
        location: 'Galle, Southern Province', venue: 'Galle Fort (UNESCO Site)',
        month: 'February', start: 'Feb 06', end: 'Feb 09', duration: '4 Days', peak: 'All 4 days',
        score: 4.4, crowd: 'Medium-High',
        desc: 'World-class authors, thinkers, and artists gather inside the colonial walls of Galle Fort for four days of readings, panels, and cultural conversations.',
        best_for: 'Literary tourists · Cultural travellers · Couples',
        dress_code: 'Smart casual. Relaxed fort atmosphere.',
        photography: 'Galle Fort offers photogenic colonial architecture and ramparts.',
        tips: 'Book accommodation inside the fort early. Combine with whale-watching.',
        cuisine: 'Seafood, international fusion, and Southern fish curry.',
        attractions: ['Galle Lighthouse', 'Unawatuna Beach', 'Japanese Peace Pagoda'],
        image: GalleLittaraly,
    },
];

const proxyImage = (rawUrl) => {
    if (!rawUrl) return null;
    let url = String(rawUrl).replace(/^["']|["']$/g, '').trim();
    if (url.startsWith('//')) url = 'https:' + url;
    return url;
};

export default function Festivals({ navigation }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedCard, setExpandedCard] = useState(null);
    const [nearbymap, setNearByMap] = useState({});
    const [nearbyLoading, setNearbyLoading] = useState({});

    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const fetchNearbyAttractionPlaces = async (fest) => {
        if (nearbymap[fest.id]) return;
        const names = fest.attractions;
        if (!names || names.length === 0) return;
        try {
            setNearbyLoading(prev => ({ ...prev, [fest.id]: true }));
            const query = names.join(',');
            const res = await fetch(`${BASE_URL}/Attraction/Names?names=${encodeURIComponent(query)}`);
            const data = await res.json();
            setNearByMap(prev => ({ ...prev, [fest.id]: data }));
        } catch (err) {
            console.error('Failed to fetch nearby attractions:', err);
        } finally {
            setNearbyLoading(prev => ({ ...prev, [fest.id]: false }));
        }
    };

    const toggle = (fest) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        const isOpening = expandedCard !== fest.id;
        setExpandedCard(prev => prev === fest.id ? null : fest.id);
        if (isOpening) {
            fetchNearbyAttractionPlaces(fest);
        }
    };

    const filtered = FESTIVAL_DATA.filter(f => {
        const q = searchQuery.toLowerCase();
        return f.name.toLowerCase().includes(q) || f.month.toLowerCase().includes(q) || f.religion.toLowerCase().includes(q);
    });

    const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
    const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

    return (
        <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'left', 'right']}>
                <ScenicBackground source={STITCH_IMAGES.culturalTriangle} />
                <ScreenHeader title="Sri Lankan Festivals" subtitle="CULTURAL GUIDE" mode="stack" />

                {/* Search */}
                <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
                    <View style={[
                        {
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: cardBg,
                            borderRadius: 999,
                            paddingHorizontal: 16,
                            paddingVertical: 11,
                            borderWidth: 1,
                            borderColor,
                        },
                        !isDark && SHADOWS.subtle,
                    ]}>
                        <MaterialIcons name="search" size={20} color={isDark ? '#94a3b8' : COLORS.outline} />
                        <TextInput
                            placeholder="Search by name, religion or month..."
                            placeholderTextColor={isDark ? '#94a3b8' : COLORS.outline}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            style={{ flex: 1, paddingLeft: 10, fontSize: 14, color: isDark ? '#fff' : COLORS.onSurface }}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')}>
                                <MaterialIcons name="close" size={18} color={isDark ? '#94a3b8' : COLORS.outline} />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 70 }}
                >
                    {filtered.length === 0 ? (
                        <View style={{ alignItems: 'center', paddingVertical: 64 }}>
                            <MaterialIcons name="celebration" size={44} color={isDark ? '#475569' : COLORS.outline} />
                            <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontWeight: '700', fontSize: 15, marginTop: 12 }}>
                                No festivals found
                            </Text>
                            <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 12, marginTop: 4 }}>
                                Try a different name or month
                            </Text>
                        </View>
                    ) : filtered.map((fest) => {
                        const isExpanded = expandedCard === fest.id;
                        const badge = RELIGION_BADGE[fest.religion] || RELIGION_BADGE['Secular'];

                        return (
                            <TouchableOpacity
                                key={fest.id}
                                activeOpacity={0.96}
                                onPress={() => toggle(fest)}
                                style={[
                                    {
                                        backgroundColor: cardBg,
                                        borderRadius: 24,
                                        marginBottom: 16,
                                        overflow: 'hidden',
                                        borderWidth: 1,
                                        borderColor,
                                    },
                                    !isDark && SHADOWS.card,
                                ]}
                            >
                                <View style={{ height: 192, backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainer }}>
                                    <Image source={fest.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                                    <View style={{ position: 'absolute', top: 14, left: 14, backgroundColor: 'rgba(19,27,46,0.72)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 }}>
                                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>{fest.month}</Text>
                                    </View>
                                    <View style={{ position: 'absolute', top: 14, right: 14, backgroundColor: 'rgba(19,27,46,0.72)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 }}>
                                        <Text style={{ color: COLORS.secondaryContainer, fontWeight: '800', fontSize: 11 }}>{fest.duration}</Text>
                                    </View>
                                </View>

                                <View style={{ padding: 18 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 6 }}>
                                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 18, lineHeight: 24, flex: 1, marginRight: 10 }} numberOfLines={2}>
                                            {fest.name}
                                        </Text>
                                        <View style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: isDark ? badge.darkBg : badge.bg }}>
                                            <Text style={{ fontWeight: '800', fontSize: 11, color: isDark ? badge.darkText : badge.text }}>{fest.religion}</Text>
                                        </View>
                                    </View>

                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 4 }}>
                                        <MaterialIcons name="star" size={15} color="#F59E0B" />
                                        <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 13 }}>{fest.score.toFixed(1)}</Text>
                                        <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, flex: 1 }} numberOfLines={1}>
                                            · {fest.location}
                                        </Text>
                                    </View>

                                    <Text style={{ color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, fontSize: 13, lineHeight: 20, marginBottom: 12 }} numberOfLines={isExpanded ? undefined : 2}>
                                        {fest.desc}
                                    </Text>

                                    {isExpanded && (
                                        <View>
                                            <View style={{ height: 1, backgroundColor: borderColor, marginBottom: 14 }} />

                                            <InfoGrid
                                                isDark={isDark}
                                                items={[
                                                    { label: 'Dates', value: `${fest.start} – ${fest.end}` },
                                                    { label: 'Peak', value: fest.peak },
                                                    { label: 'Crowd', value: fest.crowd },
                                                    { label: 'Type', value: fest.type },
                                                    { label: 'Venue', value: fest.venue },
                                                    { label: 'Best For', value: fest.best_for },
                                                ]}
                                            />

                                            <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 14 }} />

                                            <DetailRow isDark={isDark} iconName="checkroom" label="Dress Code" value={fest.dress_code} />
                                            <DetailRow isDark={isDark} iconName="photo-camera" label="Photography" value={fest.photography} />
                                            <DetailRow isDark={isDark} iconName="lightbulb-outline" label="Travel Tip" value={fest.tips} />
                                            <DetailRow isDark={isDark} iconName="restaurant" label="Cuisine" value={fest.cuisine} />

                                            <View style={{ height: 1, backgroundColor: borderColor, marginVertical: 14 }} />

                                            <View>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 6 }}>
                                                    <MaterialIcons name="place" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                                    <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 14 }}>
                                                        Nearby Attraction Places
                                                    </Text>
                                                </View>

                                                {nearbyLoading[fest.id] ? (
                                                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />
                                                ) : (
                                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                        <View style={{ flexDirection: 'row', paddingVertical: 6, gap: 12 }}>
                                                            {(nearbymap[fest.id] && nearbymap[fest.id].length > 0) ? nearbymap[fest.id].map((attraction, i) => (
                                                                <View key={i} style={{
                                                                    backgroundColor: isDark ? '#1e293b' : COLORS.surfaceContainerLow,
                                                                    width: 240,
                                                                    borderRadius: 18,
                                                                    overflow: 'hidden',
                                                                    borderWidth: 1,
                                                                    borderColor,
                                                                }}>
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
                                                                </View>
                                                            )) : (
                                                                <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13 }}>No attraction details found.</Text>
                                                            )}
                                                        </View>
                                                    </ScrollView>
                                                )}
                                            </View>
                                        </View>
                                    )}

                                    {!isExpanded && (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                            <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 12, fontWeight: '700' }}>
                                                Tap to see full details
                                            </Text>
                                            <MaterialIcons name="keyboard-arrow-down" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

function InfoGrid({ items, isDark }) {
    const rows = [];
    for (let i = 0; i < items.length; i += 2) {
        rows.push(items.slice(i, i + 2));
    }
    return (
        <View>
            {rows.map((row, ri) => (
                <View key={ri} style={{ flexDirection: 'row', marginBottom: 10 }}>
                    {row.map((item, ci) => (
                        <View key={ci} style={{ flex: 1, paddingRight: ci === 0 ? 12 : 0 }}>
                            <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, fontWeight: '600', marginBottom: 2 }}>{item.label}</Text>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: isDark ? '#fff' : COLORS.onSurface }}>{item.value}</Text>
                        </View>
                    ))}
                </View>
            ))}
        </View>
    );
}

function DetailRow({ iconName, label, value, isDark }) {
    return (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
                backgroundColor: isDark ? 'rgba(30,64,175,0.25)' : COLORS.primaryFixed,
            }}>
                <MaterialIcons name={iconName} size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, fontWeight: '600', marginBottom: 2 }}>{label}</Text>
                <Text style={{ fontSize: 13, fontWeight: '600', color: isDark ? '#e2e8f0' : COLORS.onSurface, lineHeight: 19 }}>{value}</Text>
            </View>
        </View>
    );
}
