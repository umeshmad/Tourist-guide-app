const { ObjectId } = require("mongodb");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "voyage-ceylon-jwt-secret-2026";
const VALID_BOOKING_STATUSES = new Set(["pending", "accepted", "declined", "completed"]);

const SAMPLE_GUIDES = [
  // Individual Tourist Guides
  {
    guideType: "individual",
    name: "Kasun Perera",
    ownerEmail: "kasun.guide@voyageceylon.lk",
    city: "Kandy",
    areas: ["Kandy", "Central Highlands", "Matale", "Peradeniya"],
    languages: ["English", "Sinhala", "German"],
    pricePerDay: 45,
    experienceYears: 8,
    rating: 4.9,
    reviewCount: 142,
    specialties: ["Cultural Heritage", "Tea Plantations", "Temple Tours"],
    bio: "Licensed national tourist guide based in Kandy with 8 years of experience leading cultural, tea estate, and royal botanical tours across the Central Highlands.",
    phone: "+94 77 412 8890",
    avatarUrl: "https://ui-avatars.com/api/?name=Kasun+Perera&background=00288e&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "individual",
    name: "Nimali Fernando",
    ownerEmail: "nimali.guide@voyageceylon.lk",
    city: "Galle",
    areas: ["Galle", "Unawatuna", "Mirissa", "Bentota"],
    languages: ["English", "French", "Sinhala"],
    pricePerDay: 55,
    experienceYears: 6,
    rating: 4.8,
    reviewCount: 98,
    specialties: ["Galle Fort Walks", "Coastal & Beaches", "Whale Watching"],
    bio: "Bilingual southern coast specialist offering curated Galle Fort heritage walks, hidden beach excursions, and responsible whale-watching trips.",
    phone: "+94 77 523 1140",
    avatarUrl: "https://ui-avatars.com/api/?name=Nimali+Fernando&background=00563a&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "individual",
    name: "Suresh Kumar",
    ownerEmail: "suresh.guide@voyageceylon.lk",
    city: "Sigiriya",
    areas: ["Sigiriya", "Dambulla", "Polonnaruwa", "Anuradhapura"],
    languages: ["English", "Tamil", "Hindi"],
    pricePerDay: 40,
    experienceYears: 10,
    rating: 4.9,
    reviewCount: 184,
    specialties: ["Ancient Cities", "Minneriya Safari", "Photography"],
    bio: "Archaeology enthusiast and veteran Cultural Triangle guide specializing in Sigiriya Lion Rock, Polonnaruwa ruins, and elephant gathering safaris.",
    phone: "+94 77 634 7721",
    avatarUrl: "https://ui-avatars.com/api/?name=Suresh+Kumar&background=855300&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "individual",
    name: "Dilshan Jayawardena",
    ownerEmail: "dilshan.guide@voyageceylon.lk",
    city: "Ella",
    areas: ["Ella", "Nuwara Eliya", "Haputale", "Horton Plains"],
    languages: ["English", "Japanese", "Sinhala"],
    pricePerDay: 60,
    experienceYears: 7,
    rating: 4.7,
    reviewCount: 76,
    specialties: ["Hiking & Trekking", "Waterfalls", "Scenic Trains"],
    bio: "Mountain trekking and tea-country guide covering Ella Rock, Nine Arch Bridge, Horton Plains World's End, and scenic railway journeys.",
    phone: "+94 77 745 3309",
    avatarUrl: "https://ui-avatars.com/api/?name=Dilshan+Jayawardena&background=1e40af&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "individual",
    name: "Fathima Rizvi",
    ownerEmail: "fathima.guide@voyageceylon.lk",
    city: "Colombo",
    areas: ["Colombo", "Negombo", "Mount Lavinia"],
    languages: ["English", "Arabic", "Sinhala"],
    pricePerDay: 38,
    experienceYears: 5,
    rating: 4.8,
    reviewCount: 64,
    specialties: ["Street Food Tours", "City Architecture", "Shopping"],
    bio: "Colombo local food & culture storyteller guiding travelers through Pettah markets, colonial landmarks, and authentic Sri Lankan cuisine.",
    phone: "+94 77 856 9920",
    avatarUrl: "https://ui-avatars.com/api/?name=Fathima+Rizvi&background=7c2d12&color=fff&size=256",
    available: true,
    verified: true,
  },

  // Tourist Guide Companies
  {
    guideType: "company",
    name: "Ceylon Heritage Trails (Pvt) Ltd",
    companyName: "Ceylon Heritage Trails (Pvt) Ltd",
    ownerEmail: "info@ceylonheritagetrails.lk",
    city: "Colombo",
    areas: ["Colombo", "Kandy", "Sigiriya", "Galle", "Ella"],
    languages: ["English", "German", "French", "Chinese"],
    pricePerDay: 120,
    experienceYears: 14,
    teamSize: 18,
    rating: 4.9,
    reviewCount: 310,
    specialties: ["Multi-Day Private Tours", "Chauffeur Guides", "Luxury Vans"],
    bio: "SLTDA-registered tour guide company providing certified multilingual chauffeur-guides, air-conditioned vehicles, and custom island-wide itineraries.",
    phone: "+94 11 268 4400",
    avatarUrl: "https://ui-avatars.com/api/?name=Ceylon+Heritage&background=0f172a&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "company",
    name: "Serendib Eco Expeditions",
    companyName: "Serendib Eco Expeditions",
    ownerEmail: "hello@serendibeco.lk",
    city: "Yala",
    areas: ["Yala", "Udawalawe", "Sinharaja", "Ella"],
    languages: ["English", "Spanish", "Sinhala"],
    pricePerDay: 95,
    experienceYears: 11,
    teamSize: 12,
    rating: 4.8,
    reviewCount: 225,
    specialties: ["Wildlife Safaris", "Rainforest Trekking", "Eco Lodges"],
    bio: "Award-winning eco-tourism company with naturalist guides, 4x4 safari jeeps, and conservation-focused wildlife expeditions.",
    phone: "+94 47 223 5510",
    avatarUrl: "https://ui-avatars.com/api/?name=Serendib+Eco&background=065f46&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "company",
    name: "Lanka Royal Voyages",
    companyName: "Lanka Royal Voyages",
    ownerEmail: "bookings@lankaroyalvoyages.lk",
    city: "Kandy",
    areas: ["Kandy", "Nuwara Eliya", "Anuradhapura", "Trincomalee"],
    languages: ["English", "Japanese", "Italian", "Hindi"],
    pricePerDay: 110,
    experienceYears: 16,
    teamSize: 24,
    rating: 4.9,
    reviewCount: 278,
    specialties: ["Group & Family Tours", "Cultural Triangle", "Airport Transfers"],
    bio: "Full-service Sri Lankan tour operator offering dedicated multilingual guides for families, small groups, and bespoke cultural expeditions.",
    phone: "+94 81 222 7890",
    avatarUrl: "https://ui-avatars.com/api/?name=Lanka+Royal&background=1e3a8a&color=fff&size=256",
    available: true,
    verified: true,
  },
  {
    guideType: "company",
    name: "Southern Breeze Tours & Guides",
    companyName: "Southern Breeze Tours & Guides",
    ownerEmail: "contact@southernbreezelk.com",
    city: "Galle",
    areas: ["Galle", "Mirissa", "Tangalle", "Bentota"],
    languages: ["English", "Russian", "French"],
    pricePerDay: 85,
    experienceYears: 9,
    teamSize: 10,
    rating: 4.7,
    reviewCount: 154,
    specialties: ["Coastal Excursions", "Snorkeling & Surfing", "Lagoon Safaris"],
    bio: "Southern coast guiding agency connecting travelers with local coastal experts, boat charters, and cultural day trips.",
    phone: "+94 91 224 9012",
    avatarUrl: "https://ui-avatars.com/api/?name=Southern+Breeze&background=0e7490&color=fff&size=256",
    available: true,
    verified: true,
  },
];

function signAuthToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role || "tourist",
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function parseBearerUser(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(auth.slice(7).trim(), JWT_SECRET);
  } catch {
    return null;
  }
}

function getRequestUser(req) {
  const tokenUser = parseBearerUser(req);
  if (tokenUser) return tokenUser;
  const email = (req.query?.email || req.body?.email || req.body?.touristEmail || "").trim();
  const role = (req.query?.role || req.body?.role || "tourist").trim();
  const name = (req.query?.name || req.body?.name || req.body?.touristName || "").trim();
  if (!email) return null;
  return { email, role, name };
}

async function seedGuidesIfEmpty(db) {
  const col = db.collection("Guides");
  const count = await col.countDocuments({});
  if (count === 0) {
    const docs = SAMPLE_GUIDES.map((g) => ({
      ...g,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    await col.insertMany(docs);
    console.log(`Seeded ${docs.length} sample guides (individual + company).`);
  }
}

function registerGuidesAndChat({ app, io, getDb }) {
  // ── Socket.io real-time chat ────────────────────────────────────────────────
  io.on("connection", (socket) => {
    socket.on("join_user", (email) => {
      if (email) socket.join(`user:${String(email).toLowerCase()}`);
    });

    socket.on("join_conversation", (conversationId) => {
      if (conversationId) socket.join(`conv:${String(conversationId)}`);
    });

    socket.on("leave_conversation", (conversationId) => {
      if (conversationId) socket.leave(`conv:${String(conversationId)}`);
    });

    socket.on("send_message", async (payload, ack) => {
      try {
        const db = getDb();
        if (!db) {
          if (typeof ack === "function") ack({ ok: false, error: "Database unavailable" });
          return;
        }
        const { conversationId, senderEmail, senderName, senderRole, text } = payload || {};
        const cleanText = String(text || "").trim();
        if (!conversationId || !senderEmail || !cleanText) {
          if (typeof ack === "function") ack({ ok: false, error: "Missing message fields" });
          return;
        }

        const msgDoc = {
          conversationId: String(conversationId),
          senderEmail: String(senderEmail).trim(),
          senderName: String(senderName || senderEmail).trim(),
          senderRole: senderRole === "guide" ? "guide" : "tourist",
          text: cleanText,
          createdAt: new Date(),
        };
        const result = await db.collection("Messages").insertOne(msgDoc);
        const savedMsg = { ...msgDoc, _id: result.insertedId };

        if (ObjectId.isValid(conversationId)) {
          const conv = await db.collection("Conversations").findOneAndUpdate(
            { _id: new ObjectId(conversationId) },
            { $set: { lastMessage: cleanText, lastMessageAt: msgDoc.createdAt } },
            { returnDocument: "after" }
          );
          const convDoc = conv?.value || conv;
          if (convDoc && Array.isArray(convDoc.participants)) {
            convDoc.participants.forEach((p) => {
              io.to(`user:${String(p).toLowerCase()}`).emit("conversation_updated", convDoc);
            });
          }
        }

        io.to(`conv:${String(conversationId)}`).emit("new_message", savedMsg);
        if (typeof ack === "function") ack({ ok: true, message: savedMsg });
      } catch (err) {
        console.error("Socket send_message error:", err);
        if (typeof ack === "function") ack({ ok: false, error: "Failed to send message" });
      }
    });
  });

  // ── Guides Endpoints ────────────────────────────────────────────────────────
  app.get("/Guides", async (req, res) => {
    try {
      const db = getDb();
      await seedGuidesIfEmpty(db);

      const { language, area, price, maxPrice, guideType, q, startDate, endDate } = req.query;
      const filter = { available: { $ne: false } };

      if (guideType && guideType !== "all") {
        filter.guideType = guideType === "company" ? "company" : "individual";
      }
      if (language && language !== "All") {
        filter.languages = { $regex: new RegExp(language.trim(), "i") };
      }
      if (area && area !== "All") {
        const areaRegex = new RegExp(area.trim(), "i");
        filter.$or = [{ areas: areaRegex }, { city: areaRegex }];
      }
      const priceLimit = Number.parseFloat(maxPrice || price);
      if (Number.isFinite(priceLimit) && priceLimit > 0) {
        filter.pricePerDay = { $lte: priceLimit };
      }
      if (q && q.trim()) {
        const qRegex = new RegExp(q.trim(), "i");
        const qOr = [
          { name: qRegex },
          { companyName: qRegex },
          { city: qRegex },
          { areas: qRegex },
          { bio: qRegex },
          { specialties: qRegex },
        ];
        if (filter.$or) {
          filter.$and = [{ $or: filter.$or }, { $or: qOr }];
          delete filter.$or;
        } else {
          filter.$or = qOr;
        }
      }

      const guides = await db
        .collection("Guides")
        .find(filter)
        .sort({ rating: -1, reviewCount: -1 })
        .toArray();

      const reqStart = typeof startDate === "string" ? startDate.trim() : "";
      const reqEnd = typeof endDate === "string" ? endDate.trim() : "";
      const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;

      if (isoDateRe.test(reqStart) && isoDateRe.test(reqEnd) && reqStart <= reqEnd) {
        const overlappingBookings = await db
          .collection("Bookings")
          .find({
            status: "accepted",
            startDate: { $lte: reqEnd },
            endDate: { $gte: reqStart },
          })
          .toArray();

        const overlapCountByGuide = {};
        for (const b of overlappingBookings) {
          const gid = String(b.guideId || "");
          if (gid) overlapCountByGuide[gid] = (overlapCountByGuide[gid] || 0) + 1;
        }

        const availableGuides = guides.filter((g) => {
          const gid = String(g._id);
          const count = overlapCountByGuide[gid] || 0;
          const capacity = g.guideType === "company" && Number(g.teamSize) > 1 ? Number(g.teamSize) : 1;
          return count < capacity;
        });

        return res.json(availableGuides);
      }

      res.json(guides);
    } catch (err) {
      console.error("GET /Guides error:", err);
      res.status(500).json({ error: "Failed to load guides" });
    }
  });

  app.get("/Guides/me/profile", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      if (!user || !user.email) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const guide = await db.collection("Guides").findOne({ ownerEmail: user.email });
      if (!guide) {
        return res.status(404).json({ error: "Guide profile not found" });
      }
      res.json(guide);
    } catch (err) {
      console.error("GET /Guides/me/profile error:", err);
      res.status(500).json({ error: "Failed to load guide profile" });
    }
  });

  app.put("/Guides/me/profile", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      if (!user || !user.email) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const {
        name,
        guideType,
        companyName,
        city,
        areas,
        languages,
        pricePerDay,
        experienceYears,
        teamSize,
        specialties,
        bio,
        phone,
        avatarUrl,
        available,
      } = req.body || {};

      const normalizeArr = (val) =>
        Array.isArray(val)
          ? val.map((v) => String(v).trim()).filter(Boolean)
          : typeof val === "string"
          ? val.split(",").map((v) => v.trim()).filter(Boolean)
          : [];

      const updateFields = {
        ownerEmail: user.email,
        guideType: guideType === "company" ? "company" : "individual",
        name: (name || companyName || user.name || "Licensed Guide").trim(),
        city: (city || "Colombo").trim(),
        areas: normalizeArr(areas),
        languages: normalizeArr(languages),
        pricePerDay: Number.isFinite(Number(pricePerDay)) ? Number(pricePerDay) : 50,
        experienceYears: Number.isFinite(Number(experienceYears)) ? Number(experienceYears) : 1,
        specialties: normalizeArr(specialties),
        bio: (bio || "").trim(),
        phone: (phone || "").trim(),
        available: available !== false,
        updatedAt: new Date(),
      };

      if (updateFields.guideType === "company") {
        updateFields.companyName = (companyName || updateFields.name).trim();
        if (Number.isFinite(Number(teamSize))) updateFields.teamSize = Number(teamSize);
      }
      if (avatarUrl) updateFields.avatarUrl = String(avatarUrl).trim();

      const result = await db.collection("Guides").findOneAndUpdate(
        { ownerEmail: user.email },
        {
          $set: updateFields,
          $setOnInsert: {
            rating: 4.8,
            reviewCount: 0,
            verified: true,
            avatarUrl:
              updateFields.avatarUrl ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(updateFields.name)}&background=00288e&color=fff&size=256`,
            createdAt: new Date(),
          },
        },
        { upsert: true, returnDocument: "after" }
      );

      res.json(result?.value || result);
    } catch (err) {
      console.error("PUT /Guides/me/profile error:", err);
      res.status(500).json({ error: "Failed to save guide profile" });
    }
  });

  app.get("/Guides/:id", async (req, res) => {
    try {
      const db = getDb();
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid guide ID" });
      }
      const guide = await db.collection("Guides").findOne({ _id: new ObjectId(id) });
      if (!guide) {
        return res.status(404).json({ error: "Guide not found" });
      }
      res.json(guide);
    } catch (err) {
      console.error("GET /Guides/:id error:", err);
      res.status(500).json({ error: "Failed to load guide details" });
    }
  });

  // ── Bookings Endpoints ──────────────────────────────────────────────────────
  app.post("/Bookings", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      const {
        guideId,
        startDate,
        endDate,
        guests,
        message,
        touristEmail: bodyEmail,
        touristName: bodyName,
      } = req.body || {};

      const touristEmail = (user?.email || bodyEmail || "").trim();
      const touristName = (user?.name || bodyName || touristEmail).trim();

      if (!guideId || !ObjectId.isValid(guideId)) {
        return res.status(400).json({ error: "Valid guideId is required" });
      }
      if (!touristEmail || !startDate || !endDate) {
        return res.status(400).json({ error: "touristEmail, startDate, and endDate are required" });
      }

      const guide = await db.collection("Guides").findOne({ _id: new ObjectId(guideId) });
      if (!guide) {
        return res.status(404).json({ error: "Guide not found" });
      }

      const cleanStart = String(startDate).trim();
      const cleanEnd = String(endDate).trim();
      const overlappingCount = await db.collection("Bookings").countDocuments({
        guideId: String(guide._id),
        status: "accepted",
        startDate: { $lte: cleanEnd },
        endDate: { $gte: cleanStart },
      });
      const capacity = guide.guideType === "company" && Number(guide.teamSize) > 1 ? Number(guide.teamSize) : 1;
      if (overlappingCount >= capacity) {
        return res.status(409).json({ error: "This guide is already booked for the selected dates." });
      }

      const start = new Date(startDate);
      const end = new Date(endDate);
      const days =
        !isNaN(start.getTime()) && !isNaN(end.getTime())
          ? Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1)
          : 1;

      const bookingDoc = {
        guideId: String(guide._id),
        guideName: guide.name,
        guideType: guide.guideType || "individual",
        guideOwnerEmail: guide.ownerEmail || "",
        guideCity: guide.city || "",
        guideAvatarUrl: guide.avatarUrl || "",
        pricePerDay: guide.pricePerDay || 0,
        days,
        totalPrice: (guide.pricePerDay || 0) * days,
        touristEmail,
        touristName,
        startDate: String(startDate).trim(),
        endDate: String(endDate).trim(),
        guests: Number(guests) > 0 ? Number(guests) : 2,
        message: String(message || "").trim(),
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const insertRes = await db.collection("Bookings").insertOne(bookingDoc);
      const saved = { ...bookingDoc, _id: insertRes.insertedId };

      if (guide.ownerEmail) {
        io.to(`user:${guide.ownerEmail.toLowerCase()}`).emit("booking_updated", saved);
      }
      io.to(`user:${touristEmail.toLowerCase()}`).emit("booking_updated", saved);

      res.status(201).json(saved);
    } catch (err) {
      console.error("POST /Bookings error:", err);
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  app.get("/Bookings/mine", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      if (!user || !user.email) {
        return res.status(401).json({ error: "Authentication required" });
      }

      let filter;
      if (user.role === "guide") {
        const guide = await db.collection("Guides").findOne({ ownerEmail: user.email });
        filter = guide
          ? { $or: [{ guideOwnerEmail: user.email }, { guideId: String(guide._id) }] }
          : { guideOwnerEmail: user.email };
      } else {
        filter = { touristEmail: user.email };
      }

      const bookings = await db
        .collection("Bookings")
        .find(filter)
        .sort({ createdAt: -1 })
        .toArray();

      res.json(bookings);
    } catch (err) {
      console.error("GET /Bookings/mine error:", err);
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.patch("/Bookings/:id", async (req, res) => {
    try {
      const db = getDb();
      const { id } = req.params;
      const { status } = req.body || {};

      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid booking ID" });
      }
      if (!VALID_BOOKING_STATUSES.has(status)) {
        return res.status(400).json({ error: "Invalid booking status" });
      }

      const result = await db.collection("Bookings").findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } },
        { returnDocument: "after" }
      );

      const updated = result?.value || result;
      if (!updated) {
        return res.status(404).json({ error: "Booking not found" });
      }

      if (updated.guideOwnerEmail) {
        io.to(`user:${updated.guideOwnerEmail.toLowerCase()}`).emit("booking_updated", updated);
      }
      if (updated.touristEmail) {
        io.to(`user:${updated.touristEmail.toLowerCase()}`).emit("booking_updated", updated);
      }

      res.json(updated);
    } catch (err) {
      console.error("PATCH /Bookings/:id error:", err);
      res.status(500).json({ error: "Failed to update booking" });
    }
  });

  // ── Conversations & Messages Endpoints ──────────────────────────────────────
  app.post("/Conversations", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      const { guideId, touristEmail: bodyEmail, touristName: bodyName } = req.body || {};
      const touristEmail = (user?.email || bodyEmail || "").trim();
      const touristName = (user?.name || bodyName || touristEmail).trim();

      if (!touristEmail || !guideId || !ObjectId.isValid(guideId)) {
        return res.status(400).json({ error: "touristEmail and valid guideId are required" });
      }

      const guide = await db.collection("Guides").findOne({ _id: new ObjectId(guideId) });
      if (!guide) {
        return res.status(404).json({ error: "Guide not found" });
      }

      const existing = await db.collection("Conversations").findOne({
        touristEmail,
        guideId: String(guide._id),
      });
      if (existing) {
        return res.json(existing);
      }

      const participants = [touristEmail];
      if (guide.ownerEmail) participants.push(guide.ownerEmail);

      const convDoc = {
        participants,
        touristEmail,
        touristName,
        guideId: String(guide._id),
        guideName: guide.name,
        guideType: guide.guideType || "individual",
        guideOwnerEmail: guide.ownerEmail || "",
        guideAvatarUrl: guide.avatarUrl || "",
        lastMessage: "",
        lastMessageAt: new Date(),
        createdAt: new Date(),
      };

      const insertRes = await db.collection("Conversations").insertOne(convDoc);
      res.status(201).json({ ...convDoc, _id: insertRes.insertedId });
    } catch (err) {
      console.error("POST /Conversations error:", err);
      res.status(500).json({ error: "Failed to start conversation" });
    }
  });

  app.get("/Conversations", async (req, res) => {
    try {
      const db = getDb();
      const user = getRequestUser(req);
      if (!user || !user.email) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const filter =
        user.role === "guide"
          ? { $or: [{ guideOwnerEmail: user.email }, { participants: user.email }] }
          : { $or: [{ touristEmail: user.email }, { participants: user.email }] };

      const conversations = await db
        .collection("Conversations")
        .find(filter)
        .sort({ lastMessageAt: -1 })
        .toArray();

      res.json(conversations);
    } catch (err) {
      console.error("GET /Conversations error:", err);
      res.status(500).json({ error: "Failed to load conversations" });
    }
  });

  app.get("/Conversations/:id/messages", async (req, res) => {
    try {
      const db = getDb();
      const { id } = req.params;
      const messages = await db
        .collection("Messages")
        .find({ conversationId: String(id) })
        .sort({ createdAt: 1 })
        .toArray();

      res.json(messages);
    } catch (err) {
      console.error("GET /Conversations/:id/messages error:", err);
      res.status(500).json({ error: "Failed to load messages" });
    }
  });

  app.post("/Conversations/:id/messages", async (req, res) => {
    try {
      const db = getDb();
      const { id } = req.params;
      const user = getRequestUser(req);
      const { senderEmail, senderName, senderRole, text } = req.body || {};
      const email = (user?.email || senderEmail || "").trim();
      const name = (user?.name || senderName || email).trim();
      const role = (user?.role || senderRole) === "guide" ? "guide" : "tourist";
      const cleanText = String(text || "").trim();

      if (!email || !cleanText) {
        return res.status(400).json({ error: "senderEmail and text are required" });
      }

      const msgDoc = {
        conversationId: String(id),
        senderEmail: email,
        senderName: name,
        senderRole: role,
        text: cleanText,
        createdAt: new Date(),
      };

      const insertRes = await db.collection("Messages").insertOne(msgDoc);
      const savedMsg = { ...msgDoc, _id: insertRes.insertedId };

      if (ObjectId.isValid(id)) {
        const conv = await db.collection("Conversations").findOneAndUpdate(
          { _id: new ObjectId(id) },
          { $set: { lastMessage: cleanText, lastMessageAt: msgDoc.createdAt } },
          { returnDocument: "after" }
        );
        const convDoc = conv?.value || conv;
        if (convDoc && Array.isArray(convDoc.participants)) {
          convDoc.participants.forEach((p) => {
            io.to(`user:${String(p).toLowerCase()}`).emit("conversation_updated", convDoc);
          });
        }
      }

      io.to(`conv:${String(id)}`).emit("new_message", savedMsg);
      res.status(201).json(savedMsg);
    } catch (err) {
      console.error("POST /Conversations/:id/messages error:", err);
      res.status(500).json({ error: "Failed to send message" });
    }
  });
}

module.exports = {
  signAuthToken,
  seedGuidesIfEmpty,
  registerGuidesAndChat,
};
