const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");

const {
  createSubmission,
  getSubmissions,
  declareWinner,
} = require("../controllers/submissionController");

router.post("/submissions", verifyToken, createSubmission);
router.get("/submissions", verifyToken, getSubmissions);
router.patch("/submissions/:id/winner", verifyToken, declareWinner);

module.exports = router;