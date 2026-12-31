import "../global.css";
import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Alert, ScrollView, ActivityIndicator, Linking } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialIcons } from "@expo/vector-icons";
import BASE_URL from "../../../BackEnd/config.js";
import { useColorScheme } from "nativewind";
import ScreenHeader from "../components/ScreenHeader";
import FloatingBottomNav from "../components/FloatingBottomNav";
import ScenicBackground from "../components/ScenicBackground";
import BookRideSheet from "../components/BookRideSheet";
import { COLORS, SHADOWS, STITCH_IMAGES } from "../constants/theme";

const callNumber = (rawnumber) => {
  if (!rawnumber) return;
  const numberMatch = rawnumber.match(/(\d+)/);
  const number = numberMatch ? numberMatch[0] : rawnumber.replace(/[^\d+]/g, "");
  if (!number) return;
  const url = `tel:${number}`;
  Linking.canOpenURL(url)
    .then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert("Unable to call", "Phone calls are not supported on this device.");
      }
    })
    .catch((err) => {
      console.error("[Call] failed to open dialer:", err);
    });
};

const SLOT_META = {
  "All Day": { label: "All Day", order: 0, icon: "hotel", bg: COLORS.primaryFixed, color: COLORS.primary },
  BreakFast: { label: "Breakfast", order: 1, icon: "free-breakfast", bg: COLORS.secondaryFixed, color: COLORS.secondary },
  Lunch: { label: "Lunch", order: 2, icon: "restaurant", bg: COLORS.tertiaryFixed, color: COLORS.tertiaryContainer },
  Dinner: { label: "Dinner", order: 3, icon: "dinner-dining", bg: COLORS.surfaceContainerHigh, color: COLORS.primaryContainer },
};

const SLOT_ORDER = ["All Day", "BreakFast", "Lunch", "Dinner"];

const StopItem = React.memo(({ t, index, isLast, onView, onBookRide, onDelete, userEmergency, isDark }) => {
  const [showEmergency, setShowEmergency] = useState(false);
  const placeEmergency = t.emergency || null;
  const hasEmergency = !!(placeEmergency || userEmergency);

  const slotInfo = t.slot && SLOT_META[t.slot] ? SLOT_META[t.slot] : null;
  const badgeIcon = slotInfo
    ? slotInfo.icon
    : t.hotel_name
    ? "hotel"
    : t.restaurant_name
    ? "restaurant"
    : "place";
  const badgeBg = slotInfo ? slotInfo.bg : t.hotel_name ? COLORS.primaryFixed : t.restaurant_name ? COLORS.secondaryFixed : COLORS.tertiaryFixed;
  const badgeColor = slotInfo ? slotInfo.color : t.hotel_name ? COLORS.primary : t.restaurant_name ? COLORS.secondary : COLORS.tertiary;
  const typeLabel = t.hotel_name ? "Hotel" : t.restaurant_name ? "Dining" : "Sightseeing";

  return (
    <View style={{ position: "relative", flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: isLast ? 0 : 14 }}>
      {/* Vertical timeline line */}
      {!isLast && (
        <View
          style={{
            position: "absolute",
            left: 19,
            top: 40,
            bottom: -14,
            width: 2,
            backgroundColor: "rgba(30, 64, 175, 0.2)",
          }}
        />
      )}

      {/* Timeline Icon Circle */}
      <View
        style={[
          {
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: badgeBg,
            borderWidth: 1,
            borderColor: "rgba(30, 64, 175, 0.18)",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2,
          },
          SHADOWS.subtle,
        ]}
      >
        <MaterialIcons name={badgeIcon} size={19} color={badgeColor} />
      </View>

      {/* Stop Card */}
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? "rgba(15, 23, 42, 0.72)" : "rgba(255, 255, 255, 0.86)",
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.9)",
          borderRadius: 18,
          padding: 13,
        }}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5 flex-1">
            <MaterialIcons name="schedule" size={14} color={COLORS.primaryContainer} />
            <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
              {t._timeBefore ? t._timeBefore : `Stop ${index + 1}`}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: isDark ? "rgba(30,64,175,0.22)" : "rgba(30,64,175,0.1)",
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
              {slotInfo ? slotInfo.label : typeLabel}
            </Text>
          </View>
        </View>

        <Text
          numberOfLines={1}
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: isDark ? "#F8FAFC" : COLORS.onSurface,
            marginTop: 5,
          }}
        >
          {t.attraction_name || t.hotel_name || t.restaurant_name}
        </Text>

        {t.city ? (
          <Text numberOfLines={1} style={{ fontSize: 11, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant, marginTop: 2 }}>
            {t.city}{t.province ? `, ${t.province}` : ""}
          </Text>
        ) : null}

        <View className="flex-row items-center justify-between mt-3 gap-2">
          <View className="flex-row items-center flex-wrap flex-1 min-w-0 gap-1.5">
            <TouchableOpacity
              onPress={onView}
              style={{
                backgroundColor: COLORS.primaryContainer,
                borderRadius: 9999,
                paddingHorizontal: 12,
                paddingVertical: 6,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <MaterialIcons name="visibility" size={13} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>View</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onBookRide}
              style={{
                backgroundColor: isDark ? "rgba(245,158,11,0.22)" : COLORS.secondaryFixed,
                borderRadius: 9999,
                paddingHorizontal: 11,
                paddingVertical: 6,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <MaterialIcons name="directions-car" size={13} color={isDark ? "#FCD34D" : COLORS.secondary} />
              <Text style={{ color: isDark ? "#FCD34D" : COLORS.onSecondaryFixed, fontSize: 11, fontWeight: "700" }}>Ride</Text>
            </TouchableOpacity>

            {hasEmergency && (
              <TouchableOpacity
                onPress={() => setShowEmergency((p) => !p)}
                style={{
                  backgroundColor: COLORS.errorContainer,
                  borderRadius: 9999,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <MaterialIcons name="emergency" size={13} color={COLORS.error} />
                <Text style={{ color: COLORS.error, fontSize: 11, fontWeight: "700" }}>SOS</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={onDelete}
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              flexShrink: 0,
              marginLeft: 4,
              backgroundColor: isDark ? "rgba(186,26,26,0.22)" : COLORS.errorContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="delete-outline" size={15} color={COLORS.error} />
          </TouchableOpacity>
        </View>

        {showEmergency && (
          <View
            style={{
              marginTop: 10,
              backgroundColor: isDark ? "rgba(127,29,29,0.3)" : "#FEF2F2",
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: "rgba(186,26,26,0.25)",
            }}
          >
            <Text style={{ color: COLORS.error, fontSize: 11, fontWeight: "700", marginBottom: 4 }}>
              Emergency Contacts
            </Text>
            {placeEmergency
              ? placeEmergency.split(/[;,|]/).map((line, i) => {
                  const trimmed = line.trim();
                  return trimmed ? (
                    <TouchableOpacity key={i} onPress={() => callNumber(trimmed)}>
                      <Text style={{ color: COLORS.primaryContainer, fontSize: 11, textDecorationLine: "underline", marginBottom: 2 }}>
                        {trimmed}
                      </Text>
                    </TouchableOpacity>
                  ) : null;
                })
              : null}
            {userEmergency ? (
              <View style={{ marginTop: 4 }}>
                {userEmergency.name ? (
                  <Text style={{ fontSize: 11, color: isDark ? "#E2E8F0" : COLORS.onSurface }}>
                    Personal Contact: <Text style={{ fontWeight: "700" }}>{userEmergency.name}</Text>
                  </Text>
                ) : null}
                {userEmergency.phone ? (
                  <TouchableOpacity onPress={() => callNumber(userEmergency.phone)}>
                    <Text style={{ fontSize: 11, color: COLORS.error, fontWeight: "700", marginTop: 2 }}>
                      Call: {userEmergency.phone}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
});

export default function TourPlaning() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const [task, setTask] = useState({});
  const [travelTimes, setTravelTimes] = useState({});
  const [optimizing, setOptimizing] = useState({});
  const [rideTarget, setRideTarget] = useState(null);
  const [userEmergency, setUserEmergency] = useState(null);
  const [showDayEmergency, setShowDayEmergency] = useState({});

  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  function formatDate(newDate) {
    return `${DAY_NAMES[newDate.getDay()]},${MONTH_NAMES[newDate.getMonth()]},${newDate.getDate()}`;
  }

  const [date, setDate] = useState([{ id: 1, dateStr: formatDate(new Date()) }]);
  const [selectedDayId, setSelectedDayId] = useState(1);

  const loadAllTask = async () => {
    try {
      const entries = await Promise.all(
        date.map(async (d) => {
          const saved = await AsyncStorage.getItem(`task_day_${d.id}`);
          return [d.id, saved ? JSON.parse(saved) : []];
        })
      );
      setTask(Object.fromEntries(entries));
    } catch (err) {
      console.error("Failed to load tasks:", err);
    }
  };

  const isFocused = useIsFocused();

  const fetchUserEmergency = async () => {
    try {
      let email = await AsyncStorage.getItem("userEmail");
      if (!email) email = "umesh1234@gmail.com";
      const url = `${BASE_URL}/auth/user?email=${encodeURIComponent(email)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && data.user?.emergencyContact) {
        setUserEmergency(data.user.emergencyContact);
      }
    } catch (err) {
      console.error("[Emergency] fetch failed:", err);
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadAllTask();
      fetchUserEmergency();
    }
  }, [isFocused]);

  const getDistanceKm = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLng = (lng2 - lng1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const getTravelTime = async (lat1, lng1, lat2, lng2) => {
    const res = await fetch(
      `https://api.openrouteservice.org/v2/directions/driving-car?api_key=eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImFhODkyNmRmMzMyMzRlMGViNmU4YjI3MjAwNzExNzIxIiwiaCI6Im11cm11cjY0In0=&start=${lng1},${lat1}&end=${lng2},${lat2}`
    );
    const data = await res.json();
    const seconds = data.features[0].properties.segment[0].duration;
    const mins = Math.round(seconds / 60);
    return mins < 60 ? `~${mins}m drive` : `~${Math.floor(mins / 60)}h ${mins % 60}m drive`;
  };

  const computeTravelTimes = async (dayId, stops) => {
    if (stops.length < 2) {
      setTravelTimes((prev) => ({ ...prev, [dayId]: [] }));
      return;
    }
    const times = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const s = stops[i], e = stops[i + 1];
      if (s.latitude && s.longitude && e.latitude && e.longitude) {
        try {
          const t = await getTravelTime(s.latitude, s.longitude, e.latitude, e.longitude);
          times.push(t);
        } catch (_) {
          const km = getDistanceKm(s.latitude, s.longitude, e.latitude, e.longitude);
          times.push(`~${km.toFixed(1)} km`);
        }
      } else {
        times.push(null);
      }
    }
    setTravelTimes((prev) => ({ ...prev, [dayId]: times }));
  };

  useEffect(() => {
    date.forEach((d) => {
      const stops = task[d.id] || [];
      if (stops.length > 1) computeTravelTimes(d.id, stops);
    });
  }, [task]);

  const getMissig = (dayId) => {
    const stops = task[dayId] || [];
    const hasAllDayHotel = stops.some((s) => s.hotel_name && s.slot === "All Day");
    if (hasAllDayHotel) return [];
    const filled = new Set(stops.map((s) => s.slot).filter(Boolean));
    return ["BreakFast", "Lunch", "Dinner"].filter((m) => !filled.has(m));
  };

  const createDay = () => {
    const newDayId = date.length + 1;
    const nextDateObj = new Date();
    nextDateObj.setDate(nextDateObj.getDate() + date.length);
    const newDay = { id: newDayId, dateStr: formatDate(nextDateObj) };
    setDate((prev) => [...prev, newDay]);
    setTask((prev) => ({ ...prev, [newDayId]: [] }));
    setSelectedDayId(newDayId);
  };

  const addDay = () => {
    const lastDay = date[date.length - 1];
    const missing = lastDay ? getMissig(lastDay.id) : [];
    if (missing.length > 0) {
      const labels = missing.map((m) => SLOT_META[m]?.label || m).join(", ");
      Alert.alert(
        `Day ${lastDay.id} meals incomplete`,
        `Missing: ${labels}.\n\nAdd these restaurants before starting a new day, or continue anyway?`,
        [
          { text: "Go back & add", style: "cancel" },
          { text: "Continue Anyway", onPress: createDay },
        ]
      );
    } else {
      createDay();
    }
  };

  const deleteDay = async (id) => {
    if (date.length === 1) {
      Alert.alert("Keep one day", "A tour plan must have at least one day.");
      return;
    }
    const remainingDays = date.filter((day) => day.id !== id);
    const nextDates = remainingDays.map((day, index) => ({ ...day, id: index + 1 }));
    const nextTasks = Object.fromEntries(
      nextDates.map((day, index) => [day.id, task[remainingDays[index].id] || []])
    );

    try {
      await AsyncStorage.multiRemove(date.map((day) => `task_day_${day.id}`));
      await Promise.all(
        nextDates.map((day) => AsyncStorage.setItem(`task_day_${day.id}`, JSON.stringify(nextTasks[day.id])))
      );
      setDate(nextDates);
      setTask(nextTasks);
      setSelectedDayId((current) => (current === id ? Math.max(1, id - 1) : current > id ? current - 1 : current));
    } catch (error) {
      console.error("Failed to delete trip day:", error);
      Alert.alert("Unable to delete day", "Please try again.");
    }
  };

  const deleteTask = async (dayId, index) => {
    try {
      const updated = task[dayId].filter((_, i) => i !== index);
      setTask((prev) => ({ ...prev, [dayId]: updated }));
      await AsyncStorage.setItem(`task_day_${dayId}`, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  const optimez = (stops) => {
    const groups = {};
    stops.forEach((s) => {
      const key = s.slot || "__none__";
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    });

    const optimizeGroup = (groupStops) => {
      if (!groupStops || groupStops.length <= 2) return groupStops || [];
      const remaining = [...groupStops];
      const ordered = [remaining.splice(0, 1)[0]];
      while (remaining.length > 0) {
        const last = ordered[ordered.length - 1];
        let bestIndex = 0;
        let bestDist = Infinity;
        remaining.forEach((s, i) => {
          const d = getDistanceKm(last.latitude, last.longitude, s.latitude, s.longitude);
          if (d < bestDist) {
            bestDist = d;
            bestIndex = i;
          }
        });
        ordered.push(remaining.splice(bestIndex, 1)[0]);
      }
      return ordered;
    };

    const orderedKeys = [...SLOT_ORDER.filter((k) => groups[k]), ...(groups["__none__"] ? ["__none__"] : [])];
    return orderedKeys.flatMap((key) => optimizeGroup(groups[key]));
  };

  const totalRouteKm = (stops) => {
    let total = 0;
    for (let i = 0; i < stops.length - 1; i++) {
      total += getDistanceKm(stops[i].latitude, stops[i].longitude, stops[i + 1].latitude, stops[i + 1].longitude);
    }
    return total.toFixed(1);
  };

  const optinmize = async (dayId) => {
    const stops = task[dayId] || [];
    if (stops.length < 3) {
      Alert.alert("Need at least 3 stops", "Add more places to optimise the route.");
      return;
    }
    const cordinates = stops.every((s) => s.longitude && s.latitude);
    if (!cordinates) {
      Alert.alert("Missing coordinates", "Some stops don't have location data.");
      return;
    }

    const beforeKm = totalRouteKm(stops);
    const optimzed = optimez(stops);
    const afterKm = totalRouteKm(optimzed);

    if (parseFloat(afterKm) >= parseFloat(beforeKm)) {
      Alert.alert("Already optimal", `Your route (${beforeKm} km) is already in the best order we can find.`);
      return;
    }

    const saved = (parseFloat(beforeKm) - parseFloat(afterKm)).toFixed(1);

    Alert.alert(
      "Optimise route?",
      `Reorder ${stops.length} stops to save ${saved} km.\n\nBefore: ${beforeKm} km total\nAfter: ${afterKm} km total`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Apply",
          onPress: async () => {
            setOptimizing((prev) => ({ ...prev, [dayId]: true }));
            setTask((prev) => ({ ...prev, [dayId]: optimzed }));
            await AsyncStorage.setItem(`task_day_${dayId}`, JSON.stringify(optimzed));
            await computeTravelTimes(dayId, optimzed);
            setOptimizing((prev) => ({ ...prev, [dayId]: false }));
          },
        },
      ]
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={["top", "right", "left"]}>
        <ScenicBackground source={STITCH_IMAGES.sigiriya} />

        <ScreenHeader title="Schedule" subtitle="Voyage Ceylon" mode="tab" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 112, gap: 18 }}
        >
          {/* Header Section */}
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text style={{ fontSize: 20, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                My Tour Plan
              </Text>
              <Text style={{ fontSize: 12, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant, marginTop: 2 }}>
                Crafting your perfect Sri Lankan journey
              </Text>
            </View>
            <TouchableOpacity
              onPress={addDay}
              activeOpacity={0.85}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 9999,
                  backgroundColor: COLORS.primaryContainer,
                },
                SHADOWS.subtle,
              ]}
            >
              <MaterialIcons name="add" size={18} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700" }}>Add New Day</Text>
            </TouchableOpacity>
          </View>

          {/* Active Trip Overview Card */}
          <View
            style={[
              {
                borderRadius: 20,
                backgroundColor: isDark ? "rgba(30,41,59,0.85)" : "rgba(255,255,255,0.82)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              },
              SHADOWS.card,
            ]}
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: "rgba(30, 64, 175, 0.12)",
                  borderWidth: 1,
                  borderColor: "rgba(30, 64, 175, 0.2)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="calendar-month" size={25} color={COLORS.primaryContainer} />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <View style={{ backgroundColor: COLORS.secondaryFixed, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 }}>
                    <Text style={{ fontSize: 9, fontWeight: "700", color: COLORS.onSecondaryFixed, textTransform: "uppercase" }}>
                      Active Itinerary
                    </Text>
                  </View>
                </View>
                <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface, marginTop: 3 }}>
                  {date.length}-Day Ceylon Grand Tour
                </Text>
              </View>
            </View>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.9)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="swap-horiz" size={20} color={COLORS.onSurfaceVariant} />
            </View>
          </View>

          {/* ── Route Planner Banner ── */}
          <TouchableOpacity
            onPress={() => navigation.navigate('RoutePlanner')}
            activeOpacity={0.88}
            style={[
              {
                borderRadius: 20,
                backgroundColor: isDark ? 'rgba(30,64,175,0.22)' : COLORS.primaryFixed,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(184,196,255,0.25)' : 'rgba(0,40,142,0.18)',
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              },
              SHADOWS.card,
            ]}
          >
            <View style={{
              width: 48, height: 48, borderRadius: 14,
              backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(30,64,175,0.12)',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <MaterialIcons name="alt-route" size={26} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                Route Planner
              </Text>
              <Text style={{ fontSize: 12, color: isDark ? COLORS.primaryFixedDim : COLORS.primary, marginTop: 2 }}>
                Add stops · find places along the way
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
          </TouchableOpacity>

          {/* Horizontal Day Selector Pills */}
          <View>
            <View className="flex-row items-center justify-between mb-2">
              <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface, textTransform: "uppercase", letterSpacing: 0.8 }}>
                Select Day
              </Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                {date.length} {date.length === 1 ? "Day" : "Days"} Total
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 4 }}
            >
              {date.map((day) => {
                const isSelected = selectedDayId === day.id;
                const [, month = "", dayNumber = ""] = day.dateStr.split(",");
                return (
                  <TouchableOpacity
                    key={day.id}
                    onPress={() => setSelectedDayId(day.id)}
                    activeOpacity={0.85}
                    style={[
                      {
                        minWidth: 78,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderRadius: 16,
                        alignItems: "center",
                        backgroundColor: isSelected
                          ? COLORS.primaryContainer
                          : isDark
                          ? "rgba(30,41,59,0.85)"
                          : "rgba(255,255,255,0.82)",
                        borderWidth: 1,
                        borderColor: isSelected
                          ? COLORS.primaryContainer
                          : isDark
                          ? "rgba(255,255,255,0.12)"
                          : "rgba(255,255,255,0.85)",
                      },
                      SHADOWS.subtle,
                    ]}
                  >
                    <Text style={{ fontSize: 10, fontWeight: "600", color: isSelected ? "rgba(255,255,255,0.8)" : COLORS.onSurfaceVariant }}>
                      Day {day.id}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: isSelected ? "#ffffff" : isDark ? "#F8FAFC" : COLORS.onSurface, marginTop: 2 }}>
                      {month.slice(0, 3)} {dayNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Active Day Detailed Card & Timeline */}
          {date
            .filter((day) => day.id === selectedDayId)
            .map((currentDay) => {
              const dayTasks = task[currentDay.id] || [];
              return (
                <View
                  key={currentDay.id}
                  style={[
                    {
                      borderRadius: 24,
                      overflow: "hidden",
                      backgroundColor: isDark ? "rgba(30,41,59,0.88)" : "rgba(255,255,255,0.86)",
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                    },
                    SHADOWS.card,
                  ]}
                >
                  {/* Day Card Sapphire Header */}
                  <View style={{ backgroundColor: COLORS.primaryContainer, padding: 16 }}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3 flex-1 pr-2">
                        <View
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 14,
                            backgroundColor: "rgba(255,255,255,0.2)",
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.3)",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialIcons name="calendar-month" size={23} color="#ffffff" />
                        </View>
                        <View className="flex-1">
                          <Text style={{ fontSize: 18, fontWeight: "700", color: "#ffffff" }}>Day {currentDay.id}</Text>
                          <Text numberOfLines={1} style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", marginTop: 2 }}>
                            {currentDay.dateStr.replace(/,/g, ", ")}
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row items-center gap-2">
                        <TouchableOpacity
                          onPress={() =>
                            setShowDayEmergency((prev) => ({ ...prev, [currentDay.id]: !prev[currentDay.id] }))
                          }
                          style={{
                            backgroundColor: COLORS.error,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 9999,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <MaterialIcons name="call" size={14} color="#ffffff" />
                          <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>SOS</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => deleteDay(currentDay.id)}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: "rgba(255,255,255,0.2)",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialIcons name="delete" size={17} color="#ffffff" />
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => navigation.navigate("Search", { dayID: currentDay.id })}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: "rgba(255,255,255,0.2)",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialIcons name="add" size={19} color="#ffffff" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Day Emergency Panel */}
                    {showDayEmergency[currentDay.id] && (
                      <View
                        style={{
                          marginTop: 12,
                          backgroundColor: isDark ? "rgba(127,29,29,0.45)" : "#FEF2F2",
                          borderRadius: 16,
                          padding: 12,
                        }}
                      >
                        <Text style={{ color: COLORS.error, fontWeight: "700", fontSize: 13, marginBottom: 6 }}>
                          Day Emergency Contacts
                        </Text>
                        {userEmergency ? (
                          <View style={{ marginBottom: 6 }}>
                            {userEmergency.name ? (
                              <Text style={{ fontSize: 12, color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                                Personal: <Text style={{ fontWeight: "700" }}>{userEmergency.name}</Text>
                              </Text>
                            ) : null}
                            {userEmergency.phone ? (
                              <TouchableOpacity onPress={() => callNumber(userEmergency.phone)}>
                                <Text style={{ fontSize: 12, color: COLORS.error, fontWeight: "700", marginTop: 2 }}>
                                  Tap to Call: {userEmergency.phone}
                                </Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        ) : (
                          <Text style={{ fontSize: 11, color: COLORS.outline }}>No personal emergency contact set.</Text>
                        )}
                      </View>
                    )}

                    {/* Optimize Route button */}
                    {dayTasks.length >= 3 && (
                      <TouchableOpacity
                        onPress={() => optinmize(currentDay.id)}
                        disabled={!!optimizing[currentDay.id]}
                        style={{
                          marginTop: 12,
                          backgroundColor: "rgba(255,255,255,0.2)",
                          borderRadius: 9999,
                          paddingVertical: 7,
                          paddingHorizontal: 14,
                          flexDirection: "row",
                          alignItems: "center",
                          alignSelf: "flex-start",
                          gap: 6,
                        }}
                      >
                        {optimizing[currentDay.id] ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <MaterialIcons name="auto-fix-high" size={15} color="#ffffff" />
                        )}
                        <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "700" }}>
                          {optimizing[currentDay.id] ? "Optimising…" : `Optimise Route (${totalRouteKm(dayTasks)} km)`}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Timeline Body */}
                  <View style={{ padding: 16 }}>
                    {dayTasks.length === 0 ? (
                      <View style={{ paddingVertical: 28, alignItems: "center" }}>
                        <MaterialIcons name="explore" size={32} color={COLORS.outlineVariant} />
                        <Text style={{ color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant, fontSize: 15, fontWeight: "600", marginTop: 8 }}>
                          No stops added yet
                        </Text>
                        <Text style={{ color: COLORS.outline, fontSize: 12, marginTop: 3 }}>
                          Add hotels, attractions or restaurants below
                        </Text>
                      </View>
                    ) : (
                      dayTasks.map((t, index) => {
                        const timeBefore = (travelTimes[currentDay.id] || [])[index - 1];
                        const item = { ...t, _timeBefore: timeBefore };
                        return (
                          <StopItem
                            key={index}
                            t={item}
                            index={index}
                            isLast={index === dayTasks.length - 1}
                            userEmergency={userEmergency}
                            isDark={isDark}
                            onView={() => {
                              if (t.hotel_name) navigation.navigate("Hotels", { hotel: t });
                              else if (t.restaurant_name) navigation.navigate("Resturants", { resturant: t });
                              else navigation.navigate("AttractionDetails", { place: t });
                            }}
                            onBookRide={() => {
                              const prev = index > 0 ? dayTasks[index - 1] : null;
                              const toStop = (p) => p ? {
                                name: p.attraction_name || p.hotel_name || p.restaurant_name,
                                latitude: p.latitude ?? null,
                                longitude: p.longitude ?? null,
                              } : null;
                              setRideTarget({
                                pickup: toStop(prev),
                                destination: toStop(t),
                              });
                            }}
                            onDelete={() => deleteTask(currentDay.id, index)}
                          />
                        );
                      })
                    )}

                    {/* Add Stop CTA */}
                    <TouchableOpacity
                      onPress={() => navigation.navigate("Search", { dayID: currentDay.id })}
                      activeOpacity={0.85}
                      style={{
                        marginTop: 14,
                        paddingVertical: 13,
                        paddingHorizontal: 14,
                        borderRadius: 16,
                        backgroundColor: isDark ? "rgba(30,64,175,0.22)" : "rgba(30,64,175,0.08)",
                        borderWidth: 1,
                        borderColor: "rgba(30,64,175,0.22)",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      <View
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          backgroundColor: COLORS.primaryContainer,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <MaterialIcons name="add" size={17} color="#ffffff" />
                      </View>
                      <Text style={{ color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer, fontSize: 12, fontWeight: "700" }}>
                        Add Stop to Day {currentDay.id} (Hotel, Attraction, or Dining)
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

          {/* Emergency & Assistance Quick-Access Card */}
          <View
            style={[
              {
                borderRadius: 20,
                backgroundColor: isDark ? "rgba(30,41,59,0.88)" : "rgba(255,255,255,0.88)",
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              },
              SHADOWS.card,
            ]}
          >
            <View className="flex-row items-center gap-3 flex-1">
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: COLORS.errorContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="local-police" size={20} color={COLORS.error} />
              </View>
              <View className="flex-1">
                <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.error, textTransform: "uppercase", letterSpacing: 0.8 }}>
                  Emergency & Ceylon Support
                </Text>
                <Text style={{ fontSize: 13, color: isDark ? "#F8FAFC" : COLORS.onSurface, marginTop: 2 }}>
                  24/7 Tourist Police Hotline <Text style={{ fontWeight: "800" }}>1912</Text>
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => callNumber("1912")}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 9999,
                backgroundColor: COLORS.primaryContainer,
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
              }}
            >
              <MaterialIcons name="call" size={14} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700" }}>Call</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <FloatingBottomNav activeTab="Schedule" />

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
