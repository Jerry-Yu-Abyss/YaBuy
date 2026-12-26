// productMeta.js — 商品卡的視覺標籤共用邏輯（分類圖示／相對時間／新上架）
// 目的是讓使用者「看圖示就懂」，各頁（首頁滑卡、搜尋、Landing 商品流、詳情）
// 共用同一套對照，避免同一分類在不同頁長不一樣。

export const categoryIcons = {
  '全部': 'sparkles',
  '宿舍用品': 'bed',
  '衣物': 'shirt',
  '配件': 'bag',
  '運動用品': 'racket',
  '玩具': 'toy',
  '電子產品': 'headphones',
  '課外讀物': 'books',
  '美妝保養': 'lipstick',
  '票券優惠券': 'ticket',
  '家具家電': 'sofa',
  '文具': 'pencil',
  '系所專業用品': 'toolbox',
  '樂器': 'guitar',
  '免費': 'gift',
  '教科書': 'book',
};

export const categoryIcon = (cat) => categoryIcons[cat] || 'box';

// Firestore Timestamp / Date / 秒數都吃；拿不到就回空字串（不編造時間）
const toDate = (ts) => {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const isNewProduct = (createdAt) => {
  const d = toDate(createdAt);
  if (!d) return false;
  return (Date.now() - d.getTime()) / (1000 * 60 * 60) < 24;
};

// 「3 小時前」這種一眼看懂的新鮮度標籤；超過一週只顯示日期
export const relativeTime = (createdAt) => {
  const d = toDate(createdAt);
  if (!d) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return '剛剛上架';
  if (mins < 60) return `${mins} 分鐘前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小時前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return `${d.getMonth() + 1}/${d.getDate()} 上架`;
};
