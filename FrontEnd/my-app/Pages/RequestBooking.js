import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import BASE_URL from '../../../BackEnd/config.js';
import { getUserEmail } from '../utils/prefUtils';
import ScreenHeader from '../components/ScreenHeader';
import ScenicBackground from '../components/ScenicBackground';
import { COLORS, SHADOWS, STITCH_IMAGES } from '../constants/theme';
import '../global.css';

const formatIsoDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

const STATUS_STYLE = {
  pending: { bg: COLORS.secondaryFixed, text: COLORS.onSecondaryFixed },
  accepted: { bg: COLORS.tertiaryFixed, text: COLORS.tertiary },
  declined: { bg: COLORS.errorContainer, text: COLORS.onErrorContainer },
  completed: { bg: COLORS.primaryFixed, text: COLORS.primary },
};

export default function RequestBooking() {
  const route = useRoute();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const guide = route.params?.guide || null;
  const [startDate, setStartDate] = useState(route.params?.startDate || formatIsoDate(1));
  const [endDate, setEndDate] = useState(route.params?.endDate || formatIsoDate(2));
  const [guests, setGuests] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const loadBookings = useCallback(async () => {
    try {
      setLoadingBookings(true);
      const email = await getUserEmail();
      if (!email) {
        setBookings([]);
        return;
      }
      const token = await AsyncStorage.getItem('authToken');
      const res = await fetch(`${BASE_URL}/Bookings/mine?email=${encodeURIComponent(email)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
      setBookings([]);
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
    let socket;
    (async () => {
      const email = await getUserEmail();
      if (!email) return;
      socket = io(BASE_URL, { transports: ['websocket', 'polling'] });
      socket.on('connect', () => socket.emit('join_user', email));
      socket.on('booking_updated', () => loadBookings());
    })();
    return () => {
      if (socket) socket.disconnect();
    };
  }, [loadBookings]);

  const computeDays = () => {
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 1;
    return Math.max(1, Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1);
  };

  const days = computeDays();
  const estimatedTotal = guide ? (guide.pricePerDay || 50) * days : 0;

  const submitBooking = async () => {
    if (!guide?._id) return;
    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert('Dates required', 'Please enter both start and end dates (YYYY-MM-DD).');
      return;
    }
    try {
      setSubmitting(true);
      const email = await getUserEmail();
      if (!email) {
        Alert.alert('Sign in required', 'Please sign in first to request a booking.');
        return;
      }
      const token = await AsyncStorage.getItem('authToken');
      const userName = (await AsyncStorage.getItem('userName')) || email;
      const res = await fetch(`${BASE_URL}/Bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          guideId: guide._id,
          touristEmail: email,
          touristName: userName,
          startDate: startDate.trim(),
          endDate: endDate.trim(),
          guests,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Booking failed', data.error || 'Please try again.');
        return;
      }
      setMessage('');
      Alert.alert('Request Sent!', `Your booking request to ${guide.name} is now pending.`);
      loadBookings();
    } catch (err) {
      Alert.alert('Error', 'Could not submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  const cardBg = isDark ? 'rgba(30,41,59,0.94)' : '#FFFFFF';
  const inputBg = isDark ? '#0F172A' : COLORS.surfaceContainerLow;

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-[#faf8ff] dark:bg-slate-950" edges={['top', 'left', 'right']}>
        <ScenicBackground source={STITCH_IMAGES.sigiriya} />
        <ScreenHeader
          title={guide ? 'Request Booking' : 'My Bookings'}
          subtitle="Voyage Ceylon"
          mode="stack"
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 16 }}>
          {guide && (
            <View style={[{ backgroundColor: cardBg, borderRadius: 22, padding: 18, gap: 14 }, SHADOWS.card]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                    {guide.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginTop: 2 }}>
                    {guide.guideType === 'company' ? 'Tour Guide Company' : 'Individual Guide'} · {guide.city}
                  </Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                  ${guide.pricePerDay}/day
                </Text>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginBottom: 5 }}>
                    Start Date (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    value={startDate}
                    onChangeText={setStartDate}
                    placeholder="2026-12-10"
                    placeholderTextColor={COLORS.outline}
                    style={{ backgroundColor: inputBg, borderRadius: 12, padding: 11, fontSize: 14, color: isDark ? '#fff' : COLORS.onSurface }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginBottom: 5 }}>
                    End Date (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    value={endDate}
                    onChangeText={setEndDate}
                    placeholder="2026-12-12"
                    placeholderTextColor={COLORS.outline}
                    style={{ backgroundColor: inputBg, borderRadius: 12, padding: 11, fontSize: 14, color: isDark ? '#fff' : COLORS.onSurface }}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? '#CBD5E1' : COLORS.onSurface }}>
                  Travelers
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <TouchableOpacity
                    onPress={() => setGuests((g) => Math.max(1, g - 1))}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: inputBg, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="remove" size={18} color={isDark ? '#fff' : COLORS.onSurface} />
                  </TouchableOpacity>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>{guests}</Text>
                  <TouchableOpacity
                    onPress={() => setGuests((g) => g + 1)}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: inputBg, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="add" size={18} color={isDark ? '#fff' : COLORS.onSurface} />
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant, marginBottom: 5 }}>
                  Message to Guide
                </Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={3}
                  placeholder="Share your itinerary, pickup city, or special interests..."
                  placeholderTextColor={COLORS.outline}
                  style={{
                    backgroundColor: inputBg,
                    borderRadius: 12,
                    padding: 12,
                    minHeight: 82,
                    textAlignVertical: 'top',
                    fontSize: 14,
                    color: isDark ? '#fff' : COLORS.onSurface,
                  }}
                />
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                <Text style={{ fontSize: 13, color: isDark ? '#94A3B8' : COLORS.onSurfaceVariant }}>
                  Estimated ({days} {days === 1 ? 'day' : 'days'})
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: isDark ? COLORS.primaryFixedDim : COLORS.primary }}>
                  ${estimatedTotal}
                </Text>
              </View>

              <TouchableOpacity
                onPress={submitBooking}
                disabled={submitting}
                activeOpacity={0.85}
                style={{
                  backgroundColor: COLORS.primary,
                  borderRadius: 999,
                  paddingVertical: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 8,
                }}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <MaterialIcons name="send" size={18} color="#fff" />
                    <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Send Booking Request</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* My Bookings List */}
          <View style={[{ backgroundColor: cardBg, borderRadius: 22, padding: 18, gap: 12 }, SHADOWS.card]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface }}>
                My Booking Requests
              </Text>
              <TouchableOpacity onPress={loadBookings}>
                <MaterialIcons name="refresh" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {loadingBookings ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : bookings.length === 0 ? (
              <Text style={{ fontSize: 13, color: isDark ? '#94A3B8' : COLORS.outline }}>
                No booking requests yet.
              </Text>
            ) : (
              bookings.map((b) => {
                const st = STATUS_STYLE[b.status] || STATUS_STYLE.pending;
                return (
                  <View
                    key={b._id}
                    style={{
                      backgroundColor: inputBg,
                      borderRadius: 14,
                      padding: 13,
                      gap: 5,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#fff' : COLORS.onSurface, flex: 1 }}>
                        {b.guideName}
                      </Text>
                      <View style={{ backgroundColor: st.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: st.text, textTransform: 'uppercase' }}>
                          {b.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, color: isDark ? '#CBD5E1' : COLORS.onSurfaceVariant }}>
                      {b.startDate} → {b.endDate} · {b.guests || 2} guests · ${b.totalPrice || 0}
                    </Text>
                    {b.message ? (
                      <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : COLORS.outline, fontStyle: 'italic' }}>
                        "{b.message}"
                      </Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
