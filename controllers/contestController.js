const { getDB } = require("../config/db");
const { ObjectId } = require("mongodb");
const {
  contests,
  createLocalContest,
  updateLocalContest,
  deleteLocalContest,
} = require("../config/localState");

exports.getContests = async(req,res)=>{
  try {
    const { sort, limit, search, creatorEmail } = req.query;
    const db = getDB();
    if (!db) {
      let data = [...contests];

      if (creatorEmail) {
        data = data.filter((contest) => contest.creatorEmail === creatorEmail);
      }

      if (search) {
        const query = String(search).toLowerCase();
        data = data.filter((contest) =>
          [contest.name, contest.description, contest.type]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query))
        );
      }

      if (sort === "participants") {
        data.sort((a, b) => (b.participants || 0) - (a.participants || 0));
      }

      if (limit) {
        data = data.slice(0, parseInt(limit, 10));
      }

      return res.json(data);
    }

    const query = {};
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }
    if (creatorEmail) {
      query.creatorEmail = creatorEmail;
    }

    let cursor = db.collection("contests").find(query);

    if (sort === "participants") {
      cursor = cursor.sort({ participants: -1 });
    }

    if (limit) {
      cursor = cursor.limit(parseInt(limit, 10));
    }

    res.json(await cursor.toArray());
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch contests", error: error.message });
  }
};

exports.createContest = async(req,res)=>{
  try {
    const db = getDB();
    if (!db) {
      const contest = createLocalContest({
        ...req.body,
        creatorEmail: req.user?.email,
        participants: 0,
        status: "pending",
      });

      return res.json({ success: true, contest });
    }

    const contest={
      ...req.body,
      creatorEmail:req.user.email,
      participants:0,
      status:"pending",
      createdAt:new Date()
    };

    res.json(await db.collection("contests").insertOne(contest));
  } catch (error) {
    res.status(500).json({ message: "Failed to create contest", error: error.message });
  }
};

exports.getContestById = async (req, res) => {
  try {
    const { id } = req.params;

    const db = getDB();
    if (!db) {
      const contest = contests.find((item) => item._id === id) || null;
      if (contest) {
        return res.json(contest);
      }
      return res.status(404).json({ message: "Contest not found" });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid contest ID" });
    }

    const contest = await db.collection("contests").findOne({
      _id: new ObjectId(id),
    });

    if (!contest) {
      return res.status(404).json({ message: "Contest not found" });
    }

    res.json(contest);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch contest", error: error.message });
  }
};

exports.getAdminContests = async (req, res) => {
  try {
    const db = getDB();

    if (!db) {
      return res.json(contests);
    }

    const dbContests = await db.collection("contests").find().toArray();
    res.json(dbContests);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch contest registry", error: error.message });
  }
};

exports.updateAdminContestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["confirmed", "rejected", "pending", "ended"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const db = getDB();

    if (!db) {
      const updated = updateLocalContest(id, { status });
      if (!updated) {
        return res.status(404).json({ message: "Contest not found" });
      }
      return res.json({ success: true, contest: updated });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid contest ID" });
    }

    const result = await db.collection("contests").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Failed to update contest status", error: error.message });
  }
};

exports.deleteAdminContest = async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDB();

    if (!db) {
      const deleted = deleteLocalContest(id);
      if (!deleted) {
        return res.status(404).json({ message: "Contest not found" });
      }
      return res.json({ success: true });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid contest ID" });
    }

    await db.collection("contests").deleteOne({ _id: new ObjectId(id) });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete contest", error: error.message });
  }
};

exports.createContestLocalFallback = async (req, res) => {
  try {
    const contest = createLocalContest({
      ...req.body,
      creatorEmail: req.user?.email,
      participants: Number(req.body?.participants || 0),
      status: req.body?.status || "pending",
    });

    return res.json({ success: true, contest });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create local contest", error: error.message });
  }
};

exports.deleteContest = async (req, res) => {
  try {
    const { id } = req.params;
    const email = String(req.user?.email || "").toLowerCase();
    const db = getDB();

    if (!db) {
      const contest = contests.find((item) => item._id === id);
      if (!contest) {
        return res.status(404).json({ message: "Contest not found" });
      }

      if (String(contest.creatorEmail || "").toLowerCase() !== email) {
        return res.status(403).json({ message: "You can only delete your own contests" });
      }

      if ((contest.participants || 0) > 0) {
        return res.status(400).json({ message: "Cannot delete contest with active participants" });
      }

      if (contest.status !== "pending") {
        return res.status(400).json({ message: "Only pending contests can be deleted" });
      }

      deleteLocalContest(id);
      return res.json({ success: true });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid contest ID" });
    }

    const collection = db.collection("contests");
    const contest = await collection.findOne({ _id: new ObjectId(id) });

    if (!contest) {
      return res.status(404).json({ message: "Contest not found" });
    }

    if (String(contest.creatorEmail || "").toLowerCase() !== email) {
      return res.status(403).json({ message: "You can only delete your own contests" });
    }

    if ((contest.participants || 0) > 0) {
      return res.status(400).json({ message: "Cannot delete contest with active participants" });
    }

    if (contest.status !== "pending") {
      return res.status(400).json({ message: "Only pending contests can be deleted" });
    }

    await collection.deleteOne({ _id: new ObjectId(id) });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete contest", error: error.message });
  }
};

exports.updateContest = async (req, res) => {
  try {
    const { id } = req.params;
    const email = String(req.user?.email || "").toLowerCase();
    const updates = {
      name: req.body?.name,
      description: req.body?.description,
      taskInstruction: req.body?.taskInstruction,
      type: req.body?.type,
      price: Number(req.body?.price),
      prize: Number(req.body?.prize),
      image: req.body?.image,
      deadline: req.body?.deadline,
      updatedAt: new Date(),
    };

    const db = getDB();
    if (!db) {
      const contest = contests.find((item) => item._id === id);
      if (!contest) {
        return res.status(404).json({ message: "Contest not found" });
      }

      if (String(contest.creatorEmail || "").toLowerCase() !== email) {
        return res.status(403).json({ message: "You can only edit your own contests" });
      }

      if (contest.status !== "pending") {
        return res.status(400).json({ message: "Only pending contests can be edited" });
      }

      const updated = updateLocalContest(id, updates);
      return res.json({ success: true, contest: updated });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid contest ID" });
    }

    const collection = db.collection("contests");
    const contest = await collection.findOne({ _id: new ObjectId(id) });

    if (!contest) {
      return res.status(404).json({ message: "Contest not found" });
    }

    if (String(contest.creatorEmail || "").toLowerCase() !== email) {
      return res.status(403).json({ message: "You can only edit your own contests" });
    }

    if (contest.status !== "pending") {
      return res.status(400).json({ message: "Only pending contests can be edited" });
    }

    await collection.updateOne({ _id: new ObjectId(id) }, { $set: updates });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update contest", error: error.message });
  }
};