const { getDB } = require("../config/db");
const {
  users: localUsers,
  approvedCreators,
  upsertLocalUser,
  updateLocalUserRole,
} = require("../config/localState");

const FALLBACK_API_BASE_URL =
  process.env.FALLBACK_API_BASE_URL || "https://skill-spire-server.vercel.app";

async function proxyToFallback(path, options = {}) {
  const response = await fetch(`${FALLBACK_API_BASE_URL}${path}`, options);
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

exports.createUser = async(req,res)=>{
  try {
    const db = getDB();
    if (!db) {
      upsertLocalUser({
        ...req.body,
        email: String(req.body?.email || "").toLowerCase(),
        role: req.body?.role || "user",
      });
      return res.json({ success: true });
    }

    const users = db.collection("users");

    const exists = await users.findOne({email:req.body.email});
    if(exists) return res.json({success:true});

    await users.insertOne({
      ...req.body,
      role:"user",
      createdAt:new Date(),
      participatedContests:[],
      wonContests:[]
    });

    res.json({success:true});
  } catch (error) {
    res.status(500).json({ message: "Failed to create user", error: error.message });
  }
};

exports.getMe = async(req,res)=>{
  try {
    const db = getDB();

    if (!db) {
      const localProfile = {
        name: "",
        email: req.user?.email || "",
        photo: "",
        role: req.user?.role || "user",
        bio: "",
        participatedContests: [],
        wonContests: [],
      };

      // Try to enrich local profile from deployed API when bearer token exists.
      const authHeader = req.headers.authorization || "";
      if (authHeader) {
        const { status, payload } = await proxyToFallback("/users/me", {
          method: "GET",
          headers: {
            Authorization: authHeader,
          },
        });

        if (status >= 200 && status < 300 && payload) {
          return res.json(payload);
        }
      }

      return res.json(localProfile);
    }

    const user = await db.collection("users").findOne(
      {email:req.user.email},
      {projection:{
        name:1,email:1,photo:1,role:1,bio:1,
        participatedContests:1,wonContests:1
      }}
    );

    res.json(user || {
      name: "",
      email: req.user?.email || "",
      photo: "",
      role: req.user?.role || "user",
      bio: "",
      participatedContests: [],
      wonContests: [],
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch profile", error: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const db = getDB();

    if (!db) {
      const adminEmail = String(req.user?.email || "").toLowerCase();
      upsertLocalUser({ email: adminEmail, name: req.user?.email || "Admin", role: req.user?.role || "admin" });

      for (const email of approvedCreators) {
        upsertLocalUser({ email, role: "creator" });
      }

      return res.json(localUsers);
    }

    const users = await db.collection("users").find().toArray();
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { email } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ message: "Role is required" });
    }

    const db = getDB();

    if (!db) {
      const updated = updateLocalUserRole(email, role) || upsertLocalUser({ email, role });
      return res.json({ success: true, user: updated });
    }

    const result = await db.collection("users").updateOne(
      { email },
      { $set: { role } }
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Failed to update role", error: error.message });
  }
};