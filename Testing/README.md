# 🧪 Testing & Quality Assurance Hub
### ICT 2212 – Skill Development Project II

This directory contains all documentation, study materials, and execution guidelines for the **Tourist Guide Application** testing suite.

---

## 📁 Directory Contents

| File | Description |
|---|---|
| **[Testing_Report.md](./Testing_Report.md)** | **Final Report Section 3.2** – Complete IEEE-style testing report covering Unit, Integration, System, and Acceptance Testing (151 total tests). |
| **[Unit_Testing_Study_Guide.html](./Unit_Testing_Study_Guide.html)** | **Viva Preparation Guide (HTML / PDF)** – Styled, printable study guide with definitions, 10 pure functions, Jest matchers, and 12 Viva Q&A pairs. |
| **[Unit_Testing_Study_Guide.md](./Unit_Testing_Study_Guide.md)** | Markdown version of the viva study guide. |

---

## 🤖 Automated Test Suites (Jest & Supertest)

The automated test suites are located in `BackEnd/__tests__/` and can be executed anytime:

```bash
cd BackEnd
npm test
```

### Test Suite Breakdown (131 Automated Tests – 100% Passing):

1. **`BackEnd/__tests__/helpers.test.js` (51 Tests - TC-U01 to TC-U51)**
   - Tests all pure calculation and logic functions extracted into `BackEnd/helpers.js` in total isolation.
   - Haversine distance, weather alert thresholds, region classifiers, preference scoring, and result diversification.

2. **`BackEnd/__tests__/routes.test.js` (25 Tests - TC-I01 to TC-I25)**
   - Tests core Express API endpoints with mock MongoDB collections.
   - Search, hotels, restaurants, user registration, authentication, click & behaviour logging, and support tickets.

3. **`BackEnd/__tests__/route_and_hotels.test.js` (34 Tests - TC-R01 to TC-N07)**
   - **Route Recommendations:** OSRM geometry and Turf.js buffer-based attraction recommendations along a travel path.
   - **Hotels vs Restaurants Separation:** Verifies distinct schemas, endpoints, and scheduler slot logic ("All Day" hotel suppression vs meal-time slots).
   - **Nearby Attractions:** Distance-filtered attractions per hotel.

4. **`BackEnd/__tests__/reviews.test.js` (21 Tests - TC-REV-U01 to TC-REV-I11)**
   - **Exact Matching Requirement:** Verifies that reviews can only be attached if target name strictly and exactly matches an existing attraction, hotel, or restaurant.
   - **Google Reviews Integration:** Google Places API review format validation, deduplication, and rating updates.

---

## 📊 Summary of All 151 Tests

| Testing Category | Count | Status |
|---|---|---|
| Unit Testing (pure functions & matching) | 61 | 100% Pass (Automated) |
| Integration Testing (core APIs) | 25 | 100% Pass (Automated) |
| Integration Testing (routes, hotels, slots, nearby) | 34 | 100% Pass (Automated) |
| Integration Testing (Google reviews & matching) | 11 | 100% Pass (Automated) |
| System Testing (end-to-end user workflows) | 10 | 100% Pass (Manual) |
| Acceptance Testing (user requirements verification) | 10 | 100% Pass (Manual) |
| **Grand Total** | **151** | **100% Pass Rate ✅** |
