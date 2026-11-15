import { Linking, Alert } from 'react-native';

/**
 * Redirects the user directly to Google Reviews for the exact place.
 * Formats the query with "reviews" so Google immediately opens and focuses 
 * on the Ratings & Reviews section at the top of the screen without requiring
 * the user to scroll past photo galleries.
 *
 * @param {string} name - Exact name of the attraction, hotel, or restaurant
 * @param {string} [city] - City or location for accurate search matching
 * @param {number} [lat] - Optional latitude
 * @param {number} [lng] - Optional longitude
 */
export const openGoogleReviews = async (name, city = '', lat = null, lng = null) => {
  if (!name || typeof name !== 'string') {
    Alert.alert('Notice', 'Place name not available for Google Reviews.');
    return;
  }

  const cleanName = name.trim();
  const cleanCity = (city || '').trim();

  // Specifically targeting the reviews section:
  // Querying with "reviews" causes Google to render the Reviews & Star Rating card directly at the top
  const query = cleanCity 
    ? `${cleanName} ${cleanCity} Sri Lanka reviews`
    : `${cleanName} Sri Lanka reviews`;

  // Direct Google Reviews Search URL
  const reviewsUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  
  // Google Maps fallback targeting the reviews
  const mapsReviewsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanName + ' reviews' + (cleanCity ? ', ' + cleanCity : '') + ', Sri Lanka')}`;

  try {
    const supported = await Linking.canOpenURL(reviewsUrl);
    if (supported) {
      await Linking.openURL(reviewsUrl);
    } else {
      await Linking.openURL(mapsReviewsUrl);
    }
  } catch (err) {
    console.warn('Error opening Google Reviews URL, trying Maps fallback:', err);
    Linking.openURL(mapsReviewsUrl).catch(() => {
      Alert.alert('Unable to open reviews', 'Please check your internet connection.');
    });
  }
};

export default openGoogleReviews;
