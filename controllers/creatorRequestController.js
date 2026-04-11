const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const {
  creatorRequests,
  approvedCreators,
  createLocalCreatorRequest,
  updateLocalCreatorRequest,
} = require("../config/localState");

exports.submitCreatorRequest = async (req, res) => {
  try {
    const email = req.user?.email;
    const {
      fullName,
      portfolio,
      experience,
      skills,
      motivation,
      availability,
    } = req.body || {};

    if (!email || !fullName || !portfolio || !experience || !skills || !motivation) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const db = getDB();

    if (!db) {
      const existingPending = creatorRequests.find(
        (r) => r.email === email && r.status === "pending"
      );

      if (existingPending) {
        return res.status(400).json({ message: "You already have a pending request" });
      }

      const request = createLocalCreatorRequest({
        email,
        fullName,
        portfolio,
        experience,
        skills,
        motivation,
        availability: availability || "",
        status: "pending",
      });

      return res.json({ success: true, request });
    }

    const collection = db.collection("creatorRequests");

    const existingPending = await collection.findOne({ email, status: "pending" });
    if (existingPending) {
      return res.status(400).json({ message: "You already have a pending request" });
    }

    const request = {
      email,
      fullName,
      portfolio,
      experience,
      skills,
      motivation,
      availability: availability || "",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(request);
    return res.json({ success: true, insertedId: result.insertedId });
  } catch (error) {
    return res.status(500).json({ message: "Failed to submit creator request", error: error.message });
  }
};

exports.getMyCreatorRequest = async (req, res) => {
  try {
    const email = req.user?.email;
    const db = getDB();

    if (!db) {
      const request = creatorRequests.find((r) => r.email === email) || null;
      return res.json(request);
    }

    const request = await db
      .collection("creatorRequests")
      .find({ email })
      .sort({ createdAt: -1 })
      .limit(1)
      .next();

    return res.json(request || null);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch creator request", error: error.message });
  }
};

exports.getAllCreatorRequests = async (req, res) => {
  try {
    const db = getDB();

    if (!db) {
      return res.json(creatorRequests);
    }

    const requests = await db
      .collection("creatorRequests")
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    return res.json(requests);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch creator requests", error: error.message });
  }
};

exports.reviewCreatorRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewNote } = req.body || {};

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid review status" });
    }

    const db = getDB();

    if (!db) {
      const request = updateLocalCreatorRequest(id, {
        status,
        reviewNote: reviewNote || "",
        reviewedBy: req.user?.email || "",
      });

      if (!request) {
        return res.status(404).json({ message: "Request not found" });
      }

      if (status === "approved") {
        approvedCreators.add(String(request.email || "").toLowerCase());
      }

      return res.json({ success: true, request });
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const requests = db.collection("creatorRequests");
    const users = db.collection("users");

    const existing = await requests.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).json({ message: "Request not found" });
    }

    await requests.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          reviewNote: reviewNote || "",
          reviewedBy: req.user?.email || "",
          updatedAt: new Date(),
        },
      }
    );

    if (status === "approved") {
      await users.updateOne(
        { email: existing.email },
        { $set: { role: "creator" } }
      );
    }

    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ message: "Failed to review creator request", error: error.message });
  }
};
