const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const verifyAdmin = require("../middleware/verifyAdmin");
const {
	getContests,
	createContest,
	createContestLocalFallback,
	deleteContest,
	updateContest,
	getContestById,
	getAdminContests,
	updateAdminContestStatus,
	deleteAdminContest,
} =
require("../controllers/contestController");

router.get("/contests", getContests);
router.get("/contests/:id", getContestById);
router.post("/contests", verifyToken, createContest);
router.post("/contests/local-fallback", verifyToken, createContestLocalFallback);
router.put("/contests/:id", verifyToken, updateContest);
router.delete("/contests/:id", verifyToken, deleteContest);
router.get("/admin/contests", verifyToken, verifyAdmin, getAdminContests);
router.patch("/admin/contests/:id/status", verifyToken, verifyAdmin, updateAdminContestStatus);
router.delete("/admin/contests/:id", verifyToken, verifyAdmin, deleteAdminContest);

module.exports = router;