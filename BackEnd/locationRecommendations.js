const EARTH_RADIUS_KM = 6371;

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

module.exports = { getdistancekm, filterAttractionsByLocation, getNearestAttractions };
