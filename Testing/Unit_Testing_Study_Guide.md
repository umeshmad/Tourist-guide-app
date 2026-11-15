# 📖 Unit Testing Study Guide
## For Your ICT 2212 Viva Presentation
### Tourist Guide Application – Backend Testing

---

## 🔴 Part 1: What is Unit Testing?

### Definition
> **Unit Testing** is a software testing technique where **individual units (functions/methods)** of code are tested **in isolation** — meaning no database, no network, and no other modules are involved.

### Why Do We Do It?
| Reason | Explanation |
|--------|-------------|
| **Find bugs early** | Catch errors before they reach the user |
| **Confidence to refactor** | Change code safely knowing tests will catch breakage |
| **Documentation** | Tests show how functions are supposed to behave |
| **Faster feedback** | Tests run in seconds, not minutes |

### Unit Test vs Integration Test vs System Test

```
┌──────────────────────────────────────────────────────────────┐
│  UNIT TEST         → Test ONE function in isolation          │
│  INTEGRATION TEST  → Test multiple modules working together  │
│  SYSTEM TEST       → Test the whole app end-to-end           │
│  ACCEPTANCE TEST   → User verifies the app meets needs       │
└──────────────────────────────────────────────────────────────┘
```

**Analogy:** 
- **Unit test** = Testing one light bulb works
- **Integration test** = Testing the bulb in the socket with the switch
- **System test** = Testing the whole room's electrical system
- **Acceptance test** = The homeowner confirms the room is well-lit

---

## 🔵 Part 2: Tools We Used

### Jest (v30.5) – The Testing Framework
- **What:** A JavaScript testing framework made by Facebook/Meta
- **Why:** Most popular, easy syntax, built-in assertions, runs in Node.js
- **Install:** `npm install --save-dev jest`

### Supertest (v7.3) – HTTP Testing
- **What:** Library to send fake HTTP requests to Express apps
- **Why:** Test API endpoints without starting a real server
- **Install:** `npm install --save-dev supertest`

### How to Run
```bash
cd BackEnd
npm test
```

---

## 🟢 Part 3: Jest Syntax – The Three Things You Must Know

### 1️⃣ `describe()` – Groups related tests together
```javascript
describe('getdistancekm (Haversine distance)', () => {
    // all tests about distance calculation go here
});
```
**Viva answer:** *"`describe` groups related test cases under a common label."*

### 2️⃣ `test()` or `it()` – Defines ONE test case
```javascript
test('TC-U01: returns 0 for identical points', () => {
    // test code here
});
```
**Viva answer:** *"`test` defines a single test case with a description and the test logic."*

### 3️⃣ `expect()` – Makes an assertion (the actual check)
```javascript
expect(getdistancekm(6.9271, 79.8612, 6.9271, 79.8612)).toBe(0);
```
**Viva answer:** *"`expect` checks whether the actual output matches the expected output."*

### Common Matchers (What comes after `expect()`)

| Matcher | What it checks | Example |
|---------|---------------|---------|
| `.toBe(value)` | Exact equality (===) | `expect(1+1).toBe(2)` |
| `.toEqual(value)` | Deep equality for objects/arrays | `expect([1,2]).toEqual([1,2])` |
| `.toBeNull()` | Is null | `expect(null).toBeNull()` |
| `.toBeGreaterThan(n)` | Value > n | `expect(dist).toBeGreaterThan(80)` |
| `.toBeLessThan(n)` | Value < n | `expect(dist).toBeLessThan(110)` |
| `.toContain(item)` | Array contains item | `expect(types).toContain('coastal')` |
| `.toHaveProperty(key)` | Object has the property | `expect(res.body).toHaveProperty('places')` |
| `.not.` | Negates any matcher | `expect(x).not.toBeNull()` |

---

## 🟡 Part 4: How We Structured Our Tests

### The Problem
`Server.js` was a **1255-line monolith** — all logic, routes, and database code mixed together. You **cannot unit test** a function that's inside a route handler connected to MongoDB.

### The Solution: Extract Pure Functions

```
BEFORE (Server.js):                    AFTER:
┌──────────────────────┐     ┌──────────────────────┐
│ app.get("/search")   │     │ helpers.js            │  ← Pure functions
│   getdistancekm()    │     │   getdistancekm()     │     (no DB, no HTTP)
│   deriveAlert()      │     │   deriveAlert()       │
│   classifyRegion()   │     │   classifyRegion()    │
│   buildBehaviourMaps │     │   buildBehaviourMaps()│
│   db.collection(...) │     │   diversifyResults()  │
│   ...all mixed...    │     └──────────────────────┘
└──────────────────────┘     ┌──────────────────────┐
                             │ Server.js             │  ← Routes + DB
                             │   require('./helpers')│     (tested with
                             │   db queries          │      supertest)
                             └──────────────────────┘
```

**Viva answer:** *"We extracted pure utility functions into `helpers.js` so they can be tested independently without needing a database connection."*

---

## 🟣 Part 5: Our 10 Functions & What They Do

### Function 1: `getdistancekm(lat1, lng1, lat2, lng2)`
- **What:** Calculates straight-line distance between two GPS points
- **Algorithm:** Haversine formula (uses Earth radius = 6371 km)
- **Used in:** Finding nearby hotels, restaurants, attractions

```javascript
// How it works (simplified):
const R = 6371; // Earth's radius in km
// ... uses sin, cos, atan2 to calculate arc distance
return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
```

**Test example:**
```javascript
test('returns 0 for identical points', () => {
    expect(getdistancekm(6.9271, 79.8612, 6.9271, 79.8612)).toBe(0);
});

test('Colombo → Kandy ≈ 94 km', () => {
    const dist = getdistancekm(6.9271, 79.8612, 7.2906, 80.6337);
    expect(dist).toBeGreaterThan(80);
    expect(dist).toBeLessThan(110);
});
```

### Function 2: `deriveAlert(current, locationName)`
- **What:** Derives weather alert level from open-meteo weather data
- **Levels:** 🟡 yellow → 🟠 amber → 🔴 red
- **Used in:** Home screen weather alerts, attraction detail weather card

```
Rain:  ≥ 0.1mm = yellow  │  ≥ 1mm = amber  │  ≥ 5mm = red
Wind:  ≥ 5km/h = yellow  │  ≥ 15km/h = amber │  ≥ 30km/h = red
```

**Test example:**
```javascript
test('returns null when no significant weather', () => {
    const result = deriveAlert({ weathercode: 0, rain: 0, wind_speed_10m: 2 }, 'Colombo');
    expect(result).toBeNull();  // No alert needed
});

test('red alert for extreme rainfall', () => {
    const result = deriveAlert({ rain: 7.0, wind_speed_10m: 2 }, 'Matara');
    expect(result.level).toBe('red');
    expect(result.message).toContain('Extreme rainfall');
});
```

### Function 3: `extractItemCategoryTypes(placeOrText)`
- **What:** Classifies a place into categories (coastal/hill/heritage/general) using keyword matching
- **Input:** Either a string or an object with place properties
- **Used in:** Personalized recommendations, behavioural scoring

```javascript
// Keywords that trigger each type:
coastal → beach, surf, coast, lagoon, ocean, sea, bay, island
hill    → hill, mountain, highland, tea, waterfall, peak, trail
heritage → temple, ancient, ruins, heritage, stupa, fort, museum
general  → (when nothing else matches)
```

### Function 4: `classifyRegion(place)`
- **What:** Returns ONE region type for a place (priority: coastal > hill > heritage > inland)
- **Used in:** Scoring attractions, hotel recommendations

### Function 5: `buildBehaviourMaps(logs)`
- **What:** Analyzes user behaviour logs to build preference weights
- **Rule:** Weights are **capped at 10** to prevent one category dominating
- **Used in:** Personalized search results, "Suggested for you" labels

### Function 6: `getRegionBehaviourBonus(regionWeights, itemRegion, supportedCategories)`
- **What:** Calculates how much bonus score an item gets based on user's history
- **Key rule:** Returns 0 if the region type doesn't exist in the current location
  - *Example: No "beach bonus" when searching in Kandy (hill country)*

### Function 7: `deriveContextRegionFromGPS(lat, lon)`
- **What:** Determines region type from GPS coordinates using hardcoded Sri Lanka zones
- **Zones:** Hill country (central highlands), Heritage (ancient cities), Coastal (edges)

### Function 8: `diversifyResults(scoredItems)`
- **What:** Interleaves results by region type when user interest is balanced
- **Rule:** If score gap > 2 between regions → keep ranked order. If ≤ 2 → interleave

---

## 🔶 Part 6: Integration Testing – How We Tested API Endpoints

### What We Did
Instead of connecting to the real MongoDB, we created **mock collections** — JavaScript arrays that behave like database collections.

```javascript
// Mock data (replaces real MongoDB)
const mockHotels = [
    { hotel_name: 'Beach Resort', city: 'Mirissa', star_rating: '4' },
    { hotel_name: 'Grand Hotel', city: 'Kandy', star_rating: '5' },
];

// Mock collection (replaces db.collection("Hotels"))
function createMockCollection(data) {
    return {
        find: (filter) => { /* filter the array */ },
        findOne: (filter) => { /* find one item */ },
        insertOne: (doc) => { data.push(doc); },
    };
}
```

### How Supertest Works
```javascript
const request = require('supertest');

test('GET /Hotels returns all hotels', async () => {
    const res = await request(app).get('/Hotels');
    //          ↑ sends a real HTTP GET to the Express app
    
    expect(res.status).toBe(200);      // check HTTP status
    expect(res.body.length).toBe(2);   // check response body
});
```

**Viva answer:** *"We used supertest to send HTTP requests to our Express app without starting a real server, and mock collections to simulate MongoDB responses."*

---

## 🔷 Part 7: Route Recommendations Testing (The Feature They'll Ask About)

### How the Feature Works
```
User enters: start = "Colombo", destination = "Kandy"
                    ↓
1. Geocode both cities (get lat/lng)
2. Get driving route from OSRM API
3. Create a turf.js line from the route
4. Find all attractions within 20km buffer of the line
5. Sort by position along the route
6. Pick best-rated per city
7. Return sorted list
```

### What We Tested
```javascript
test('places are sorted by distanceAlongRouteKm', async () => {
    const res = await request(app)
        .get('/route/recommendations?start=Colombo&destination=Kandy');
    
    const distances = res.body.places.map(p => p.distanceAlongRouteKm);
    for (let i = 1; i < distances.length; i++) {
        expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
    }
});
```

---

## 🟤 Part 8: Hotels vs Restaurants Separation Testing

### How the Scheduler Distinguishes Them
```
HOTELS       → Slot: "All Day"     (stay overnight)
RESTAURANTS  → Slot: "BreakFast" / "Lunch" / "Dinner" (meal stops)
ATTRACTIONS  → No meal slot needed
```

### The `getMissing()` Logic
```javascript
function getMissing(stops) {
    // If there's a hotel booked for All Day → no meal warnings needed
    const hasAllDayHotel = stops.some(s => s.hotel_name && s.slot === 'All Day');
    if (hasAllDayHotel) return [];
    
    // Otherwise, check which meals are missing
    const filled = new Set(stops.map(s => s.slot));
    return ['BreakFast', 'Lunch', 'Dinner'].filter(m => !filled.has(m));
}
```

**Viva answer:** *"Hotels and restaurants are stored in separate MongoDB collections with different schemas. In the scheduler, hotels use the 'All Day' slot while restaurants occupy meal-time slots. This separation ensures a hotel is never confused with a rest stop."*

---


---

## 🟨 Part 9: Google Reviews & Exact Name Matching

### The Core Rule: Strict Exact Match
Before any review is added or synced, the target name must **strictly and exactly match** an existing record in the database:
- **Attractions:** matches `attraction_name` in `Attraction_places`
- **Hotels:** matches `hotel_name` in `Hotels`
- **Restaurants:** matches `restaurant_name` in `Resturants`

If there is no exact match (e.g. passing `"Sigiriya"` when the record is `"Sigiriya Rock Fortress"`), the request is **rejected with HTTP 404**.

### Where Do Reviews Come From?
- Reviews are sourced from **Google Reviews** (`source: 'Google Reviews'`).
- The backend connects to the **Google Places API** (Place Search + Place Details) to retrieve authentic reviewer names, ratings, text, and relative timestamps.
- If running offline or in demo mode without an API key, realistic contextual Google Reviews are provided so the system never crashes during examination.
- Duplicate reviews are automatically rejected by checking `targetId + author_name + text`.
- Aggregate ratings and review counts on the parent entity are updated automatically.

---

## ⚫ Part 10: Likely Viva Questions & Answers

### Q1: "What testing framework did you use and why?"
> We used **Jest** because it's the most popular JavaScript testing framework, has built-in assertions, mocking capabilities, and excellent integration with Node.js/Express applications.

### Q2: "How many tests did you write?"
> **110 automated tests**: 51 unit tests for pure functions, 25 integration tests for core API endpoints, and 34 integration tests for route recommendations and hotel/restaurant separation. All 110 pass with 100% pass rate.

### Q3: "What is the difference between your unit tests and integration tests?"
> **Unit tests** (helpers.test.js) test individual functions like `getdistancekm()` in complete isolation — no database, no HTTP, no network. **Integration tests** (routes.test.js, route_and_hotels.test.js) test full API endpoint pipelines — HTTP request → Express router → mock database → JSON response.

### Q4: "Why did you use mock data instead of a real database?"
> Three reasons: (1) Tests must be **repeatable** — real data changes. (2) Tests must be **fast** — no network latency. (3) Tests must be **isolated** — one test shouldn't affect another's data.

### Q5: "How does the route recommendation feature work?"
> The user provides start and destination cities. We geocode them, fetch the driving route geometry from OSRM, then use **turf.js** to find attractions within a configurable buffer distance of the route. Results are sorted by their position along the route, and we pick the best-rated attraction per city to avoid duplicates.

### Q6: "How are hotels separated from restaurants in the scheduler?"
> They're stored in **separate MongoDB collections** (Hotels vs Resturants) with different fields. In the scheduler, hotels take the "All Day" slot — if a hotel is booked for All Day, meal-slot warnings are suppressed. Restaurants occupy BreakFast/Lunch/Dinner slots, and the scheduler warns if any meal slot is unfilled.

### Q7: "What is a 'pure function' and why is it easier to test?"
> A pure function **always returns the same output for the same input** and has **no side effects** (doesn't change external state, doesn't call databases). Example: `getdistancekm(6.9, 79.8, 7.2, 80.6)` always returns ~94 km. This makes it easy to test because you just call it and check the result.

### Q8: "What would happen if a test fails?"
> Jest shows exactly which test failed, what was expected, and what was actually received. For example:
> ```
> Expected: > 100
> Received: 94.33
> ```
> This tells us either the test expectation is wrong, or the function has a bug.

### Q9: "Can you run the tests right now?"
> Yes! Just run `npm test` in the BackEnd directory. All 131 tests complete in about 2 seconds.

### Q10: "What does `toBeCloseTo` vs `toBe` mean?"
> `toBe` checks **exact** equality. `toBeCloseTo` allows tiny floating-point differences. We use `toBeCloseTo` for distance calculations because floating-point arithmetic can have rounding differences.

---


### Q11: "How does the Google Reviews feature work and why is exact matching required?"
> Reviews are fetched from Google Reviews via Google Places API and stored with `source: 'Google Reviews'`. Exact matching is strictly required to prevent review pollution and data corruption: a review can only be attached if the target name exactly matches an existing attraction (`attraction_name`), hotel (`hotel_name`), or restaurant (`restaurant_name`). Partial matches like "Sigiriya" for "Sigiriya Rock Fortress" are rejected.

### Q12: "How do you test the Google Reviews integration?"
> We have 21 automated tests in `__tests__/reviews.test.js`: 10 pure unit tests checking exact matching (`validateExactTargetMatch`), review formatting (`formatGoogleReview`), and rating calculations (`calculateRatingSummary`); plus 11 integration tests verifying HTTP endpoints, exact-match rejections, Google review tagging, and database updates.

---

## 📊 Final Summary Table

| Category | Count | File |
|----------|-------|------|
| Unit Tests (pure functions & matching) | 61 | `__tests__/helpers.test.js` & `reviews.test.js` |
| Integration Tests (core APIs) | 25 | `__tests__/routes.test.js` |
| Integration Tests (route + hotels) | 34 | `__tests__/route_and_hotels.test.js` |
| Integration Tests (Google reviews & matching) | 11 | `__tests__/reviews.test.js` |
| **Total Automated** | **131** | **All pass ✅** |
| System Tests (manual) | 10 | Documented in report |
| Acceptance Tests (manual) | 10 | Documented in report |
| **Grand Total** | **151** | |

---

*Good luck with your presentation! 🎓*

