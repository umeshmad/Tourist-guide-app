import "../global.css";
import React, { useState, useEffect } from "react";
import {
  Text,
  View,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";
import { useNavigation } from "@react-navigation/native";
import { MaterialIcons } from "@expo/vector-icons";
import KandyEsalaPerahera from "../assets/KandyEsalaPerahera.jpg";
import VesakFestival from "../assets/VesakFestival.jpg";
import SinhalaTamilNewYear from "../assets/SinhalaTamilNewYear.jpg";
import KatharagamaFestival from "../assets/KatharagamaFestival.jpg";
import BASE_URL from '../../../BackEnd/config.js';
import { openGoogleReviews, subscribeRatingUpdate } from "../utils/reviewUtils";
import ImageWithFallback from "../components/ImageWithFallback";
import ScreenHeader from "../components/ScreenHeader";
import FloatingBottomNav from "../components/FloatingBottomNav";
import ScenicBackground from "../components/ScenicBackground";
import OfflineMapModal, { loadOfflinePackInfo, downloadOfflinePack } from "../components/OfflineMapModal";
import { COLORS, SHADOWS, STITCH_IMAGES } from "../constants/theme";

const VIBE_CHIPS = [
  { label: "All Destinations", icon: "auto-awesome", route: null },
  { label: "Scenic Trains", icon: "train", route: null },
  { label: "Beaches & Surf", icon: "surfing", route: "Attraction", search: "Beach" },
  { label: "Tea Plantations", icon: "eco", route: "Attraction", search: "Tea" },
  { label: "Cultural Heritage", icon: "temple-buddhist", route: "Attraction", search: "Temple" },
  { label: "Hiking", icon: "hiking", route: "PhotoSpots" },
];

const FESTIVALS = [
  {
    name: "Kandy Esala Perahera",
    month: "July / August",
    city: "Kandy",
    badge: "Grand Procession",
    badgeBg: "#FEF3C7",
    badgeText: "#92400E",
    image: KandyEsalaPerahera,
  },
  {
    name: "Vesak Festival",
    month: "May",
    city: "Island-wide",
    badge: "Lantern Nights",
    badgeBg: "#ECFDF5",
    badgeText: "#065F46",
    image: VesakFestival,
  },
  {
    name: "Sinhala & Tamil New Year",
    month: "April 13–14",
    city: "Nationwide",
    badge: "Cultural Games",
    badgeBg: "#FAE8FF",
    badgeText: "#86198F",
    image: SinhalaTamilNewYear,
  },
  {
    name: "Kataragama Festival",
    month: "July / August",
    city: "Kataragama",
    badge: "Sacred Pilgrimage",
    badgeBg: "#FEF3C7",
    badgeText: "#92400E",
    image: KatharagamaFestival,
  },
];

const RECOMMENDED = [
  {
    name: "Browns Beach",
    city: "Negombo",
    lat: 7.2294,
    lng: 79.8406,
    category: "Beach & Coastal",
    desc: "A stunning golden coastline with warm waters and vibrant atmosphere. Perfect for relaxing, beach walks, sunset views, and swimming along the Negombo shore.",
    dist: "0.5 Km away",
    score: "4.3",
    reviews: "321",
    uri: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780993591/photo%20spots/Mirissa%20Beach.jpg",
  },
  {
    name: "Negombo Fort",
    city: "Negombo",
    lat: 7.2116,
    lng: 79.8378,
    category: "Historical & Heritage",
    desc: "Historic remnants of a 17th-century colonial fortress built by the Portuguese and later reconstructed by the Dutch, reflecting the island's maritime heritage.",
    dist: "1.2 Km away",
    score: "4.1",
    reviews: "189",
    uri: "https://res.cloudinary.com/dojoopvkn/image/upload/v1780994134/photo%20spots/Nine%20Arch%20Bridge.jpg",
  },
];

const TRENDING_PHOTO_SPOTS = [
  {
    name: "Coconut Tree Hill",
    location: "Mirissa Beach",
    viral: "98% Viral",
    tip: "Best at dawn",
    icon: "wb-twilight",
    image: STITCH_IMAGES.dalawellaBeach,
  },
  {
    name: "Ambuluwawa Tower",
    location: "Gampola Peak",
    viral: "95% Viral",
    tip: "Spiral peak",
    icon: "filter-hdr",
    image: STITCH_IMAGES.mistyHills,
  },
];

export default function Explore() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const [selectedVibe, setSelectedVibe] = useState("All Destinations");
  const [heroBookmarked, setHeroBookmarked] = useState(false);
  const [trainBookmarked, setTrainBookmarked] = useState(false);
  const [stops, setStops] = useState(["Colombo", "Kandy"]);
  const [routePlaces, setRoutePlaces] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expandedRecIndex, setExpandedRecIndex] = useState(null);
  const [addedPlanNames, setAddedPlanNames] = useState(new Set());
  const [offlinePackInfo, setOfflinePackInfo] = useState(null);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  useEffect(() => {
    loadOfflinePackInfo().then((info) => {
      if (info) setOfflinePackInfo(info);
    });
  }, []);

  const handleOfflineMapPress = async () => {
    if (offlinePackInfo) {
      setShowOfflineModal(true);
      return;
    }
    setDownloadingOffline(true);
    try {
      const info = await downloadOfflinePack();
      setOfflinePackInfo(info);
      Alert.alert(
        "Offline Map Downloaded",
        `Saved ${info.attractionsCount} attractions, ${info.hotelsCount} hotels, and ${info.restaurantsCount} restaurants. You can now explore offline anytime!`,
        [
          { text: "Later", style: "cancel" },
          { text: "Open Offline Map", onPress: () => setShowOfflineModal(true) },
        ]
      );
    } catch (err) {
      Alert.alert("Download Failed", `Could not download offline pack (${err?.message || "check connection"}).`);
    } finally {
      setDownloadingOffline(false);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem("task_day_1")
      .then((saved) => {
        const tasks = saved ? JSON.parse(saved) : [];
        setAddedPlanNames(new Set(tasks.map((t) => t.attraction_name).filter(Boolean)));
      })
      .catch(() => {});
  }, []);

  const addPlaceToScheduler = async (place) => {
    try {
      const storageKey = "task_day_1";
      const saved = await AsyncStorage.getItem(storageKey);
      const tasks = saved ? JSON.parse(saved) : [];
      const placeObj = place.raw || {
        attraction_name: place.name,
        city: place.city,
        latitude: place.lat,
        longitude: place.lng,
        category: place.type,
        description: place.desc,
        rating: place.score,
        image_url: place.image,
      };
      if (!tasks.some((t) => t.attraction_name === placeObj.attraction_name)) {
        tasks.push(placeObj);
        await AsyncStorage.setItem(storageKey, JSON.stringify(tasks));
      }
      setAddedPlanNames((prev) => new Set([...prev, placeObj.attraction_name]));
    } catch (err) {
      console.error("Failed to add place to scheduler:", err);
      Alert.alert("Error", "Could not add place to schedule.");
    }
  };

  const updateStopText = (idx, text) => {
    setStops((prev) => prev.map((s, i) => (i === idx ? text : s)));
  };

  const addMiddleStop = (insertAt) => {
    setStops((prev) => [...prev.slice(0, insertAt), "", ...prev.slice(insertAt)]);
  };

  const removeMiddleStop = (idx) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((_, i) => i !== idx));
  };

  useEffect(() => {
    const unsubscribe = subscribeRatingUpdate((placeName, newRating) => {
      if (!placeName || newRating == null) return;
      const pLower = placeName.toLowerCase();
      setRoutePlaces((prev) =>
        prev.map((p) => {
          const curLower = (p.name || "").toLowerCase();
          if (curLower.includes(pLower) || pLower.includes(curLower)) {
            return { ...p, score: String(Number(newRating).toFixed(1)) };
          }
          return p;
        })
      );
    });
    return () => unsubscribe();
  }, []);

  const handleRouteSearch = async () => {
    const validStops = stops.map((s) => s.trim()).filter(Boolean);
    if (validStops.length < 2) {
      Alert.alert("Missing info", "Please enter at least a starting point and a destination.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `${BASE_URL}/route/recommendations?stops=${encodeURIComponent(validStops.join("|"))}&start=${encodeURIComponent(validStops[0])}&destination=${encodeURIComponent(validStops[validStops.length - 1])}&buffer=20`
      );
      const data = await res.json();
      if (!res.ok) {
        Alert.alert("No route found", data.error || "Could not find places along this route.");
        setRoutePlaces([]);
        setSearched(false);
        return;
      }
      const mapped = data.places.map((place) => ({
        name: place.attraction_name,
        city: place.city || "",
        lat: place.latitude,
        lng: place.longitude,
        type: place.category || "Attraction",
        desc: place.description || "A great stop along your route.",
        score: place.rating ? String(place.rating) : "4.5",
        dist: `${place.distanceAlongRouteKm} km from ${validStops[0]}`,
        image: place.image_url || place.uri,
        raw: place,
      }));
      setRoutePlaces(mapped);
      setSearched(true);
    } catch (err) {
      console.error("Route search error:", err);
      Alert.alert("Error", "Something went wrong finding your route. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={["top", "left", "right"]}>
        <ScenicBackground source={STITCH_IMAGES.tropicalCoastline} />

        <ScreenHeader title="Explore" subtitle="Voyage Ceylon" mode="tab" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 112, gap: 22 }}
        >
          {/* Interactive Search Bar */}
          <TouchableOpacity
            onPress={() => navigation.navigate("Search")}
            activeOpacity={0.88}
            style={[
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: isDark ? "rgba(30,41,59,0.88)" : "rgba(255,255,255,0.85)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                borderRadius: 9999,
                paddingHorizontal: 16,
                paddingVertical: 11,
              },
              SHADOWS.card,
            ]}
          >
            <MaterialIcons name="search" size={22} color={COLORS.primaryContainer} />
            <Text style={{ flex: 1, fontSize: 14, color: COLORS.outline }} numberOfLines={1}>
              Search hill country, hidden lagoons, surf breaks...
            </Text>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#FFFFFF",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="tune" size={18} color={COLORS.primaryContainer} />
            </View>
          </TouchableOpacity>

          {/* Hero Discovery Card: Uncover Sri Lanka's Secrets */}
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => navigation.navigate("Attraction")}
            style={[
              {
                borderRadius: 24,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.8)",
                height: 244,
                position: "relative",
              },
              SHADOWS.card,
            ]}
          >
            <Image source={STITCH_IMAGES.sigiriya} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(19, 27, 46, 0.42)" }} />

            <View
              style={{
                position: "absolute",
                top: 14,
                left: 14,
                right: 14,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 9999,
                  backgroundColor: "rgba(255, 221, 184, 0.94)",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <MaterialIcons name="star" size={14} color={COLORS.secondary} />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: COLORS.onSecondaryFixed,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                  }}
                >
                  Top Pick of the Month
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setHeroBookmarked((v) => !v)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: "rgba(255,255,255,0.82)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons
                  name={heroBookmarked ? "bookmark" : "bookmark-border"}
                  size={20}
                  color={heroBookmarked ? COLORS.secondaryContainer : COLORS.onSurface}
                />
              </TouchableOpacity>
            </View>

            <View style={{ position: "absolute", bottom: 16, left: 16, right: 16 }}>
              <View className="flex-row items-center gap-1.5 mb-1">
                <MaterialIcons name="location-on" size={16} color={COLORS.tertiaryFixed} />
                <Text style={{ color: COLORS.tertiaryFixed, fontSize: 12, fontWeight: "600" }}>
                  Sigiriya & Central Highlands
                </Text>
              </View>
              <Text style={{ color: "#ffffff", fontSize: 24, fontWeight: "800", letterSpacing: -0.4 }}>
                Uncover Sri Lanka’s Secrets
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: 10,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: "rgba(255,255,255,0.22)",
                }}
              >
                <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 12 }}>
                  Find your next curated adventure
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    backgroundColor: "rgba(255,255,255,0.25)",
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderRadius: 9999,
                  }}
                >
                  <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>Explore Guide</Text>
                  <MaterialIcons name="arrow-forward" size={14} color="#ffffff" />
                </View>
              </View>
            </View>
          </TouchableOpacity>

          {/* Browse by Vibe Filter Chips */}
          <View>
            <View className="flex-row items-center justify-between mb-2.5 px-1">
              <Text style={{ fontSize: 17, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                Browse by Vibe
              </Text>
              <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                6 Collections
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 4 }}
            >
              {VIBE_CHIPS.map((chip) => {
                const active = selectedVibe === chip.label;
                return (
                  <TouchableOpacity
                    key={chip.label}
                    onPress={() => {
                      setSelectedVibe(chip.label);
                      if (chip.route) {
                        navigation.navigate(chip.route, chip.search ? { search: chip.search } : undefined);
                      }
                    }}
                    activeOpacity={0.85}
                    style={[
                      {
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 16,
                        backgroundColor: active
                          ? COLORS.primaryContainer
                          : isDark
                          ? "rgba(30,41,59,0.85)"
                          : "rgba(255,255,255,0.85)",
                        borderWidth: 1,
                        borderColor: active
                          ? COLORS.primaryContainer
                          : isDark
                          ? "rgba(255,255,255,0.12)"
                          : "rgba(255,255,255,0.8)",
                      },
                      SHADOWS.subtle,
                    ]}
                  >
                    <MaterialIcons
                      name={chip.icon}
                      size={17}
                      color={active ? "#ffffff" : COLORS.primaryContainer}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: active ? "700" : "600",
                        color: active ? "#ffffff" : isDark ? "#F8FAFC" : COLORS.onSurface,
                      }}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Featured Scenic Train Journey Card: Colombo Fort <-> Ella */}
          <View
            style={[
              {
                borderRadius: 24,
                overflow: "hidden",
                backgroundColor: isDark ? "rgba(30,41,59,0.9)" : "rgba(255,255,255,0.9)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.9)",
              },
              SHADOWS.card,
            ]}
          >
            {/* Card Header */}
            <View
              style={{
                backgroundColor: COLORS.primaryContainer,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.3)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="train" size={23} color="#ffffff" />
                </View>
                <View className="flex-1">
                  <Text style={{ fontSize: 17, fontWeight: "700", color: "#ffffff" }}>
                    Colombo Fort ↔ Ella
                  </Text>
                  <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.88)", marginTop: 2 }}>
                    Highlands Cloud Express • 64 Tunnels
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 9999,
                  }}
                >
                  <MaterialIcons name="schedule" size={14} color="#ffffff" />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: "#ffffff" }}>8 - 9h</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setTrainBookmarked((v) => !v)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons
                    name={trainBookmarked ? "bookmark" : "bookmark-border"}
                    size={18}
                    color="#ffffff"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Train Image */}
            <View style={{ height: 168, width: "100%", position: "relative" }}>
              <Image source={STITCH_IMAGES.pidurangala} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(19, 27, 46, 0.25)" }} />
              <View
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: 14,
                  right: 14,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    backgroundColor: "rgba(255, 221, 184, 0.94)",
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: COLORS.onSecondaryFixed }}>
                    ★ 4.9 (2.4k reviews)
                  </Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: "600", color: "#ffffff" }}>
                  Scenic Nine Arch Bridge
                </Text>
              </View>
            </View>

            {/* Route Timeline & Tip */}
            <View style={{ padding: 16, gap: 14 }}>
              <View
                style={{
                  backgroundColor: isDark ? "rgba(15,23,42,0.6)" : "rgba(242,243,255,0.85)",
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <View className="flex-row justify-between mb-2">
                  <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.onSurfaceVariant }}>DEPARTURE</Text>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.primaryContainer }}>HIGH PEAK PASS</Text>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.onSurfaceVariant }}>TERMINUS</Text>
                </View>

                <View style={{ height: 20, justifyContent: "center", marginVertical: 4 }}>
                  <View style={{ height: 4, backgroundColor: COLORS.surfaceContainerHighest, borderRadius: 2 }} />
                  <View
                    style={{
                      position: "absolute",
                      left: 0,
                      width: "75%",
                      height: 4,
                      backgroundColor: COLORS.primaryContainer,
                      borderRadius: 2,
                    }}
                  />
                  <View className="flex-row justify-between items-center" style={{ position: "absolute", left: 0, right: 0 }}>
                    {[0, 1, 2, 3].map((dot) => (
                      <View
                        key={dot}
                        style={{
                          width: dot === 0 || dot === 3 ? 14 : 11,
                          height: dot === 0 || dot === 3 ? 14 : 11,
                          borderRadius: 7,
                          backgroundColor: dot === 3 ? COLORS.secondaryContainer : COLORS.primaryContainer,
                          borderWidth: 2,
                          borderColor: "#ffffff",
                        }}
                      />
                    ))}
                  </View>
                </View>

                <View className="flex-row justify-between mt-1">
                  {[
                    { city: "Colombo", time: "05:55 AM" },
                    { city: "Kandy", time: "08:45 AM" },
                    { city: "Nanu Oya", time: "12:30 PM" },
                    { city: "Ella", time: "03:15 PM" },
                  ].map((stop) => (
                    <View key={stop.city} style={{ alignItems: "center", flex: 1 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                        {stop.city}
                      </Text>
                      <Text style={{ fontSize: 9, color: COLORS.outline, marginTop: 1 }}>{stop.time}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Insider Seat Tip */}
              <View
                style={{
                  backgroundColor: isDark ? "rgba(30,64,175,0.18)" : "rgba(255,255,255,0.92)",
                  borderWidth: 1,
                  borderColor: "rgba(30, 64, 175, 0.2)",
                  borderRadius: 16,
                  padding: 12,
                  flexDirection: "row",
                  gap: 10,
                }}
              >
                <MaterialIcons name="lightbulb" size={22} color={COLORS.primaryContainer} />
                <View className="flex-1">
                  <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.primaryContainer, letterSpacing: 0.6 }}>
                    INSIDER SEAT TIP
                  </Text>
                  <Text style={{ fontSize: 12, color: isDark ? "#CBD5E1" : COLORS.onSurface, marginTop: 2, lineHeight: 17 }}>
                    Reserve 1st Class Observation Saloon or 2nd Class window seats. Sit on the{" "}
                    <Text style={{ fontWeight: "700", color: COLORS.primaryContainer }}>RIGHT side</Text> when departing Kandy toward Ella.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => Linking.openURL("https://seatreservation.railway.gov.lk/")}
                activeOpacity={0.85}
                style={[
                  {
                    backgroundColor: COLORS.primaryContainer,
                    borderRadius: 16,
                    paddingVertical: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  },
                  SHADOWS.subtle,
                ]}
              >
                <MaterialIcons name="train" size={20} color="#ffffff" />
                <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "700" }}>
                  Check Train Booking Info & Timetable
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Secondary Route Card: Coastal Line */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate("Attraction", { search: "Galle" })}
            style={[
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 14,
                borderRadius: 20,
                backgroundColor: isDark ? "rgba(30,41,59,0.88)" : "rgba(255,255,255,0.88)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
              },
              SHADOWS.card,
            ]}
          >
            <View style={{ width: 92, height: 92, borderRadius: 14, overflow: "hidden", position: "relative" }}>
              <Image source={STITCH_IMAGES.dalawellaBeach} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              <View
                style={{
                  position: "absolute",
                  bottom: 5,
                  left: 5,
                  backgroundColor: "rgba(19, 27, 46, 0.72)",
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 6,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "700", color: "#ffffff" }}>2.5 Hrs</Text>
              </View>
            </View>

            <View className="flex-1">
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="waves" size={14} color={COLORS.secondary} />
                <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.secondary, textTransform: "uppercase" }}>
                  Ocean Rails
                </Text>
              </View>
              <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface, marginTop: 2 }}>
                Coastal Line: Colombo ➔ Galle
              </Text>
              <Text numberOfLines={2} style={{ fontSize: 12, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant, marginTop: 2 }}>
                Ride inches away from breaking ocean surf and seaside colonial fortresses.
              </Text>
              <View className="flex-row items-center justify-between mt-2">
                <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                  From $6.50
                </Text>
                <View className="flex-row items-center">
                  <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                    View Route
                  </Text>
                  <MaterialIcons name="chevron-right" size={15} color={COLORS.primaryContainer} />
                </View>
              </View>
            </View>
          </TouchableOpacity>

          {/* Interactive Route Stop Finder */}
          <View
            style={[
              {
                borderRadius: 22,
                padding: 16,
                backgroundColor: isDark ? "rgba(30,41,59,0.88)" : "rgba(255,255,255,0.88)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                gap: 10,
              },
              SHADOWS.card,
            ]}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="alt-route" size={20} color={COLORS.primaryContainer} />
                <Text style={{ fontSize: 16, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                  Route Stop Finder
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => addMiddleStop(stops.length - 1)}
                activeOpacity={0.8}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: isDark ? "rgba(30,64,175,0.35)" : COLORS.primaryFixed,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                }}
              >
                <MaterialIcons name="add" size={16} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                <Text style={{ fontSize: 11, fontWeight: "800", color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                  Add Stop
                </Text>
              </TouchableOpacity>
            </View>

            {/* Stops timeline inputs */}
            <View style={{ gap: 6 }}>
              {stops.map((stopVal, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === stops.length - 1;
                return (
                  <View key={idx}>
                    <View className="flex-row items-center gap-2">
                      <MaterialIcons
                        name={isFirst ? "trip-origin" : isLast ? "location-on" : "radio-button-checked"}
                        size={16}
                        color={isFirst ? COLORS.primary : isLast ? COLORS.error : COLORS.secondary}
                      />
                      <TextInput
                        value={stopVal}
                        onChangeText={(txt) => updateStopText(idx, txt)}
                        placeholder={
                          isFirst
                            ? "Start city (e.g. Colombo)"
                            : isLast
                            ? "Destination (e.g. Kandy)"
                            : `Middle stop ${idx} (e.g. Pinnawala)`
                        }
                        placeholderTextColor={COLORS.outline}
                        style={{
                          flex: 1,
                          backgroundColor: isDark ? "rgba(15,23,42,0.7)" : "#F2F3FF",
                          borderRadius: 12,
                          paddingHorizontal: 12,
                          paddingVertical: 9,
                          fontSize: 13,
                          color: isDark ? "#F8FAFC" : COLORS.onSurface,
                        }}
                      />
                      {!isFirst && !isLast && (
                        <TouchableOpacity
                          onPress={() => removeMiddleStop(idx)}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 14,
                            backgroundColor: isDark ? "rgba(239,68,68,0.2)" : "#FEE2E2",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialIcons name="remove" size={16} color={COLORS.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={handleRouteSearch}
              disabled={loading}
              style={{
                backgroundColor: COLORS.primaryContainer,
                borderRadius: 12,
                paddingVertical: 11,
                alignItems: "center",
              }}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "700" }}>
                  Find Attractions Along Route
                </Text>
              )}
            </TouchableOpacity>

            {searched && routePlaces.length > 0 && (
              <View style={{ marginTop: 4 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? "#CBD5E1" : COLORS.onSurfaceVariant, marginBottom: 6 }}>
                  {routePlaces.length} places along your path (scroll for more)
                </Text>
                <View
                  style={{
                    height: 5 * 78,
                    borderRadius: 14,
                    overflow: "hidden",
                    borderWidth: 1,
                    borderColor: isDark ? "rgba(255,255,255,0.1)" : "#E2E8F0",
                    backgroundColor: isDark ? "rgba(15,23,42,0.55)" : "#F8FAFF",
                  }}
                >
                  <ScrollView
                    nestedScrollEnabled={true}
                    showsVerticalScrollIndicator={true}
                    contentContainerStyle={{ padding: 6, gap: 6 }}
                  >
                    {routePlaces.map((place, idx) => {
                      const isAdded = addedPlanNames.has(place.name);
                      return (
                        <View
                          key={idx}
                          style={{
                            height: 70,
                            borderRadius: 12,
                            backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
                            overflow: "hidden",
                            borderWidth: 1,
                            borderColor: isDark ? "rgba(255,255,255,0.08)" : "#E2E8F0",
                            flexDirection: "row",
                            alignItems: "center",
                          }}
                        >
                          <TouchableOpacity
                            onPress={() => {
                              if (place.raw) {
                                navigation.navigate("Attraction", { selectAttraction: place.raw });
                              } else {
                                openGoogleReviews(place.name, place.city, place.lat, place.lng);
                              }
                            }}
                            activeOpacity={0.85}
                            style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
                          >
                            <ImageWithFallback source={{ uri: place.image }} style={{ width: 70, height: 70 }} resizeMode="cover" />
                            <View style={{ flex: 1, paddingHorizontal: 10 }}>
                              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                                {idx + 1}. {place.name}
                              </Text>
                              <Text numberOfLines={1} style={{ fontSize: 11, color: COLORS.outline, marginTop: 2 }}>
                                {place.city ? `${place.city} · ` : ""}{place.dist} • ★ {place.score}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => addPlaceToScheduler(place)}
                            activeOpacity={0.8}
                            style={{
                              marginRight: 8,
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: 999,
                              backgroundColor: isAdded
                                ? (isDark ? "rgba(16,185,129,0.2)" : "#D1FAE5")
                                : COLORS.primaryFixed,
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 3,
                            }}
                          >
                            <MaterialIcons
                              name={isAdded ? "check" : "add"}
                              size={14}
                              color={isAdded ? "#059669" : COLORS.primary}
                            />
                            <Text style={{ fontSize: 11, fontWeight: "800", color: isAdded ? "#059669" : COLORS.primary }}>
                              {isAdded ? "Added" : "Plan"}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            )}
          </View>

          {/* Sri Lankan Festivals */}
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: COLORS.secondaryFixed,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="celebration" size={18} color={COLORS.secondary} />
                </View>
                <Text style={{ fontSize: 18, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                  Sri Lankan Festivals
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate("Festivals")}
                style={{
                  backgroundColor: COLORS.primaryFixed,
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: COLORS.primaryContainer }}>See All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
            >
              {FESTIVALS.map((fest, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate("Festivals")}
                  style={[
                    {
                      width: 196,
                      borderRadius: 18,
                      overflow: "hidden",
                      backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
                    },
                    SHADOWS.card,
                  ]}
                >
                  <Image source={fest.image} style={{ width: "100%", height: 110 }} resizeMode="cover" />
                  <View style={{ padding: 10 }}>
                    <View
                      style={{
                        alignSelf: "flex-start",
                        backgroundColor: fest.badgeBg,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 9999,
                        marginBottom: 4,
                      }}
                    >
                      <Text style={{ fontSize: 9, fontWeight: "700", color: fest.badgeText }}>{fest.badge}</Text>
                    </View>
                    <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                      {fest.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: COLORS.outline, marginTop: 2 }}>
                      {fest.month} • {fest.city}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Trending Photo Spots 2-Col Grid */}
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: COLORS.secondaryFixed,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="photo-camera" size={18} color={COLORS.onSecondaryFixed} />
                </View>
                <Text style={{ fontSize: 18, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                  Trending Photo Spots
                </Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate("PhotoSpots")}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                  See all (18)
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row gap-3">
              {TRENDING_PHOTO_SPOTS.map((spot) => (
                <TouchableOpacity
                  key={spot.name}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate("PhotoSpots")}
                  style={[
                    {
                      flex: 1,
                      borderRadius: 18,
                      overflow: "hidden",
                      backgroundColor: isDark ? "rgba(30,41,59,0.85)" : "rgba(255,255,255,0.85)",
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                    },
                    SHADOWS.card,
                  ]}
                >
                  <View style={{ height: 136, width: "100%", position: "relative" }}>
                    <Image source={spot.image} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(19, 27, 46, 0.25)" }} />
                    <View
                      style={{
                        position: "absolute",
                        top: 8,
                        left: 8,
                        backgroundColor: "rgba(255,255,255,0.9)",
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 9999,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 3,
                      }}
                    >
                      <MaterialIcons name="favorite" size={11} color={COLORS.secondaryContainer} />
                      <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.onSurface }}>{spot.viral}</Text>
                    </View>
                    <Text
                      style={{
                        position: "absolute",
                        bottom: 8,
                        left: 8,
                        fontSize: 10,
                        fontWeight: "700",
                        color: COLORS.secondaryFixed,
                      }}
                    >
                      {spot.location}
                    </Text>
                  </View>

                  <View style={{ padding: 10 }}>
                    <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                      {spot.name}
                    </Text>
                    <View className="flex-row items-center justify-between mt-1.5">
                      <View className="flex-row items-center gap-1">
                        <MaterialIcons name={spot.icon} size={13} color={COLORS.primaryContainer} />
                        <Text style={{ fontSize: 11, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant }}>{spot.tip}</Text>
                      </View>
                      <MaterialIcons name="north-east" size={14} color={COLORS.outline} />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Recommended Attractions */}
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <Text style={{ fontSize: 18, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                Recommended Attractions
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("Attraction")}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                  See All
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 12 }}>
              {RECOMMENDED.map((item, i) => {
                const isExpanded = expandedRecIndex === i;
                return (
                  <TouchableOpacity
                    key={i}
                    activeOpacity={0.9}
                    onPress={() => setExpandedRecIndex(isExpanded ? null : i)}
                    style={[
                      {
                        borderRadius: 20,
                        overflow: "hidden",
                        backgroundColor: isDark ? "rgba(30,41,59,0.9)" : "rgba(255,255,255,0.9)",
                        borderWidth: isExpanded ? 2 : 1,
                        borderColor: isExpanded ? COLORS.primaryContainer : isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                      },
                      SHADOWS.card,
                    ]}
                  >
                    <View className="flex-row items-center p-3">
                      <ImageWithFallback
                        source={{ uri: item.uri }}
                        style={{ width: 72, height: 72, borderRadius: 14, marginRight: 12 }}
                        resizeMode="cover"
                      />
                      <View className="flex-1 pr-2">
                        <Text style={{ fontSize: 15, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                          {item.name}
                        </Text>
                        <Text style={{ fontSize: 11, color: COLORS.outline, marginTop: 2 }}>
                          {item.city} • {item.dist}
                        </Text>
                        <View className="flex-row items-center gap-1 mt-1.5">
                          <MaterialIcons name="star" size={14} color={COLORS.secondaryContainer} />
                          <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                            {item.score}
                          </Text>
                          <Text style={{ fontSize: 11, color: COLORS.outline }}>({item.reviews} reviews)</Text>
                        </View>
                      </View>
                      <MaterialIcons
                        name={isExpanded ? "expand-less" : "expand-more"}
                        size={22}
                        color={COLORS.outline}
                      />
                    </View>
                    {isExpanded && (
                      <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                        <Text style={{ fontSize: 12, color: isDark ? "#CBD5E1" : COLORS.onSurfaceVariant, lineHeight: 18 }}>
                          {item.desc}
                        </Text>
                        <TouchableOpacity
                          onPress={() => openGoogleReviews(item.name, item.city, item.lat, item.lng)}
                          style={{
                            marginTop: 10,
                            backgroundColor: COLORS.primaryContainer,
                            borderRadius: 12,
                            paddingVertical: 9,
                            alignItems: "center",
                          }}
                        >
                          <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700" }}>View Reviews & Details</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Offline Ceylon Map Micro-Banner */}
          <TouchableOpacity
            onPress={handleOfflineMapPress}
            disabled={downloadingOffline}
            activeOpacity={0.9}
            style={[
              {
                borderRadius: 20,
                padding: 16,
                backgroundColor: COLORS.primaryContainer,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              },
              SHADOWS.floating,
            ]}
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: "rgba(255,255,255,0.2)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name={offlinePackInfo ? "offline-pin" : "map"} size={23} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#ffffff" }}>
                  {offlinePackInfo ? "Offline Ceylon Map Ready" : "Download Offline Ceylon Map"}
                </Text>
                <Text style={{ fontSize: 11, color: COLORS.primaryFixedDim, marginTop: 1 }}>
                  {offlinePackInfo
                    ? `${offlinePackInfo.attractionsCount} places · ${offlinePackInfo.hotelsCount} hotels · ${offlinePackInfo.restaurantsCount} dining saved`
                    : "Save places, GPS coordinates & tips for offline use"}
                </Text>
              </View>
            </View>
            <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999 }}>
              {downloadingOffline ? (
                <ActivityIndicator size="small" color={COLORS.primaryContainer} />
              ) : (
                <Text style={{ fontSize: 12, fontWeight: "700", color: COLORS.primaryContainer }}>
                  {offlinePackInfo ? "Open Map" : "Get Map"}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </ScrollView>

        <FloatingBottomNav activeTab="Explore" />

        <OfflineMapModal
          visible={showOfflineModal}
          onClose={() => setShowOfflineModal(false)}
          isDark={isDark}
          onPackUpdated={(info) => setOfflinePackInfo(info)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
