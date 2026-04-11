require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const contestRoutes = require("./routes/contestRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const extraRoutes = require("./routes/extraRoutes");
const creatorRequestRoutes = require("./routes/creatorRequestRoutes");

const app = express();
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("SkillSpire API Running");
});

app.use(authRoutes);
app.use(userRoutes);
app.use(contestRoutes);
app.use(paymentRoutes);
app.use(submissionRoutes);
app.use(extraRoutes);
app.use(creatorRequestRoutes);

app.get(["/all-contest", "/all-contests"], (req, res) => {
  res.redirect(`${FRONTEND_URL}/all-contests`);
});

module.exports = app;
