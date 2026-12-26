// Synthetic fixtures only. No production network or account access.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('Firestore emulator required');
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');
const { sellerFavoriteCounts } = require('../functions/lib/sellerFavoriteCounts.js');
const app = admin.initializeApp({projectId:'demo-yabuy-favorites'});
const db = admin.firestore(app);
const entries = [
  ['products/a1',{sellerId:'seller-a'}], ['products/a2',{sellerId:'seller-a'}],
  ['products/b1',{sellerId:'seller-b'}],
  ['favorites/f1',{productId:'a1',userId:'buyer-1'}],
  ['favorites/f2',{productId:'a1',userId:'buyer-1'}],
  ['favorites/f3',{productId:'a1',userId:'buyer-2'}],
  ['favorites/f4',{productId:'a1',userId:'seller-a'}],
  ['favorites/f5',{productId:'b1',userId:'buyer-3'}],
];
const batch=db.batch();
for(const [path,data] of entries) batch.set(db.doc(path),data);
await batch.commit();
assert.deepEqual(await sellerFavoriteCounts(db,'seller-a'),{a1:2,a2:0});
assert.deepEqual(await sellerFavoriteCounts(db,'seller-b'),{b1:1});
await db.doc('favorites/f3').delete();
assert.deepEqual(await sellerFavoriteCounts(db,'seller-a'),{a1:1,a2:0});
await assert.rejects(sellerFavoriteCounts(db,undefined), e=>e.code==='unauthenticated');
await app.delete();
console.log('Firestore emulator: actual owner-filtered queries and removal/dedup counts passed.');
