const router = require("express").Router();
const { jwtLogin } = require("../controllers/authController");

router.post("/jwt", jwtLogin);

module.exports = router;