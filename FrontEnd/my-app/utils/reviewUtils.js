import { Linking, Alert } from 'react-native';

let _reviewsModalListener = null;
const _ratingListeners = new Set();

/**
 * Register a listener function that shows the in-app ReviewsModal.
 * Returns an unregister function.
 */
export const registerReviewsModal = (listener) => {
  _reviewsModalListener = listener;
  return () => {
    if (_reviewsModalListener === listener) {
      _reviewsModalListener = null;
    }
  };
};

/**
 * Subscribe to rating updates when real Google reviews load.
 */
export const subscribeRatingUpdate = (listener) => {
  _ratingListeners.add(listener);
  return () => {
    _ratingListeners.delete(listener);
  };
};

/**
 * Notify all subscribed screens when Google Maps rating is fetched.
 */
export const notifyRatingUpdated = (targetName, newRating) => {
  _ratingListeners.forEach((fn) => {
    try {
      fn(targetName, newRating);
    } catch (e) {
      console.warn('Rating listener error:', e);
    }
  });
};

/**
 * Universal helper to open the IN-APP Reviews Modal.
 * Displays verified reviews, rating breakdown, and user review form without redirecting.
 *
 * @param {string|object} name - Place name or target object
 * @param {string} [city] - City name for fallback matching
 * @param {number} [lat] - Latitude coordinate
 * @param {number} [lng] - Longitude coordinate
 * @param {string} [type] - Entity type (Attraction | Hotel | Restaurant)
 */
export const openInAppReviews = (name, city = '', lat = null, lng = null, type = 'Attraction') => {
  let targetName = name;
  let targetCity = city;
  let targetLat = lat;
  let targetLng = lng;
  let targetType = type;

  // Support object passing: openInAppReviews(item)
  if (name && typeof name === 'object') {
    targetName =
      name.name ||
      name.attraction_name ||
      name.hotel_name ||
      name.restaurant_name ||
      name.title ||
      '';
    targetCity = name.city || name.nearest_cities || city || '';
    targetLat = name.latitude || name.lat || lat || null;
    targetLng = name.longitude || name.lng || lng || null;
    targetType = name.targetType || name.type || type || 'Attraction';
  }

  if (!targetName || typeof targetName !== 'string') {
    Alert.alert('Notice', 'Place name is not available for reviews.');
    return;
  }

  const cleanName = targetName.trim();

  // If the in-app modal listener is registered, trigger the in-app modal directly!
  if (_reviewsModalListener) {
    _reviewsModalListener({
      targetName: cleanName,
      city: (targetCity || '').trim(),
      latitude: targetLat,
      longitude: targetLng,
      targetType: targetType || 'Attraction',
    });
    return;
  }

  // Fallback if modal listener not mounted
  openExternalMapsFallback(cleanName, targetCity, targetLat, targetLng);
};

/**
 * External maps fallback only if in-app modal fails to register
 */
const openExternalMapsFallback = async (targetName, city, lat, lng) => {
  const cleanName = (targetName || '').trim();
  const placeSlug = cleanName.replace(/\s+/g, '+');

  let reviewsUrl;
  if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
    reviewsUrl = `https://www.google.com/maps/place/${placeSlug}/@${lat},${lng},17z/data=!9m1!1b1`;
  } else {
    const cleanCity = (city || '').trim();
    const slug = cleanCity
      ? `${cleanName}+${cleanCity}+Sri+Lanka`.replace(/\s+/g, '+')
      : `${cleanName}+Sri+Lanka`.replace(/\s+/g, '+');
    reviewsUrl = `https://www.google.com/maps/place/${slug}/data=!9m1!1b1`;
  }

  const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    city ? `${cleanName} ${city} Sri Lanka` : `${cleanName} Sri Lanka`
  )}`;

  try {
    await Linking.openURL(reviewsUrl);
  } catch (err) {
    Linking.openURL(fallbackUrl).catch(() => {
      Alert.alert('Notice', 'Unable to open Google Maps.');
    });
  }
};

// Aliases so all existing screens automatically use the in-app reviews modal
export const openGoogleReviews = openInAppReviews;

export default openInAppReviews;
