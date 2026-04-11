const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const FALLBACK_API_BASE_URL =
  process.env.FALLBACK_API_BASE_URL || "https://skill-spire-server.vercel.app";

async function fetchFallback(path) {
  const response = await fetch(`${FALLBACK_API_BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`Fallback request failed for ${path} with ${response.status}`);
  }
  return response.json();
}

/* LEADERBOARD */
exports.getLeaderboard = async (req, res) => {
  try {
    const db = getDB();
    if (!db) {
      try {
        return res.json(await fetchFallback("/leaderboard"));
      } catch {
        return res.json([]);
      }
    }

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
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch leaderboard", error: error.message });
  }
};


/* WINNERS */
exports.getWinners = async (req, res) => {
  try {
    const db = getDB();
    if (!db) {
      try {
        return res.json(await fetchFallback("/winners"));
      } catch {
        return res.json([]);
      }
    }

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
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch winners", error: error.message });
  }
};