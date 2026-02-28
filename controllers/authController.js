const jwt = require("jsonwebtoken");
const { getDB } = require("../config/db");

exports.jwtLogin = async (req,res)=>{
  const db = getDB();
  const users = db.collection("users");

  const { email,name,photo } = req.body;
  if(!email) return res.status(400).json({message:"Email required"});

  let user = await users.findOne({email});

  if(!user){
    user={
      email,
      name:name||"",
      photo:photo||"",
      role:"user",
      createdAt:new Date(),
      participatedContests:[],
      wonContests:[]
    };
    await users.insertOne(user);
  }

  const token = jwt.sign(
    {email:user.email,role:user.role},
    process.env.ACCESS_TOKEN_SECRET,
    {expiresIn:"3h"}
  );

  res.cookie("token",token,{
    httpOnly:true,
    secure:true,
    sameSite:"none"
  });

  res.json({success:true,role:user.role});
};