const EARTH_RADIUS_KM = 6371;

// ── Haversine straight-line distance ─────────────────────────────────────────
const getdistancekm = (lat1, lng1, lat2, lng2) => {
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Filter places by straight-line Haversine distance, attaching distanceKm
function filterAttractionsByLocation(attractions, latitude, longitude, radiusKm) {
  return attractions.reduce((nearby, place) => {
    const placeLatitude = Number.parseFloat(place.latitude);
    const placeLongitude = Number.parseFloat(place.longitude);
    if (!Number.isFinite(placeLatitude) || !Number.isFinite(placeLongitude)) return nearby;

    const distanceKm = getdistancekm(latitude, longitude, placeLatitude, placeLongitude);
    if (distanceKm <= radiusKm) {
      nearby.push({ ...place, distanceKm: Number(distanceKm.toFixed(1)) });
    }
    return nearby;
  }, []);
}

// Return nearest N places by straight-line distance (used as final fallback)
function getNearestAttractions(attractions, latitude, longitude, limit = 10) {
  return attractions
    .map((place) => {
      const placeLatitude = Number.parseFloat(place.latitude);
      const placeLongitude = Number.parseFloat(place.longitude);
      if (!Number.isFinite(placeLatitude) || !Number.isFinite(placeLongitude)) return null;

      return {
        place,
        distanceKm: getdistancekm(latitude, longitude, placeLatitude, placeLongitude),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit)
    .map(({ place, distanceKm }) => ({
      ...place,
      distanceKm: Number(distanceKm.toFixed(1)),
      outsideRadius: true,
    }));
}

// ── OSRM road-distance engine ─────────────────────────────────────────────────
// Uses the public OSRM demo server (no API key needed).
// /table/v1 returns a full distance+duration matrix in a single HTTP call.
const OSRM_BASE = 'https://router.project-osrm.org';
const OSRM_TIMEOUT_MS = 7000;   // 7 s per batch request
const OSRM_BATCH_SIZE = 99;     // max destinations per call (100 coords total incl. origin)

// Simple in-memory result cache (key → {result, expiresAt})
const _osrmCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Call OSRM /table for one origin → many destinations.
 * Returns an array parallel to `destinations`:
 *   { distanceKm: number, durationMin: number } | null (no route found)
 * Returns `null` (not array) on network/OSRM failure → caller should fall back to Haversine.
 */
async function _osrmTableBatch(origin, destinations) {
  if (!destinations.length) return [];

  const cacheKey =
    `${origin.latitude},${origin.longitude}|` +
    destinations.map(d => `${d.latitude},${d.longitude}`).join('|');

  const hit = _osrmCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.result;

  // OSRM coordinate format: longitude,latitude (note order!)
  const coordStr = [
    `${origin.longitude},${origin.latitude}`,
    ...destinations.map(d => `${d.longitude},${d.latitude}`),
  ].join(';');

  const url = `${OSRM_BASE}/table/v1/driving/${coordStr}?sources=0&annotations=distance,duration`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    const data = await res.json();

    if (data.code !== 'Ok') {
      console.warn('[OSRM] Non-OK response:', data.code, data.message);
      return null; // signal caller to fall back
    }

    const result = destinations.map((_, i) => {
      const durationSec = data.durations?.[0]?.[i + 1];
      const distanceM = data.distances?.[0]?.[i + 1];
      if (durationSec == null || distanceM == null) return null; // no route
      return {
        distanceKm: Number((distanceM / 1000).toFixed(1)),
        durationMin: Math.round(durationSec / 60),
      };
    });

    _osrmCache.set(cacheKey, { result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch (err) {
    clearTimeout(timer);
    console.warn('[OSRM] Table batch failed, will use Haversine fallback:', err.message);
    return null; // signal caller to fall back
  }
}

/**
 * Filter `candidates` to those reachable within `radiusKm` by ACTUAL road distance.
 * Each candidate must have { latitude, longitude, distanceKm (Haversine pre-computed) }.
 *
 * Strategy:
 *   1. Split into batches of OSRM_BATCH_SIZE.
 *   2. For each batch, call OSRM /table (one HTTP request).
 *   3. Keep only places whose road distance ≤ radiusKm.
 *   4. Attach real { distanceKm, durationMin } from OSRM.
 *   5. If OSRM fails for a batch → fall back to Haversine distanceKm for that batch.
 *
 * Returns the filtered array sorted by durationMin (road travel time).
 */
async function filterByRoadDistance(origin, candidates, radiusKm) {
  if (!candidates.length) return [];

  const results = [];

  for (let i = 0; i < candidates.length; i += OSRM_BATCH_SIZE) {
    const batch = candidates.slice(i, i + OSRM_BATCH_SIZE);
    const roadData = await _osrmTableBatch(origin, batch);

    batch.forEach((candidate, j) => {
      if (!roadData) {
        // OSRM failed — fall back to Haversine distanceKm already on candidate
        if (candidate.distanceKm <= radiusKm) {
          results.push({ ...candidate, durationMin: null });
        }
        return;
      }

      const road = roadData[j];
      if (!road) return; // OSRM found no route for this pair — skip

      if (road.distanceKm <= radiusKm) {
        results.push({
          ...candidate,
          distanceKm: road.distanceKm,   // override Haversine with real road km
          durationMin: road.durationMin,  // driving minutes
        });
      }
    });
  }

  // Sort by driving time (nulls last), then by road distance
  results.sort((a, b) => {
    if (a.durationMin != null && b.durationMin != null) return a.durationMin - b.durationMin;
    if (a.durationMin != null) return -1;
    if (b.durationMin != null) return 1;
    return a.distanceKm - b.distanceKm;
  });

  return results;
}

module.exports = {
  getdistancekm,
  filterAttractionsByLocation,
  getNearestAttractions,
  filterByRoadDistance,
};
