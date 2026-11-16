const {
  normalizeTravelArea,
  getTravelHistoryExpiryDate,
  combineBehaviourMaps,
} = require('../../BackEnd/travelHistory');

describe('travel history helpers', () => {
  test('normalizes area labels and rejects missing labels', () => {
    expect(normalizeTravelArea('  Kandy   City ')).toBe('kandy city');
    expect(normalizeTravelArea(null)).toBe('');
  });

  test('sets the expiry date one year after the visit', () => {
    const visitedAt = new Date('2026-11-16T00:00:00.000Z');
    expect(getTravelHistoryExpiryDate(visitedAt).toISOString())
      .toBe('2027-11-16T00:00:00.000Z');
  });

  test('weights behavior from the current area above general behavior', () => {
    const weights = combineBehaviourMaps(
      { categoryWeights: { nature: 1 }, regionWeights: { hill: 2 } },
      { categoryWeights: { nature: 3 }, regionWeights: { hill: 4, heritage: 1 } },
    );

    expect(weights).toEqual({
      categoryWeights: { nature: 7 },
      regionWeights: { hill: 10, heritage: 2 },
    });
  });
});
