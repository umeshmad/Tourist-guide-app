/**
 * ============================================================
 *  UNIT TESTS – Pure Helper Functions (helpers.js)
 * ============================================================
 *  These tests verify every exported pure function in isolation
 *  without any database or network dependency.
 * ============================================================
 */

const {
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
} = require('../helpers');

// ─────────────────────────────────────────────────────────────
// 1. getdistancekm  – Haversine distance calculation
// ─────────────────────────────────────────────────────────────
describe('getdistancekm (Haversine distance)', () => {
  test('TC-U01: returns 0 for identical points', () => {
    expect(getdistancekm(6.9271, 79.8612, 6.9271, 79.8612)).toBe(0);
  });

  test('TC-U02: Colombo → Kandy ≈ 94 km (straight line)', () => {
    const dist = getdistancekm(6.9271, 79.8612, 7.2906, 80.6337);
    expect(dist).toBeGreaterThan(80);
    expect(dist).toBeLessThan(110);
  });

  test('TC-U03: Colombo → Galle ≈ 119 km', () => {
    const dist = getdistancekm(6.9271, 79.8612, 6.0535, 80.2210);
    expect(dist).toBeGreaterThan(95);
    expect(dist).toBeLessThan(130);
  });

  test('TC-U04: distance is symmetric (A→B = B→A)', () => {
    const ab = getdistancekm(6.9271, 79.8612, 7.2906, 80.6337);
    const ba = getdistancekm(7.2906, 80.6337, 6.9271, 79.8612);
    expect(ab).toBeCloseTo(ba, 6);
  });

  test('TC-U05: short distance (< 1 km) is reasonable', () => {
    const dist = getdistancekm(6.9271, 79.8612, 6.928, 79.862);
    expect(dist).toBeGreaterThan(0);
    expect(dist).toBeLessThan(1);
  });
});

// ─────────────────────────────────────────────────────────────
// 2. deriveAlert  – Weather alert derivation
// ─────────────────────────────────────────────────────────────
describe('deriveAlert (Weather alerts)', () => {
  test('TC-U06: returns null when no significant weather', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0, wind_speed_10m: 2 }, 'Colombo');
    expect(result).toBeNull();
  });

  test('TC-U07: yellow alert for light rain (≥ 0.1mm)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0.3, wind_speed_10m: 2 }, 'Kandy');
    expect(result).not.toBeNull();
    expect(result.level).toBe('yellow');
    expect(result.message).toContain('Light rain');
    expect(result.message).toContain('Kandy');
  });

  test('TC-U08: amber alert for heavy rain (≥ 1mm)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 2.5, wind_speed_10m: 3 }, 'Galle');
    expect(result.level).toBe('amber');
    expect(result.message).toContain('Heavy rain');
  });

  test('TC-U09: red alert for extreme rainfall (≥ 5mm)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 7.0, wind_speed_10m: 2 }, 'Matara');
    expect(result.level).toBe('red');
    expect(result.message).toContain('Extreme rainfall');
  });

  test('TC-U10: yellow alert for moderate winds (≥ 5 km/h)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0, wind_speed_10m: 8 }, 'Jaffna');
    expect(result.level).toBe('yellow');
    expect(result.message).toContain('Moderate winds');
  });

  test('TC-U11: amber alert for strong winds (≥ 15 km/h)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0, wind_speed_10m: 20 }, 'Trinco');
    expect(result.level).toBe('amber');
    expect(result.message).toContain('Strong winds');
  });

  test('TC-U12: red alert for dangerous winds (≥ 30 km/h)', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0, wind_speed_10m: 35 }, 'Colombo');
    expect(result.level).toBe('red');
    expect(result.message).toContain('Dangerous winds');
  });

  test('TC-U13: combined rain + wind → worst level wins', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0.3, wind_speed_10m: 20 }, 'Ella');
    // rain=yellow, wind=amber → overall=amber
    expect(result.level).toBe('amber');
    expect(result.message).toContain('Light rain');
    expect(result.message).toContain('Strong winds');
  });

  test('TC-U14: synthesises rain from weathercode when rain field is 0', () => {
    // weathercode 65 = heavy rain → should synthesise rain=3.0
    const result = deriveAlert({ weathercode: 65, rain: 0, wind_speed_10m: 0 }, 'Badulla');
    expect(result).not.toBeNull();
    expect(result.level).toBe('amber');
  });

  test('TC-U15: thunderstorm weathercode (≥95) → red alert', () => {
    const result = deriveAlert({ weathercode: 95, rain: 0, wind_speed_10m: 0 }, 'Ratnapura');
    expect(result).not.toBeNull();
    expect(result.level).toBe('red');
  });
});

// ─────────────────────────────────────────────────────────────
// 3. extractItemCategoryTypes  – Text classification
// ─────────────────────────────────────────────────────────────
describe('extractItemCategoryTypes (Category extraction)', () => {
  test('TC-U16: detects "coastal" from beach-related text', () => {
    const types = extractItemCategoryTypes('Mirissa Beach Surf');
    expect(types).toContain('coastal');
  });

  test('TC-U17: detects "hill" from mountain-related text', () => {
    const types = extractItemCategoryTypes('Horton Plains Peak Trail');
    expect(types).toContain('hill');
  });

  test('TC-U18: detects "heritage" from temple-related text', () => {
    const types = extractItemCategoryTypes('Anuradhapura Ancient Temple Ruins');
    expect(types).toContain('heritage');
  });

  test('TC-U19: returns "general" when no keywords match', () => {
    const types = extractItemCategoryTypes('City Park Playground');
    expect(types).toContain('general');
  });

  test('TC-U20: detects multiple types (coastal + heritage)', () => {
    const types = extractItemCategoryTypes('Galle Fort coastal heritage');
    expect(types).toContain('coastal');
    expect(types).toContain('heritage');
  });

  test('TC-U21: works with an object input', () => {
    const types = extractItemCategoryTypes({
      attraction_name: 'Nine Arch Bridge',
      category: 'heritage',
      city: 'Ella',
      attraction_type: 'ancient',
    });
    expect(types).toContain('heritage');
  });

  test('TC-U22: handles empty string', () => {
    const types = extractItemCategoryTypes('');
    expect(types).toContain('general');
  });

  test('TC-U23: handles null/undefined gracefully', () => {
    const types = extractItemCategoryTypes(null);
    expect(types).toContain('general');
  });
});

// ─────────────────────────────────────────────────────────────
// 4. classifyRegion  – Region classifier
// ─────────────────────────────────────────────────────────────
describe('classifyRegion', () => {
  test('TC-U24: classifies a beach place as "coastal"', () => {
    expect(classifyRegion({ category: 'beach', city: 'Mirissa' })).toBe('coastal');
  });

  test('TC-U25: classifies a mountain place as "hill"', () => {
    expect(classifyRegion({ attraction_type: 'mountain trail', city: 'Ella' })).toBe('hill');
  });

  test('TC-U26: classifies a temple as "heritage"', () => {
    expect(classifyRegion({ attraction_name: 'Temple of Tooth', category: 'temple' })).toBe('heritage');
  });

  test('TC-U27: classifies unrelated place as "inland"', () => {
    expect(classifyRegion({ attraction_name: 'City Market', city: 'Colombo' })).toBe('inland');
  });

  test('TC-U28: coastal takes priority over hill when both present', () => {
    expect(classifyRegion({ category: 'beach mountain' })).toBe('coastal');
  });
});

// ─────────────────────────────────────────────────────────────
// 5. getDynamicSupportedCategoriesForLocation
// ─────────────────────────────────────────────────────────────
describe('getDynamicSupportedCategoriesForLocation', () => {
  test('TC-U29: returns categories from given attractions', () => {
    const places = [
      { category: 'beach', city: 'Galle' },
      { attraction_type: 'temple', city: 'Galle' },
    ];
    const cats = getDynamicSupportedCategoriesForLocation(places);
    expect(cats).toContain('coastal');
    expect(cats).toContain('heritage');
  });

  test('TC-U30: returns all defaults when no places given', () => {
    const cats = getDynamicSupportedCategoriesForLocation([]);
    expect(cats).toContain('coastal');
    expect(cats).toContain('hill');
    expect(cats).toContain('heritage');
    expect(cats).toContain('general');
  });

  test('TC-U31: handles non-array input', () => {
    const cats = getDynamicSupportedCategoriesForLocation(null);
    expect(cats.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────
// 6. buildBehaviourMaps  – Behaviour log analysis
// ─────────────────────────────────────────────────────────────
describe('buildBehaviourMaps', () => {
  test('TC-U32: builds weights from logs', () => {
    const logs = [
      { itemName: 'Mirissa Beach', itemCategory: 'beach', regionType: 'coastal' },
      { itemName: 'Mirissa Beach', itemCategory: 'beach', regionType: 'coastal' },
      { itemName: 'Sigiriya', itemCategory: 'heritage', regionType: 'heritage' },
    ];
    const { categoryWeights, regionWeights } = buildBehaviourMaps(logs);
    expect(categoryWeights['beach']).toBe(2);
    expect(categoryWeights['heritage']).toBe(1);
    expect(regionWeights['coastal']).toBe(2);
  });

  test('TC-U33: caps weights at 10', () => {
    const logs = Array(15).fill({ itemName: 'Beach resort', itemCategory: 'beach', regionType: 'coastal' });
    const { categoryWeights, regionWeights } = buildBehaviourMaps(logs);
    expect(categoryWeights['beach']).toBeLessThanOrEqual(10);
    expect(regionWeights['coastal']).toBeLessThanOrEqual(10);
  });

  test('TC-U34: returns empty maps for empty logs', () => {
    const { categoryWeights, regionWeights } = buildBehaviourMaps([]);
    expect(Object.keys(categoryWeights).length).toBe(0);
    expect(Object.keys(regionWeights).length).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────
// 7. getRegionBehaviourBonus
// ─────────────────────────────────────────────────────────────
describe('getRegionBehaviourBonus', () => {
  test('TC-U35: returns bonus when region is supported', () => {
    const bonus = getRegionBehaviourBonus({ coastal: 5 }, 'coastal', ['coastal', 'hill']);
    expect(bonus).toBe(5);
  });

  test('TC-U36: returns 0 when region is NOT in supported list', () => {
    const bonus = getRegionBehaviourBonus({ coastal: 5 }, 'coastal', ['hill', 'heritage']);
    expect(bonus).toBe(0);
  });

  test('TC-U37: returns 0 for null inputs', () => {
    expect(getRegionBehaviourBonus({}, null, [])).toBe(0);
    expect(getRegionBehaviourBonus({}, 'coastal', null)).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────
// 8. deriveContextRegionFromQuery
// ─────────────────────────────────────────────────────────────
describe('deriveContextRegionFromQuery', () => {
  test('TC-U38: "beach surf" → coastal', () => {
    expect(deriveContextRegionFromQuery('beach surf')).toBe('coastal');
  });

  test('TC-U39: "mountain trail" → hill', () => {
    expect(deriveContextRegionFromQuery('mountain trail')).toBe('hill');
  });

  test('TC-U40: "ancient temple" → heritage', () => {
    expect(deriveContextRegionFromQuery('ancient temple')).toBe('heritage');
  });

  test('TC-U41: "food" → null (no region)', () => {
    expect(deriveContextRegionFromQuery('food')).toBeNull();
  });

  test('TC-U42: null query → null', () => {
    expect(deriveContextRegionFromQuery(null)).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// 9. deriveContextRegionFromGPS
// ─────────────────────────────────────────────────────────────
describe('deriveContextRegionFromGPS', () => {
  test('TC-U43: Nuwara Eliya coordinates → hill', () => {
    expect(deriveContextRegionFromGPS(6.9497, 80.7891)).toBe('hill');
  });

  test('TC-U44: Anuradhapura coordinates → heritage', () => {
    expect(deriveContextRegionFromGPS(8.3114, 80.4037)).toBe('heritage');
  });

  test('TC-U45: Southern coast (Matara) → coastal', () => {
    expect(deriveContextRegionFromGPS(5.9549, 80.5550)).toBe('coastal');
  });

  test('TC-U46: null coordinates → null', () => {
    expect(deriveContextRegionFromGPS(null, null)).toBeNull();
  });

  test('TC-U47: invalid strings → null', () => {
    expect(deriveContextRegionFromGPS('abc', 'xyz')).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// 10. diversifyResults  – Result interleaving
// ─────────────────────────────────────────────────────────────
describe('diversifyResults', () => {
  test('TC-U48: returns input unchanged if ≤ 3 items', () => {
    const items = [
      { regionType: 'coastal', preferenceScore: 5 },
      { regionType: 'coastal', preferenceScore: 3 },
    ];
    expect(diversifyResults(items)).toEqual(items);
  });

  test('TC-U49: preserves order when one region clearly dominates (gap > 2)', () => {
    const items = [
      { regionType: 'coastal', preferenceScore: 10 },
      { regionType: 'coastal', preferenceScore: 8 },
      { regionType: 'hill', preferenceScore: 3 },
      { regionType: 'hill', preferenceScore: 2 },
    ];
    const result = diversifyResults(items);
    expect(result.length).toBe(4);
    // Should keep original sort since gap > 2
    expect(result[0].preferenceScore).toBe(10);
  });

  test('TC-U50: interleaves when interests are balanced (gap ≤ 2)', () => {
    const items = [
      { regionType: 'coastal', preferenceScore: 5 },
      { regionType: 'coastal', preferenceScore: 4 },
      { regionType: 'hill', preferenceScore: 5 },
      { regionType: 'hill', preferenceScore: 3 },
    ];
    const result = diversifyResults(items);
    expect(result.length).toBe(4);
    // Should interleave: not all coastal first
    const regions = result.map(r => r.regionType);
    // At least one hill should appear in the first 2 positions
    expect(regions.slice(0, 2)).toContain('hill');
  });

  test('TC-U51: returns all items, no data loss', () => {
    const items = Array(10).fill(null).map((_, i) => ({
      regionType: i % 3 === 0 ? 'coastal' : i % 3 === 1 ? 'hill' : 'heritage',
      preferenceScore: 2,
    }));
    const result = diversifyResults(items);
    expect(result.length).toBe(items.length);
  });
});
