# Mineral Clear · Quantumult X Icons

![Mineral Clear 預覽](preview.png)

一套以 **iOS 12 俐落扁平美學** 設計的**無邊框全透明背景**圖示。零外框、零擬物高光與陰影，直接讓高辨識度的雙色漸層幾何圖形浮在 Quantumult X 的系統列表之上；全套採用中明度鮮明礦物色與鈦灰銀，在純白淺色模式與深黑深色模式下同時保有銳利對比。

- **色系分組**：青瓷綠為全球／直連、iOS 天藍為路由與微軟／Google／Steam／Docker、靛藍為 AI（Claude 保留赤陶色）、朱紅為影音與攔截、山茶粉紅為 BiliBili 與社交、翡翠綠為音樂與微信、琥珀金為 GitHub 與 Homebrew、鈦灰銀為 Apple／Vercel／Grok。
- **地區識別**：無外框粗體雙字幾何向量字母，搭配右下獨立實心狀態膠囊（「健康」為青瓷綠勾、「延遲」為暖金閃電）。
- `png/`：50 張透明 RGBA 128×128 PNG，供 Quantumult X 直接引用。
- `svg/`：50 張獨立可編輯向量檔（`viewBox="0 0 64 64"`，無外部字型、圖片或指令碼）。
- `map.json`：完整對應 `qx-ios.conf` 與 `qx-macos.conf` 的全部策略組與遠端規則標籤。
- `gallery.json`：Quantumult X 原生圖庫入口，所有圖檔由 QxRuleSet 自行維護。
- `tools/`：零第三方依賴重建、預覽、套用與驗證工具。

## 發佈與引用

在 Quantumult X 的圖標選擇器（策略或規則的 **Icon**）點 **＋**，加入下列圖庫網址。在 Mac 與 iOS 各匯入一次即可；匯入只新增圖庫，不改分流或自動指派策略。

```text
https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/mineral-clear/gallery.json
```

先選一個策略測試實際顯示，再批次套用；HTTP 可下載不等於客戶端已顯示。圖片 URL 與圖庫入口都不依賴第三方圖庫或 CDN。已上架的檔名保持不變；要固定策略設定所指的版本，就把下方圖檔 URL 的 `main` 換成發布 commit 的完整 SHA。單獨固定圖庫 JSON 本身不會固定其中的 URL；需要固定版本的圖庫檔可用 `tools/gallery.py --stdout --ref <完整 SHA>` 匯出。

圖檔提交至公開倉庫 `quantumultX/icons/mineral-clear/` 並可透過 Raw 網址開啟後，即可在 macOS 與 iOS 引用：

```ini
img-url=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/mineral-clear/png/global.png
```

批次套用至自己的設定副本（輸出須為不同檔案，僅修改 `img-url`，不更動任何分流規則、節點、DNS 或 rewrite）：

```sh
BASE=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/mineral-clear/png
python3 quantumultX/icons/mineral-clear/tools/apply.py quantumultX/qx-macos.conf --base-url "$BASE" > qx-macos.mineral-clear.conf
```

## 維護

```sh
python3 quantumultX/icons/mineral-clear/tools/build.py
python3 quantumultX/icons/mineral-clear/tools/gallery.py --write
python3 quantumultX/icons/mineral-clear/tools/check.py
python3 quantumultX/icons/mineral-clear/tools/preview.py
```
