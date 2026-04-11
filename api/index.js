const app = require("../app");
const connectDB = require("../config/db");

let dbReadyPromise;

module.exports = async (req, res) => {
  try {
    if (!dbReadyPromise) {
      dbReadyPromise = connectDB();
    }
    await dbReadyPromise;
  } catch (error) {
    console.error("MongoDB connection failed in Vercel function", error?.message || error);
    return res.status(500).json({ message: "Database connection failed" });
  }

  return app(req, res);
};
