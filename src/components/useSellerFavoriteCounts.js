import { ref, watch } from 'vue';

// Read-only seller aggregate. Ignore stale responses after sign-out/account
// switch, tab switch or a more recent refresh. Unknown never means zero.
export function useSellerFavoriteCounts({ uid, visible, products, fetchCounts }) {
  const counts = ref({});
  const loading = ref(false);
  const failed = ref(false);
  let generation = 0;
  const productKey = () => JSON.stringify(products().map(item => item.id).sort());

  const refresh = async () => {
    const request = ++generation;
    const owner = uid();
    counts.value = {};
    loading.value = false;
    failed.value = false;
    if (!owner || !visible() || !products().length) return;
    loading.value = true;
    try {
      const data = await fetchCounts();
      if (request !== generation || owner !== uid() || !visible()) return;
      const result = {};
      for (const item of products()) {
        if (!Object.prototype.hasOwnProperty.call(data, item.id)) continue;
        const n = data[item.id];
        if (Number.isSafeInteger(n) && n >= 0) {
          Object.defineProperty(result, item.id, {value:n, enumerable:true});
        }
      }
      counts.value = result;
    } catch {
      if (request === generation) failed.value = true;
    } finally {
      if (request === generation) loading.value = false;
    }
  };

  watch([uid, visible, productKey], refresh, { immediate: true, flush: 'sync' });
  const countFor = (id) => Object.prototype.hasOwnProperty.call(counts.value, id)
    ? counts.value[id] : null;
  return { countFor, loading, failed, refresh };
}
