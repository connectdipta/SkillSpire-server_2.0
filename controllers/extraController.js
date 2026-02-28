const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

/* LEADERBOARD */
exports.getLeaderboard = async (req, res) => {
  const db = getDB();

  const users = await db.collection("users")
    .find({
      $expr: { $gt: [{ $size: "$wonContests" }, 0] },
    })
    .toArray();

  res.json(
    users
      .map((u) => ({
        name: u.name || "Anonymous",
        photo: u.photo || "",
        email: u.email,
        wins: u.wonContests.length,
      }))
      .sort((a, b) => b.wins - a.wins)
  );
};


/* WINNERS */
exports.getWinners = async (req, res) => {
  const db = getDB();

  const submissions = db.collection("submissions");
  const users = db.collection("users");
  const contests = db.collection("contests");

  const winners = await submissions
    .find({ isWinner: true })
    .sort({ submittedAt: -1 })
    .limit(6)
    .toArray();

  const result = [];

  for (const win of winners) {
    const user = await users.findOne({ email: win.userEmail });
    const contest = await contests.findOne({
      _id: new ObjectId(win.contestId),
    });

    if (user && contest) {
      result.push({
        name: user.name || "Winner",
        photo: user.photo || "",
        contest: contest.name,
        prize: contest.prize,
      });
    }
  }

  res.json(result);
};