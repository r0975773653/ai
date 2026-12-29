# 共用模組

聚會遊戲共用的開房、加入、發身分、投票、戰績。範例：`../undercover/`。

- `core.js`：`Room`（規則基底，繼承後覆寫 `act`、`cmd`、`auto`、`pub`、`each`、`secret`、`reset`）、`Vote`（開票與平手）、`cleanPlay`／`tally`（戰績）。純邏輯，可用 node 測。
- `net.js`：連線。`secret(p)` 的內容與玩家的動作只有主持人和該玩家解得開；`pub()`、`each()` 所有人都看得到。
- `app.js`：`Party.run({ id, title, logo, sub, Engine, cfg, options, ready, start, lobby, screens })`。
  - `screens[階段](C)` 回傳 `{ key, build }`，`build()` 回傳 `{ body, bar, patch }`；key 不變時只呼叫 `patch`。
  - `C`：`V` 公開內容、`X` 我的祕密、`me`、`host`、`playing`、`act(動作, 不限階段)`、`cmd`、`pend(type)`、`name(id)`、`peek`（按住才看得到）、`ballot`（投票）、`stop`、`endBar`。
- 電腦玩家：規則設 `static bots = true` 就會在大廳出現「加電腦」。覆寫 `wait(p)`（該不該動、想幾毫秒）和 `move(p)`（回傳動作，格式和真人一樣）；要說話用 `speak(id, 必說, [補充…], now)`，長度依大廳選的秒數，只有主持人的裝置出聲，畫面用 `C.chat()` 顯示。電腦只能用 `secret()` 和公開資訊決定，不可偷看。沒設 `bots` 的遊戲會先把電腦收起來，換回來再放出來。
- `Core.pack`／`unpack`：換遊戲時打包房間。所有遊戲共用同一間房（同一個頻道、同一份存檔），主持人換頁後其他手機自動跟上。
- `../play/`：總入口。沒進房時是選遊戲的主畫面；在房間裡是等主持人選下一款的大廳。
- `back.js`、`back.css`：左上角的返回和手機返回鍵，各款共用。主持人返回時帶全場回大廳，玩家只離開自己，房間都留著。
- `pics.js`（要傳圖片才載入）：`C.pics.add(檔案)` 縮小、加密、上傳，回傳 `{ id, k }`；`C.pics.img({ id, k }, 替代文字)` 顯示。`k` 是金鑰，只放 `secret()`；規則要有 `pics()`，回傳還在用的代號。範例：`../bluff/`。
- 規則可加 `screen()`：主持裝置只當大螢幕時看得到的內容。
- `style.css`：配色與元件。
- `fx.js`、`fx.css`：特效。`app.js` 換畫面時呼叫 `Fx.show`，依 class（`.win`、`.res`、`.plate`…）決定演什麼；要另外加就用 `Fx.boom(元素, 種類)`。特效不可洩漏祕密：祕密牌、夜晚、投票時每支手機要一樣。系統開「減少動態」就全部關掉。
- `live.js`：首頁主視覺會動。同一張 `hero.webp`，在 `PARTS` 圈出要動的部位和動法；換圖就要跟著改座標。
- `../stare/`：用到鏡頭，頁面有 CSP，只准連自己的網站和中繼站；中繼站換網址時那裡也要改。
- `C.rt(內容)`／`rt(內容, C)`：不存檔的即時小訊息（對時、即時分數），一秒一次以內。範例：`../piano/`，聲音只從主持人的裝置出，其他手機和主持人對時後各自畫黑塊；拍子的時間是事先量好的，加歌要重新量。
- `../year/`：這首哪一年。`years.js` 是逐首查證過的首次發行年份（和 `../song/songs.js` 的年份不同時以這裡為準），影片編號沿用 `../song/songs.js`；`juke.js` 在主持人的裝置放歌，猜的時候蓋住影片。
- `hero.css`：首頁主視覺，圖放各遊戲的 `hero.webp`（1:1、不放字）。

規則
- 換階段一律用 `to()`，結束用 `finish()`，戰績就會存進每支手機。
- 主持人的手機就是伺服器，狀態 `s` 必須是純資料（會存檔）。
- 新遊戲加進 `app.js` 的 `GAMES`，就會出現在「選遊戲」。`options` 的設定在大廳調整。
- 改了檔案，把每個遊戲 `index.html` 裡對應的 `?v=` 加一。
- 本機測試連 `ws://127.0.0.1:9001`、`9002`。
