<template>
  <div class="funnel-fullscreen-scroll" @touchmove.stop>
    
    <div class="inner-content">
      <h1 class="page-title">{{ searchQuery ? '搜尋結果' : '商品總覽' }}</h1>

      <div class="category-filter-bar horizontal-scroll">
        <div 
          v-for="cat in categories" 
          :key="cat" 
          class="filter-pill" 
          :class="{ active: selectedCategory === cat }"
          @click="selectedCategory = cat"
        >
          <UiIcon :name="categoryIcon(cat)" /> {{ cat }}
        </div>
      </div>
      
      <!-- 載入骨架：先看到版面形狀，不用盯著空白等 -->
      <div class="product-grid" v-if="loading">
        <div v-for="n in 6" :key="n" class="grid-item skeleton"><div class="item-img-box sk"></div><div class="item-info"><div class="sk sk-line w60"></div><div class="sk sk-line w90"></div></div></div>
      </div>

      <div class="product-grid" v-else-if="filteredProducts.length > 0">
        <div 
          v-for="item in filteredProducts" 
          :key="item.id" 
          class="grid-item"
          @click="detailProduct = item"
        >
          <div class="item-img-box" :style="{ backgroundColor: item.color }">
            <div v-if="isOwnProduct(item.sellerId)" class="own-product-tag">
              我的商品
            </div>
            
            <img v-if="item.url" :src="item.url" class="item-img" loading="lazy" />
            <div v-else class="item-img-placeholder"><UiIcon :name="categoryIcon(item.category)" /></div>
            <span v-if="isNewProduct(item.createdAt)" class="new-tag"><UiIcon name="sparkles" /> 新上架</span>
            <button
              class="fav-btn" :class="{ faved: favoriteIds.has(item.id), pop: poppingId === item.id }"
              :aria-label="favoriteIds.has(item.id) ? '已收藏' : '收藏這件商品'"
              @click.stop="toggleFavorite(item)"
            ><UiIcon name="heart" /></button>
          </div>
          <div class="item-info">
            <div class="item-price">${{ item.price }}</div>
            <div class="item-name">{{ item.name }}</div>
            <div class="item-meta">
              <span class="item-cat-tag"><UiIcon :name="categoryIcon(item.category)" /> {{ item.category }}</span>
              <span v-if="relativeTime(item.createdAt)" class="item-time">{{ relativeTime(item.createdAt) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="search-empty">
        <div class="empty-icon"><UiIcon name="search" /></div>
        <p class="empty-title" v-if="searchQuery">找不到「{{ searchQuery }}」</p>
        <p class="empty-title" v-else>這個分類還沒有商品</p>
        <p class="empty-sub">換個分類逛逛，或看看全部商品</p>
        <button class="clear-hint-btn" @click="resetFilters"><UiIcon name="sparkles" /> 看全部商品</button>
      </div>
      
      <div class="scroll-bottom-spacer"></div>
    </div>
    
    <!-- 商品詳情唯讀：訪客可看價格／介紹，按聯絡賣家／下單才要求登入 -->
    <ProductDetail
      v-if="detailProduct"
      :product="detailProduct"
      @close="detailProduct = null"
      @trade="openTrade"
      @require-login="requireLogin"
    />

    <TradeModal
      v-if="selectedProduct"
      :product="selectedProduct"
      @close="selectedProduct = null"
      @submit="handleTradeRequest"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { db, auth } from '@/firebase'; //
import { toast } from './toast.js';
import { blockUnverifiedForTrade } from './verify.js';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import TradeModal from './TradeModal.vue';
import ProductDetail from './ProductDetail.vue';
import { filterCategories } from './Categories.js';
import { categoryIcon, relativeTime, isNewProduct } from './productMeta.js';

const props = defineProps({
  searchQuery: { type: String, default: '' }
});

const emit = defineEmits(['clear-search', 'require-login']);

// --- 狀態管理 ---
const products = ref([]);
const selectedProduct = ref(null);
const detailProduct = ref(null);
const selectedCategory = ref('全部'); // ✅ 預設為全部
const loading = ref(true);
const favoriteIds = ref(new Set());
const poppingId = ref(null);
let unsubscribeFav = null;
const categories = filterCategories; // ✅ 改用全站共用分類（含「全部」），避免各頁不一致
let unsubscribe = null;

const isOwnProduct = (sellerId) => {
  return auth.currentUser && auth.currentUser.uid === sellerId;
};

// --- 資料監聽 ---
onMounted(() => {
  try {
    // ✅ 修正：只抓 status === 'active' 的商品。
    //    原本沒這條件，已售出 / 被下架（status: 'sold' / 其他）的商品仍會出現在搜尋結果。
    //    這組 (status + createdAt) 複合索引與 Home / Book 相同，若那兩頁正常即已存在。
    const q = query(
      collection(db, "products"),
      where("status", "==", "active"),
      orderBy("createdAt", "desc")
    );
    unsubscribe = onSnapshot(q, (snapshot) => {
      const cloudData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      products.value = cloudData;
      loading.value = false;
    }, (error) => {
      console.error("[Funnel] Firestore 監聽錯誤：", error);
      loading.value = false;
    });
  } catch (err) {
    console.error("[Funnel] 啟動連線失敗：", err);
    loading.value = false;
  }

  // 收藏狀態（愛心亮不亮）：登入者才有，訪客按愛心會被導去登入
  if (auth.currentUser) {
    const qFav = query(collection(db, 'favorites'), where('userId', '==', auth.currentUser.uid));
    unsubscribeFav = onSnapshot(qFav, (snap) => {
      favoriteIds.value = new Set(snap.docs.map(d => d.data().productId));
    }, () => {});
  }
});

onUnmounted(() => {
  if (unsubscribe) unsubscribe();
  if (unsubscribeFav) unsubscribeFav();
});

// 照片流愛心：一按就收藏（跟 IG 一樣），不用先進詳情頁
const toggleFavorite = async (item) => {
  if (!auth.currentUser) {
    toast('🔒 收藏需要先登入，登入後就能把喜歡的存起來喔！');
    emit('require-login');
    return;
  }
  if (favoriteIds.value.has(item.id)) { toast('♥ 已在你的喜愛清單裡'); return; }
  poppingId.value = item.id;
  setTimeout(() => { poppingId.value = null; }, 600);
  favoriteIds.value = new Set([...favoriteIds.value, item.id]); // 先亮愛心，寫入失敗再還原
  try {
    await addDoc(collection(db, 'favorites'), {
      userId: auth.currentUser.uid,
      productId: item.id,
      name: item.name,
      price: item.price,
      url: item.url || '',
      color: item.color || '#acc6b1',
      sellerId: item.sellerId || '',
      sellerName: item.sellerName || '校園賣家',
      createdAt: serverTimestamp()
    });
    toast('♥ 已收藏，在「我的 → 喜愛」看得到');
  } catch (e) {
    console.error('[Funnel] 收藏失敗：', e);
    const next = new Set(favoriteIds.value); next.delete(item.id); favoriteIds.value = next;
    toast('收藏失敗，請稍後再試。');
  }
};

// --- ✅ 核心過濾邏輯 ---
const filteredProducts = computed(() => {
  let list = products.value;

  // 1. 強制過濾掉「教科書/參考書」
  list = list.filter(item => item.category !== '教科書');

  // 2. 根據選取的分類篩選
  if (selectedCategory.value !== '全部') {
    list = list.filter(item => item.category === selectedCategory.value);
  }

  // 3. 根據搜尋文字篩選
  const queryText = props.searchQuery.toLowerCase().trim();
  if (queryText) {
    // ✅ 修正：對缺少 name 的商品防呆，避免 undefined.toLowerCase() 讓整頁崩潰
    list = list.filter(item => (item.name || '').toLowerCase().includes(queryText));
  }

  return list;
});

const resetFilters = () => {
  selectedCategory.value = '全部';
  emit('clear-search');
};

// 訪客在詳情頁按「登入後聯絡賣家／下單」：說明原因並導去登入頁
const requireLogin = () => {
  detailProduct.value = null;
  toast("🔒 系統提示：\n聯絡賣家與下單需要先登入，登入後就能繼續喔！");
  emit('require-login');
};

// 從商品詳情發起交易前才檢查登入狀態（瀏覽本身不擋）
const openTrade = async (product) => {
  if (!auth.currentUser) {
    requireLogin();
    return;
  }
  if (!(await blockUnverifiedForTrade(auth.currentUser, toast))) return;
  detailProduct.value = null;
  selectedProduct.value = product;
};

const handleTradeRequest = async (tradeInfo) => {
  const user = auth.currentUser;
  if (!user) return;
  if (!(await blockUnverifiedForTrade(user, toast))) return;
  try {
    await addDoc(collection(db, "orders"), {
      ...tradeInfo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (e) {
    console.error("[Funnel] 訂單寫入失敗:", e);
    toast("發送失敗，請稍後再試。");
  }
};
</script>

<style scoped>
.funnel-fullscreen-scroll {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  width: 100%; height: 100%; overflow-y: auto;
  background-color: #d1d9c6;
}
.inner-content { padding: 20px 16px; }
.page-title { font-size: 26px; font-weight: 800; color: #333; margin: 0 0 16px 2px; }

/* ✅ 分類篩選列樣式 */
.category-filter-bar {
  display: flex; gap: 8px; margin-bottom: 20px;
  padding: 4px 2px;
}
.horizontal-scroll { overflow-x: auto; scrollbar-width: none; }
.horizontal-scroll::-webkit-scrollbar { display: none; }

.filter-pill {
  flex-shrink: 0; padding: 8px 16px; background: rgba(255, 255, 255, 0.6);
  border-radius: 999px; font-size: 13px; font-weight: 700; color: #5a6350;
  transition: 0.2s; border: 1px solid rgba(255, 255, 255, 0.3);
}
.filter-pill.active { background: #333; color: #fff; border-color: #333; transform: scale(1.05); }

/* 商品網格 */
.product-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.grid-item { background: #ffffff; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 5px 15px rgba(0,0,0,0.05); transition: transform 0.2s; position: relative; }
.grid-item:active { transform: scale(0.96); }

.own-product-tag {
  position: absolute; top: 8px; left: 8px;
  background: rgba(51, 51, 51, 0.9); backdrop-filter: blur(4px);
  color: #fff; font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 8px; z-index: 5;
}

.item-img-box { width: 100%; aspect-ratio: 1 / 1; background-color: #f1f0ee; overflow: hidden; position: relative; }
.item-img { width: 100%; height: 100%; object-fit: cover; }

.item-info { padding: 12px; flex-shrink: 0; }
.item-price { font-size: 17px; font-weight: 900; color: #333; }
.item-name { 
  font-size: 12px; color: #666; margin-top: 5px; 
  display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2;-webkit-box-orient: vertical; overflow: hidden; 
  line-height: 1.4; height: 2.8em; 
}
.item-meta { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
.item-cat-tag {
  display: inline-block; font-size: 10px;
  background: #eef3e8; color: #2f4a3a; padding: 3px 8px; border-radius: 999px; font-weight: 800;
}
.item-time { font-size: 10px; color: #aaa; font-weight: 700; }
.item-img-placeholder { width: 100%; height: 100%; display: grid; place-items: center; font-size: 44px; }
.new-tag {
  position: absolute; bottom: 8px; left: 8px; z-index: 5;
  background: rgba(207,132,125,0.95); color: #fff; font-size: 10px; font-weight: 900;
  padding: 4px 9px; border-radius: 999px;
}
.fav-btn {
  position: absolute; top: 8px; right: 8px; z-index: 6;
  width: 38px; height: 38px; border-radius: 50%; border: none; cursor: pointer;
  background: rgba(255,255,255,0.92); color: #ccc; font-size: 19px; line-height: 1;
  box-shadow: 0 3px 10px rgba(0,0,0,0.14); transition: transform 0.15s, color 0.15s;
}
.fav-btn:active { transform: scale(0.85); }
.fav-btn.faved { color: #e86a92; }
.fav-btn.pop { animation: favPop 0.6s cubic-bezier(0.17, 0.89, 0.32, 1.28); }
@keyframes favPop { 0% { transform: scale(1); } 35% { transform: scale(1.45) rotate(-12deg); } 65% { transform: scale(1.15) rotate(6deg); } 100% { transform: scale(1); } }
.skeleton { pointer-events: none; }
.sk { background: linear-gradient(100deg, #e8ece2 40%, #f4f6ef 50%, #e8ece2 60%); background-size: 200% 100%; animation: skShine 1.3s infinite; }
.sk-line { height: 13px; border-radius: 6px; margin-bottom: 8px; }
.sk-line.w60 { width: 60%; } .sk-line.w90 { width: 90%; }
@keyframes skShine { from { background-position: 120% 0; } to { background-position: -80% 0; } }
.empty-title { font-size: 17px; font-weight: 900; color: #2f4a3a; margin: 0 0 6px; }
.empty-sub { font-size: 13px; font-weight: 700; color: #999; margin: 0; }

.search-empty { text-align: center; padding: 60px 20px; color: #5a6350; }
.empty-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.5; }
.clear-hint-btn { background: #333; color: #fff; border: none; padding: 12px 24px; border-radius: 999px; font-weight: 800; font-size: 14px; margin-top: 18px; cursor: pointer; }
.scroll-bottom-spacer { height: 40px; }
</style>