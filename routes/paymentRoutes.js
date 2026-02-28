const router = require("express").Router();
const verifyToken = require("../middleware/verifyToken");
const { createPayment } =
require("../controllers/paymentController");

router.post("/payments", verifyToken, createPayment);

module.exports = router;