const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const FALLBACK_API_BASE_URL =
  process.env.FALLBACK_API_BASE_URL || "https://skill-spire-server.vercel.app";

exports.createPayment = async (req, res) => {
  try {
    const db = getDB();

    const { contestId, amount } = req.body;
    const email = req.user.email;

    if (!contestId || amount === undefined) {
      return res.status(400).json({ message: "Missing payment data" });
    }

    // In local no-DB mode, forward payment to deployed API.
    if (!db) {
      const authHeader = req.headers.authorization || "";
      const response = await fetch(`${FALLBACK_API_BASE_URL}/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify({ contestId, amount, email }),
      });

      const payload = await response.json().catch(() => ({}));
      return res.status(response.status).json(payload);
    }

    const payments = db.collection("payments");
    const contests = db.collection("contests");
    const users = db.collection("users");

    // prevent duplicate payment
    const alreadyPaid = await payments.findOne({
      contestId: new ObjectId(contestId),
      email,
    });

    if (alreadyPaid) {
      return res.status(400).json({ message: "Already registered" });
    }

    // save payment
    await payments.insertOne({
      contestId: new ObjectId(contestId),
      email,
      amount,
      createdAt: new Date(),
    });

    // increase participants
    await contests.updateOne(
      { _id: new ObjectId(contestId) },
      { $inc: { participants: 1 } }
    );

    // add contest to user participated list
    await users.updateOne(
      { email },
      { $addToSet: { participatedContests: new ObjectId(contestId) } }
    );

    res.json({ success: true });
  } catch (err) {
    console.error("Payment Error:", err);
    res.status(500).json({ message: "Payment processing failed" });
  }
};