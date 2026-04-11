require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./app");
const PORT = process.env.PORT || 3000;

/* ===== start server ===== */
async function startServer() {
  try {
    await connectDB();
  } catch (error) {
    console.error("Failed to connect to MongoDB.");
    if (process.env.MONGODB_URI?.startsWith("mongodb+srv://")) {
      console.error("Check DNS/network access or use a valid non-SRV MongoDB URI.");
    }
    console.error(error.message);

    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }

    console.warn("Starting server without DB in development mode.");
  }

  app.listen(PORT, ()=>{
    console.log("Server running on port", PORT);
  });
}

startServer();