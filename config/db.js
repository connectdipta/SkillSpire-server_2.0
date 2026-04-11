const { MongoClient, ServerApiVersion } = require("mongodb");

const mongoUri = process.env.MONGODB_URI;
const client = mongoUri
  ? new MongoClient(mongoUri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    })
  : null;

let db;

async function connectDB(){
  if (!client) {
    throw new Error("MONGODB_URI is not set");
  }

  if(!db){
    await client.connect();
    db = client.db("skillspireDB");
    console.log("MongoDB Connected");
  }
}

const getDB = ()=>db;

module.exports = connectDB;
module.exports.getDB = getDB;