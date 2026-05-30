import { getDb } from "@/lib/db/mongodb";

export interface Label {
  userId: string;
  name: string;
  createdAt: Date;
}

export async function getLabels(userId: string): Promise<string[]> {
  const db = await getDb();
  const docs = await db
    .collection<Label>("labels")
    .find({ userId })
    .sort({ name: 1 })
    .toArray();
  return docs.map((d) => d.name);
}

export async function createLabel(userId: string, name: string): Promise<boolean> {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 50) return false;
  const db = await getDb();
  const existing = await db.collection<Label>("labels").findOne({ userId, name: trimmed });
  if (existing) return false;
  await db.collection<Label>("labels").insertOne({ userId, name: trimmed, createdAt: new Date() });
  return true;
}

export async function renameLabel(
  userId: string,
  oldName: string,
  newName: string
): Promise<boolean> {
  const trimmed = newName.trim();
  if (!trimmed || trimmed.length > 50) return false;
  const db = await getDb();
  await db
    .collection<Label>("labels")
    .updateOne({ userId, name: oldName }, { $set: { name: trimmed } });
  await db
    .collection("transactions")
    .updateMany(
      { userId, labels: oldName },
      { $set: { "labels.$[elem]": trimmed } },
      { arrayFilters: [{ elem: { $eq: oldName } }] }
    );
  return true;
}

export async function deleteLabel(userId: string, name: string): Promise<boolean> {
  const db = await getDb();
  await db.collection<Label>("labels").deleteOne({ userId, name });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.collection("transactions").updateMany({ userId }, { $pull: { labels: name } } as any);
  return true;
}
