const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const verifyAdmin = require("../middleware/verifyAdmin");
const {
  submitCreatorRequest,
  getMyCreatorRequest,
  getAllCreatorRequests,
  reviewCreatorRequest,
} = require("../controllers/creatorRequestController");

router.post("/creator-requests", verifyToken, submitCreatorRequest);
router.get("/creator-requests/me", verifyToken, getMyCreatorRequest);
router.get("/admin/creator-requests", verifyToken, verifyAdmin, getAllCreatorRequests);
router.patch("/admin/creator-requests/:id", verifyToken, verifyAdmin, reviewCreatorRequest);

module.exports = router;
