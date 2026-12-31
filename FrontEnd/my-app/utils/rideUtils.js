/**
 * rideUtils.js
 * Deep-link helpers for Uber and PickMe.
 *
 * Uber:
 *   - App URL scheme:  uber://?action=setPickup&...
 *   - Web fallback:    https://m.uber.com/ul/?...
 *   - No API key needed for basic deep links.
 *
 * PickMe (Sri Lanka):
 *   - No confirmed public deep-link spec; we try the app scheme and
 *     fall back to the PickMe website.
 */

import { Linking, Alert, Platform } from 'react-native';

// ── URL builders ─────────────────────────────────────────────────────────────

/**
 * Build Uber ride request URLs.
 * @param {object} opts
 * @param {number|string} opts.pickupLat   - Pickup latitude  (null = "current location")
 * @param {number|string} opts.pickupLon   - Pickup longitude
 * @param {string}        opts.pickupName  - Pickup display name
 * @param {number|string} opts.dropLat     - Drop-off latitude
 * @param {number|string} opts.dropLon     - Drop-off longitude
 * @param {string}        opts.dropName    - Drop-off display name
 * @returns {{ appUrl: string, webUrl: string }}
 */
export function buildUberUrls({ pickupLat, pickupLon, pickupName, dropLat, dropLon, dropName }) {
  const q = new URLSearchParams();
  q.set('action', 'setPickup');

  // Pickup: use coordinates if available, formatted_address if typed manually, else current GPS
  if (pickupLat != null && pickupLon != null) {
    q.set('pickup[latitude]',  String(pickupLat));
    q.set('pickup[longitude]', String(pickupLon));
    if (pickupName) q.set('pickup[nickname]', pickupName);
  } else if (pickupName && pickupName.trim() && pickupName.trim().toLowerCase() !== 'my current location') {
    q.set('pickup[formatted_address]', pickupName.trim());
    q.set('pickup[nickname]', pickupName.trim());
  } else {
    // "my_location" tells Uber to use the device's GPS
    q.set('pickup', 'my_location');
    if (pickupName) q.set('pickup[nickname]', pickupName || 'My Location');
  }

  // Drop-off: use coordinates if available, otherwise formatted_address
  if (dropLat != null && dropLon != null) {
    q.set('dropoff[latitude]',  String(dropLat));
    q.set('dropoff[longitude]', String(dropLon));
    if (dropName) q.set('dropoff[nickname]', dropName);
  } else if (dropName && dropName.trim()) {
    q.set('dropoff[formatted_address]', dropName.trim());
    q.set('dropoff[nickname]', dropName.trim());
  }

  const qs = q.toString();
  return {
    appUrl: `uber://?${qs}`,
    liteUrl: `uberlite://?${qs}`,
    webUrl: `https://m.uber.com/ul/?${qs}`,
  };
}

/**
 * Build PickMe ride request URLs (Sri Lanka).
 * PickMe's URL scheme is not publicly documented; we try a best-effort
 * scheme and fall back to their website.
 * @param {object} opts
 * @returns {{ appUrl: string, webUrl: string }}
 */
export function buildPickMeUrls({ pickupLat, pickupLon, pickupName, dropLat, dropLon, dropName }) {
  // Best-effort app URL — works if PickMe registers this scheme.
  // Test on a device that has PickMe installed.
  const appParams = new URLSearchParams();
  if (pickupLat != null && pickupLon != null) {
    appParams.set('pickup_lat', String(pickupLat));
    appParams.set('pickup_lng', String(pickupLon));
    if (pickupName) appParams.set('pickup_name', pickupName);
  }
  if (dropLat != null && dropLon != null) {
    appParams.set('dropoff_lat',  String(dropLat));
    appParams.set('dropoff_lng',  String(dropLon));
  }
  if (dropName) appParams.set('dropoff_name', dropName);

  return {
    appUrl: `pickme://app?${appParams.toString()}`,
    webUrl: `https://www.pickme.lk/`,    // PickMe website (no ride pre-fill available)
  };
}

// ── Launcher ──────────────────────────────────────────────────────────────────

/**
 * Try to open a ride app.
 * 1. If the app URL scheme is supported → open the app directly.
 * 2. Otherwise fall back to the web URL.
 * 3. If both fail → show an alert.
 *
 * @param {string} appUrl  Native URL scheme (e.g. uber://?...)
 * @param {string} webUrl  Web fallback URL
 * @param {string} appName Display name for error messages
 */
export async function openRideApp(appUrl, webUrl, appName = 'the ride app') {
  try {
    const supported = await Linking.canOpenURL(appUrl);
    await Linking.openURL(supported ? appUrl : webUrl);
  } catch (err) {
    try {
      await Linking.openURL(webUrl);
    } catch {
      Alert.alert(
        'Cannot open app',
        `Could not launch ${appName}. Make sure it is installed, or visit their website.`,
      );
    }
  }
}

// ── Convenience wrappers ──────────────────────────────────────────────────────

/** Open Uber or Uber Lite with pre-filled pickup → drop-off. */
export async function bookUber(opts) {
  const { appUrl, liteUrl, webUrl } = buildUberUrls(opts);
  try {
    if (await Linking.canOpenURL(appUrl)) {
      await Linking.openURL(appUrl);
      return;
    }
    if (await Linking.canOpenURL(liteUrl)) {
      await Linking.openURL(liteUrl);
      return;
    }
    await Linking.openURL(webUrl);
  } catch {
    await openRideApp(appUrl, webUrl, 'Uber / Uber Lite');
  }
}

/** Open PickMe with pre-filled pickup → drop-off. */
export async function bookPickMe(opts) {
  const { appUrl, webUrl } = buildPickMeUrls(opts);
  await openRideApp(appUrl, webUrl, 'PickMe');
}
