import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import {
  setupBusAlertNotifications,
  startBusTracking,
  stopBusTracking,
  stopAlarm,
} from '../utils/BusAlertService';

const POPULAR_DESTINATIONS = [
  { name: 'Colombo Fort', latitude: 6.9344, longitude: 79.8428 },
  { name: 'Kandy', latitude: 7.2906, longitude: 80.6337 },
  { name: 'Galle', latitude: 6.0535, longitude: 80.221 },
  { name: 'Ella', latitude: 6.8667, longitude: 81.0466 },
  { name: 'Nuwara Eliya', latitude: 6.9497, longitude: 80.7891 },
  { name: 'Negombo', latitude: 7.2008, longitude: 79.8737 },
  { name: 'Sigiriya', latitude: 7.957, longitude: 80.7603 },
  { name: 'Anuradhapura', latitude: 8.3114, longitude: 80.4037 },
  { name: 'Trincomalee', latitude: 8.5874, longitude: 81.2152 },
  { name: 'Jaffna', latitude: 9.6615, longitude: 80.0255 },
  { name: 'Mirissa', latitude: 5.9483, longitude: 80.4716 },
  { name: 'Matara', latitude: 5.9549, longitude: 80.555 },
];

export default function BusDestinationAlert({ navigation }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [distanceKm, setDistanceKm] = useState(null);
  const [alert5km, setAlert5km] = useState(false);
  const [alert2km, setAlert2km] = useState(false);
  const [alarmPlaying, setAlarmPlaying] = useState(false);

  useEffect(() => {
    setupBusAlertNotifications(() => {
      setAlarmPlaying(false);
    });

    return () => {
      stopBusTracking();
    };
  }, []);

  const handleSearchDestination = async () => {
    const query = searchQuery.trim();
    if (!query) {
      Alert.alert('Enter Destination', 'Please type a city or bus stop name in Sri Lanka.');
      return;
    }

    setSearching(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to search and track.');
        setSearching(false);
        return;
      }

      const results = await Location.geocodeAsync(`${query}, Sri Lanka`);
      if (results && results.length > 0) {
        const { latitude, longitude } = results[0];
        setSelectedDest({
          name: query,
          latitude,
          longitude,
        });
      } else {
        Alert.alert('Not Found', `Could not find "${query}" in Sri Lanka. Try another name.`);
      }
    } catch (err) {
      Alert.alert('Search Error', 'Unable to look up destination. Check your internet connection.');
    } finally {
      setSearching(false);
    }
  };

  const handleStartTracking = async () => {
    if (!selectedDest) {
      Alert.alert('No Destination', 'Please select or search for your bus destination first.');
      return;
    }

    try {
      setAlert5km(false);
      setAlert2km(false);
      setDistanceKm(null);
      setIsTracking(true);

      await startBusTracking(selectedDest, (update) => {
        setDistanceKm(update.distanceKm);
        setAlert5km(update.alert5kmTriggered);
        setAlert2km(update.alert2kmTriggered);
        if (update.triggeredStage) {
          setAlarmPlaying(true);
        }
      });
    } catch (err) {
      setIsTracking(false);
      Alert.alert('Tracking Error', err.message || 'Could not start location tracking.');
    }
  };

  const handleStopTracking = async () => {
    await stopBusTracking();
    setIsTracking(false);
    setAlarmPlaying(false);
  };

  const handleStopAlarm = async () => {
    await stopAlarm();
    setAlarmPlaying(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Bus Stop Alert</Text>
          <Text style={styles.headerSubtitle}>
            Get woken up 5 km & 2 km before your stop
          </Text>
        </View>
        <MaterialIcons name="directions-bus" size={28} color="#0F766E" />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Search Custom Destination */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Where are you getting off?</Text>
          <View style={styles.searchRow}>
            <TextInput
              style={styles.input}
              placeholder="Type city or stop (e.g. Dambulla)"
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              editable={!isTracking}
              onSubmitEditing={handleSearchDestination}
            />
            <TouchableOpacity
              style={[styles.searchBtn, isTracking && styles.disabledBtn]}
              onPress={handleSearchDestination}
              disabled={isTracking || searching}
            >
              {searching ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <MaterialIcons name="search" size={22} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.subLabel}>Popular Sri Lanka Bus Stops</Text>
          <View style={styles.chipContainer}>
            {POPULAR_DESTINATIONS.map((dest) => {
              const isSelected = selectedDest?.name === dest.name;
              return (
                <TouchableOpacity
                  key={dest.name}
                  disabled={isTracking}
                  onPress={() => setSelectedDest(dest)}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {dest.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Active Destination & Tracking Card */}
        {selectedDest && (
          <View style={styles.card}>
            <View style={styles.destHeader}>
              <MaterialIcons name="place" size={24} color="#0F766E" />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <Text style={styles.destName}>{selectedDest.name}</Text>
                <Text style={styles.destCoords}>
                  {selectedDest.latitude.toFixed(4)}, {selectedDest.longitude.toFixed(4)}
                </Text>
              </View>
            </View>

            {isTracking && (
              <View style={styles.trackingBox}>
                <Text style={styles.distanceLabel}>Distance Remaining</Text>
                <Text style={styles.distanceValue}>
                  {distanceKm !== null ? `${distanceKm.toFixed(2)} km` : 'Calculating...'}
                </Text>

                <View style={styles.stagesRow}>
                  <View style={[styles.stageBadge, alert5km && styles.stageTriggered]}>
                    <MaterialIcons
                      name={alert5km ? 'notifications-active' : 'notifications-none'}
                      size={18}
                      color={alert5km ? '#B91C1C' : '#475569'}
                    />
                    <Text style={[styles.stageText, alert5km && styles.stageTextTriggered]}>
                      5 km Alert {alert5km ? '(Triggered)' : '(Pending)'}
                    </Text>
                  </View>

                  <View style={[styles.stageBadge, alert2km && styles.stageTriggered]}>
                    <MaterialIcons
                      name={alert2km ? 'notifications-active' : 'notifications-none'}
                      size={18}
                      color={alert2km ? '#B91C1C' : '#475569'}
                    />
                    <Text style={[styles.stageText, alert2km && styles.stageTextTriggered]}>
                      2 km Alert {alert2km ? '(Triggered)' : '(Pending)'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {alarmPlaying && (
              <TouchableOpacity style={styles.stopAlarmBtn} onPress={handleStopAlarm}>
                <MaterialIcons name="volume-off" size={22} color="#FFF" />
                <Text style={styles.btnText}>Stop Alarm</Text>
              </TouchableOpacity>
            )}

            {!isTracking ? (
              <TouchableOpacity style={styles.startBtn} onPress={handleStartTracking}>
                <MaterialIcons name="play-arrow" size={22} color="#FFF" />
                <Text style={styles.btnText}>Start Bus Alert</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.stopBtn} onPress={handleStopTracking}>
                <MaterialIcons name="stop" size={22} color="#FFF" />
                <Text style={styles.btnText}>Stop Tracking</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Info Box */}
        <View style={styles.infoBox}>
          <MaterialIcons name="info-outline" size={20} color="#0369A1" />
          <Text style={styles.infoText}>
            When you are 5 km and 2 km away from your destination, an alarm tone will play and a
            notification with a "Stop Alarm" button will appear in your notification bar.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    padding: 6,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 46,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  searchBtn: {
    height: 46,
    width: 46,
    borderRadius: 12,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginTop: 16,
    marginBottom: 10,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipSelected: {
    backgroundColor: '#CCFBF1',
    borderColor: '#0F766E',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  chipTextSelected: {
    color: '#0F766E',
  },
  destHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  destName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  destCoords: {
    fontSize: 12,
    color: '#64748B',
  },
  trackingBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  distanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  distanceValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F766E',
    marginVertical: 6,
  },
  stagesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  stageTriggered: {
    backgroundColor: '#FEE2E2',
  },
  stageText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  stageTextTriggered: {
    color: '#B91C1C',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 14,
    borderRadius: 12,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 12,
  },
  stopAlarmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E0F2FE',
    padding: 14,
    borderRadius: 12,
    gap: 10,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#0369A1',
    lineHeight: 18,
  },
});
