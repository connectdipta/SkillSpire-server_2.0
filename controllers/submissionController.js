const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

/* CREATE SUBMISSION */
exports.createSubmission = async (req, res) => {
  const db = getDB();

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
};


/* GET SUBMISSIONS (WITH USER INFO) */
exports.getSubmissions = async (req, res) => {
  const db = getDB();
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
};


/* DECLARE WINNER */
exports.declareWinner = async (req, res) => {
  const db = getDB();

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
};