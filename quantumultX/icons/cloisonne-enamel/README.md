# Cloisonné Enamel · Quantumult X Icons

![Cloisonné Enamel 預覽](preview.png)

一套原創的「青瓷琺瑯 · 礦物釉彩」實體徽章風格圖示。靈感來自掐絲琺瑯與宋瓷釉色：飽滿溫潤的礦物漸層釉面、頂部釉光與細金絲內框、搭配高對比暖白浮雕圖形（Apple 與 Vercel 採用溫潤白瓷底配墨黑圖形），無論在 macOS 或 iOS 的淺色與深色介面、24 px 小尺寸列表中都能一眼辨識。

- **色系分組**：青瓷綠為全球／直連、靛藍配香檳金為 AI（Claude 採窯燒赤陶色）、朱紅與山茶紅為影音／社交、琥珀金為開發工具、礦物翡翠為音樂與通訊、墨漆配珊瑚紅為攔截與隱私、暖白瓷為 Apple 與 Vercel。
- **地區識別**：雙字幾何向量字母搭配右下獨立狀態膠囊（「健康」為青瓷綠勾、「延遲」為暖金閃電），同時以形狀與色相區分。
- `png/`：50 張透明 RGBA 128×128 PNG，供 Quantumult X 直接引用。
- `svg/`：50 張獨立可編輯向量檔（`viewBox="0 0 64 64"`，無外部字型、圖片或指令碼）。
- `map.json`：完整對應 `qx-ios.conf` 與 `qx-macos.conf` 的全部策略組與遠端規則標籤。
- `tools/`：零第三方依賴重建、預覽、套用與驗證工具。

## 發佈與引用

圖檔提交至公開倉庫 `quantumultX/icons/cloisonne-enamel/` 並可透過 Raw 網址開啟後，即可在 macOS 與 iOS 引用：

```ini
img-url=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/cloisonne-enamel/png/global.png
```

批次套用至自己的設定副本（輸出須為不同檔案，僅修改 `img-url`，不更動任何分流規則、節點、DNS 或 rewrite）：

```sh
BASE=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/cloisonne-enamel/png
python3 quantumultX/icons/cloisonne-enamel/tools/apply.py quantumultX/qx-macos.conf --base-url "$BASE" > qx-macos.cloisonne.conf
```

## 維護

修改 `tools/build.py` 或 `map.json` 後，執行以下指令即可重建 50 張 SVG／PNG、預覽圖並通過完整校驗（需 Node 22+ 與本機 Chrome/Chromium，或 Inkscape CLI）：

```sh
python3 quantumultX/icons/cloisonne-enamel/tools/build.py
python3 quantumultX/icons/cloisonne-enamel/tools/check.py
python3 quantumultX/icons/cloisonne-enamel/tools/preview.py
```
