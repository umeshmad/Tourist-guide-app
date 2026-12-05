/**
 * Returns the exact Booking.com hotel URL stored on the hotel document
 * (`booking_url` or `url`) directly, falling back to a hotel-name search
 * only if no direct URL is present.
 */
export const getBookingUrl = (hotel) => {
  const raw = String(hotel?.booking_url || hotel?.url || '').trim();
  if (raw) {
    return raw;
  }

  const query = [
    hotel?.hotel_name || hotel?.name,
    hotel?.city || hotel?.nearest_cities,
    'Sri Lanka',
  ]
    .filter(Boolean)
    .join(' ');

  return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(query)}`;
};
