import type { Db } from "mongodb";
import clientPromise from "@/lib/db/mongodb";

type IndexDef = { key: Record<string, 1 | -1>; unique?: boolean };

const DB_NAME = "xpensDB";


const REQUIRED_COLLECTIONS: { name: string; indexes: IndexDef[] }[] = [
  {
    name: "transactions",
    indexes: [{ key: { userId: 1, date: -1 } }],
  },
  {
    name: "labels",
    indexes: [{ key: { userId: 1, name: 1 }, unique: true }],
  },
  {
    name: "invites",
    indexes: [{ key: { email: 1 }, unique: true }],
  },
  {
    name: "user_tokens",
    indexes: [{ key: { userId: 1 }, unique: true }],
  },
];

async function seedAdminInvite(db: Db) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn("[xpens]   ADMIN_EMAIL not set — skipping admin invite seed");
    return;
  }

  const invites = db.collection("invites");
  const count = await invites.countDocuments();
  if (count === 0) {
    await invites.insertOne({
      email: adminEmail.toLowerCase().trim(),
      invitedAt: new Date(),
      invitedBy: "system",
    });
    console.log(`[xpens]   Seeded admin invite for ${adminEmail}`);
  }
}

export async function initDb(): Promise<void> {
  if (!process.env.MONGODB_URI) {
    console.warn("[xpens] MONGODB_URI not set — skipping DB init");
    return;
  }

  try {
    const client = await clientPromise;
    const admin = client.db().admin();

    const { databases } = await admin.listDatabases({ nameOnly: true });
    const dbExists = databases.some((d) => d.name === DB_NAME);
    console.log(
      dbExists
        ? `[xpens] Database '${DB_NAME}' found`
        : `[xpens] Database '${DB_NAME}' not found — will be created on first write`
    );

    const db = client.db(DB_NAME);
    const existing = await db.listCollections().toArray();
    const existingNames = new Set(existing.map((c) => c.name));

    for (const { name, indexes } of REQUIRED_COLLECTIONS) {
      if (!existingNames.has(name)) {
        await db.createCollection(name);
        console.log(`[xpens]   Created collection: ${name}`);
      } else {
        console.log(`[xpens]   Collection exists: ${name}`);
      }

      const col = db.collection(name);
      for (const { key, unique } of indexes) {
        await col.createIndex(key, { unique: unique ?? false });
      }
    }

    await seedAdminInvite(db);

    console.log("[xpens] DB init complete");
  } catch (err) {
    console.error("[xpens] DB init failed:", err);
    throw err;
  }
}
