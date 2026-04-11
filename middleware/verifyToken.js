const jwt = require("jsonwebtoken");
const { approvedCreators } = require("../config/localState");

module.exports = (req,res,next)=>{
  const authHeader = req.headers.authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : null;
  const token = req.cookies?.token || bearerToken;

  if(!token)
    return res.status(401).json({message:"Unauthorized"});

  jwt.verify(token,process.env.ACCESS_TOKEN_SECRET,(err,decoded)=>{
    if(err)
      return res.status(401).json({message:"Invalid token"});

    const email = String(decoded?.email || "").toLowerCase();
    req.user = {
      ...decoded,
      role: approvedCreators.has(email) ? "creator" : decoded?.role,
    };
    next();
  });
};