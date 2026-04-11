const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const FALLBACK_API_BASE_URL =
  process.env.FALLBACK_API_BASE_URL || "https://skill-spire-server.vercel.app";

async function proxyFallback(path, options = {}) {
  const response = await fetch(`${FALLBACK_API_BASE_URL}${path}`, options);
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

/* CREATE SUBMISSION */
exports.createSubmission = async (req, res) => {
  try {
    const db = getDB();
    if (!db) {
      const authHeader = req.headers.authorization || "";
      const { status, payload } = await proxyFallback("/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(req.body),
      });
      return res.status(status).json(payload);
    }

    const { contestId, content } = req.body;
    const email = req.user.email;

    if (!contestId || !content) {
      return res.status(400).json({ message: "Missing submission data" });
    }

    const submission = {
      contestId: new ObjectId(contestId),
      userEmail: email,
      content,
      submittedAt: new Date(),
      isWinner: false,
    };

    res.json(
      await db.collection("submissions").insertOne(submission)
    );
  } catch (error) {
    res.status(500).json({ message: "Failed to create submission", error: error.message });
  }
};


/* GET SUBMISSIONS (WITH USER INFO) */
exports.getSubmissions = async (req, res) => {
  try {
    const db = getDB();
    if (!db) {
      const authHeader = req.headers.authorization || "";
      const query = req.query?.contestId
        ? `?contestId=${encodeURIComponent(req.query.contestId)}`
        : "";
      const { status, payload } = await proxyFallback(`/submissions${query}`, {
        method: "GET",
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
      });
      return res.status(status).json(payload);
    }

    const { contestId } = req.query;

    if (!ObjectId.isValid(contestId)) return res.json([]);

    const submissions = await db.collection("submissions")
      .aggregate([
        { $match: { contestId: new ObjectId(contestId) } },
        {
          $lookup: {
            from: "users",
            localField: "userEmail",
            foreignField: "email",
            as: "author",
          },
        },
        { $unwind: { path: "$author", preserveNullAndEmptyArrays: true } },
        {
          $addFields: {
            userName: "$author.name",
            userPhoto: "$author.photo",
          },
        },
        { $project: { author: 0 } },
      ])
      .toArray();

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch submissions", error: error.message });
  }
};


/* DECLARE WINNER */
exports.declareWinner = async (req, res) => {
  try {
    const db = getDB();
    if (!db) {
      const authHeader = req.headers.authorization || "";
      const { status, payload } = await proxyFallback(`/submissions/${req.params.id}/winner`, {
        method: "PATCH",
        headers: {
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
      });
      return res.status(status).json(payload);
    }

    const submissionId = req.params.id;

    const submissions = db.collection("submissions");
    const contests = db.collection("contests");
    const users = db.collection("users");

    const submission = await submissions.findOne({
      _id: new ObjectId(submissionId),
    });

    if (!submission)
      return res.status(404).json({ message: "Submission not found" });

    const contestId = new ObjectId(submission.contestId);
    const contest = await contests.findOne({ _id: contestId });

    // only creator allowed
    if (contest.creatorEmail !== req.user.email) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // prevent multiple winners
    const alreadyWinner = await submissions.findOne({
      contestId,
      isWinner: true,
    });

    if (alreadyWinner) {
      return res.status(400).json({ message: "Winner already declared" });
    }

    // mark winner
    await submissions.updateOne(
      { _id: new ObjectId(submissionId) },
      { $set: { isWinner: true } }
    );

    // update user wins
    await users.updateOne(
      { email: submission.userEmail },
      { $addToSet: { wonContests: contestId } }
    );

    const winnerUser = await users.findOne({
      email: submission.userEmail,
    });

    // close contest
    await contests.updateOne(
      { _id: contestId },
      {
        $set: {
          status: "ended",
          winner: {
            name: winnerUser?.name || "Winner",
            email: winnerUser?.email,
            photo: winnerUser?.photo || "",
          },
        },
      }
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: "Failed to declare winner", error: error.message });
  }
};