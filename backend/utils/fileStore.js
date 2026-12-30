import "dotenv/config";
import { MongoClient } from "mongodb";

let connection;

// CONNECT TO MONGODB
export async function getDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!connection) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
    });

    connection = client.connect().catch(async (error) => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }

  const client = await connection;

  return client.db("cravecart");
}

// HIDE MONGODB INTERNAL ID
export const fields = {
  projection: {
    _id: 0,
  },
};

// HANDLE DATABASE REQUESTS AND ERRORS
export function route(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, await getDB());
    } catch (error) {
      next(error);
    }
  };
}