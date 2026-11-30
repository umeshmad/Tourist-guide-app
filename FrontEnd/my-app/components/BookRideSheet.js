import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import BASE_URL from '../../../BackEnd/config.js';
import { bookUber } from '../utils/rideUtils';
import { COLORS, SHADOWS } from '../constants/theme';

/**
 * Bottom-sheet modal for booking a ride via Uber or PickMe deep links.
 * Supports both pre-filled places (from clicking a card/stop) and manual typing/autocomplete.
 *
 * Props:
 *   visible     - boolean
 *   onClose     - () => void
 *   pickup      - optional { name, latitude, longitude }
 *   destination - optional { name, latitude, longitude }
 *   isDark      - boolean
 */
export default function BookRideSheet({ visible, onClose, pickup, destination, isDark }) {
  const [pickupText, setPickupText] = useState('My Current Location');
  const [pickupCoords, setPickupCoords] = useState({ lat: null, lon: null });
  const [dropText, setDropText] = useState('');
  const [dropCoords, setDropCoords] = useState({ lat: null, lon: null });

  const [activeField, setActiveField] = useState(null); // 'pickup' | 'drop' | null
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [launching, setLaunching] = useState(null); // 'uber' | 'pickme' | null
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!visible) return;
    if (pickup?.name) {
      setPickupText(pickup.name);
      setPickupCoords({
        lat: pickup.latitude ?? null,
        lon: pickup.longitude ?? null,
      });
    } else {
      setPickupText('My Current Location');
      setPickupCoords({ lat: null, lon: null });
    }

    if (destination?.name) {
      setDropText(destination.name);
      setDropCoords({
        lat: destination.latitude ?? null,
        lon: destination.longitude ?? null,
      });
    } else {
      setDropText('');
      setDropCoords({ lat: null, lon: null });
    }

    setActiveField(null);
    setSuggestions([]);
  }, [visible, pickup, destination]);

  const runSearch = (field, text) => {
    setActiveField(field);
    if (!text || text.trim().length < 2 || text.trim().toLowerCase() === 'my current location') {
      setSuggestions([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`${BASE_URL}/route/search?q=${encodeURIComponent(text.trim())}`);
        const data = await res.json();
        setSuggestions(Array.isArray(data) ? data : []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 280);
  };

  const handlePickupChange = (text) => {
    setPickupText(text);
    setPickupCoords({ lat: null, lon: null });
    runSearch('pickup', text);
  };

  const handleDropChange = (text) => {
    setDropText(text);
    setDropCoords({ lat: null, lon: null });
    runSearch('drop', text);
  };

  const handleSelectSuggestion = (item) => {
    const coords = {
      lat: item.latitude ?? null,
      lon: item.longitude ?? null,
    };
    if (activeField === 'pickup') {
      setPickupText(item.name);
      setPickupCoords(coords);
    } else if (activeField === 'drop') {
      setDropText(item.name);
      setDropCoords(coords);
    }
    setSuggestions([]);
    setActiveField(null);
  };

  const useCurrentGpsPickup = () => {
    setPickupText('My Current Location');
    setPickupCoords({ lat: null, lon: null });
    setSuggestions([]);
    setActiveField(null);
  };

  const handleBook = async (provider) => {
    const cleanDrop = dropText.trim();
    if (!cleanDrop && dropCoords.lat == null) {
      Alert.alert('Destination required', 'Please enter or select a destination place.');
      return;
    }

    const opts = {
      pickupLat: pickupCoords.lat,
      pickupLon: pickupCoords.lon,
      pickupName: pickupText.trim(),
      dropLat: dropCoords.lat,
      dropLon: dropCoords.lon,
      dropName: cleanDrop,
    };

    setLaunching('uber');
    try {
      await bookUber(opts);
    } finally {
      setLaunching(null);
    }
  };

  const sheetBg = isDark ? '#0F172A' : '#FFFFFF';
  const inputBg = isDark ? 'rgba(30,41,59,0.92)' : COLORS.surfaceContainerLow;
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(196,197,213,0.45)';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.55)' }}
      >
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />

        <View
          style={[
            {
              backgroundColor: sheetBg,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: 20,
              paddingTop: 14,
              paddingBottom: 28,
              maxHeight: '86%',
              borderTopWidth: 1,
              borderColor,
            },
            SHADOWS.floating,
          ]}
        >
          {/* Handle bar */}
          <View
            style={{
              width: 42,
              height: 4,
              borderRadius: 2,
              backgroundColor: isDark ? '#334155' : '#CBD5E1',
              alignSelf: 'center',
              marginBottom: 14,
            }}
          />

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDark ? 'rgba(30,64,175,0.28)' : COLORS.primaryFixed,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="local-taxi" size={20} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
              </View>
              <View>
                <Text style={{ fontSize: 17, fontWeight: '800', color: isDark ? '#F8FAFC' : COLORS.onSurface }}>
                  Book a Ride
                </Text>
                <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                  Tap a place or type any pickup & destination
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : COLORS.surfaceContainerHigh,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="close" size={18} color={isDark ? '#CBD5E1' : COLORS.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* Pickup Input */}
            <View style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                  Pickup Location
                </Text>
                <TouchableOpacity onPress={useCurrentGpsPickup} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <MaterialIcons name="my-location" size={13} color={isDark ? COLORS.primaryFixedDim : COLORS.primary} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                    Use GPS
                  </Text>
                </TouchableOpacity>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: inputBg,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: activeField === 'pickup' ? COLORS.primary : borderColor,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
              >
                <MaterialIcons name="trip-origin" size={18} color={COLORS.primary} />
                <TextInput
                  value={pickupText}
                  onFocus={() => setActiveField('pickup')}
                  onChangeText={handlePickupChange}
                  placeholder="Type pickup or use GPS…"
                  placeholderTextColor={COLORS.outline}
                  style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                />
                {pickupText.length > 0 && (
                  <TouchableOpacity onPress={() => handlePickupChange('')}>
                    <MaterialIcons name="close" size={16} color={COLORS.outline} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Destination Input */}
            <View style={{ marginBottom: 10 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 5 }}>
                Destination
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: inputBg,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: activeField === 'drop' ? COLORS.primary : borderColor,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
              >
                <MaterialIcons name="location-on" size={18} color={COLORS.error} />
                <TextInput
                  value={dropText}
                  onFocus={() => setActiveField('drop')}
                  onChangeText={handleDropChange}
                  placeholder="Type destination or select a place…"
                  placeholderTextColor={COLORS.outline}
                  style={{ flex: 1, fontSize: 14, color: isDark ? '#F8FAFC' : COLORS.onSurface, padding: 0 }}
                />
                {searching && <ActivityIndicator size="small" color={COLORS.primary} />}
                {dropText.length > 0 && !searching && (
                  <TouchableOpacity onPress={() => handleDropChange('')}>
                    <MaterialIcons name="close" size={16} color={COLORS.outline} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Autocomplete suggestions */}
            {suggestions.length > 0 && (
              <View
                style={{
                  backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor,
                  marginBottom: 12,
                  overflow: 'hidden',
                }}
              >
                {suggestions.map((item) => (
                  <TouchableOpacity
                    key={String(item._id)}
                    onPress={() => handleSelectSuggestion(item)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: borderColor,
                    }}
                  >
                    <MaterialIcons
                      name={item.type === 'hotel' ? 'hotel' : item.type === 'restaurant' ? 'restaurant' : 'place'}
                      size={17}
                      color={isDark ? COLORS.primaryFixedDim : COLORS.primary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#F8FAFC' : COLORS.onSurface }} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                        {item.city || 'Sri Lanka'} · {item.type}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Provider Button — Uber Only */}
            <TouchableOpacity
              onPress={() => handleBook('uber')}
              disabled={launching !== null}
              activeOpacity={0.85}
              style={[
                {
                  marginTop: 6,
                  backgroundColor: '#111827',
                  borderRadius: 16,
                  paddingVertical: 15,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  borderWidth: 1,
                  borderColor: isDark ? '#334155' : '#111827',
                },
                SHADOWS.card,
              ]}
            >
              {launching === 'uber' ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <MaterialIcons name="directions-car" size={20} color="#fff" />
              )}
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Book Ride with Uber</Text>
            </TouchableOpacity>

            <Text
              style={{
                fontSize: 11,
                color: isDark ? '#64748B' : COLORS.outline,
                textAlign: 'center',
                marginTop: 12,
                lineHeight: 16,
              }}
            >
              Opens Uber with your pickup & destination pre-filled. You will confirm fare and payment inside the Uber app.
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
