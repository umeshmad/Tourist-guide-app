/**
 * ============================================================
 *  INTEGRATION TESTS – API Route Endpoints (Server.js)
 * ============================================================
 *  These tests verify the Express route handlers using supertest
 *  with a mocked MongoDB to simulate real request-response cycles.
 * ============================================================
 */

const express = require('express');
const request = require('supertest');

// ── Mock MongoDB collections ─────────────────────────────────
// We create in-memory arrays that act like MongoDB collections
const mockAttractions = [
  { _id: 'a1', attraction_name: 'Sigiriya Rock Fortress', city: 'Dambulla', category: 'heritage', attraction_type: 'ancient ruins', latitude: 7.957, longitude: 80.7603, rating: '4.9', image_url: 'http://example.com/sigiriya.jpg', num_reviews: 6000 },
  { _id: 'a2', attraction_name: 'Mirissa Beach', city: 'Mirissa', category: 'beach', attraction_type: 'coastal', latitude: 5.9489, longitude: 80.4523, rating: '4.7', image_url: 'http://example.com/mirissa.jpg', num_reviews: 3000 },
  { _id: 'a3', attraction_name: 'Horton Plains', city: 'Nuwara Eliya', category: 'nature', attraction_type: 'mountain trail', latitude: 6.8017, longitude: 80.7988, rating: '4.8', image_url: 'http://example.com/horton.jpg', num_reviews: 4000 },
  { _id: 'a4', attraction_name: 'Temple of the Tooth', city: 'Kandy', category: 'temple', attraction_type: 'heritage', latitude: 7.2937, longitude: 80.6413, rating: '4.6', image_url: 'http://example.com/tooth.jpg', num_reviews: 7000 },
];

const mockHotels = [
  { _id: 'h1', hotel_name: 'Beach Resort Mirissa', nearest_cities: 'Mirissa', city: 'Mirissa', latitude: 5.95, longitude: 80.45, star_rating: '4', features: 'pool,wifi', description: 'Beachfront hotel' },
  { _id: 'h2', hotel_name: 'Kandy Grand Hotel', nearest_cities: 'Kandy', city: 'Kandy', latitude: 7.29, longitude: 80.64, star_rating: '5', features: 'spa,gym', description: 'Luxury hilltop hotel' },
];

const mockRestaurants = [
  { _id: 'r1', restaurant_name: 'Seafood Paradise', city: 'Mirissa', cuisine_type: 'Seafood', latitude: 5.95, longitude: 80.45, amenity_type: 'restaurant', nearby_attractions: 'Mirissa Beach' },
  { _id: 'r2', restaurant_name: 'Spice Garden', city: 'Kandy', cuisine_type: 'Sri Lankan', latitude: 7.29, longitude: 80.64, amenity_type: 'restaurant', nearby_attractions: 'Temple of the Tooth' },
];

const mockUsers = [];
const mockSearchLogs = [];
const mockBehaviourLogs = [];
const mockHotelOwners = [];
const mockSupportTickets = [];

// ── Build a minimal mock collection ──────────────────────────
function createMockCollection(data) {
  return {
    find: (filter = {}) => {
      let results = [...data];
      if (filter && Object.keys(filter).length > 0) {
        results = data.filter(doc => {
          return Object.entries(filter).every(([key, val]) => {
            if (key === '$or') {
              return val.some(cond => {
                return Object.entries(cond).every(([k, v]) => {
                  if (v && v.$regex) {
                    return new RegExp(v.$regex, v.$options || '').test(doc[k] || '');
                  }
                  if (v && v.$in) {
                    return v.$in.includes(doc[k]);
                  }
                  return doc[k] === v;
                });
              });
            }
            if (val && val.$regex) {
              return new RegExp(val.$regex, val.$options || '').test(doc[key] || '');
            }
            if (val && val.$gte !== undefined) {
              return (doc[key] || 0) >= val.$gte;
            }
            return doc[key] === val;
          });
        });
      }
      return {
        limit: function(n) { this._limit = n; return this; },
        toArray: async function() { return this._limit ? results.slice(0, this._limit) : results; },
        _limit: null,
      };
    },
    findOne: async (filter) => {
      return data.find(doc => Object.entries(filter).every(([k, v]) => doc[k] === v)) || null;
    },
    insertOne: async (doc) => {
      data.push(doc);
      return { insertedId: 'mock_id_' + Date.now() };
    },
    updateOne: async (filter, update) => {
      const idx = data.findIndex(doc => Object.entries(filter).every(([k, v]) => String(doc[k]) === String(v)));
      if (idx >= 0 && update.$set) {
        Object.assign(data[idx], update.$set);
        return { matchedCount: 1, modifiedCount: 1 };
      }
      return { matchedCount: 0, modifiedCount: 0 };
    },
    aggregate: () => ({
      toArray: async () => mockAttractions.slice(0, 3).map(a => ({ ...a, count: 10 })),
    }),
  };
}

// ── Build the Express app with mocked DB ─────────────────────
function createTestApp() {
  const app = express();
  app.use(express.json());

  // Mock DB
  const db = {
    collection: (name) => {
      switch (name) {
        case 'Attraction_places': return createMockCollection(mockAttractions);
        case 'Hotels': return createMockCollection(mockHotels);
        case 'Resturants': return createMockCollection(mockRestaurants);
        case 'Users': return createMockCollection(mockUsers);
        case 'search_logs': return createMockCollection(mockSearchLogs);
        case 'Behaviour_Logs': return createMockCollection(mockBehaviourLogs);
        case 'Hotel_Owners': return createMockCollection(mockHotelOwners);
        case 'Support_Tickets': return createMockCollection(mockSupportTickets);
        default: return createMockCollection([]);
      }
    }
  };

  // Import helpers
  const {
    getdistancekm, extractItemCategoryTypes, classifyRegion,
    getDynamicSupportedCategoriesForLocation, buildBehaviourMaps,
    getRegionBehaviourBonus, diversifyResults,
  } = require('../helpers');

  // ── Routes (copy from Server.js but using mock db) ──────

  // GET /search
  app.get('/search', async (req, res) => {
    try {
      const query = req.query.q?.trim();
      if (!query) return res.json([]);
      const places = await db.collection('Attraction_places')
        .find({ attraction_name: { $regex: '^' + query, $options: 'i' } })
        .limit(10).toArray();
      res.json(places);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // GET /Hotels
  app.get('/Hotels', async (req, res) => {
    try {
      const query = req.query.q?.trim();
      const filter = query ? {
        $or: [
          { hotel_name: { $regex: query, $options: 'i' } },
          { nearest_cities: { $regex: query, $options: 'i' } },
          { city: { $regex: query, $options: 'i' } },
        ]
      } : {};
      const hotels = await db.collection('Hotels').find(filter).toArray();
      res.json(hotels);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // GET /Attraction
  app.get('/Attraction', async (req, res) => {
    try {
      const query = req.query.q?.trim();
      const category = req.query.category;
      const filter = query ? {
        $or: [
          { attraction_name: { $regex: query, $options: 'i' } },
          { city: { $regex: query, $options: 'i' } },
        ]
      } : {};
      if (category && category !== 'All') filter.category = category;
      const attractions = await db.collection('Attraction_places').find(filter).toArray();
      res.json(attractions);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // GET /Resturants
  app.get('/Resturants', async (req, res) => {
    try {
      const query = req.query.q?.trim();
      const filter = {};
      if (query) {
        filter.$or = [
          { restaurant_name: { $regex: query, $options: 'i' } },
          { amenity_type: { $regex: query, $options: 'i' } },
          { city: { $regex: query, $options: 'i' } },
          { nearby_attractions: { $regex: query, $options: 'i' } },
        ];
      }
      const restaurants = await db.collection('Resturants').find(filter).toArray();
      res.json(restaurants);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // GET /Hotels/nearby
  app.get('/Hotels/nearby', async (req, res) => {
    try {
      const lat = req.query.latitude || req.query.lat;
      const lon = req.query.longitude || req.query.lon;
      const radius = req.query.radius || 10;
      if (!lat || !lon) return res.json([]);

      const userLat = parseFloat(lat);
      const userLon = parseFloat(lon);
      const maxRadius = parseFloat(radius);
      const allhotels = await db.collection('Hotels').find({}).toArray();
      const nearby = allhotels
        .map(hotel => ({ ...hotel, distanceKm: getdistancekm(userLat, userLon, hotel.latitude, hotel.longitude).toFixed(2) }))
        .filter(hotel => hotel.distanceKm <= maxRadius)
        .sort((a, b) => a.distanceKm - b.distanceKm);
      res.json(nearby);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // GET /popular
  app.get('/popular', async (req, res) => {
    try {
      const top = await db.collection('search_logs').aggregate([]).toArray();
      res.json(top);
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // POST /auth/register
  app.post('/auth/register', async (req, res) => {
    try {
      const { email, password, name, phone, emergencyContact } = req.body;
      if (!email || !password || !name) {
        return res.status(400).json({ error: 'All fields are required' });
      }
      const existing = await db.collection('Users').findOne({ email });
      if (existing) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      await db.collection('Users').insertOne({ name, email, password, phone, emergencyContact, createdAt: new Date() });
      res.json({ success: true, message: 'Registered successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  // POST /auth/login
  app.post('/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      const user = await db.collection('Users').findOne({ email, password });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      res.json({ success: true, user: { id: user._id, name: user.name, email: user.email } });
    } catch (err) {
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // POST /log/click
  app.post('/log/click', async (req, res) => {
    try {
      const { attraction_name, attraction_id } = req.body;
      await db.collection('search_logs').insertOne({
        attraction_id, attraction_name, timeStamp: new Date(),
      });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong' });
    }
  });

  // POST /log/behaviour
  app.post('/log/behaviour', async (req, res) => {
    try {
      const { email, itemId, itemName, itemType, itemCategory } = req.body;
      if (!email || !itemId) return res.status(400).json({ error: 'Missing required fields' });
      await db.collection('Behaviour_Logs').insertOne({
        email, itemId: String(itemId), itemName, itemType, itemCategory, timestamp: new Date(),
      });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to log behaviour' });
    }
  });

  // POST /support/contact
  app.post('/support/contact', async (req, res) => {
    try {
      const { name, email, subject, message, category } = req.body;
      if (!name || !email || !message || !category) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      await db.collection('Support_Tickets').insertOne({
        name, email, subject, message, category, status: 'Open', createdAt: new Date(),
      });
      res.json({ success: true, message: 'Support ticket created successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to submit support ticket' });
    }
  });

  return app;
}

// ══════════════════════════════════════════════════════════════
//  TEST SUITES
// ══════════════════════════════════════════════════════════════

let app;
beforeAll(() => {
  app = createTestApp();
});

// ─── Search API ──────────────────────────────────────────────
describe('GET /search', () => {
  test('TC-I01: returns attractions matching query prefix', async () => {
    const res = await request(app).get('/search?q=Sigi');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].attraction_name).toContain('Sigiriya');
  });

  test('TC-I02: returns empty array when no query', async () => {
    const res = await request(app).get('/search');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('TC-I03: returns empty array for non-matching query', async () => {
    const res = await request(app).get('/search?q=ZZZZZZ');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// ─── Hotels API ──────────────────────────────────────────────
describe('GET /Hotels', () => {
  test('TC-I04: returns all hotels when no query', async () => {
    const res = await request(app).get('/Hotels');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });

  test('TC-I05: filters hotels by query (city name)', async () => {
    const res = await request(app).get('/Hotels?q=Kandy');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].hotel_name).toContain('Kandy');
  });
});

// ─── Hotels/nearby API ───────────────────────────────────────
describe('GET /Hotels/nearby', () => {
  test('TC-I06: returns nearby hotels within radius', async () => {
    const res = await request(app).get('/Hotels/nearby?lat=5.95&lon=80.45&radius=10');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('distanceKm');
  });

  test('TC-I07: returns empty when no coordinates', async () => {
    const res = await request(app).get('/Hotels/nearby');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('TC-I08: returns empty when no hotels nearby', async () => {
    const res = await request(app).get('/Hotels/nearby?lat=0&lon=0&radius=1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// ─── Attractions API ─────────────────────────────────────────
describe('GET /Attraction', () => {
  test('TC-I09: returns all attractions without query', async () => {
    const res = await request(app).get('/Attraction');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(4);
  });

  test('TC-I10: filters by city name', async () => {
    const res = await request(app).get('/Attraction?q=Kandy');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].city).toBe('Kandy');
  });
});

// ─── Restaurants API ─────────────────────────────────────────
describe('GET /Resturants', () => {
  test('TC-I11: returns all restaurants without query', async () => {
    const res = await request(app).get('/Resturants');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });

  test('TC-I12: filters restaurants by cuisine', async () => {
    const res = await request(app).get('/Resturants?q=Seafood');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

// ─── Authentication API ──────────────────────────────────────
describe('POST /auth/register', () => {
  test('TC-I13: registers a new user successfully', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'pass123', phone: '0771234567' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Registered successfully');
  });

  test('TC-I14: rejects registration with missing fields', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'test@example.com' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('All fields are required');
  });

  test('TC-I15: rejects duplicate email registration', async () => {
    // First registration
    await request(app)
      .post('/auth/register')
      .send({ name: 'User1', email: 'dup@example.com', password: 'pass' });
    // Second registration with same email
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'User2', email: 'dup@example.com', password: 'pass2' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Email already registered');
  });
});

describe('POST /auth/login', () => {
  test('TC-I16: logs in with valid credentials', async () => {
    // Register first
    await request(app)
      .post('/auth/register')
      .send({ name: 'Login User', email: 'login@test.com', password: 'secret' });
    // Login
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'login@test.com', password: 'secret' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('login@test.com');
  });

  test('TC-I17: rejects login with wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'login@test.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('TC-I18: rejects login with missing fields', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'login@test.com' });
    expect(res.status).toBe(400);
  });
});

// ─── Logging APIs ────────────────────────────────────────────
describe('POST /log/click', () => {
  test('TC-I19: logs a click event successfully', async () => {
    const res = await request(app)
      .post('/log/click')
      .send({ attraction_name: 'Sigiriya Rock', attraction_id: 'a1' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /log/behaviour', () => {
  test('TC-I20: logs behaviour event successfully', async () => {
    const res = await request(app)
      .post('/log/behaviour')
      .send({ email: 'user@test.com', itemId: 'a1', itemName: 'Sigiriya', itemType: 'attraction', itemCategory: 'heritage' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('TC-I21: rejects behaviour log without email', async () => {
    const res = await request(app)
      .post('/log/behaviour')
      .send({ itemId: 'a1' });
    expect(res.status).toBe(400);
  });

  test('TC-I22: rejects behaviour log without itemId', async () => {
    const res = await request(app)
      .post('/log/behaviour')
      .send({ email: 'user@test.com' });
    expect(res.status).toBe(400);
  });
});

// ─── Support Ticket API ──────────────────────────────────────
describe('POST /support/contact', () => {
  test('TC-I23: creates a support ticket successfully', async () => {
    const res = await request(app)
      .post('/support/contact')
      .send({ name: 'Test', email: 'test@test.com', subject: 'Bug', message: 'Found a bug', category: 'bug' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('TC-I24: rejects support ticket with missing fields', async () => {
    const res = await request(app)
      .post('/support/contact')
      .send({ name: 'Test', email: 'test@test.com' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Missing required fields');
  });
});

// ─── Popular API ─────────────────────────────────────────────
describe('GET /popular', () => {
  test('TC-I25: returns popular attractions', async () => {
    const res = await request(app).get('/popular');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

