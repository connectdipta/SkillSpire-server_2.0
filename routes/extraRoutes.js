const router = require("express").Router();
const {
  getLeaderboard,
  getWinners,
} = require("../controllers/extraController");

router.get("/leaderboard", getLeaderboard);
router.get("/winners", getWinners);

module.exports = router;