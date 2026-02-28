const { getDB } = require("../config/db");

exports.getContests = async(req,res)=>{
  const db = getDB();
  res.json(await db.collection("contests").find().toArray());
};

exports.createContest = async(req,res)=>{
  const db = getDB();

  const contest={
    ...req.body,
    creatorEmail:req.user.email,
    participants:0,
    status:"pending",
    createdAt:new Date()
  };

  res.json(await db.collection("contests").insertOne(contest));
};