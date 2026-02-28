const { getDB } = require("../config/db");

module.exports = async (req,res,next)=>{
  const db = getDB();

  const user = await db.collection("users")
    .findOne({email:req.user.email});

  if(user?.role !== "admin"){
    return res.status(403).json({message:"Forbidden"});
  }

  next();
};