import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Audio } from 'expo-av';
import { Platform } from 'react-native';

const ALARM_CATEGORY_ID = 'bus-alarm';
const STOP_ALARM_ACTION_ID = 'STOP_ALARM';

// Configure notifications to show even when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let soundObject = null;
let locationSubscription = null;
let notificationResponseSubscription = null;
let activeAlarmNotificationId = null;

/**
 * Haversine formula to calculate distance in kilometers between two coordinates.
 */
export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Request notification permissions and register the "Stop Alarm" notification bar action.
 */
export async function setupBusAlertNotifications(onAlarmStopped) {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bus-alerts', {
      name: 'Bus Destination Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
    {
      identifier: STOP_ALARM_ACTION_ID,
      buttonTitle: 'Stop Alarm',
      options: {
        opensAppToForeground: false,
      },
    },
  ]);

  if (notificationResponseSubscription) {
    notificationResponseSubscription.remove();
  }

  notificationResponseSubscription =
    Notifications.addNotificationResponseReceivedListener(async (response) => {
      const actionId = response.actionIdentifier;
      if (
        actionId === STOP_ALARM_ACTION_ID ||
        actionId === Notifications.DEFAULT_ACTION_IDENTIFIER
      ) {
        await stopAlarm();
        if (onAlarmStopped) {
          onAlarmStopped();
        }
      }
    });

  return finalStatus === 'granted';
}

/**
 * Play the looping alarm tone.
 */
export async function playAlarm() {
  try {
    await stopAlarm();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });

    const { sound } = await Audio.Sound.createAsync(
      require('../assets/alarm.wav'),
      { shouldPlay: true, isLooping: true, volume: 1.0 }
    );
    soundObject = sound;
  } catch (err) {
    console.warn('Failed to play alarm sound:', err);
  }
}

/**
 * Stop the alarm tone and dismiss the active alarm notification.
 */
export async function stopAlarm() {
  try {
    if (soundObject) {
      await soundObject.stopAsync();
      await soundObject.unloadAsync();
      soundObject = null;
    }
    if (activeAlarmNotificationId) {
      await Notifications.dismissNotificationAsync(activeAlarmNotificationId);
      activeAlarmNotificationId = null;
    }
  } catch (err) {
    console.warn('Error stopping alarm:', err);
  }
}

/**
 * Show a notification in the notification bar with a "Stop Alarm" action button.
 */
async function showAlarmNotification(title, body) {
  try {
    if (activeAlarmNotificationId) {
      await Notifications.dismissNotificationAsync(activeAlarmNotificationId);
    }
    activeAlarmNotificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        categoryIdentifier: ALARM_CATEGORY_ID,
        sticky: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('Failed to show notification:', err);
  }
}

/**
 * Start tracking user's location toward the bus destination.
 * Triggers alarm + notification at 5 km and again at 2 km.
 */
export async function startBusTracking(destination, onUpdate) {
  await stopBusTracking();

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission is required to track your bus journey.');
  }

  let alert5kmTriggered = false;
  let alert2kmTriggered = false;

  locationSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 100,
    },
    async (loc) => {
      const { latitude, longitude } = loc.coords;
      const distanceKm = getDistanceKm(
        latitude,
        longitude,
        destination.latitude,
        destination.longitude
      );

      let triggeredStage = null;

      if (distanceKm <= 2 && !alert2kmTriggered) {
        alert2kmTriggered = true;
        alert5kmTriggered = true;
        triggeredStage = '2km';
        await playAlarm();
        await showAlarmNotification(
          `2 km to ${destination.name}!`,
          'Get ready to get off the bus soon. Tap "Stop Alarm" to silence.'
        );
      } else if (distanceKm <= 5 && !alert5kmTriggered) {
        alert5kmTriggered = true;
        triggeredStage = '5km';
        await playAlarm();
        await showAlarmNotification(
          `5 km to ${destination.name}`,
          'You are approaching your destination. Tap "Stop Alarm" to silence.'
        );
      }

      if (onUpdate) {
        onUpdate({
          distanceKm,
          alert5kmTriggered,
          alert2kmTriggered,
          triggeredStage,
          coords: loc.coords,
        });
      }
    }
  );
}

/**
 * Stop location tracking and any active alarm.
 */
export async function stopBusTracking() {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
  await stopAlarm();
}
