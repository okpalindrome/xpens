import { MongoClient, ServerApiVersion } from "mongodb";

// Fallback prevents MongoClient constructor from throwing at build time when env isn't set.
// The actual connection only happens at request time when MONGODB_URI is required.
const uri =
  process.env.MONGODB_URI ?? "mongodb://build-placeholder:27017/xpensDB";

let clientPromise: Promise<MongoClient>;

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, { serverApi: ServerApiVersion.v1 });
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  const client = new MongoClient(uri, { serverApi: ServerApiVersion.v1 });
  clientPromise = client.connect();
}

export default clientPromise;

export async function getDb() {
  const client = await clientPromise;
  return client.db("xpensDB");
}
