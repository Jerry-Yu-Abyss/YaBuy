import {Firestore} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/v2/https";

/**
 * Fetch only the caller's own product IDs and matching favorites.
 * Legacy favorites use random document IDs: count unique people, not documents.
 * @param {Firestore} db Firestore admin client
 * @param {string | undefined} uid Authenticated caller, never taken from data
 * @return {Promise<Record<string, number>>} Own product IDs and counts only
 */
export async function sellerFavoriteCounts(
  db: Firestore, uid: string | undefined
): Promise<Record<string, number>> {
  if (!uid) {
    throw new HttpsError("unauthenticated", "請先登入再查看收藏人數。");
  }
  const ownProducts = await db.collection("products")
    .where("sellerId", "==", uid).select().get();
  const ids = ownProducts.docs.map((doc) => doc.id);
  const counts = new Map<string, Set<string>>();
  ids.forEach((id) => counts.set(id, new Set()));

  // Firestore 'in' supports a maximum of 30 values. Project only the two
  // fields needed to deduplicate; never fetch other sellers' favorites.
  for (let i = 0; i < ids.length; i += 30) {
    const batch = ids.slice(i, i + 30);
    const favorites = await db.collection("favorites")
      .where("productId", "in", batch).select("productId", "userId").get();
    for (const favorite of favorites.docs) {
      const {productId, userId} = favorite.data();
      if (typeof productId === "string" && typeof userId === "string" &&
          userId.length > 0 && userId !== uid) {
        counts.get(productId)?.add(userId);
      }
    }
  }
  return Object.fromEntries(
    [...counts].map(([productId, people]) => [productId, people.size])
  );
}
