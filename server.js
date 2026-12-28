require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

// Railway (and most PaaS providers) inject PORT. Fall back to 5000 locally.
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

async function start() {
  if (MONGO_URI) {
    try {
      await mongoose.connect(MONGO_URI);
      console.log("Connected to MongoDB");
    } catch (err) {
      // Keep the server up so /api/health still answers, but make noise in the logs.
      console.error("MongoDB connection failed:", err.message);
    }
  } else {
    console.log("MONGO_URI not set - running without a database (in-memory todos)");
  }

  // 0.0.0.0 so the app is reachable from outside the container / on Railway.
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start();
