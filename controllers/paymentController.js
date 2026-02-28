const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

exports.createPayment = async (req, res) => {
  try {
    const db = getDB();

    const { contestId, amount } = req.body;
    const email = req.user.email;

    if (!contestId || amount === undefined) {
      return res.status(400).json({ message: "Missing payment data" });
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