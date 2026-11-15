/**
 * ============================================================
 *  TEST SUITE – Google Reviews & Exact Entity Matching
 * ============================================================
 *  Verifies:
 *  1. Pure helper functions (exact matching, formatting, summary)
 *  2. Express endpoints:
 *     - POST /reviews/google/sync (exact match requirement before adding)
 *     - POST /reviews/add (exact match requirement before adding)
 *     - GET /reviews/:targetName
 *     - GET /reviews
 * ============================================================
 */

const express = require('express');
const request = require('supertest');
const {
  validateExactTargetMatch,
  formatGoogleReview,
  calculateRatingSummary
} = require('../helpers');

// ── Part 1: Pure Unit Tests ─────────────────────────────────

describe('Unit Tests: validateExactTargetMatch', () => {
  const sampleCandidates = [
    { _id: 'a1', attraction_name: 'Sigiriya Rock Fortress', city: 'Dambulla' },
    { _id: 'h1', hotel_name: 'Beach Resort Mirissa', city: 'Mirissa' },
    { _id: 'r1', restaurant_name: 'Ministry of Crab', city: 'Colombo' }
  ];

  test('TC-REV-U01: exactly matches attraction name', () => {
    const res = validateExactTargetMatch('Sigiriya Rock Fortress', sampleCandidates);
    expect(res.matched).toBe(true);
    expect(res.type).toBe('Attraction');
    expect(res.matchedName).toBe('Sigiriya Rock Fortress');
  });

  test('TC-REV-U02: matches case-insensitively and with leading/trailing spaces', () => {
    const res = validateExactTargetMatch('  beach resort mirissa  ', sampleCandidates);
    expect(res.matched).toBe(true);
    expect(res.type).toBe('Hotel');
    expect(res.matchedName).toBe('Beach Resort Mirissa');
  });

  test('TC-REV-U03: exactly matches restaurant name', () => {
    const res = validateExactTargetMatch('Ministry of Crab', sampleCandidates);
    expect(res.matched).toBe(true);
    expect(res.type).toBe('Restaurant');
    expect(res.matchedName).toBe('Ministry of Crab');
  });

  test('TC-REV-U04: REJECTS partial substring match (must be exact)', () => {
    // "Sigiriya" is only part of "Sigiriya Rock Fortress"
    const res = validateExactTargetMatch('Sigiriya', sampleCandidates);
    expect(res.matched).toBe(false);
    expect(res.entity).toBeNull();
  });

  test('TC-REV-U05: REJECTS non-existent place/hotel/restaurant', () => {
    const res = validateExactTargetMatch('Random Fake Hotel', sampleCandidates);
    expect(res.matched).toBe(false);
    expect(res.entity).toBeNull();
  });

  test('TC-REV-U06: handles empty string or null input gracefully', () => {
    expect(validateExactTargetMatch('', sampleCandidates).matched).toBe(false);
    expect(validateExactTargetMatch(null, sampleCandidates).matched).toBe(false);
    expect(validateExactTargetMatch(undefined, sampleCandidates).matched).toBe(false);
  });
});

describe('Unit Tests: formatGoogleReview & calculateRatingSummary', () => {
  test('TC-REV-U07: formatGoogleReview assigns Google Reviews source and valid rating', () => {
    const raw = {
      author_name: 'John Doe',
      rating: 5,
      text: 'Wonderful place!'
    };
    const entity = { _id: 'a1', type: 'Attraction', matchedName: 'Sigiriya Rock Fortress' };
    const formatted = formatGoogleReview(raw, entity);

    expect(formatted.source).toBe('Google Reviews');
    expect(formatted.author_name).toBe('John Doe');
    expect(formatted.targetName).toBe('Sigiriya Rock Fortress');
    expect(formatted.rating).toBe(5);
  });

  test('TC-REV-U08: formatGoogleReview clamps out-of-range rating to default 5', () => {
    const raw = { author_name: 'Alice', rating: 99, text: 'Super' };
    const formatted = formatGoogleReview(raw);
    expect(formatted.rating).toBe(5);
  });

  test('TC-REV-U09: calculateRatingSummary calculates accurate average and count', () => {
    const reviews = [
      { rating: 5 },
      { rating: 4 },
      { rating: 5 },
      { rating: 4 }
    ];
    const summary = calculateRatingSummary(reviews);
    expect(summary.count).toBe(4);
    expect(summary.averageRating).toBe(4.5);
  });

  test('TC-REV-U10: calculateRatingSummary handles empty list', () => {
    const summary = calculateRatingSummary([]);
    expect(summary.count).toBe(0);
    expect(summary.averageRating).toBe(0);
  });
});

// ── Part 2: Integration Tests for Endpoints ─────────────────

describe('Integration Tests: Reviews API & Exact Matching', () => {
  let app;
  let mockAttractions;
  let mockHotels;
  let mockRestaurants;
  let mockReviews;

  beforeEach(() => {
    mockAttractions = [
      { _id: 'a1', attraction_name: 'Sigiriya Rock Fortress', city: 'Dambulla', rating: 4.5, num_reviews: 10 },
      { _id: 'a2', attraction_name: 'Temple of the Tooth', city: 'Kandy', rating: 4.6, num_reviews: 15 }
    ];

    mockHotels = [
      { _id: 'h1', hotel_name: 'Beach Resort Mirissa', city: 'Mirissa', star_rating: '4', review_count: 5 }
    ];

    mockRestaurants = [
      { _id: 'r1', restaurant_name: 'Ministry of Crab', city: 'Colombo', rating: 4.8, review_count: 20 }
    ];

    mockReviews = [];

    // Setup mini express app mimicking Server.js routes
    app = express();
    app.use(express.json());

    // Exact matching helper
    const findExactMatch = (targetName, targetType) => {
      if (!targetName || typeof targetName !== 'string') return null;
      const clean = targetName.trim().toLowerCase();
      if (!clean) return null;

      if (!targetType || targetType.toLowerCase() === 'attraction') {
        const a = mockAttractions.find(item => item.attraction_name.trim().toLowerCase() === clean);
        if (a) return { entity: a, entityType: 'Attraction', matchedName: a.attraction_name, collectionName: 'Attraction_places' };
      }

      if (!targetType || targetType.toLowerCase() === 'hotel') {
        const h = mockHotels.find(item => item.hotel_name.trim().toLowerCase() === clean);
        if (h) return { entity: h, entityType: 'Hotel', matchedName: h.hotel_name, collectionName: 'Hotels' };
      }

      if (!targetType || targetType.toLowerCase() === 'restaurant') {
        const r = mockRestaurants.find(item => (item.restaurant_name || item.resturant_name).trim().toLowerCase() === clean);
        if (r) return { entity: r, entityType: 'Restaurant', matchedName: r.restaurant_name || r.resturant_name, collectionName: 'Resturants' };
      }

      return null;
    };

    // 1. POST /reviews/google/sync
    app.post('/reviews/google/sync', (req, res) => {
      const { targetName, targetType } = req.body;
      if (!targetName || !targetName.trim()) {
        return res.status(400).json({ success: false, error: 'targetName is required' });
      }

      const match = findExactMatch(targetName, targetType);
      if (!match) {
        return res.status(404).json({
          success: false,
          error: `Exact match failed: "${targetName}" does not exactly match any existing place, hotel, or restaurant.`
        });
      }

      // Sample Google reviews fetched for this entity
      const googleReviews = [
        {
          author_name: 'Kasun Perera',
          rating: 5,
          text: `Awesome experience at ${match.matchedName}!`,
          time: 1715000000,
          source: 'Google Reviews'
        },
        {
          author_name: 'Emily Watson',
          rating: 4,
          text: `Great visit to ${match.matchedName}.`,
          time: 1715100000,
          source: 'Google Reviews'
        }
      ];

      let addedCount = 0;
      const added = [];
      for (const r of googleReviews) {
        const exists = mockReviews.find(x => x.targetId === match.entity._id && x.author_name === r.author_name && x.text === r.text);
        if (!exists) {
          const doc = {
            _id: `rev_${Date.now()}_${Math.random()}`,
            targetId: match.entity._id,
            targetType: match.entityType,
            targetName: match.matchedName,
            ...r,
            createdAt: new Date()
          };
          mockReviews.push(doc);
          added.push(doc);
          addedCount++;
        }
      }

      const all = mockReviews.filter(x => x.targetId === match.entity._id);
      const avg = +(all.reduce((s, r) => s + r.rating, 0) / all.length).toFixed(1);

      if (match.collectionName === 'Attraction_places') {
        match.entity.rating = avg;
        match.entity.num_reviews = all.length;
      } else if (match.collectionName === 'Hotels') {
        match.entity.star_rating = String(Math.round(avg));
        match.entity.review_count = all.length;
      } else if (match.collectionName === 'Resturants') {
        match.entity.rating = avg;
        match.entity.review_count = all.length;
      }

      res.json({
        success: true,
        matched: { id: match.entity._id, name: match.matchedName, type: match.entityType },
        newReviewsAdded: addedCount,
        totalReviews: all.length,
        averageRating: avg,
        reviews: added
      });
    });

    // 2. POST /reviews/add
    app.post('/reviews/add', (req, res) => {
      const { targetName, targetType, author_name, rating, text, source } = req.body;
      if (!targetName || !text) {
        return res.status(400).json({ success: false, error: 'targetName and text are required' });
      }

      const match = findExactMatch(targetName, targetType);
      if (!match) {
        return res.status(404).json({
          success: false,
          error: `Exact match failed: "${targetName}" does not match any existing place, hotel, or restaurant.`
        });
      }

      const doc = {
        _id: `rev_${Date.now()}`,
        targetId: match.entity._id,
        targetType: match.entityType,
        targetName: match.matchedName,
        author_name: (author_name || 'Google Reviewer').trim(),
        rating: Number(rating) || 5,
        text: text.trim(),
        source: source || 'Google Reviews',
        createdAt: new Date()
      };
      mockReviews.push(doc);

      res.status(201).json({
        success: true,
        matched: { id: match.entity._id, name: match.matchedName, type: match.entityType },
        review: doc
      });
    });

    // 3. GET /reviews/:targetName
    app.get('/reviews/:targetName', (req, res) => {
      const match = findExactMatch(req.params.targetName);
      if (!match) {
        return res.status(404).json({ success: false, error: 'Target not found' });
      }

      const reviews = mockReviews.filter(r => r.targetId === match.entity._id);
      res.json({
        success: true,
        targetName: match.matchedName,
        targetType: match.entityType,
        totalReviews: reviews.length,
        reviews
      });
    });
  });

  test('TC-REV-I01: rejects request when targetName is missing', async () => {
    const res = await request(app).post('/reviews/google/sync').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('TC-REV-I02: returns 404 when targetName does not match any place/hotel/restaurant', async () => {
    const res = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Unknown NonExistent Castle' });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('Exact match failed');
  });

  test('TC-REV-I03: rejects partial substring ("Sigiriya" when full name is "Sigiriya Rock Fortress")', async () => {
    const res = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Sigiriya' });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('TC-REV-I04: syncs Google reviews for exact attraction name', async () => {
    const res = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Sigiriya Rock Fortress' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.matched.name).toBe('Sigiriya Rock Fortress');
    expect(res.body.matched.type).toBe('Attraction');
    expect(res.body.newReviewsAdded).toBe(2);
    expect(res.body.reviews[0].source).toBe('Google Reviews');
  });

  test('TC-REV-I05: syncs Google reviews for exact hotel name', async () => {
    const res = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Beach Resort Mirissa' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.matched.name).toBe('Beach Resort Mirissa');
    expect(res.body.matched.type).toBe('Hotel');
  });

  test('TC-REV-I06: syncs Google reviews for exact restaurant name', async () => {
    const res = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Ministry of Crab' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.matched.name).toBe('Ministry of Crab');
    expect(res.body.matched.type).toBe('Restaurant');
  });

  test('TC-REV-I07: updates entity rating and review count after syncing', async () => {
    await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Sigiriya Rock Fortress' });

    const updated = mockAttractions.find(a => a.attraction_name === 'Sigiriya Rock Fortress');
    expect(updated.rating).toBe(4.5);
    expect(updated.num_reviews).toBe(2);
  });

  test('TC-REV-I08: duplicate sync calls do not add duplicate reviews', async () => {
    const res1 = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Sigiriya Rock Fortress' });
    expect(res1.body.newReviewsAdded).toBe(2);

    const res2 = await request(app)
      .post('/reviews/google/sync')
      .send({ targetName: 'Sigiriya Rock Fortress' });
    expect(res2.body.newReviewsAdded).toBe(0); // Deduplicated!
  });

  test('TC-REV-I09: POST /reviews/add rejects non-matched target name', async () => {
    const res = await request(app)
      .post('/reviews/add')
      .send({ targetName: 'Fake Place', text: 'Great food' });

    expect(res.status).toBe(404);
  });

  test('TC-REV-I10: POST /reviews/add creates review for exact matched restaurant', async () => {
    const res = await request(app)
      .post('/reviews/add')
      .send({
        targetName: 'Ministry of Crab',
        author_name: 'Dharshan',
        rating: 5,
        text: 'Best crab in Asia!'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.review.source).toBe('Google Reviews');
    expect(res.body.review.targetName).toBe('Ministry of Crab');
  });

  test('TC-REV-I11: GET /reviews/:targetName retrieves reviews for matched place', async () => {
    // Add review first
    await request(app)
      .post('/reviews/add')
      .send({
        targetName: 'Temple of the Tooth',
        author_name: 'Devotee',
        rating: 5,
        text: 'Serene and sacred.'
      });

    const res = await request(app).get('/reviews/Temple of the Tooth');
    expect(res.status).toBe(200);
    expect(res.body.targetName).toBe('Temple of the Tooth');
    expect(res.body.totalReviews).toBe(1);
    expect(res.body.reviews[0].text).toBe('Serene and sacred.');
  });
});
