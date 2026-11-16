const ENVIRONMENT_REGIONS = {
  mountains: ['hill'],
  coastal: ['coastal'],
  historic: ['heritage'],
  forest: ['nature'],
};

const ACTIVITY_REGIONS = {
  hiking: ['hill'],
  beaches: ['coastal'],
  sightseeing: ['heritage'],
  wildlife: ['nature'],
};

const TRAVEL_STYLE_REGIONS = {
  relaxation: ['coastal'],
  adventure: ['hill', 'nature', 'coastal'],
  culture: ['heritage'],
  nature: ['nature'],
};

function buildPreferenceWeights(preferences) {
  const weights = {};
  if (!preferences || typeof preferences !== 'object') return weights;

  const addRegions = (regions, weight) => {
    for (const region of regions || []) {
      weights[region] = Math.min((weights[region] || 0) + weight, 10);
    }
  };

  addRegions(ENVIRONMENT_REGIONS[preferences.environment], 4);
  addRegions(TRAVEL_STYLE_REGIONS[preferences.travelStyle], 1);
  if (Array.isArray(preferences.activities)) {
    for (const activity of preferences.activities) {
      addRegions(ACTIVITY_REGIONS[activity], 2);
    }
  }

  return weights;
}

function applyPreferenceFallback(candidates, preferenceWeights) {
  const hasHistoryMatches = candidates.some((candidate) => candidate.historyScore > 0);

  return candidates.map(({ historyScore = 0, ...candidate }) => {
    const preferenceScore = hasHistoryMatches
      ? historyScore
      : (preferenceWeights[candidate.regionType] || 0);

    return {
      ...candidate,
      preferenceScore,
      preferenceMatch: preferenceScore > 0,
    };
  });
}

module.exports = { buildPreferenceWeights, applyPreferenceFallback };
