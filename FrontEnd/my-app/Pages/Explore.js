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
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as WebBrowser from "expo-web-browser";
import * as Location from "expo-location";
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

const SUGGESTED_TRAIN_ROUTES = [
  {
    key: "coastal",
    label: "Coastal Side",
    subtitle: "Colombo Fort → Galle",
    from: "Colombo Fort",
    to: "Galle",
    trainClass: "2nd Class",
    icon: "beach-access",
  },
  {
    key: "ella",
    label: "Ella Side",
    subtitle: "Colombo Fort → Ella",
    from: "Colombo Fort",
    to: "Ella",
    trainClass: "1st Class",
    icon: "landscape",
  },
  {
    key: "hill",
    label: "Hill Side",
    subtitle: "Colombo Fort → Nanuoya",
    from: "Colombo Fort",
    to: "Nanuoya",
    trainClass: "2nd Class",
    icon: "terrain",
  },
];

const PREDEFINED_ROUTES = [
  {
    key: "coastal-ride",
    tag: "Coastal Side",
    icon: "waves",
    title: "Coastal Side Ride: Colombo ➔ Galle",
    description: "Ride along golden beaches, ocean surf, and historic coastal fortresses.",
    duration: "2.5 Hrs",
    image: STITCH_IMAGES.dalawellaBeach,
    stops: ["Colombo", "Galle"],
    routeCities: ["Colombo", "Mount Lavinia", "Kalutara", "Bentota", "Kosgoda", "Ambalangoda", "Hikkaduwa", "Galle", "Unawatuna"],
  },
  {
    key: "hill-ride",
    tag: "Hill Side",
    icon: "terrain",
    title: "Hill Side Ride: Colombo ➔ Nuwara Eliya",
    description: "Wind through misty tea plantations, waterfalls, and cool mountain peaks.",
    duration: "6.5 Hrs",
    image: STITCH_IMAGES.mistyTeaWallpaper,
    stops: ["Colombo", "Nuwara Eliya"],
    routeCities: ["Colombo", "Pinnawala", "Kandy", "Peradeniya", "Gampola", "Ramboda", "Nuwara Eliya"],
  },
  {
    key: "ella-ride",
    tag: "Ella Side",
    icon: "landscape",
    title: "Ella Mountain Ride: Colombo ➔ Ella",
    description: "Cross the iconic Nine Arch Bridge, cloud forests, and scenic tea valleys.",
    duration: "9 Hrs",
    image: STITCH_IMAGES.pidurangala,
    stops: ["Colombo", "Ella"],
    routeCities: ["Colombo", "Kandy", "Nanuoya", "Hatton", "Haputale", "Bandarawela", "Ella"],
  },
  {
    key: "heritage-ride",
    tag: "Heritage Side",
    icon: "temple-buddhist",
    title: "Cultural Triangle: Colombo ➔ Sigiriya",
    description: "Explore ancient rock fortresses, cave temples, and royal heritage sites.",
    duration: "4.5 Hrs",
    image: STITCH_IMAGES.sigiriya,
    stops: ["Colombo", "Sigiriya"],
    routeCities: ["Colombo", "Kurunegala", "Matale", "Dambulla", "Sigiriya", "Habarana", "Polonnaruwa"],
  },
];

const getTomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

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

  // Pravesha.lk Train Booking state
  const [selectedTrainRoute, setSelectedTrainRoute] = useState(null);
  const [trainFrom, setTrainFrom] = useState("");
  const [trainTo, setTrainTo] = useState("");
  const [trainDate, setTrainDate] = useState(getTomorrowIso());
  const [trainPassengers, setTrainPassengers] = useState("1");
  const [trainClass, setTrainClass] = useState("2nd Class");
  const [showPraveshaModal, setShowPraveshaModal] = useState(false);
  const [showBusBookingModal, setShowBusBookingModal] = useState(false);
  const [busFrom, setBusFrom] = useState("");
  const [busTo, setBusTo] = useState("");
  const [busDate, setBusDate] = useState(getTomorrowIso());
  const [busNearestInfo, setBusNearestInfo] = useState(null);
  const [busLocating, setBusLocating] = useState(false);
  const praveshaWebRef = React.useRef(null);
  const sltbWebRef = React.useRef(null);
  const [recommendedPlaces, setRecommendedPlaces] = useState(RECOMMENDED);
  const [trendingSpots, setTrendingSpots] = useState(TRENDING_PHOTO_SPOTS);

  const calcDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  useEffect(() => {
    let mounted = true;
    const loadPersonalRecommendations = async () => {
      try {
        const email = await AsyncStorage.getItem("email");
        let locationQuery = "";
        let userLat = null;
        let userLng = null;
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === "granted") {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            if (loc?.coords) {
              userLat = loc.coords.latitude;
              userLng = loc.coords.longitude;
              locationQuery = `&lat=${userLat}&lng=${userLng}`;
            }
          }
        } catch (_) {}

        const res = await fetch(
          `${BASE_URL}/recommendations/personal?email=${encodeURIComponent(email || "")}`
        );
        let data = res.ok ? await res.json() : [];
        if (!Array.isArray(data) || data.length === 0) {
          const fallbackRes = await fetch(`${BASE_URL}/Attraction`);
          if (fallbackRes.ok) {
            const allAttractions = await fallbackRes.json();
            if (Array.isArray(allAttractions)) data = allAttractions;
          }
        }
        if (mounted && Array.isArray(data) && data.length > 0) {
          const mapped = data.slice(0, 3).map((p) => {
            const pLat = p.latitude ?? p.lat;
            const pLng = p.longitude ?? p.lng;
            const computedDist =
              p.distanceKm != null
                ? Number(p.distanceKm)
                : userLat != null && userLng != null && pLat != null && pLng != null
                ? calcDistanceKm(userLat, userLng, Number(pLat), Number(pLng))
                : null;
            return {
              _id: p._id,
              name: p.attraction_name || p.name || "Attraction",
              city: p.city || p.district || p.province || "Sri Lanka",
              lat: pLat,
              lng: pLng,
              category: p.category || "Attraction",
              desc: p.description || p.short_description || "Discover this recommended destination tailored to your travel interests.",
              dist: computedDist != null ? `${computedDist.toFixed(1)} Km away` : (p.city || "Sri Lanka"),
              score: p.rating != null ? String(Number(p.rating).toFixed(1)) : "4.5",
              reviews: p.reviews_count != null ? String(p.reviews_count) : "120",
              uri: p.image_url || p.uri || STITCH_IMAGES.dalawellaBeach,
            };
          });
          setRecommendedPlaces(mapped);
        }
      } catch (e) {
        console.warn("Failed to load personalized Explore recommendations:", e?.message || e);
      }
    };
    loadPersonalRecommendations();
    const loadTrendingSpots = async () => {
      try {
        const res = await fetch(`${BASE_URL}/popular`);
        if (!res.ok) return;
        const data = await res.json();
        if (mounted && Array.isArray(data) && data.length > 0) {
          const maxCount = Math.max(...data.map((s) => Number(s.count) || 0), 1);
          const filtered = data
            .map((s) => {
              const rate = Math.round(((Number(s.count) || 0) / maxCount) * 100);
              return {
                name: s.attraction_name || s.name || "Photo Spot",
                location: s.city || s.province || "Sri Lanka",
                viralRate: rate,
                viral: `${rate}% Viral`,
                tip: s.best_time || s.category || "Popular spot",
                icon: "photo-camera",
                image: s.image_url || STITCH_IMAGES.dalawellaBeach,
              };
            })
            .slice(0, 4);
          if (filtered.length > 0) setTrendingSpots(filtered);
        }
      } catch (e) {
        console.warn("Failed to load trending photo spots:", e?.message || e);
      }
    };
    loadTrendingSpots();
    return () => {
      mounted = false;
    };
  }, []);

  const buildSltbAutofillScript = (fromPlace, toPlace, travelDate) => {
    const f = JSON.stringify(fromPlace || "");
    const t = JSON.stringify(toPlace || "");
    const d = JSON.stringify(travelDate || "");
    return `
      (function() {
        var fromName = ${f};
        var toName = ${t};
        var travelDate = ${d};

        function setVal(el, val) {
          if (!el || !val) return;
          try {
            var proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
            var setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
            setter.call(el, val);
          } catch (e) {
            el.value = val;
          }
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }

        function findInput(keywords) {
          var inputs = Array.from(document.querySelectorAll('input, select')).filter(function(el) {
            return el.offsetParent !== null && !el.disabled && el.type !== 'hidden' && el.type !== 'submit' && el.type !== 'button';
          });
          for (var i = 0; i < inputs.length; i++) {
            var el = inputs[i];
            var meta = ((el.placeholder || '') + ' ' + (el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '')).toLowerCase();
            var label = el.id ? document.querySelector('label[for="' + el.id + '"]') : null;
            if (label) meta += ' ' + (label.textContent || '').toLowerCase();
            for (var k = 0; k < keywords.length; k++) {
              if (meta.indexOf(keywords[k]) !== -1) return el;
            }
          }
          return null;
        }

        function fillAutocomplete(keywords, value, cb) {
          if (!value) { if (cb) cb(); return; }
          var el = findInput(keywords);
          if (!el) { if (cb) cb(); return; }
          el.focus();
          el.click();
          setVal(el, value);
          setTimeout(function() {
            var lower = value.toLowerCase();
            var opts = Array.from(document.querySelectorAll('li, [role="option"], .ui-menu-item, .select2-results__option, div[class*="option"], div[class*="suggestion"]')).filter(function(o) {
              return o.offsetParent !== null;
            });
            var match = opts.find(function(o) {
              return (o.textContent || '').trim().toLowerCase().indexOf(lower) !== -1;
            });
            if (match) match.click();
            setTimeout(function() { if (cb) cb(); }, 250);
          }, 500);
        }

        fillAutocomplete(['from', 'origin', 'leaving', 'departure', 'start'], fromName, function() {
          fillAutocomplete(['to', 'dest', 'going', 'arrival', 'end'], toName, function() {
            if (travelDate) {
              var dateEl = findInput(['date', 'journey', 'travel']);
              if (dateEl) setVal(dateEl, travelDate);
            }
          });
        });
      })();
      true;
    `;
  };

  const buildPraveshaAutofillScript = (fromStation, toStation, passengers, selectedClass) => {
    const f = JSON.stringify(fromStation || "");
    const t = JSON.stringify(toStation || "");
    const pCount = Math.max(1, parseInt(passengers, 10) || 1);
    const classMap = {
      "1st Class": "First Class",
      "2nd Class": "Second Class",
      "3rd Class": "Third Class",
    };
    const clsName = JSON.stringify(classMap[selectedClass] || "Second Class");

    return `
      (function() {
        var fromName = ${f};
        var toName = ${t};
        var adultsNeeded = ${pCount};
        var targetClass = ${clsName};

        function setReactInput(el, val) {
          if (!el) return;
          var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }

        function findFieldInput(labelText) {
          var labels = Array.from(document.querySelectorAll('label'));
          for (var i = 0; i < labels.length; i++) {
            if ((labels[i].textContent || '').trim().toLowerCase() === labelText.toLowerCase()) {
              var parent = labels[i].parentElement;
              var inp = parent ? parent.querySelector('input') : null;
              if (inp && inp.offsetParent !== null) return inp;
            }
          }
          return null;
        }

        function pickStation(labelText, stationName, cb) {
          if (!stationName) { if (cb) cb(); return; }
          var inp = findFieldInput(labelText);
          if (!inp || inp.disabled) {
            setTimeout(function() { pickStation(labelText, stationName, cb); }, 350);
            return;
          }
          inp.click();
          inp.focus();
          setTimeout(function() {
            var active = document.activeElement;
            if (active && active.tagName === 'INPUT' && !active.disabled) {
              setReactInput(active, stationName);
            } else {
              setReactInput(inp, stationName);
            }
            setTimeout(function() {
              var lower = stationName.toLowerCase();
              var candidates = Array.from(document.querySelectorAll('li, button, [role="option"], div[class*="cursor-pointer"]')).filter(function(el) {
                return el.offsetParent !== null;
              });
              var exact = candidates.find(function(el) {
                var txt = (el.textContent || '').trim().toLowerCase();
                var clean = txt.split('(')[0].trim();
                return txt === lower || clean === lower;
              });
              var target = exact || candidates.find(function(el) {
                var txt = (el.textContent || '').trim().toLowerCase();
                if (txt.length >= 48) return false;
                var words = txt.split(/[^a-z0-9]+/);
                return words.indexOf(lower) !== -1 || txt.indexOf(lower + ' ') === 0;
              });
              if (target) target.click();
              setTimeout(function() { if (cb) cb(); }, 350);
            }, 550);
          }, 250);
        }

        function pickPassengersAndClass() {
          var pInp = findFieldInput('Passengers & Class');
          if (!pInp) return;
          pInp.click();
          setTimeout(function() {
            var allBtns = Array.from(document.querySelectorAll('button')).filter(function(b) {
              return b.offsetParent !== null;
            });
            var plusBtns = allBtns.filter(function(b) {
              var t = (b.textContent || '').trim();
              var aria = (b.getAttribute('aria-label') || '').toLowerCase();
              return t === '+' || aria.indexOf('increase') !== -1 || aria.indexOf('add adult') !== -1;
            });
            var adultPlus = plusBtns[0];
            if (adultPlus) {
              for (var i = 0; i < adultsNeeded; i++) {
                adultPlus.click();
              }
            }

            var classCandidates = Array.from(document.querySelectorAll('button, label, div[class*="cursor-pointer"], span')).filter(function(el) {
              return el.offsetParent !== null;
            });
            var clsEl = classCandidates.find(function(el) {
              return (el.textContent || '').trim().toLowerCase() === targetClass.toLowerCase();
            }) || classCandidates.find(function(el) {
              return (el.textContent || '').trim().toLowerCase().indexOf(targetClass.toLowerCase()) !== -1 && (el.textContent || '').length < 30;
            });
            if (clsEl) clsEl.click();

            setTimeout(function() {
              var confirmBtn = Array.from(document.querySelectorAll('button')).find(function(b) {
                if (b.offsetParent === null) return false;
                var t = (b.textContent || '').trim().toLowerCase();
                return t === 'confirm' || t === 'done' || t === 'apply' || t === 'ok';
              });
              if (confirmBtn) confirmBtn.click();
            }, 250);
          }, 450);
        }

        function startFill() {
          var testInp = findFieldInput('From');
          if (!testInp || testInp.disabled) {
            setTimeout(startFill, 400);
            return;
          }
          pickStation('From', fromName, function() {
            pickStation('To', toName, function() {
              pickPassengersAndClass();
            });
          });
        }
        setTimeout(startFill, 600);
      })();
      true;
    `;
  };

  const applyTrainSuggestion = (routeItem) => {
    setSelectedTrainRoute(routeItem.key);
    setTrainFrom(routeItem.from);
    setTrainTo(routeItem.to);
    setTrainClass(routeItem.trainClass);
    if (!trainDate.trim()) setTrainDate(getTomorrowIso());
    if (!trainPassengers.trim()) setTrainPassengers("1");
  };

  const openPraveshaBooking = () => {
    setShowPraveshaModal(true);
  };

  const SL_BUS_TOWNS = [
    { name: "Colombo", lat: 6.9344, lng: 79.8528 },
    { name: "Panadura", lat: 6.7132, lng: 79.9026 },
    { name: "Kalutara", lat: 6.5854, lng: 79.9607 },
    { name: "Bentota", lat: 6.4259, lng: 79.9957 },
    { name: "Ambalangoda", lat: 6.2355, lng: 80.0538 },
    { name: "Hikkaduwa", lat: 6.1395, lng: 80.1063 },
    { name: "Galle", lat: 6.0535, lng: 80.2210 },
    { name: "Matara", lat: 5.9549, lng: 80.5550 },
    { name: "Gampaha", lat: 7.0873, lng: 79.9924 },
    { name: "Kegalle", lat: 7.2513, lng: 80.3464 },
    { name: "Kandy", lat: 7.2906, lng: 80.6337 },
    { name: "Nuwara Eliya", lat: 6.9497, lng: 80.7891 },
    { name: "Badulla", lat: 6.9934, lng: 81.0550 },
    { name: "Ella", lat: 6.8667, lng: 81.0466 },
    { name: "Kurunegala", lat: 7.4863, lng: 80.3647 },
    { name: "Dambulla", lat: 7.8742, lng: 80.6511 },
    { name: "Anuradhapura", lat: 8.3114, lng: 80.4037 },
    { name: "Ratnapura", lat: 6.6828, lng: 80.3992 },
  ];

  const getDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const useCurrentLocationForBus = async () => {
    try {
      setBusLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please allow location access to find your nearest bus town.");
        return;
      }
      let pos = null;
      try {
        pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch (_) {
        pos = await Location.getLastKnownPositionAsync();
      }
      if (!pos?.coords) {
        Alert.alert("Location Error", "Could not detect your current location.");
        return;
      }
      const { latitude, longitude } = pos.coords;

      let nearest = SL_BUS_TOWNS[0];
      let minDist = Infinity;
      for (const town of SL_BUS_TOWNS) {
        const d = getDistanceKm(latitude, longitude, town.lat, town.lng);
        if (d < minDist) {
          minDist = d;
          nearest = town;
        }
      }

      setBusFrom(nearest.name);
      setBusNearestInfo({ town: nearest.name, distanceKm: minDist });
    } catch (err) {
      Alert.alert("Location Error", "Could not detect your current location.");
    } finally {
      setBusLocating(false);
    }
  };

  const openBusBooking = () => {
    if (busNearestInfo) {
      Alert.alert(
        "Boarding Town Notice",
        `Your nearest bus town is ${busNearestInfo.town} (~${busNearestInfo.distanceKm.toFixed(1)} km away). Please go to ${busNearestInfo.town} to get on the bus.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Continue to SLTB eSeat", onPress: () => setShowBusBookingModal(true) },
        ]
      );
      return;
    }
    setShowBusBookingModal(true);
  };

  const openPredefinedRoute = async (routeItem) => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE_URL}/Attraction`);
      const allPlaces = await res.json();
      if (!res.ok || !Array.isArray(allPlaces) || allPlaces.length === 0) {
        Alert.alert("No places found", "Could not load predefined places from the database.");
        return;
      }

      const routeCities = (routeItem.routeCities || routeItem.stops || ["Colombo", "Galle"]).map((c) =>
        c.toLowerCase()
      );

      // Pick top-rated predefined places per city along the route, ensuring at least 20 places when available
      const MIN_TOTAL = 20;
      const MAX_TOTAL = 25;
      const MAX_PER_CITY = 4;
      const selected = [];
      const seenIds = new Set();
      const allRouteMatches = [];

      for (const cityLower of routeCities) {
        const cityMatches = allPlaces
          .filter((p) => {
            const pCity = (p.city || "").toLowerCase();
            return pCity.includes(cityLower) || cityLower.includes(pCity);
          })
          .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));

        allRouteMatches.push(...cityMatches);

        let addedForCity = 0;
        for (const place of cityMatches) {
          const id = place._id || place.attraction_name;
          if (seenIds.has(id)) continue;
          seenIds.add(id);
          selected.push(place);
          addedForCity++;
          if (addedForCity >= MAX_PER_CITY || selected.length >= MAX_TOTAL) break;
        }
        if (selected.length >= MAX_TOTAL) break;
      }

      if (selected.length < MIN_TOTAL) {
        allRouteMatches.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
        for (const place of allRouteMatches) {
          const id = place._id || place.attraction_name;
          if (seenIds.has(id)) continue;
          seenIds.add(id);
          selected.push(place);
          if (selected.length >= MIN_TOTAL) break;
        }
      }

      if (selected.length === 0) {
        Alert.alert("No places found", "No predefined places found along this route.");
        return;
      }

      navigation.navigate("Attraction", {
        routePlaces: selected,
        routeTitle: routeItem.title,
      });
    } catch (err) {
      Alert.alert("Error", "Could not load places along this route.");
    } finally {
      setLoading(false);
    }
  };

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

  const handleRouteSearch = async (overrideStops) => {
    const sourceStops = Array.isArray(overrideStops) ? overrideStops : stops;
    const validStops = sourceStops.map((s) => s.trim()).filter(Boolean);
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
                onPress={openPraveshaBooking}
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
                  Book Train on Pravesha.lk
                </Text>
              </TouchableOpacity>

              {/* Pravesha.lk Interactive Train Booking & Suggested Routes */}
              <View
                style={{
                  backgroundColor: isDark ? "rgba(15,23,42,0.72)" : "rgba(248,250,252,0.95)",
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                  padding: 14,
                  gap: 10,
                }}
              >
                <View className="flex-row items-center justify-between">
                  <Text style={{ fontSize: 13, fontWeight: "800", color: isDark ? "#F8FAFC" : COLORS.onSurface }}>
                    Suggested Train Routes
                  </Text>
                  <Text style={{ fontSize: 10.5, fontWeight: "700", color: COLORS.primary }}>
                    Tap to auto-fill
                  </Text>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {SUGGESTED_TRAIN_ROUTES.map((item) => {
                    const active = selectedTrainRoute === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        onPress={() => applyTrainSuggestion(item)}
                        activeOpacity={0.85}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 9,
                          borderRadius: 14,
                          backgroundColor: active ? COLORS.primary : (isDark ? "#1E293B" : "#FFFFFF"),
                          borderWidth: 1,
                          borderColor: active ? COLORS.primary : (isDark ? "rgba(255,255,255,0.1)" : COLORS.outlineVariant),
                          minWidth: 140,
                        }}
                      >
                        <View className="flex-row items-center gap-1.5">
                          <MaterialIcons name={item.icon} size={15} color={active ? "#fff" : COLORS.primary} />
                          <Text style={{ fontSize: 12, fontWeight: "800", color: active ? "#fff" : (isDark ? "#F8FAFC" : COLORS.onSurface) }}>
                            {item.label}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 10.5, color: active ? "rgba(255,255,255,0.88)" : COLORS.outline, marginTop: 3 }}>
                          {item.subtitle}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.outline, marginBottom: 3 }}>FROM STATION</Text>
                    <TextInput
                      value={trainFrom}
                      onChangeText={(v) => { setTrainFrom(v); setSelectedTrainRoute(null); }}
                      placeholder="e.g. Colombo Fort"
                      placeholderTextColor={COLORS.outline}
                      style={{
                        backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        fontSize: 12.5,
                        color: isDark ? "#fff" : COLORS.onSurface,
                        borderWidth: 1,
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.outline, marginBottom: 3 }}>TO STATION</Text>
                    <TextInput
                      value={trainTo}
                      onChangeText={(v) => { setTrainTo(v); setSelectedTrainRoute(null); }}
                      placeholder="e.g. Ella"
                      placeholderTextColor={COLORS.outline}
                      style={{
                        backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        fontSize: 12.5,
                        color: isDark ? "#fff" : COLORS.onSurface,
                        borderWidth: 1,
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                      }}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1.2 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.outline, marginBottom: 3 }}>DATE</Text>
                    <TextInput
                      value={trainDate}
                      onChangeText={setTrainDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={COLORS.outline}
                      style={{
                        backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        fontSize: 12.5,
                        color: isDark ? "#fff" : COLORS.onSurface,
                        borderWidth: 1,
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                      }}
                    />
                  </View>
                  <View style={{ flex: 0.8 }}>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.outline, marginBottom: 3 }}>PASSENGERS</Text>
                    <TextInput
                      value={trainPassengers}
                      onChangeText={setTrainPassengers}
                      keyboardType="number-pad"
                      placeholder="1"
                      placeholderTextColor={COLORS.outline}
                      style={{
                        backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        fontSize: 12.5,
                        color: isDark ? "#fff" : COLORS.onSurface,
                        borderWidth: 1,
                        borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                      }}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 6 }}>
                  {["1st Class", "2nd Class", "3rd Class"].map((cls) => {
                    const active = trainClass === cls;
                    return (
                      <TouchableOpacity
                        key={cls}
                        onPress={() => setTrainClass(cls)}
                        style={{
                          flex: 1,
                          paddingVertical: 7,
                          borderRadius: 999,
                          alignItems: "center",
                          backgroundColor: active ? COLORS.tertiary : (isDark ? "#1E293B" : "#FFFFFF"),
                          borderWidth: 1,
                          borderColor: active ? COLORS.tertiary : (isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant),
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#fff" : (isDark ? "#CBD5E1" : COLORS.onSurface) }}>
                          {cls}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  onPress={openPraveshaBooking}
                  activeOpacity={0.88}
                  style={{
                    backgroundColor: COLORS.tertiary,
                    borderRadius: 14,
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    marginTop: 2,
                  }}
                >
                  <MaterialIcons name="open-in-new" size={17} color="#ffffff" />
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{ color: "#ffffff", fontSize: 12.5, fontWeight: "800", flexShrink: 1 }}
                  >
                    {trainFrom && trainTo
                      ? `Continue to Pravesha.lk (${trainFrom} → ${trainTo})`
                      : "Continue to Pravesha.lk"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* SLTB eSeat Bus Booking Section */}
          <View
            style={[
              {
                backgroundColor: isDark ? "#161E2E" : COLORS.surfaceContainerLowest,
                borderRadius: 24,
                padding: 18,
                borderWidth: 1,
                borderColor: isDark ? "rgba(255,255,255,0.08)" : COLORS.outlineVariant,
                gap: 12,
              },
              SHADOWS.card,
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 14,
                  backgroundColor: isDark ? "rgba(20,184,166,0.18)" : "#CCFBF1",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="directions-bus" size={22} color={isDark ? "#2DD4BF" : "#0F766E"} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: isDark ? "#FFFFFF" : COLORS.onSurface }}>
                  SLTB eSeat Bus Booking
                </Text>
                <Text style={{ fontSize: 12, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant }}>
                  Reserve highway & intercity SLTB bus seats online
                </Text>
              </View>
            </View>

            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? "#CBD5E1" : COLORS.onSurfaceVariant }}>
                  From Town
                </Text>
                <TouchableOpacity
                  onPress={useCurrentLocationForBus}
                  disabled={busLocating}
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <MaterialIcons name="my-location" size={14} color={isDark ? "#2DD4BF" : "#0F766E"} />
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: isDark ? "#2DD4BF" : "#0F766E" }}>
                    {busLocating ? "Locating..." : "Use Current Location"}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={busFrom}
                onChangeText={(text) => {
                  setBusFrom(text);
                  if (busNearestInfo && text !== busNearestInfo.town) {
                    setBusNearestInfo(null);
                  }
                }}
                placeholder="e.g., Colombo"
                placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                style={{
                  backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E2E8F0",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 13,
                  color: isDark ? "#FFFFFF" : COLORS.onSurface,
                }}
              />
              {busNearestInfo ? (
                <Text style={{ fontSize: 11.5, color: isDark ? "#2DD4BF" : "#0F766E", fontWeight: "600" }}>
                  Nearest bus town: {busNearestInfo.town} (~{busNearestInfo.distanceKm.toFixed(1)} km away)
                </Text>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? "#CBD5E1" : COLORS.onSurfaceVariant }}>
                    To Town
                  </Text>
                  <TextInput
                    value={busTo}
                    onChangeText={setBusTo}
                    placeholder="e.g., Galle"
                    placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                    style={{
                      backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E2E8F0",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                      color: isDark ? "#FFFFFF" : COLORS.onSurface,
                    }}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: isDark ? "#CBD5E1" : COLORS.onSurfaceVariant }}>
                    Travel Date
                  </Text>
                  <TextInput
                    value={busDate}
                    onChangeText={setBusDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={isDark ? "#64748B" : "#94A3B8"}
                    style={{
                      backgroundColor: isDark ? "#0F172A" : "#F8FAFC",
                      borderWidth: 1,
                      borderColor: isDark ? "rgba(255,255,255,0.12)" : "#E2E8F0",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                      color: isDark ? "#FFFFFF" : COLORS.onSurface,
                    }}
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={openBusBooking}
              activeOpacity={0.85}
              style={[
                {
                  backgroundColor: isDark ? "#0F766E" : "#0F766E",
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
              <MaterialIcons name="directions-bus" size={20} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "700" }}>
                Book Bus on SLTB eSeat
              </Text>
            </TouchableOpacity>
          </View>

          {/* Pre-Defined Scenic Routes */}
          <View style={{ gap: 12 }}>
            {PREDEFINED_ROUTES.map((routeItem) => (
              <TouchableOpacity
                key={routeItem.key}
                activeOpacity={0.88}
                onPress={() => openPredefinedRoute(routeItem)}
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
                  <Image source={routeItem.image} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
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
                    <Text style={{ fontSize: 10, fontWeight: "700", color: "#ffffff" }}>{routeItem.duration}</Text>
                  </View>
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center gap-1">
                    <MaterialIcons name={routeItem.icon} size={14} color={COLORS.secondary} />
                    <Text style={{ fontSize: 10, fontWeight: "700", color: COLORS.secondary, textTransform: "uppercase" }}>
                      {routeItem.tag}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: "700", color: isDark ? "#F8FAFC" : COLORS.onSurface, marginTop: 2 }}>
                    {routeItem.title}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 12, color: isDark ? "#94A3B8" : COLORS.onSurfaceVariant, marginTop: 2 }}>
                    {routeItem.description}
                  </Text>
                  <View className="flex-row items-center justify-end mt-2">
                    <Text style={{ fontSize: 11, fontWeight: "700", color: isDark ? COLORS.primaryFixedDim : COLORS.primaryContainer }}>
                      View Route
                    </Text>
                    <MaterialIcons name="chevron-right" size={15} color={COLORS.primaryContainer} />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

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

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {trendingSpots.map((spot) => (
                <TouchableOpacity
                  key={spot.name}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate("PhotoSpots", { spotName: spot.name })}
                  style={[
                    {
                      width: 170,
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
                    <Image source={typeof spot.image === "string" ? { uri: spot.image } : spot.image} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(19, 27, 46, 0.25)" }} />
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
            </ScrollView>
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
              {recommendedPlaces.map((item, i) => {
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

        {/* Pravesha.lk In-App WebView Modal with Route Auto-Fill */}
        <Modal
          visible={showPraveshaModal}
          animationType="slide"
          onRequestClose={() => setShowPraveshaModal(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? "#0F172A" : "#FFFFFF" }} edges={["top", "bottom"]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.1)" : "#E2E8F0",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: "800", color: isDark ? "#fff" : COLORS.onSurface }} numberOfLines={1}>
                  Pravesha.lk Train Booking
                </Text>
                {(trainFrom || trainTo) ? (
                  <Text style={{ fontSize: 11.5, color: COLORS.primary, fontWeight: "700" }} numberOfLines={1}>
                    {trainFrom || "Any"} → {trainTo || "Any"} · {trainClass}
                  </Text>
                ) : null}
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {(trainFrom || trainTo) ? (
                  <TouchableOpacity
                    onPress={() => praveshaWebRef.current?.injectJavaScript(buildPraveshaAutofillScript(trainFrom, trainTo, trainPassengers, trainClass))}
                    style={{
                      backgroundColor: COLORS.primaryFixed,
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: "800", color: COLORS.primary }}>Auto-Fill</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={() => setShowPraveshaModal(false)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: isDark ? "#1E293B" : COLORS.surfaceContainerLow,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="close" size={20} color={isDark ? "#fff" : COLORS.onSurface} />
                </TouchableOpacity>
              </View>
            </View>
            <WebView
              ref={praveshaWebRef}
              source={{ uri: "https://www.pravesha.lk/en" }}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => {
                praveshaWebRef.current?.injectJavaScript(buildPraveshaAutofillScript(trainFrom, trainTo, trainPassengers, trainClass));
              }}
              style={{ flex: 1 }}
            />
          </SafeAreaView>
        </Modal>

        {/* SLTB eSeat Bus Booking In-App WebView Modal */}
        <Modal
          visible={showBusBookingModal}
          animationType="slide"
          onRequestClose={() => setShowBusBookingModal(false)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: isDark ? "#0F172A" : "#FFFFFF" }} edges={["top", "bottom"]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? "rgba(255,255,255,0.1)" : "#E2E8F0",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: "800", color: isDark ? "#fff" : COLORS.onSurface }} numberOfLines={1}>
                  SLTB eSeat Bus Booking
                </Text>
                <Text style={{ fontSize: 11.5, color: COLORS.primary, fontWeight: "700" }} numberOfLines={1}>
                  {(busFrom || busTo) ? `${busFrom || "Any"} → ${busTo || "Any"} · ${busDate}` : "sltb.eseat.lk"}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {(busFrom || busTo || busDate) ? (
                  <TouchableOpacity
                    onPress={() => sltbWebRef.current?.injectJavaScript(buildSltbAutofillScript(busFrom, busTo, busDate))}
                    style={{
                      backgroundColor: COLORS.primaryFixed,
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: "800", color: COLORS.primary }}>Auto-Fill</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={() => setShowBusBookingModal(false)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: isDark ? "#1E293B" : COLORS.surfaceContainerLow,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="close" size={20} color={isDark ? "#fff" : COLORS.onSurface} />
                </TouchableOpacity>
              </View>
            </View>
            <WebView
              ref={sltbWebRef}
              source={{ uri: "https://sltb.eseat.lk/" }}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => {
                sltbWebRef.current?.injectJavaScript(buildSltbAutofillScript(busFrom, busTo, busDate));
              }}
              style={{ flex: 1 }}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
