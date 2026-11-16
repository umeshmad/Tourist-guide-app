const {
  buildPreferenceWeights,
  applyPreferenceFallback,
} = require('../../BackEnd/recommendationPreferences');

describe('registration preference recommendations', () => {
  test('maps saved environment, travel style, and activities to attraction regions', () => {
    expect(buildPreferenceWeights({
      environment: 'coastal',
      travelStyle: 'relaxation',
      activities: ['beaches'],
    })).toEqual({ coastal: 7 });
  });

  test('uses registration preferences when history has no matching candidates', () => {
    const results = applyPreferenceFallback([
      { attraction_name: 'Local beach', regionType: 'coastal', historyScore: 0 },
      { attraction_name: 'Local hill', regionType: 'hill', historyScore: 0 },
    ], { coastal: 7 });

    expect(results.map(({ preferenceScore, preferenceMatch }) => [preferenceScore, preferenceMatch]))
      .toEqual([[7, true], [0, false]]);
    expect(results.every((place) => !Object.prototype.hasOwnProperty.call(place, 'historyScore')))
      .toBe(true);
  });

  test('keeps behavior history as the source when it matches available places', () => {
    const results = applyPreferenceFallback([
      { regionType: 'coastal', historyScore: 0 },
      { regionType: 'hill', historyScore: 3 },
    ], { coastal: 7 });

    expect(results.map((place) => place.preferenceScore)).toEqual([0, 3]);
  });
});
