# UI 圖示規範

- 所有功能、商品分類、空狀態、流程、提示圖示皆使用單色線框 SVG，禁止彩色 Emoji、擬物貼圖作為 UI 圖示。
- 共用 `UiIcon`（24×24 viewBox、stroke=currentColor、fill=none、圓角線端），依父元素文字色自動適應選中、未選中及警告狀態。
- 商品分類由 `productMeta.js` 的 `categoryIcon()` 回傳 icon 名稱，在各頁透過 `<UiIcon :name="categoryIcon(cat)" />` 呈現。
- 舊版系統訊息如尚有 Emoji，可使用 `UiText` 將已知符號渲染為線框圖示；不改 Firestore 資料及使用者自由輸入內容。
- 品牌標誌、商品照片、校園地圖及真實資料視覺化不視為 UI 功能圖示，保留原樣。
- 單獨使用圖示的按鈕應提供可讀取的 aria-label 或 title；有文字的圖示應為裝飾性。
- `npm run check:icons` 檢查分類對應、線框樣式、模板中已知 emoji；已加入 `npm run check:code`。
