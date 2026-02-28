require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const contestRoutes = require("./routes/contestRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const extraRoutes = require("./routes/extraRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

/* ===== middleware ===== */
app.use(cors({
  origin: true,
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

/* ===== DB ===== */
connectDB();

/* ===== health ===== */
app.get("/", (req,res)=>{
  res.send("SkillSpire API Running");
});

/* ===== routes ===== */
app.use(authRoutes);
app.use(userRoutes);
app.use(contestRoutes);
app.use(paymentRoutes);
app.use(submissionRoutes);
app.use(extraRoutes);

/* ===== start server ===== */
app.listen(PORT, ()=>{
  console.log("Server running on port", PORT);
});