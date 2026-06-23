const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// --- DATABASE CONFIGURATION ---
const MONGO_URI = "mongodb://idruler76_db_user:Revanth123@ac-kt0jqd3-shard-00-00.tdnpa3c.mongodb.net:27017,ac-kt0jqd3-shard-00-01.tdnpa3c.mongodb.net:27017,ac-kt0jqd3-shard-00-02.tdnpa3c.mongodb.net:27017/castbridge?ssl=true&replicaSet=atlas-x1z507-shard-0&authSource=admin&retryWrites=true&w=majority";
const BUCKET_URL = "https://kvdb.io/castconnect_revanth_db_2026";

// --- DEFAULT SEED DATA ---
const DEFAULT_USERS = [
  {
    _id: "usr_actor1",
    role: "actor",
    fullName: "Kiran Kumar",
    email: "kiran@example.com",
    password: "password123",
    age: 26,
    height: 180,
    skinTone: "Wheatish",
    languages: ["Telugu", "English", "Hindi"],
    experience: 3
  },
  {
    _id: "usr_actor2",
    role: "actor",
    fullName: "Samantha Rao",
    email: "samantha@example.com",
    password: "password123",
    age: 22,
    height: 168,
    skinTone: "Fair",
    languages: ["Telugu", "Tamil", "English"],
    experience: 1
  },
  {
    _id: "usr_actor3",
    role: "actor",
    fullName: "Vikram Dev",
    email: "vikram@example.com",
    password: "password123",
    age: 35,
    height: 172,
    skinTone: "Dark",
    languages: ["Telugu", "Kannada", "Hindi"],
    experience: 8
  },
  {
    _id: "usr_team1",
    role: "movieTeam",
    fullName: "Vyjanthi Movies",
    email: "producer@example.com",
    password: "password123"
  }
];

const DEFAULT_AUDITIONS = [
  {
    _id: "aud_1",
    createdBy: "usr_team1",
    productionName: "Vyjanthi Movies",
    title: "Lead Protagonist (Action Drama)",
    description: "Looking for an intense actor for a high-octane action thriller. Character has multiple layers, requires high physical fitness, and fluent dialogue delivery. Scene involves a high stakes emotional confrontation.",
    ageMin: 24,
    ageMax: 30,
    heightMin: 175,
    heightMax: 190,
    skinTone: "Wheatish",
    languages: ["Telugu", "English"],
    experience: 2,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    _id: "aud_2",
    createdBy: "usr_team1",
    productionName: "Vyjanthi Movies",
    title: "Second Lead / Antagonist's Brother",
    description: "Seeking a young male character who can handle comedy and light emotional sequences. Must have expressive eyes and be able to improvise dialogue on set.",
    ageMin: 20,
    ageMax: 26,
    heightMin: 165,
    heightMax: 180,
    skinTone: "Any",
    languages: ["Telugu"],
    experience: 0,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    _id: "aud_3",
    createdBy: "usr_team1",
    productionName: "Vyjanthi Movies",
    title: "Experienced Character Artist",
    description: "Casting a supporting character of a wise father/mentor. Requires deep vocal gravitas, seasoned expressions, and fluent local dialect accent.",
    ageMin: 32,
    ageMax: 50,
    heightMin: 160,
    heightMax: 190,
    skinTone: "Any",
    languages: ["Telugu", "Hindi"],
    experience: 5,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const DEFAULT_APPLICATIONS = [
  {
    _id: "app_1",
    auditionId: "aud_1",
    actorId: "usr_actor1",
    appliedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    _id: "app_2",
    auditionId: "aud_2",
    actorId: "usr_actor2",
    appliedAt: new Date().toISOString()
  }
];

// --- DUAL STORAGE ENGINE SELECTION ---
let useCloudKV = true; // Use Cloud KV by default to guarantee 100% instant responses without hanging
let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  try {
    mongoose.set("bufferCommands", false);
    // Attempt connecting to MongoDB in the background. Server Selection Timeout is 3s.
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 3000
    });
    isConnected = true;
    useCloudKV = false; // Successfully connected! Disable Cloud KV and switch to MongoDB
    console.log("Connected to MongoDB Atlas. Switched to MongoDB storage mode.");
  } catch (err) {
    console.warn("MongoDB connection failed or timed out. Staying on Cloud KV mode:", err.message);
    useCloudKV = true; // Fallback
  }
}

// Start connection in the background
connectDB();

// --- CLOUD KEY-VALUE STORE HELPER METHODS ---
async function getCloudKV(key, defaultValue) {
  try {
    const res = await fetch(`${BUCKET_URL}/${key}`);
    if (res.status === 404) {
      await putCloudKV(key, defaultValue);
      return defaultValue;
    }
    return await res.json();
  } catch (e) {
    console.error(`Cloud KV read error for ${key}:`, e);
    return defaultValue;
  }
}

async function putCloudKV(key, value) {
  try {
    await fetch(`${BUCKET_URL}/${key}`, {
      method: "PUT",
      body: JSON.stringify(value),
      headers: { "Content-Type": "application/json" }
    });
  } catch (e) {
    console.error(`Cloud KV write error for ${key}:`, e);
  }
}

// --- MONGOOSE MODELS ---
const UserSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ["actor", "movieTeam"] },
  age: { type: Number },
  height: { type: Number },
  skinTone: { type: String },
  languages: [{ type: String }],
  experience: { type: Number, default: 0 }
});

const AuditionSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  productionName: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  ageMin: { type: Number, required: true },
  ageMax: { type: Number, required: true },
  heightMin: { type: Number, required: true },
  heightMax: { type: Number, required: true },
  skinTone: { type: String, required: true },
  languages: [{ type: String }],
  experience: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const ApplicationSchema = new mongoose.Schema({
  auditionId: { type: mongoose.Schema.Types.ObjectId, ref: "Audition", required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  appliedAt: { type: Date, default: Date.now }
});

const User = mongoose.models.User || mongoose.model("User", UserSchema);
const Audition = mongoose.models.Audition || mongoose.model("Audition", AuditionSchema);
const Application = mongoose.models.Application || mongoose.model("Application", ApplicationSchema);

// Connection Middleware (Non-blocking)
app.use((req, res, next) => {
  next();
});

// --- API ROUTES ---

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: useCloudKV ? "CloudKV" : "MongoDB" });
});

// Auth: Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { fullName, email, password, role, age, height, skinTone, languages, experience } = req.body;
    
    if (useCloudKV) {
      const users = await getCloudKV("cc_users", DEFAULT_USERS);
      const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        return res.status(400).json({ error: "Email is already registered" });
      }

      const newUser = {
        _id: "usr_" + Date.now(),
        fullName,
        email: email.toLowerCase(),
        password,
        role,
        age: role === "actor" ? Number(age) : undefined,
        height: role === "actor" ? Number(height) : undefined,
        skinTone: role === "actor" ? skinTone : undefined,
        languages: role === "actor" ? languages : undefined,
        experience: role === "actor" ? Number(experience) : undefined
      };

      users.push(newUser);
      await putCloudKV("cc_users", users);
      return res.status(201).json(newUser);
    } else {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(400).json({ error: "Email is already registered" });
      }

      const newUser = new User({
        fullName,
        email: email.toLowerCase(),
        password,
        role,
        age: role === "actor" ? Number(age) : undefined,
        height: role === "actor" ? Number(height) : undefined,
        skinTone: role === "actor" ? skinTone : undefined,
        languages: role === "actor" ? languages : undefined,
        experience: role === "actor" ? Number(experience) : undefined
      });

      await newUser.save();
      return res.status(201).json(newUser);
    }
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: err.message || "Failed to register account" });
  }
});

// Auth: Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (useCloudKV) {
      const users = await getCloudKV("cc_users", DEFAULT_USERS);
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        return res.status(404).json({ error: "Email address not found" });
      }
      if (user.password !== password) {
        return res.status(401).json({ error: "Incorrect password" });
      }
      return res.json(user);
    } else {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(404).json({ error: "Email address not found" });
      }
      if (user.password !== password) {
        return res.status(401).json({ error: "Incorrect password" });
      }
      return res.json(user);
    }
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Authentication failed" });
  }
});

// Auditions: Get All
app.get("/api/auditions", async (req, res) => {
  try {
    if (useCloudKV) {
      const auditions = await getCloudKV("cc_auditions", DEFAULT_AUDITIONS);
      // Sort by newest first
      auditions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json(auditions);
    } else {
      const auditions = await Audition.find().sort({ createdAt: -1 });
      return res.json(auditions);
    }
  } catch (err) {
    console.error("Get auditions error:", err);
    res.status(500).json({ error: "Failed to load auditions" });
  }
});

// Auditions: Post New
app.post("/api/auditions", async (req, res) => {
  try {
    const { createdBy, productionName, title, description, ageMin, ageMax, heightMin, heightMax, skinTone, languages, experience } = req.body;

    if (useCloudKV) {
      const auditions = await getCloudKV("cc_auditions", DEFAULT_AUDITIONS);
      const newAudition = {
        _id: "aud_" + Date.now(),
        createdBy,
        productionName,
        title,
        description,
        ageMin: Number(ageMin),
        ageMax: Number(ageMax),
        heightMin: Number(heightMin),
        heightMax: Number(heightMax),
        skinTone,
        languages,
        experience: Number(experience),
        createdAt: new Date().toISOString()
      };

      auditions.push(newAudition);
      await putCloudKV("cc_auditions", auditions);
      return res.status(201).json(newAudition);
    } else {
      const newAudition = new Audition({
        createdBy,
        productionName,
        title,
        description,
        ageMin: Number(ageMin),
        ageMax: Number(ageMax),
        heightMin: Number(heightMin),
        heightMax: Number(heightMax),
        skinTone,
        languages,
        experience: Number(experience)
      });

      await newAudition.save();
      return res.status(201).json(newAudition);
    }
  } catch (err) {
    console.error("Post audition error:", err);
    res.status(500).json({ error: "Failed to publish audition" });
  }
});

// Applications: Apply
app.post("/api/applications", async (req, res) => {
  try {
    const { auditionId, actorId } = req.body;

    if (useCloudKV) {
      const apps = await getCloudKV("cc_applications", DEFAULT_APPLICATIONS);
      const exists = apps.some(a => a.auditionId === auditionId && a.actorId === actorId);
      if (exists) {
        return res.status(400).json({ error: "You have already applied for this audition" });
      }

      const newApp = {
        _id: "app_" + Date.now(),
        auditionId,
        actorId,
        appliedAt: new Date().toISOString()
      };

      apps.push(newApp);
      await putCloudKV("cc_applications", apps);
      return res.status(201).json(newApp);
    } else {
      const existing = await Application.findOne({ auditionId, actorId });
      if (existing) {
        return res.status(400).json({ error: "You have already applied for this audition" });
      }

      const newApp = new Application({
        auditionId,
        actorId
      });

      await newApp.save();
      return res.status(201).json(newApp);
    }
  } catch (err) {
    console.error("Apply error:", err);
    res.status(500).json({ error: "Failed to apply" });
  }
});

// Applications: Get by Actor
app.get("/api/applications/actor/:actorId", async (req, res) => {
  try {
    const actorId = req.params.actorId;
    if (useCloudKV) {
      const apps = await getCloudKV("cc_applications", DEFAULT_APPLICATIONS);
      const relativeApps = apps.filter(a => a.actorId === actorId);
      return res.json(relativeApps);
    } else {
      const apps = await Application.find({ actorId });
      return res.json(apps);
    }
  } catch (err) {
    console.error("Get actor apps error:", err);
    res.status(500).json({ error: "Failed to load submissions" });
  }
});

// Applications: Get by Audition (includes actor details for sorting)
app.get("/api/applications/audition/:auditionId", async (req, res) => {
  try {
    const auditionId = req.params.auditionId;
    if (useCloudKV) {
      const apps = await getCloudKV("cc_applications", DEFAULT_APPLICATIONS);
      const users = await getCloudKV("cc_users", DEFAULT_USERS);

      const relativeApps = apps.filter(a => a.auditionId === auditionId);
      // Map and populate actor details
      const populated = relativeApps.map(app => {
        const actor = users.find(u => u._id === app.actorId);
        return {
          ...app,
          actorId: actor || null
        };
      });

      return res.json(populated);
    } else {
      const apps = await Application.find({ auditionId })
        .populate("actorId")
        .exec();
      return res.json(apps);
    }
  } catch (err) {
    console.error("Get audition apps error:", err);
    res.status(500).json({ error: "Failed to load applicants" });
  }
});

module.exports = app;
