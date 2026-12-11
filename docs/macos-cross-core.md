# QX macOS 分流：Mihomo 與 sing-box

兩個版本從 `quantumultX/qx-macos.conf` 與它啟用的本倉庫規則取樣，不各自維護網域。Antigravity 獨立於 Google、Gemini，手動選擇順序為台灣、新加坡、日本、美國；Google 一般服務預設台灣。地區由節點名稱判定，不是由連線 IP 或帳號驗證。Steam 規則只涵蓋商店／社群，未指定下載 CDN；未命中的網域仍依既有最終規則處理。Microsoft 維持主模板的直連優先，不帶入未合併的 Microsoft 實驗或 Mac 本機特例。

## Windows VPN 保持連線，不開 TUN

- **FlClash：**以現有 Mihomo 訂閱設定產生新本機 YAML，再匯入。不開 TUN、保持原 VPN 連線；FlClash UI 可能覆寫監聽埠和 DNS，匯入後請核對。若使用 Clash Party，沿用原本的 JavaScript override 方式，客戶端仍負責管理訂閱。
- **sing-box 1.14.8：**直接讀本機 JSON，唯一預設入口為 `127.0.0.1:7898`（mixed）；不要求開系統代理或 TUN。預設無管理 API，若需要切換 selector，使用支援 selector 的 GUI，或生成前透過環境變數 `QXR_API_SECRET` 設定高強度密碼來啟用 `127.0.0.1:9098` 的 Clash API。沒有某地區節點就從 selector 隱藏該地區；Antigravity 完全沒有合格地區時拒絕，不會直連。Mihomo 保留地區選項，但該區未匹配節點時拒絕，需手選下一區。
- 讓 CLI 個別指向對應本機 HTTP proxy。這不變更 Windows 路由，也不保證遠端節點可越過 VPN 或企業網路政策。Docker daemon、Kiri/containerd 和不讀代理設定的工具需要各自配置。

```powershell
# Mihomo：將現有完整訂閱轉成 JSON（yq v4），再產生可匯入的 YAML。
yq -o=json '.' .\subscription.yaml | Set-Content -Encoding utf8 .\mihomo-input.json
node .\mihomo\build-config.mjs .\mihomo-input.json .\qxr-mihomo.yaml
mihomo -t -f .\qxr-mihomo.yaml

# sing-box：從現有 JSON 取出原生 outbounds 陣列（不是 Clash 訂閱連結）。
(Get-Content -Raw .\subscription-sing-box.json | ConvertFrom-Json).outbounds |
  ConvertTo-Json -AsArray -Depth 100 | Set-Content -Encoding utf8 .\sing-outbounds.json
node .\sing-box\build-config.mjs .\sing-outbounds.json .\qxr-sing-box.json
sing-box check -c .\qxr-sing-box.json
```

例子使用 PowerShell 7。產生器不覆寫既有檔案；輸入和輸出可能含節點密碼、訂閱連結或 API 密碼，請留在 repo 外。Mihomo 自訂 `proxy-providers` 的相對路徑仍以核心的工作目錄解讀。

### 差異

- 適配 DNS 規則、網域/IP 分流和策略組，不搬運 QX 的 Rewrite、JS 探針、MITM、訂閱、自訂本機覆寫或路由排除。PCDN 實驗保持停用。廣告來源替換為兩個核心生態的 `category-ads-all`，不是 Adblock4limbo 逐條等價。
- 分流目的地匹配前置 GitHub Pages／BiliBili 視訊 CDN；大類 Geo/Geosite 在明確服務之後。Mihomo 仍保留原有兼容 ruleset；sing-box 的 CN IP 分流以已知目的 IP 比對，不對所有代理網域預先查 IP。sing-box 首次運行需下載廣告／CN IP SRS，透過預設代理組下載並快取。
- Mihomo 保留 Google／Quad9 DoH；sing-box 使用 Google DoH 作為預設，不模擬 QX 同時查詢。兩個核心都帶入指定域名 DoH，Mihomo 的 DNS bootstrap 保留原策略，sing-box 使用系統 resolver 做節點與直連 DoH 的 bootstrap。HTTP proxy 模式只管實際送到代理入口的請求，不接管 Windows DNS。
- 地區內健康檢查不代表模型可用，也不會讓手選策略自動跨區。兩個核心的健康檢查也不執行 QX 的登入驗證。

維護：修改 QX macOS 模板或本庫上游清單後，執行 `node scripts/sync-qx-macos-cores.mjs` 更新獨立可匯入的 Mihomo override，再執行 `node --test mihomo/tests/*.test.mjs sing-box/tests/*.test.mjs`。sing-box 生成時直接讀規則；既有 QX 上游同步 workflow 會將 Mihomo 更新放在同一個待審 PR。
