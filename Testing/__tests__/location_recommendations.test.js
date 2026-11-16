const {
  filterAttractionsByLocation,
  getNearestAttractions,
} = require('../../BackEnd/locationRecommendations');

describe('filterAttractionsByLocation', () => {
  test('keeps only attractions within the user radius and adds a distance', () => {
    const attractions = [
      { attraction_name: 'Kandy viewpoint', latitude: 7.3, longitude: 80.64 },
      { attraction_name: 'Kandy temple', latitude: 7.28, longitude: 80.63 },
      { attraction_name: 'Mirissa beach', latitude: 5.95, longitude: 80.45 },
      { attraction_name: 'Unknown location' },
    ];

    const nearby = filterAttractionsByLocation(attractions, 7.2906, 80.6337, 10);

    expect(nearby.map((place) => place.attraction_name)).toEqual([
      'Kandy viewpoint',
      'Kandy temple',
    ]);
    expect(nearby.every((place) => place.distanceKm <= 10)).toBe(true);
  });

  test('returns the closest places with distances when none are in range', () => {
    const attractions = [
      { attraction_name: 'Further place', latitude: 7.4, longitude: 80.7 },
      { attraction_name: 'Closest place', latitude: 7.31, longitude: 80.65 },
      { attraction_name: 'Mirissa beach', latitude: 5.95, longitude: 80.45 },
    ];

    const nearest = getNearestAttractions(attractions, 7.2906, 80.6337, 2);

    expect(nearest.map((place) => place.attraction_name)).toEqual([
      'Closest place',
      'Further place',
    ]);
    expect(nearest.every((place) => place.outsideRadius && place.distanceKm > 0)).toBe(true);
  });
});
