const jwt = require("jsonwebtoken");
const { getDB } = require("../config/db");
const { approvedCreators } = require("../config/localState");

const FALLBACK_API_BASE_URL =
  process.env.FALLBACK_API_BASE_URL || "https://skill-spire-server.vercel.app";

const DEFAULT_ROLE_OVERRIDES = {
  "dip@gmail.com": "admin",
  "dipto@gmail.com": "creator",
};

function getRoleOverrides() {
  const raw = process.env.ROLE_OVERRIDES_JSON;
  if (!raw) return DEFAULT_ROLE_OVERRIDES;

  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_ROLE_OVERRIDES, ...parsed };
  } catch {
    return DEFAULT_ROLE_OVERRIDES;
  }
}

function getRoleFromOverrides(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return getRoleOverrides()[normalized] || null;
}

async function getFallbackRole({ email, name, photo }) {
  const response = await fetch(`${FALLBACK_API_BASE_URL}/jwt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name, photo }),
  });

  if (!response.ok) {
    throw new Error(`Fallback JWT request failed with ${response.status}`);
  }

  const payload = await response.json().catch(() => ({}));
  return payload?.role || "user";
}

exports.jwtLogin = async (req,res)=>{
  try {
    const { email,name,photo } = req.body;
    if(!email) return res.status(400).json({message:"Email required"});

    let user = {
      email,
      name:name||"",
      photo:photo||"",
      role:"user"
    };

    const db = getDB();
    if (db) {
      const users = db.collection("users");
      const existingUser = await users.findOne({ email });

      if (existingUser) {
        user = existingUser;
      } else {
        user = {
          ...user,
          createdAt:new Date(),
          participatedContests:[],
          wonContests:[]
        };
        await users.insertOne(user);
      }
    } else {
      const overrideRole = getRoleFromOverrides(email);
      if (overrideRole) {
        user.role = overrideRole;
      } else if (approvedCreators.has(String(email || "").toLowerCase())) {
        user.role = "creator";
      } else {
        try {
          user.role = await getFallbackRole({ email, name, photo });
        } catch {
          user.role = "user";
        }
      }
    }

    if (!process.env.ACCESS_TOKEN_SECRET) {
      return res.status(500).json({ message: "ACCESS_TOKEN_SECRET is missing" });
    }

    const token = jwt.sign(
      {email:user.email,role:user.role || "user"},
      process.env.ACCESS_TOKEN_SECRET,
      {expiresIn:"3h"}
    );

    const isProd = process.env.NODE_ENV === "production";
    res.cookie("token",token,{
      httpOnly:true,
      secure:isProd,
      sameSite:isProd ? "none" : "lax"
    });

    res.json({success:true,role:user.role || "user",token});
  } catch (error) {
    res.status(500).json({ message: "JWT failed", error: error.message });
  }
};