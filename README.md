# 產險客戶管理系統（個人版）

此專案提供可部署的 Next.js + PostgreSQL + LINE Messaging API 基礎系統，包含：
- 管理者登入
- 客戶資料
- 保單主檔（10 類產險）
- 理賠案件主檔
- 到期保單總覽、續保清單
- LINE 群組自動偵測（加入群組後收到 groupId）
- LINE 群組指令：今日到期、本月到期、待續保、理賠中、本月統計
- 每日到期提醒排程（30/14/7/3/1/0 天）
- 通知紀錄及避免成功通知重複發送

## 重要限制
這是可部署的第一個工程版本，不是已替你註冊、部署或串接帳號的雲端成品。你必須自行設定資料庫、網域/主機及 LINE Developers 金鑰。此版的保單/理賠附件欄位已預留，但尚未提供檔案上傳介面；續保狀態、保障明細與理賠付款明細的完整編輯頁面也需在下一個開發迭代補齊。不要直接匯入真實客戶資料做正式營運，先完成安全檢測與備份測試。

## 本機安裝
需求：Node.js 20+、PostgreSQL 14+。

1. 解壓縮專案並進入資料夾。
2. 複製 `.env.example` 為 `.env`。
3. 填入 `DATABASE_URL`、`APP_SECRET`、`ADMIN_USERNAME`、`ADMIN_PASSWORD`。
4. 安裝依賴：`npm install`
5. 建立資料表：`npx prisma db push`
6. 啟動：`npm run dev`
7. 開啟 `http://localhost:3000` 登入。

正式環境請使用強密碼及至少 32 字元的隨機 APP_SECRET、CRON_SECRET。不要將 `.env` 上傳 Git。

## LINE 官方帳號群組設定
1. 進入 LINE Developers Console，選擇與現有 LINE 官方帳號連結的 Messaging API Channel。
2. 取得 Channel access token（長期）及 Channel secret，填入環境變數：
   - `LINE_CHANNEL_ACCESS_TOKEN`
   - `LINE_CHANNEL_SECRET`
3. 在 Messaging API 設定頁開啟允許 Bot 加入群組（Allow bot to join group chats）。
4. 建立一個新的私人 LINE 群組，只加入自己及必要管理者。
5. 將官方帳號加入該群組。
6. 部署後將 Webhook URL 設為 `https://你的網域/api/line/webhook`，開啟 Use webhook 並按 Verify。
7. 在群組發送一則訊息。Webhook 會自動將 groupId 寫入 LineGroup 資料表。
8. 將 `LINE_GROUP_ID` 設為資料庫記錄的 groupId，重新部署。
9. 在群組輸入「今日到期」測試指令。

Webhook 必須使用 HTTPS。不可將 token 貼在聊天或 LINE 群組。

## 每日排程
`/api/cron/reminders` 需要 HTTP Header：
`Authorization: Bearer <CRON_SECRET>`

`vercel.json` 內建每日 UTC 01:00（台灣時間 09:00）排程。Vercel Cron 在不同方案可能有執行頻率限制；若方案不支援，使用主機的 cron 或 GitHub Actions 定時呼叫此 URL。請先手動測試：
`curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://你的網域/api/cron/reminders`

提醒邏輯只對有效保單執行。每個保單、提醒天數、到期日組合有唯一紀錄；成功發送後不會重複發送，失敗可在下一次排程重試。

## 部署至 Vercel + Neon/Supabase PostgreSQL
1. 將專案放入自己的 GitHub repository（不要提交 `.env`）。
2. 建立 PostgreSQL 資料庫（例如 Neon 或 Supabase），複製連線字串。
3. 在 Vercel Import Git Repository。
4. 設定所有環境變數：`DATABASE_URL`、`APP_SECRET`、`ADMIN_USERNAME`、`ADMIN_PASSWORD`、`LINE_CHANNEL_ACCESS_TOKEN`、`LINE_CHANNEL_SECRET`、`LINE_GROUP_ID`、`CRON_SECRET`、`APP_URL`。
5. Build command 使用 `npx prisma generate && next build`（package script 已設定）。
6. 部署後執行一次 `npx prisma db push`（建議透過安全的 CI migration job 執行，不要在每次 request 執行）。
7. 設定 LINE Webhook URL，完成 Verify。
8. 在 Vercel 確認 Cron 已啟用；測試提醒 API。

## 正式營運前必做
- 將管理者登入改成成熟的身分驗證方案，啟用 MFA。
- 將登入加入速率限制、CSRF 防護及安全事件監控。
- 加入檔案上傳服務（私有 bucket、病毒掃描、短效簽名 URL）。
- 對身分證字號等敏感欄位做欄位級加密或避免蒐集。
- 將資料庫、附件備份加密並定期演練還原。
- 依個資法及保險相關規範完成隱私告知、資料保存期限、刪除流程及存取控管。
- LINE 群組只傳送最少必要資訊；群組不應包含客戶本人或無權限者。
- 檢查 LINE Messaging API 的訊息配額與費用。
- 測試夏令時間/時區、月底、跨年、到期日及重複排程。
- 請由熟悉 Next.js、Prisma 及資安的工程師做正式上線前程式碼審查。

## v2 升級內容（本次）
- 客戶新增時產生有效 24 小時的一次性六位數 LINE 綁定碼；客戶在官方帳號傳送「綁定 123456」後綁定 LINE userId。
- 客戶一對一傳送「我的保單」或「到期日」，只回覆該 LINE userId 已綁定客戶的有效保單；不會在管理群組回傳個人保單資料。
- 客戶可傳送「解除綁定」取消 LINE 對應。
- 同一張保單可勾選多個附加／組合險種；新增保單可同時建立車輛與車牌資料。
- 管理者可下載保單 CSV、上傳 CSV 批次匯入保單（需登入）。
- 保留管理群組續保通知及「今日到期／本月到期／待續保／理賠中／本月統計」指令。

### v2 LINE 客戶綁定操作
1. 管理者先在 APP「客戶」新增客戶，將該客戶的六位數綁定碼透過已核實的聯絡方式交給本人。
2. 客戶加入 LINE 官方帳號，傳送 `綁定 123456`。
3. 綁定成功後，客戶傳送 `我的保單` 或 `到期日`，系統只查詢並回覆該客戶資料。
4. 客戶傳送 `解除綁定` 可取消對應；重新綁定可在 APP 客戶清單按「產生／重設」產生新的限時綁定碼。
5. 綁定碼屬於個人驗證憑證，不可張貼在群組；交付前請先確認客戶身分。

## 目前版本的功能邊界
本版已有可執行的客戶、保單、理賠新增與查詢、LINE 群組接收/指令回覆及自動到期通知。尚未完成：
- 保單及理賠附件實際上傳/預覽（需設定私有物件儲存服務）
- 保單保障明細逐項 CRUD
- 理賠案件狀態更新、核定/實付金額編輯及付款明細 CRUD
- 客戶/保單/理賠編輯與刪除 UI
- Excel 匯入（目前提供保單 CSV 匯入／匯出，尚未提供 Excel 原生格式）、完整報表、全文搜尋
- 登入 MFA、完整稽核及資料匯出刪除工具

因此此專案目前仍屬部署測試版。上線前必須完成資料庫 migration、資安檢測、備份還原測試及 LINE 真實帳號驗收；不可將未驗收版本直接視為正式營運系統。


## v2 部署更新注意事項
- 本版新增 Customer.lineUserId、lineBindingCode、lineBindingExpiresAt 欄位。既有資料庫請在部署前執行 `npx prisma db push`，或依團隊 migration 流程套用 `prisma/migrations/20261201090000_line_customer_binding/migration.sql`。
- 新版保單 CSV 匯入／匯出只適用本系統欄位格式；匯入前請先備份資料庫，並先用少量測試資料驗證。匯入會依客戶姓名及電話嘗試配對，無法配對時會建立新客戶；請避免同名同電話資料。
- `LINE_CHANNEL_ACCESS_TOKEN`、`LINE_CHANNEL_SECRET`、`APP_SECRET`、`CRON_SECRET` 僅能放在部署平台的 Secret/Environment Variables，不可傳送到聊天或提交 Git。
- 本次沒有替你部署到公開網址，也沒有連接或修改你的 LINE 官方帳號；需由帳號持有人提供 Vercel、PostgreSQL 與 LINE Developers 的正式設定並完成驗收。


## V3 AI 業務總管升級說明（2026-12-15）

本版沿用 V2 的 Next.js + PostgreSQL + LINE Messaging API 架構，新增：
- AI 總覽首頁入口與待辦工作頁。
- 語音交辦（瀏覽器 Web Speech API，建議使用最新版 Chrome／Edge；裝置及瀏覽器需允許麥克風）。
- 文字交辦與待辦資料庫（AssistantTask）。
- 待辦完成狀態更新。
- 手機瀏覽器可加入主畫面，作為 PWA 入口（目前尚未封裝上架原生 iOS／Android 商店）。

### V3 升級資料庫
部署既有專案時，先備份 PostgreSQL，再執行：
```bash
npm install
npx prisma generate
npx prisma db push
npm run build
```

### 重要：目前功能邊界
此版已實作語音轉文字（由瀏覽器支援）及待辦新增／完成。尚未連接大型語言模型 API，因此不會假稱能完整理解所有自然語言或自動替你執行保險交易。日期解析目前僅支援「今天／明天／後天」及「X點」的基本格式。AI 文件 OCR／保單條款分析、客戶語意查詢、行事曆雙向同步、LINE 一對一身分綁定及群組自動通知，仍需後續串接與實測。

### 個資安全
- 不要把 LINE Channel Secret、Access Token、資料庫密碼或 APP_SECRET 貼在聊天中。
- 正式上線前需設定 HTTPS、強密碼、資料庫備份、個資存取紀錄及敏感欄位加密。
- 客戶透過 LINE 查詢前必須完成本人身分綁定；群組只傳送不含敏感個資的工作提醒，不在群組揭露保單或理賠細節。
