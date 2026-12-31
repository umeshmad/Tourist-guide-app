import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, ScrollView, TextInput, Linking, Alert } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { MaterialIcons } from '@expo/vector-icons';
import '../global.css';

import ImageWithFallback from '../components/ImageWithFallback';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';

const PHOTO_SPOTS_DATA = [
  {
    id: "2",
    name: "Pidurangala Rock",
    category: "Viewpoint",
    district: "Matale",
    province: "Central",
    nearest_city: "Dambulla",
    nearest_city_distance_km: "17",
    latitude: 7.9637,
    longitude: 80.7542,
    description: "Best viewpoint for Sigiriya panorama - short hike rewarded with stunning sunrise over Lion Rock.",
    best_time_of_day: "Sunrise",
    best_season: "December to April",
    photography_type: "Landscape / Aerial",
    entrance_fee_lkr: "500 LKR",
    difficulty_level: "Moderate",
    rating: "4.9",
    google_map_link: "https://www.google.com/maps?q=7.9637,80.7542",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993545/photo%20spots/Pidurangala%20Rock.jpg"
  },
  {
    id: "4",
    name: "Nine Arch Bridge",
    category: "Landmark",
    district: "Badulla",
    province: "Uva",
    nearest_city: "Ella",
    nearest_city_distance_km: "1",
    latitude: 6.8750,
    longitude: 81.0597,
    description: "Iconic colonial-era viaduct bridge in lush green valley - best when train crosses at golden hour.",
    best_time_of_day: "Morning / Afternoon",
    best_season: "December to March",
    photography_type: "Landscape / Architecture",
    entrance_fee_lkr: "Free",
    difficulty_level: "Easy",
    rating: "4.9",
    google_map_link: "https://www.google.com/maps?q=6.8750,81.0597",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780994134/photo%20spots/Nine%20Arch%20Bridge.jpg"
  },
  {
    id: "14",
    name: "Yala National Park",
    category: "Wildlife",
    district: "Hambantota",
    province: "Southern",
    nearest_city: "Tissamaharama",
    nearest_city_distance_km: "20",
    latitude: 6.3720,
    longitude: 81.5200,
    description: "World's highest leopard density - big cats, elephants, crocodiles and exotic birds.",
    best_time_of_day: "Early Morning",
    best_season: "February to July",
    photography_type: "Wildlife / Nature",
    entrance_fee_lkr: "4800 LKR",
    difficulty_level: "Easy",
    rating: "4.9",
    google_map_link: "https://www.google.com/maps?q=6.3720,81.5200",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993592/photo%20spots/Yala%20National%20Park.jpg"
  },
  {
    id: "8",
    name: "Diyaluma Falls",
    category: "Waterfall",
    district: "Badulla",
    province: "Uva",
    nearest_city: "Koslanda",
    nearest_city_distance_km: "5",
    latitude: 6.7167,
    longitude: 80.9833,
    description: "Second highest waterfall in Sri Lanka at 220m with natural rock pools at the top.",
    best_time_of_day: "Morning",
    best_season: "May to October",
    photography_type: "Waterfall / Nature",
    entrance_fee_lkr: "Free",
    difficulty_level: "Moderate",
    rating: "4.7",
    google_map_link: "https://www.google.com/maps?q=6.7167,80.9833",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993587/photo%20spots/Diyaluma%20Falls.jpg"
  },
  {
    id: "13",
    name: "Mirissa Beach",
    category: "Beach",
    district: "Matara",
    province: "Southern",
    nearest_city: "Matara",
    nearest_city_distance_km: "15",
    latitude: 5.9450,
    longitude: 80.4580,
    description: "Horseshoe bay famous for whale watching, swaying palms and stunning sunsets.",
    best_time_of_day: "Sunset / Dawn",
    best_season: "November to April",
    photography_type: "Coastal / Wildlife / Seascape",
    entrance_fee_lkr: "Free",
    difficulty_level: "Easy",
    rating: "4.8",
    google_map_link: "https://www.google.com/maps?q=5.9450,80.4580",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993591/photo%20spots/Mirissa%20Beach.jpg"
  },
  {
    id: "48",
    name: "Weligama Bay Stilt Fishermen",
    category: "Cultural Site",
    district: "Matara",
    province: "Southern",
    nearest_city: "Matara",
    nearest_city_distance_km: "14",
    latitude: 5.9730,
    longitude: 80.4280,
    description: "Iconic stilt fishermen unique to Sri Lanka - dawn photography is magical.",
    best_time_of_day: "Early Morning",
    best_season: "November to April",
    photography_type: "Cultural / Portrait / Coastal",
    entrance_fee_lkr: "Free (Tip expected)",
    difficulty_level: "Easy",
    rating: "4.8",
    google_map_link: "https://www.google.com/maps?q=5.9730,80.4280",
    image_url: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993647/photo%20spots/Weligama%20Bay%20Stilt%20Fishermen.jpg"
  }
];

export default function PhotoSpots({ route }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSpotId, setExpandedSpotId] = useState(null);

  useEffect(() => {
    const spotName = route?.params?.spotName;
    if (spotName) {
      const matched = PHOTO_SPOTS_DATA.find(
        (s) => s.name.toLowerCase() === spotName.toLowerCase()
      );
      setSelectedCategory('All');
      setSearchQuery(spotName);
      if (matched) {
        setExpandedSpotId(matched.id);
      }
    }
  }, [route?.params?.spotName]);

  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const categories = ['All', 'Viewpoint', 'Beach', 'Waterfall', 'Wildlife', 'Landmark', 'Cultural Site'];

  const filteredSpots = PHOTO_SPOTS_DATA.filter(spot => {
    const matchesCategory = selectedCategory === 'All' || spot.category === selectedCategory;
    const matchesSearch = spot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      spot.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      spot.nearest_city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenMap = (link) => {
    Linking.openURL(link).catch(() => {
      Alert.alert("Error", "Could not open map link");
    });
  };

  const cardBg = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.9)';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(196,197,213,0.4)';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : COLORS.surface }} edges={['top', 'right', 'left']}>
        <ScenicBackground source={STITCH_IMAGES.pidurangala} />
        <ScreenHeader title="Photo Spots" subtitle="GOLDEN HOUR EXPLORER" mode="stack" />

        {/* Search Bar */}
        <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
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
              placeholder="Search photo spots, districts..."
              placeholderTextColor={isDark ? '#94a3b8' : COLORS.outline}
              style={{ paddingLeft: 10, fontSize: 14, flex: 1, color: isDark ? '#fff' : COLORS.onSurface }}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <MaterialIcons name="close" size={18} color={isDark ? '#94a3b8' : COLORS.outline} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category Pills */}
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <TouchableOpacity
                  key={category}
                  onPress={() => setSelectedCategory(category)}
                  style={{
                    borderRadius: 999,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    marginRight: 8,
                    borderWidth: 1,
                    borderColor: active ? COLORS.primary : borderColor,
                    backgroundColor: active ? COLORS.primary : cardBg,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : (isDark ? '#cbd5e1' : COLORS.onSurfaceVariant) }}>
                    {category}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
          {/* Golden Hour Card */}
          <View style={[
            {
              marginHorizontal: 16,
              marginBottom: 18,
              borderRadius: 22,
              borderWidth: 1,
              borderColor,
              backgroundColor: cardBg,
              padding: 16,
            },
            !isDark && SHADOWS.card,
          ]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MaterialIcons name="wb-twilight" size={18} color={COLORS.secondary} />
                  <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>Golden Hour Today</Text>
                </View>
                <Text style={{ marginTop: 3, fontSize: 12, color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant }}>
                  Matale & Central Province · Clear skies
                </Text>
              </View>
              <View style={{ backgroundColor: isDark ? 'rgba(133,83,0,0.3)' : COLORS.secondaryFixed, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: isDark ? COLORS.secondaryFixedDim : COLORS.onSecondaryFixed }}>OPTIMAL LIGHT</Text>
              </View>
            </View>
            <View style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, borderRadius: 14, backgroundColor: isDark ? '#0f172a' : COLORS.surfaceContainerLow, padding: 12 }}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#94a3b8' : COLORS.outline }}>Sunrise Horizon</Text>
                <Text style={{ marginTop: 4, fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>5:52 AM</Text>
              </View>
              <View style={{ flex: 1, borderRadius: 14, backgroundColor: isDark ? '#0f172a' : COLORS.surfaceContainerLow, padding: 12 }}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#94a3b8' : COLORS.outline }}>Sunset Glow</Text>
                <Text style={{ marginTop: 4, fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>6:18 PM</Text>
              </View>
            </View>
          </View>

          {/* Trending Section */}
          <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 18, marginBottom: 12 }}>
              Trending Photo Spots
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {PHOTO_SPOTS_DATA.slice(0, 3).map((spot) => (
                <TouchableOpacity
                  key={`featured-${spot.id}`}
                  onPress={() => setExpandedSpotId(expandedSpotId === spot.id ? null : spot.id)}
                  style={[
                    {
                      height: 176,
                      width: 240,
                      borderRadius: 20,
                      overflow: 'hidden',
                      marginRight: 14,
                      borderWidth: 1,
                      borderColor,
                    },
                    !isDark && SHADOWS.card,
                  ]}
                >
                  <ImageWithFallback source={{ uri: spot.image_url }} style={{ width: '100%', height: '100%', position: 'absolute' }} resizeMode="cover" />
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,27,46,0.42)', justifyContent: 'flex-end', padding: 14 }}>
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', lineHeight: 20 }}>{spot.name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 4 }}>
                      <MaterialIcons name="star" size={14} color="#FBBF24" />
                      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{spot.rating}</Text>
                      <Text style={{ color: '#e2e8f0', fontSize: 12 }}>· {spot.district}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* All Spots Label */}
          <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}>
            <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 18 }}>Explore All Photo Spots</Text>
            <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 13, marginTop: 2 }}>{filteredSpots.length} spots match your criteria</Text>
          </View>

          {/* Photo Spots List */}
          <View style={{ paddingHorizontal: 16 }}>
            {filteredSpots.map((spot) => {
              const isExpanded = expandedSpotId === spot.id;

              return (
                <View key={spot.id} style={{ marginBottom: 14 }}>
                  {!isExpanded && (
                    <TouchableOpacity
                      onPress={() => setExpandedSpotId(spot.id)}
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
                        <ImageWithFallback source={{ uri: spot.image_url }} style={{ width: '100%', height: 156 }} resizeMode="cover" />
                        <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: COLORS.primary, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{spot.category}</Text>
                        </View>
                        <View style={[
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
                        ]}>
                          <MaterialIcons name="star" size={14} color="#F59E0B" />
                          <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800', fontSize: 12 }}>{spot.rating}</Text>
                        </View>
                      </View>

                      <View style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1, paddingRight: 12 }}>
                          <Text style={{ color: isDark ? '#fff' : COLORS.onSurface, fontSize: 16, fontWeight: '800' }} numberOfLines={1}>{spot.name}</Text>
                          <Text style={{ color: isDark ? '#94a3b8' : COLORS.onSurfaceVariant, fontSize: 12, marginTop: 3 }}>
                            {spot.district} District · {spot.nearest_city}
                          </Text>
                          <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, marginTop: 3 }}>
                            {spot.nearest_city_distance_km} km away
                          </Text>
                        </View>
                        <View style={{ backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
                          <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 12, fontWeight: '800' }}>View</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  )}

                  {isExpanded && (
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
                        <ImageWithFallback source={{ uri: spot.image_url }} style={{ width: '100%', height: 210 }} resizeMode="cover" />
                        <TouchableOpacity
                          onPress={() => setExpandedSpotId(null)}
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
                      </View>

                      <View style={{ padding: 18 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={{ fontSize: 20, color: isDark ? '#fff' : COLORS.onSurface, fontWeight: '800' }}>{spot.name}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 }}>
                              <MaterialIcons name="star" size={16} color="#F59E0B" />
                              <Text style={{ fontSize: 13, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>{spot.rating}</Text>
                              <Text style={{ fontSize: 12, color: isDark ? '#94a3b8' : COLORS.outline }}>· {spot.district} District ({spot.province})</Text>
                            </View>
                          </View>
                          <View style={{ backgroundColor: isDark ? 'rgba(133,83,0,0.3)' : COLORS.secondaryFixed, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                            <Text style={{ color: isDark ? COLORS.secondaryFixedDim : COLORS.onSecondaryFixed, fontSize: 11, fontWeight: '800' }}>{spot.category}</Text>
                          </View>
                        </View>

                        <Text style={{ fontSize: 13.5, color: isDark ? '#cbd5e1' : COLORS.onSurfaceVariant, marginTop: 12, lineHeight: 20 }}>
                          {spot.description}
                        </Text>

                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor, paddingVertical: 12 }}>
                          {[
                            { label: 'Best Time', value: spot.best_time_of_day },
                            { label: 'Season', value: spot.best_season },
                            { label: 'Type', value: spot.photography_type },
                            { label: 'Difficulty', value: spot.difficulty_level },
                            { label: 'Distance', value: `${spot.nearest_city_distance_km} km from ${spot.nearest_city}` },
                            { label: 'Fee', value: spot.entrance_fee_lkr },
                          ].map((meta, idx) => (
                            <View key={idx} style={{ width: '50%', paddingVertical: 6, paddingRight: 8 }}>
                              <Text style={{ color: isDark ? '#64748b' : COLORS.outline, fontSize: 11, fontWeight: '600' }}>{meta.label}</Text>
                              <Text style={{ color: isDark ? '#e2e8f0' : COLORS.onSurface, fontSize: 12, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>
                                {meta.value}
                              </Text>
                            </View>
                          ))}
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                          <TouchableOpacity
                            onPress={() => handleOpenMap(spot.google_map_link)}
                            style={{
                              flex: 1,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1.5,
                              borderColor: isDark ? COLORS.primaryFixedDim : COLORS.primary,
                              borderRadius: 999,
                              paddingVertical: 12,
                              gap: 6,
                            }}
                          >
                            <MaterialIcons name="directions" size={18} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                            <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primary, fontSize: 13, fontWeight: '800' }}>Directions</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => Alert.alert("Success", `${spot.name} added to your To-Do list!`)}
                            style={{
                              flex: 1,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: COLORS.primary,
                              borderRadius: 999,
                              paddingVertical: 12,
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
            })}

            {filteredSpots.length === 0 && (
              <View style={{ justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                <MaterialIcons name="photo-camera" size={42} color={isDark ? '#475569' : COLORS.outline} />
                <Text style={{ color: isDark ? '#94a3b8' : COLORS.outline, fontSize: 15, marginTop: 10 }}>
                  No photo spots found matching your query.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
