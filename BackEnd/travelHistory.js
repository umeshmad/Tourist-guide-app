const TRAVEL_HISTORY_RETENTION_MS = 365 * 24 * 60 * 60 * 1000;

function normalizeTravelArea(area) {
  if (typeof area !== 'string') return '';
  return area.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en').slice(0, 100);
}

function getTravelHistoryExpiryDate(now = new Date()) {
  return new Date(now.getTime() + TRAVEL_HISTORY_RETENTION_MS);
}

function combineBehaviourMaps(generalMaps, areaMaps, areaWeight = 2) {
  const combineWeights = (generalWeights, areaWeights) => {
    const keys = new Set([
      ...Object.keys(generalWeights),
      ...Object.keys(areaWeights),
    ]);
    return Array.from(keys).reduce((weights, key) => {
      weights[key] = (generalWeights[key] || 0) + (areaWeights[key] || 0) * areaWeight;
      return weights;
    }, {});
  };

  return {
    categoryWeights: combineWeights(generalMaps.categoryWeights, areaMaps.categoryWeights),
    regionWeights: combineWeights(generalMaps.regionWeights, areaMaps.regionWeights),
  };
}

module.exports = {
  TRAVEL_HISTORY_RETENTION_MS,
  normalizeTravelArea,
  getTravelHistoryExpiryDate,
  combineBehaviourMaps,
};
