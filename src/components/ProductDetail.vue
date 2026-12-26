<template>
  <!-- 商品詳情（唯讀）：訪客與登入者都看得到價格／分類／介紹；
       聯絡賣家／下單是保護動作，按下 CTA 才依登入狀態分流。 -->
  <div class="detail-overlay" @click.self="$emit('close')" @touchmove.stop>
    <div class="detail-sheet" v-if="product">
      <div class="sheet-handle"></div>

      <div class="detail-img-box" :style="{ backgroundColor: product.color || '#f1f0ee' }">
        <img v-if="product.url" :src="product.url" class="detail-img" :alt="product.name || '商品圖片'" />
        <div v-else class="detail-img-placeholder"><UiIcon name="box" /></div>
        <button class="close-circle" @click="$emit('close')" aria-label="關閉商品詳情"><UiIcon name="x" /></button>
      </div>

      <div class="detail-body">
        <div class="detail-head">
          <h3 class="detail-name">{{ product.name || '未命名商品' }}</h3>
          <span class="detail-price">${{ product.price }}</span>
        </div>
        <div class="detail-meta">
          <span v-if="product.category" class="detail-cat"><UiIcon :name="categoryIcon(product.category)" /> {{ product.category }}</span>
          <span v-if="relativeTime(product.createdAt)" class="detail-time"><UiIcon name="clock" /> {{ relativeTime(product.createdAt) }}</span>
          <span v-if="isNewProduct(product.createdAt)" class="detail-new"><UiIcon name="sparkles" /> 新上架</span>
        </div>
        <p class="detail-desc">{{ product.desc || '這名賣家很懶，什麼都沒寫...' }}</p>
        <!-- 安全規則徽章：規則不變，換成一眼看懂的圖示列（原本是一段小字） -->
        <div class="safety-badges" aria-label="面交安全規則">
          <span class="safety-badge"><UiIcon name="privacy" /> 不顯示姓名</span>
          <span class="safety-badge"><UiIcon name="clock" /> 06:00–18:00</span>
          <span class="safety-badge"><UiIcon name="pin" /> 校園公共場所</span>
          <span class="safety-badge"><UiIcon name="trash" /> 對話 24 小時後清除</span>
        </div>
      </div>

      <footer class="detail-footer">
        <button v-if="isGuest" class="detail-cta" @click="$emit('require-login')">
          登入後聯絡賣家／下單
        </button>
        <button v-else class="detail-cta" @click="$emit('trade', product)">
          聯絡賣家／預約交易
        </button>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { auth } from '@/firebase';
import { registerModalOpen, registerModalClose } from './modalState.js';
import { categoryIcon, relativeTime, isNewProduct } from './productMeta.js';

// 彈窗掛載＝開啟，卸載＝關閉；App.vue 讀共享計數器收起底部選單（同 TradeModal）。
onMounted(registerModalOpen);
onUnmounted(registerModalClose);

defineProps({
  product: { type: Object, default: null }
});
defineEmits(['close', 'trade', 'require-login']);

// 詳情開啟當下的登入狀態即可：訪客在詳情裡登入的路徑是被導去「我的」頁，
// 回來時詳情已關閉，不需要在這裡即時追蹤 auth 變化。
const isGuest = computed(() => !auth.currentUser);
</script>

<style scoped>
.detail-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); backdrop-filter: blur(8px); z-index: 10000; display: flex; justify-content: center; align-items: flex-end; }
.detail-sheet { width: 100%; max-width: 500px; max-height: 92dvh; overflow-y: auto; background: #ffffff; border-radius: 32px 32px 0 0; padding: 12px 20px calc(20px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 16px; box-shadow: 0 -10px 40px rgba(0,0,0,0.1); animation: sheetUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); box-sizing: border-box; }
@keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
.sheet-handle { width: 40px; height: 5px; background: #e0e0e0; border-radius: 10px; margin: 0 auto; flex-shrink: 0; }

.detail-img-box { position: relative; width: 100%; aspect-ratio: 4 / 3; border-radius: 20px; overflow: hidden; flex-shrink: 0; }
.detail-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.detail-img-placeholder { width: 100%; height: 100%; display: grid; place-items: center; font-size: 56px; }
.close-circle { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 50%; border: none; background: rgba(255,255,255,0.9); color: #8e8e93; font-size: 14px; cursor: pointer; }

.detail-body { display: flex; flex-direction: column; gap: 10px; }
.detail-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.detail-name { margin: 0; font-size: 20px; font-weight: 850; color: #1a1a1a; line-height: 1.35; }
.detail-price { font-size: 22px; font-weight: 900; color: #2f4a3a; white-space: nowrap; }
.detail-meta { display: flex; flex-wrap: wrap; gap: 6px; }
.detail-cat { font-size: 12px; font-weight: 800; background: #eef3e8; color: #2f4a3a; padding: 5px 11px; border-radius: 999px; }
.detail-time { font-size: 12px; font-weight: 700; background: #f1f0ee; color: #888; padding: 5px 11px; border-radius: 999px; }
.detail-new { font-size: 12px; font-weight: 900; background: #fbeae8; color: #cf847d; padding: 5px 11px; border-radius: 999px; }
.safety-badges { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 2px; }
.safety-badge { font-size: 12px; font-weight: 800; color: #2f4a3a; background: #f6f8f4; border: 1.5px solid #dde8d4; padding: 7px 11px; border-radius: 999px; }
.detail-desc { margin: 0; font-size: 14px; line-height: 1.8; color: #444; white-space: pre-wrap; word-break: break-word; }

.detail-footer { flex-shrink: 0; }
.detail-cta { width: 100%; height: 56px; background: #333; color: #fff; border: none; border-radius: 18px; font-size: 16px; font-weight: 850; cursor: pointer; transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
.detail-cta:active { transform: scale(0.97); }
</style>
