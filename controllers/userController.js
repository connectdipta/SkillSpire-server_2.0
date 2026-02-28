const { getDB } = require("../config/db");

exports.createUser = async(req,res)=>{
  const db = getDB();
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
};

exports.getMe = async(req,res)=>{
  const db = getDB();

  const user = await db.collection("users").findOne(
    {email:req.user.email},
    {projection:{
      name:1,email:1,photo:1,role:1,bio:1,
      participatedContests:1,wonContests:1
    }}
  );

  res.json(user);
};