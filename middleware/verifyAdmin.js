const { getDB } = require("../config/db");

const DEFAULT_ADMIN_EMAILS = ["dip@gmail.com"];

function getAdminEmails() {
  const raw = process.env.LOCAL_ADMIN_EMAILS;
  if (!raw) return DEFAULT_ADMIN_EMAILS;

  const extra = raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ADMIN_EMAILS, ...extra]));
}

module.exports = async (req,res,next)=>{
  const db = getDB();

  if (!db) {
    const email = String(req.user?.email || "").toLowerCase();
    if (req.user?.role === "admin" || getAdminEmails().includes(email)) {
      return next();
    }
    return res.status(403).json({message:"Forbidden"});
  }

  const user = await db.collection("users")
    .findOne({email:req.user.email});

  if(user?.role !== "admin"){
    return res.status(403).json({message:"Forbidden"});
  }

  next();
};