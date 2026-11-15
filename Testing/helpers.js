
/**
 * Haversine distance between two lat/lng points (in km)
 */
const getdistancekm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Derive a weather alert object from open-meteo current data
 */
function deriveAlert(current, locationName) {
  const weathercode = current.weathercode || 0;
  let rain = current.rain ?? current.precipitation ?? 0;
  const wind = current.wind_speed_10m || 0;

  if (rain === 0 && weathercode >= 51 && weathercode <= 82) {
    if (weathercode >= 65) rain = 3.0;
    else if (weathercode >= 61) rain = 0.8;
    else rain = 0.2;
  }
  if (rain === 0 && weathercode >= 95) rain = 6.0;

  const ORDER = { red: 0, amber: 1, yellow: 2 };
  let level = null;
  const parts = [];

  let rainLevel = rain >= 5 ? 'red' : rain >= 1 ? 'amber' : rain >= 0.1 ? 'yellow' : null;
  if (rainLevel) {
    const msg = rain >= 5 ? 'Extreme rainfall' : rain >= 1 ? 'Heavy rain' : 'Light rain';
    parts.push(msg);
    if (!level || ORDER[rainLevel] < ORDER[level]) level = rainLevel;
  }

  let windLevel = wind >= 30 ? 'red' : wind >= 15 ? 'amber' : wind >= 5 ? 'yellow' : null;
  if (windLevel) {
    const msg = wind >= 30 ? 'Dangerous winds' : wind >= 15 ? 'Strong winds' : 'Moderate winds';
    parts.push(msg);
    if (!level || ORDER[windLevel] < ORDER[level]) level = windLevel;
  }

  if (!level) return null;
  return { level, rain: +rain.toFixed(2), wind: +wind.toFixed(1), weathercode, message: `${parts.join(' & ')} in ${locationName}.` };
}

/**
 * Extract category types from a place object or text
 */
function extractItemCategoryTypes(placeOrText) {
  let text = '';
  if (typeof placeOrText === 'string') {
    text = placeOrText.toLowerCase();
  } else if (placeOrText && typeof placeOrText === 'object') {
    text = `${placeOrText.category || ''} ${placeOrText.attraction_type || ''} ${placeOrText.attraction_name || ''} ${placeOrText.city || ''} ${placeOrText.description || ''}`.toLowerCase();
  }

  const types = new Set();
  if (/\b(beach|beaches|surf|coastal|coast|lagoon|ocean|sea|bay|island)\b/i.test(text)) {
    types.add('coastal');
  }
  if (/\b(hill|hills|mountain|mountains|highland|tea|waterfall|waterfalls|trekking|peak|trail|riverston)\b/i.test(text)) {
    types.add('hill');
  }
  if (/\b(temple|temples|ancient|ruin|ruins|heritage|stupa|fort|museum|monument|dagoba)\b/i.test(text)) {
    types.add('heritage');
  }

  if (types.size === 0) {
    types.add('general');
  }
  return Array.from(types);
}

/**
 * Classify region type for a place
 */
function classifyRegion(place) {
  const types = extractItemCategoryTypes(place);
  if (types.includes('coastal')) return 'coastal';
  if (types.includes('hill')) return 'hill';
  if (types.includes('heritage')) return 'heritage';
  return 'inland';
}

/**
 * Discover supported category types dynamically from a set of places
 */
function getDynamicSupportedCategoriesForLocation(locationPlaces) {
  const supported = new Set();
  if (Array.isArray(locationPlaces)) {
    for (const p of locationPlaces) {
      const types = extractItemCategoryTypes(p);
      types.forEach(t => supported.add(t));
    }
  }
  if (supported.size === 0) {
    supported.add('coastal');
    supported.add('hill');
    supported.add('heritage');
    supported.add('general');
  }
  return Array.from(supported);
}

/**
 * Build behaviour maps from user logs
 */
function buildBehaviourMaps(logs) {
  const categoryWeights = {};
  const regionWeights = {};

  for (const log of logs) {
    const text = `${log.itemName || ''} ${log.itemCategory || ''} ${log.regionType || ''}`;
    const types = extractItemCategoryTypes(text);

    for (const t of types) {
      regionWeights[t] = Math.min((regionWeights[t] || 0) + 1, 10);
    }
    const cat = (log.itemCategory || '').toLowerCase();
    if (cat) categoryWeights[cat] = Math.min((categoryWeights[cat] || 0) + 1, 10);
  }

  return { categoryWeights, regionWeights };
}

/**
 * Get region behaviour bonus score
 */
function getRegionBehaviourBonus(regionWeights, itemRegionType, locationSupportedCategories) {
  if (!itemRegionType || !locationSupportedCategories || locationSupportedCategories.length === 0) return 0;
  if (!locationSupportedCategories.includes(itemRegionType)) return 0;
  return regionWeights[itemRegionType] || 0;
}

/**
 * Derive context region from search query
 */
function deriveContextRegionFromQuery(query) {
  if (!query) return null;
  const types = extractItemCategoryTypes(query);
  if (types.includes('coastal')) return 'coastal';
  if (types.includes('hill')) return 'hill';
  if (types.includes('heritage')) return 'heritage';
  return null;
}

/**
 * Derive context region from GPS coordinates
 */
function deriveContextRegionFromGPS(lat, lon) {
  if (!lat || !lon) return null;
  lat = parseFloat(lat);
  lon = parseFloat(lon);
  if (isNaN(lat) || isNaN(lon)) return null;

  if (lat >= 6.7 && lat <= 7.5 && lon >= 80.4 && lon <= 81.2) return 'hill';
  if (lat >= 7.8 && lat <= 9.2 && lon >= 80.0 && lon <= 81.5) return 'heritage';
  if (lon < 80.15 || lon > 81.45 || lat < 6.15) return 'coastal';
  return 'inland';
}

/**
 * Diversify results by interleaving region types when interests are balanced
 */
function diversifyResults(scoredItems) {
  if (scoredItems.length <= 3) return scoredItems;

  const regionPeak = {};
  for (const item of scoredItems) {
    const r = item.regionType || 'inland';
    if ((item.preferenceScore || 0) > (regionPeak[r] || 0)) regionPeak[r] = item.preferenceScore || 0;
  }

  const peakScores = Object.values(regionPeak).sort((a, b) => b - a);
  if (peakScores.length < 2) return scoredItems;

  const gap = peakScores[0] - peakScores[peakScores.length - 1];
  if (gap > 2) return scoredItems;

  const groups = {};
  for (const item of scoredItems) {
    const r = item.regionType || 'inland';
    if (!groups[r]) groups[r] = [];
    groups[r].push(item);
  }

  const orderedKeys = Object.keys(groups).sort((a, b) => (regionPeak[b] || 0) - (regionPeak[a] || 0));

  const result = [];
  let i = 0;
  while (result.length < scoredItems.length) {
    const key = orderedKeys[i % orderedKeys.length];
    if (groups[key] && groups[key].length > 0) {
      result.push(groups[key].shift());
    }
    i++;
    if (orderedKeys.every(k => !groups[k] || groups[k].length === 0)) break;
  }
  return result;
}

/**
 * Verifies if targetName exactly matches any candidate in the provided list.
 * Candidate can be an attraction (attraction_name), hotel (hotel_name),
 * or restaurant (restaurant_name / resturant_name).
 * Matching is strict exact match (case-insensitive and trimmed).
 * Returns { matched: true, entity, type, matchedName } or { matched: false, entity: null, type: null, matchedName: null }
 */
function validateExactTargetMatch(targetName, candidates = []) {
  if (!targetName || typeof targetName !== 'string') {
    return { matched: false, entity: null, type: null, matchedName: null };
  }
  const cleanTarget = targetName.trim().toLowerCase();
  if (!cleanTarget) {
    return { matched: false, entity: null, type: null, matchedName: null };
  }

  const list = Array.isArray(candidates) ? candidates : [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;

    // Check attraction
    if (item.attraction_name && item.attraction_name.trim().toLowerCase() === cleanTarget) {
      return {
        matched: true,
        entity: item,
        type: 'Attraction',
        matchedName: item.attraction_name
      };
    }

    // Check hotel
    if (item.hotel_name && item.hotel_name.trim().toLowerCase() === cleanTarget) {
      return {
        matched: true,
        entity: item,
        type: 'Hotel',
        matchedName: item.hotel_name
      };
    }

    // Check restaurant
    const restName = item.restaurant_name || item.resturant_name;
    if (restName && restName.trim().toLowerCase() === cleanTarget) {
      return {
        matched: true,
        entity: item,
        type: 'Restaurant',
        matchedName: restName
      };
    }
  }

  return { matched: false, entity: null, type: null, matchedName: null };
}

/**
 * Formats and validates a Google review object before inserting.
 */
function formatGoogleReview(rawReview, matchedEntity = null) {
  if (!rawReview || typeof rawReview !== 'object') return null;

  const rating = Number(rawReview.rating);
  const validRating = (!isNaN(rating) && rating >= 1 && rating <= 5) ? rating : 5;

  return {
    targetId: matchedEntity?._id || matchedEntity?.id || null,
    targetType: matchedEntity?.type || matchedEntity?.targetType || 'General',
    targetName: matchedEntity?.matchedName || matchedEntity?.name || '',
    author_name: (rawReview.author_name || 'Google Reviewer').trim(),
    author_url: rawReview.author_url || null,
    rating: validRating,
    text: (rawReview.text || '').trim(),
    time: rawReview.time || Math.floor(Date.now() / 1000),
    relative_time_description: rawReview.relative_time_description || 'recently',
    profile_photo_url: rawReview.profile_photo_url || null,
    source: 'Google Reviews',
    createdAt: rawReview.createdAt ? new Date(rawReview.createdAt) : new Date()
  };
}

/**
 * Calculates average rating and count from a list of reviews
 */
function calculateRatingSummary(reviews = []) {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return { count: 0, averageRating: 0 };
  }
  const valid = reviews.filter(r => r && typeof r.rating === 'number' && !isNaN(r.rating));
  if (valid.length === 0) return { count: reviews.length, averageRating: 0 };

  const sum = valid.reduce((acc, r) => acc + r.rating, 0);
  return {
    count: reviews.length,
    averageRating: +(sum / valid.length).toFixed(1)
  };
}

module.exports = {
  getdistancekm,
  deriveAlert,
  extractItemCategoryTypes,
  classifyRegion,
  getDynamicSupportedCategoriesForLocation,
  buildBehaviourMaps,
  getRegionBehaviourBonus,
  deriveContextRegionFromQuery,
  deriveContextRegionFromGPS,
  diversifyResults,
  validateExactTargetMatch,
  formatGoogleReview,
  calculateRatingSummary,
};

