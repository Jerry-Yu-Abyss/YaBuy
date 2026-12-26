import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { ref, effectScope } from 'vue';
import { useSellerFavoriteCounts } from '../src/components/useSellerFavoriteCounts.js';
const require = createRequire(import.meta.url);
const { sellerFavoriteCounts } = require('../functions/lib/sellerFavoriteCounts.js');

const mock = (products, favorites) => {
  const queries = [];
  return {
    queries,
    collection(name) {
      const rows = name === 'products' ? products : favorites;
      return {
        where(key, op, v) {
          queries.push({ name, key, op, v });
          const matching = rows.filter(row => op === '==' ? row[key] === v : v.includes(row[key]));
          return {
            select(...keys) {
              return {
                async get() {
                  return { docs: matching.map(row => ({
                    id: row.id,
                    data: () => Object.fromEntries(keys.map(key => [key, row[key]])),
                  })) };
                }
              };
            }
          };
        }
      };
    }
  };
};
const products = [
  ...Array.from({ length: 32 }, (_, i) => ({ id: 'a'+i, sellerId: 'a' })),
  { id: 'b1', sellerId: 'b' },
];
const favorites = [
  { productId: 'a0', userId: 'x' },
  { productId: 'a0', userId: 'x' },
  { productId: 'a0', userId: 'y' },
  { productId: 'a0', userId: 'a' }, // own favorite must not increase count
  { productId: 'a0', userId: '' },
  { productId: 'a31', userId: 'x' },
  { productId: 'b1', userId: 'z' },
  { productId: 'deleted', userId: 'z' },
];
const db = mock(products, favorites);
await assert.rejects(sellerFavoriteCounts(db, undefined), error => error.code === 'unauthenticated');
assert.equal(db.queries.length, 0);
const counts = await sellerFavoriteCounts(db, 'a');
assert.equal(Object.keys(counts).length, 32);
assert.deepEqual([counts.a0,counts.a1,counts.a31], [2,0,1]);
assert.equal(Object.hasOwn(counts,'b1'),false);
assert.equal(Object.hasOwn(counts,'deleted'),false);
assert.deepEqual(db.queries[0],{name:'products',key:'sellerId',op:'==',v:'a'});
assert.equal(db.queries.filter(q=>q.name==='favorites').length,2);
assert.ok(db.queries.filter(q=>q.name==='favorites').every(q=>q.v.length<=30 && !q.v.includes('b1')));
assert.deepEqual(await sellerFavoriteCounts(mock(products,favorites),'b'),{b1:1});
assert.deepEqual(await sellerFavoriteCounts(mock(products,favorites),'empty'),{});
const removed = favorites.filter(f => !(f.productId === 'a0' && f.userId === 'y'));
assert.equal((await sellerFavoriteCounts(mock(products,removed),'a')).a0,1);

const scope=effectScope();
const uid=ref('a'), visible=ref(true), items=ref([{id:'a0'},{id:'a1'}]);
const pending=[];
const ui=scope.run(()=>useSellerFavoriteCounts({
  uid:()=>uid.value, visible:()=>visible.value, products:()=>items.value,
  fetchCounts:()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),
}));
const drain = () => new Promise(r=>setTimeout(r,0));
assert.equal(ui.loading.value,true);
assert.equal(ui.countFor('a0'),null);
pending.shift().resolve({a0:2,a1:0,b1:8});
await drain();
assert.equal(ui.countFor('a0'),2);
assert.equal(ui.countFor('a1'),0);
assert.equal(ui.countFor('b1'),null);
const old=ui.refresh();
const beforeSwitch=pending.shift();
uid.value='b'; items.value=[{id:'b1'}];
const [stale,newest]=pending.splice(0);
newest.resolve({b1:1}); await drain();
stale.resolve({b1:99}); beforeSwitch.resolve({a0:99}); await old; await drain();
assert.equal(ui.countFor('b1'),1);
assert.equal(ui.countFor('a0'),null);
const fail=ui.refresh();
pending.shift().reject(new Error('network'));
await fail;
assert.equal(ui.failed.value,true);
assert.equal(ui.countFor('b1'),null);
visible.value=false;
assert.equal(ui.loading.value,false);
assert.equal(ui.countFor('b1'),null);
scope.stop();
console.log('Seller favorite counts: auth, owner scoping, deduplication, zero, batching, refresh, stale responses and failure checks passed.');
