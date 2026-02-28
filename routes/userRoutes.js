const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const { createUser, getMe } = require("../controllers/userController");

router.post("/users", createUser);
router.get("/users/me", verifyToken, getMe);

module.exports = router;