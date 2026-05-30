import { getDb } from "@/lib/db/mongodb";

export interface InvitedUser {
  email: string;
  invitedAt: Date;
  invitedBy: string;
}

export async function isUserInvited(email: string): Promise<boolean> {
  const db = await getDb();
  const invite = await db
    .collection<InvitedUser>("invites")
    .findOne({ email: email.toLowerCase().trim() });
  return invite !== null;
}

export async function getUserTokens(userId: string) {
  const db = await getDb();
  return db.collection("user_tokens").findOne({ userId });
}

export async function upsertUserTokens(
  userId: string,
  accessToken: string,
  refreshToken: string | null
) {
  const db = await getDb();
  await db.collection("user_tokens").updateOne(
    { userId },
    {
      $set: {
        userId,
        accessToken,
        ...(refreshToken && { refreshToken }),
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
}
