<template>
  <!-- 歡迎導覽：用動畫示範取代段落說明——看一次就會，不用讀字。
       第 1 步示範滑卡手勢、第 2 步示範面交流程、第 3 步是安全徽章。 -->
  <div class="ob-overlay">
    <div class="ob-card">
      <button v-if="index < 2" class="ob-skip" @click="finish">略過</button>

      <div class="ob-body">
        <!-- 第 1 步：滑卡示範（卡片自己左右擺，標籤跟著亮） -->
        <div v-if="index === 0" class="demo demo-swipe" aria-hidden="true">
          <div class="demo-card">
            <div class="demo-thumb"><UiIcon name="headphones" /></div>
            <div class="demo-price">$350</div>
            <div class="demo-name">藍牙耳機</div>
            <span class="stamp stamp-nope">略過</span>
            <span class="stamp stamp-like"><UiIcon name="heart" /> 收藏</span>
          </div>
          <div class="demo-hands">
            <span class="hand hand-left"><UiIcon name="arrow-left" /> 左滑</span>
            <span class="hand hand-right">右滑 <UiIcon name="arrow-right" /></span>
          </div>
        </div>

        <!-- 第 2 步：面交流程圖示（約時間 → 校園見面 → QR 確認 → 成交） -->
        <div v-else-if="index === 1" class="demo demo-flow" aria-hidden="true">
          <div class="flow-step"><span class="flow-icon"><UiIcon name="chat" /></span><span>約時間</span></div>
          <span class="flow-arrow">›</span>
          <div class="flow-step"><span class="flow-icon"><UiIcon name="pin" /></span><span>校園見面</span></div>
          <span class="flow-arrow">›</span>
          <div class="flow-step"><span class="flow-icon"><UiIcon name="qr" /></span><span>QR 確認</span></div>
          <span class="flow-arrow">›</span>
          <div class="flow-step"><span class="flow-icon"><UiIcon name="handshake" /></span><span>成交</span></div>
        </div>

        <!-- 第 3 步：安全徽章（規則本身不變，換成一眼看懂的徽章） -->
        <div v-else class="demo demo-badges" aria-hidden="true">
          <span class="badge"><UiIcon name="privacy" /> 不顯示姓名</span>
          <span class="badge"><UiIcon name="clock" /> 06:00–18:00 面交</span>
          <span class="badge"><UiIcon name="pin" /> 校園公共場所</span>
          <span class="badge"><UiIcon name="trash" /> 對話 24 小時後清除</span>
        </div>

        <h2 class="ob-title">{{ slides[index].title }}</h2>
        <p class="ob-desc">{{ slides[index].desc }}</p>
      </div>

      <div class="ob-dots">
        <span
          v-for="i in 3"
          :key="i"
          class="ob-dot"
          :class="{ active: i - 1 === index }"
          @click="index = i - 1"
        ></span>
      </div>

      <button class="ob-next" @click="next">
        <UiText :text="index < 2 ? '下一步' : '開始逛 🎉'" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['done']);

const slides = [
  { title: '滑一滑，找到好物', desc: '左滑略過、右滑收藏，點卡片看詳情。' },
  { title: '校園面交，當面成交', desc: '約好時間地點，見面掃 QR 確認，一手交錢一手交貨。' },
  { title: '安全規則，系統幫你守', desc: '不用交換個資，照著徽章走就安心。' },
];

const index = ref(0);

const next = () => {
  if (index.value < 2) index.value++;
  else finish();
};

const finish = () => {
  try { localStorage.setItem('yabuy_onboarded', '1'); } catch (e) { /* 隱私模式可能不可用，略過 */ }
  emit('done');
};
</script>

<style scoped>
.ob-overlay {
  position: fixed; inset: 0; z-index: 90000;
  background: linear-gradient(160deg, #d1d9c6 0%, #aec5b3 100%);
  display: flex; align-items: center; justify-content: center; padding: 28px;
}
.ob-card {
  position: relative;
  width: 100%; max-width: 360px;
  background: #fff; border-radius: 28px;
  padding: 28px 24px 24px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.2);
  display: flex; flex-direction: column;
}
.ob-skip {
  position: absolute; top: 16px; right: 18px;
  background: none; border: none; cursor: pointer;
  font-size: 13px; font-weight: 700; color: #aaa; padding: 8px;
}
.ob-body { text-align: center; padding: 12px 4px 8px; min-height: 300px; display: flex; flex-direction: column; justify-content: center; }
.ob-title { font-size: 21px; font-weight: 900; color: #2c3e50; margin: 18px 0 8px; }
.ob-desc { font-size: 14px; color: #666; line-height: 1.6; margin: 0; }

.demo { min-height: 190px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; }

/* ── 第 1 步：滑卡示範 ── */
.demo-card {
  position: relative; width: 150px; padding: 18px 14px 14px;
  background: #fff; border: 2px solid #e6ebdf; border-radius: 22px;
  box-shadow: 0 12px 28px rgba(47,74,58,0.16);
  animation: demoSwipe 3.2s ease-in-out infinite;
}
.demo-thumb { font-size: 52px; background: #eef3e8; border-radius: 16px; padding: 14px 0; }
.demo-price { font-size: 20px; font-weight: 900; color: #2f4a3a; margin-top: 10px; text-align: left; }
.demo-name { font-size: 13px; font-weight: 700; color: #666; text-align: left; }
.stamp {
  position: absolute; top: 12px; font-size: 12px; font-weight: 900;
  padding: 3px 9px; border-radius: 8px; border: 2px solid currentColor; opacity: 0;
}
.stamp-nope { left: 10px; color: #cf847d; transform: rotate(-10deg); animation: stampNope 3.2s ease-in-out infinite; }
.stamp-like { right: 10px; color: #5a9461; transform: rotate(10deg); animation: stampLike 3.2s ease-in-out infinite; }
@keyframes demoSwipe {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  22% { transform: translateX(-52px) rotate(-8deg); }
  45% { transform: translateX(0) rotate(0deg); }
  72% { transform: translateX(52px) rotate(8deg); }
}
@keyframes stampNope { 0%, 8%, 38%, 100% { opacity: 0; } 18%, 30% { opacity: 1; } }
@keyframes stampLike { 0%, 55%, 92%, 100% { opacity: 0; } 68%, 84% { opacity: 1; } }
.demo-hands { display: flex; gap: 42px; font-size: 14px; font-weight: 800; color: #5a6350; }
.hand-left { animation: handPulse 3.2s ease-in-out infinite; }
.hand-right { animation: handPulse 3.2s ease-in-out infinite; animation-delay: 1.6s; }
@keyframes handPulse { 0%, 100% { transform: scale(1); opacity: .55; } 25% { transform: scale(1.14); opacity: 1; } }

/* ── 第 2 步：面交流程 ── */
.demo-flow { flex-direction: row; gap: 4px; }
.flow-step { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; color: #2f4a3a; animation: flowPop 2.4s ease-in-out infinite; }
.flow-step:nth-of-type(3) { animation-delay: .3s; }
.flow-step:nth-of-type(5) { animation-delay: .6s; }
.flow-step:nth-of-type(7) { animation-delay: .9s; }
.flow-icon { font-size: 30px; background: #eef3e8; border-radius: 50%; width: 60px; height: 60px; display: grid; place-items: center; }
.flow-arrow { font-size: 22px; font-weight: 900; color: #acc6b1; }
@keyframes flowPop { 0%, 100% { transform: translateY(0); } 18% { transform: translateY(-7px); } }

/* ── 第 3 步：安全徽章 ── */
.demo-badges { flex-direction: row; flex-wrap: wrap; align-content: center; gap: 10px; padding: 0 6px; }
.badge {
  font-size: 14px; font-weight: 800; color: #2f4a3a;
  background: #eef3e8; border: 1.5px solid #cfe0c8;
  padding: 10px 14px; border-radius: 999px;
  animation: flowPop 2.4s ease-in-out infinite;
}
.badge:nth-child(2) { animation-delay: .25s; }
.badge:nth-child(3) { animation-delay: .5s; }
.badge:nth-child(4) { animation-delay: .75s; }

.ob-dots { display: flex; justify-content: center; gap: 8px; margin: 20px 0; }
.ob-dot { width: 8px; height: 8px; border-radius: 50%; background: #dde2d6; cursor: pointer; transition: 0.25s; }
.ob-dot.active { width: 22px; border-radius: 4px; background: #5a9461; }

.ob-next { height: 52px; background: #333; color: #fff; border: none; border-radius: 16px; font-size: 16px; font-weight: 800; cursor: pointer; transition: 0.2s; }
.ob-next:active { transform: scale(0.97); }

@media (prefers-reduced-motion: reduce) {
  .demo-card, .stamp, .hand-left, .hand-right, .flow-step, .badge { animation: none; }
  .stamp { opacity: 1; }
}
</style>
