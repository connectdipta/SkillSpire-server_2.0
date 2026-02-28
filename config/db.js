const { MongoClient, ServerApiVersion } = require("mongodb");

const client = new MongoClient(process.env.MONGODB_URI,{
  serverApi:{
    version:ServerApiVersion.v1,
    strict:true,
    deprecationErrors:true
  }
});

let db;

async function connectDB(){
  if(!db){
    await client.connect();
    db = client.db("skillspireDB");
    console.log("MongoDB Connected");
  }
}

const getDB = ()=>db;

module.exports = connectDB;
module.exports.getDB = getDB;