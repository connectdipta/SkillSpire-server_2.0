const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const { getContests, createContest } =
require("../controllers/contestController");

router.get("/contests", getContests);
router.post("/contests", verifyToken, createContest);

module.exports = router;