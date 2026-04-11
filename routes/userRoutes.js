const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const verifyAdmin = require("../middleware/verifyAdmin");
const {
	createUser,
	getMe,
	getUsers,
	updateUserRole,
} = require("../controllers/userController");

router.post("/users", createUser);
router.get("/users/me", verifyToken, getMe);
router.get("/users", verifyToken, verifyAdmin, getUsers);
router.patch("/users/role/:email", verifyToken, verifyAdmin, updateUserRole);

module.exports = router;