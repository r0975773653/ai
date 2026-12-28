# 共用模組

聚會遊戲共用的開房、加入、發身分、投票、戰績。範例：`../undercover/`。

- `core.js`：`Room`（規則基底，繼承後覆寫 `act`、`cmd`、`auto`、`pub`、`each`、`secret`、`reset`）、`Vote`（開票與平手）、`cleanPlay`／`tally`（戰績）。純邏輯，可用 node 測。
- `net.js`：連線。`secret(p)` 的內容與玩家的動作只有主持人和該玩家解得開；`pub()`、`each()` 所有人都看得到。
- `app.js`：`Party.run({ id, title, logo, Engine, cfg, options, ready, start, lobby, screens })`。
  - `screens[階段](C)` 回傳 `{ key, build }`，`build()` 回傳 `{ body, bar, patch }`；key 不變時只呼叫 `patch`。
  - `C`：`V` 公開內容、`X` 我的祕密、`me`、`host`、`playing`、`act(動作, 不限階段)`、`cmd`、`pend(type)`、`name(id)`、`peek`（按住才看得到）、`ballot`（投票）、`stop`、`endBar`、`endLinks`。
- `style.css`：配色與元件。

規則
- 換階段一律用 `to()`，結束用 `finish()`，戰績就會存進每支手機。
- 主持人的手機就是伺服器，狀態 `s` 必須是純資料（會存檔）。
- 新遊戲把 `id` 加進 `app.js` 的 `TITLES`。
- 改了檔案，把每個遊戲 `index.html` 裡對應的 `?v=` 加一。
- 本機測試連 `ws://127.0.0.1:9001`、`9002`。
