# Signal Board · Quantumult X Icons

![Signal Board 預覽](preview.png)

一套原創的復古網路儀表盤圖示。深色面板與粗線輪廓適用於淺色、深色背景；紫色是 AI、桃紅是影音／社交、琥珀是開發、青色是路由、桃色是攔截。區域使用雙字碼，「健康」是勾、「延遲」是閃電，並不靠顏色區分。

- `png/`：50 張透明 RGBA 128×128 PNG，讓 QX 直接引用。
- `svg/`：相同圖示的可編輯向量檔（無外部字型、圖片或指令碼）。
- `map.json`：圖示名稱對應目前 iOS／macOS 樣板的策略組及遠端規則標籤，保留原樣板的拼字與符號。
- `tools/`：重建、產生預覽、套用至設定副本與測試。不需修改既有設定。

## 發佈與引用

把這個目錄提交到公開 repo 的 `quantumultX/icons/signal-board/`。圖檔已公開且 Raw 網址能直接打開後，才在客戶端啟用。兩端都使用同一批 PNG；在實際的 `[policy]` 或 `[filter_remote]` 列，將原本的 `img-url=` 替換成新的，沒有則附加。不要複製範例來取代自己的節點選項。

```ini
img-url=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/signal-board/png/global.png
```

路徑範例要等圖檔發佈才會生效。如果兩台裝置都要固定同一套圖示，把 URL 中的 `main` 換成含有圖示目錄的 commit SHA。參考 [Quantumult X 官方設定範例](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf)。

要批次套到自己的設定副本，在 repo 根目錄執行（iOS 改用 `qx-ios.conf`，或指定已備份的本機設定檔）：

```sh
BASE=https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/signal-board/png
python3 quantumultX/icons/signal-board/tools/apply.py quantumultX/qx-macos.conf --base-url "$BASE" > qx-macos.icons.conf
```

輸出必須是**不同檔案**，不要把 `>` 指回來源。這個工具只改 `img-url`，不改策略名稱、順序、節點、DNS、規則啟用狀態或 rewrite。先以一個策略組在 Mac 與 iPhone 檢查載圖，再套整份。復原時切回原設定或舊的圖示網址。

## 維護

修改 `tools/build.py` 的向量圖稿和 `map.json` 的對照，再一起重建 SVG 與 PNG。要維持已發佈 URL，請保留檔名。產生預覽需 Pillow 與 DejaVu Sans，只有重建預覽時才需要它們。

```sh
python3 quantumultX/icons/signal-board/tools/build.py   # 需 Inkscape CLI
python3 quantumultX/icons/signal-board/tools/check.py
python3 quantumultX/icons/signal-board/tools/preview.py
```
