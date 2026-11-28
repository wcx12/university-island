# 狼二夏的 MiniMax 服务

GitHub Pages 上的角色面板向这个 Cloudflare Worker 发送 `POST /api/wolf-chat`。Worker 补上人物设定，再从服务端调用 MiniMax。它取最近六条对话，只将角色回复交还给网页。服务不保存对话。

## 配置

本地预览可以直接使用 Node.js 24。将 `MINIMAX_API_KEY` 和 `MINIMAX_REGION` 注入服务进程的环境，再运行 `node local.mjs`。服务监听 `http://127.0.0.1:4331/api/wolf-chat`；本地网页通过浏览器的 `Origin` 请求头连接。密钥只在进程环境中读取。预览限额默认存到系统临时目录的 `university-island-wolf-budget.sqlite`。

在本目录内运行 Wrangler。线上用 `npx wrangler secret put MINIMAX_API_KEY` 添加与账号区域对应的密钥，随后用 `npx wrangler deploy` 部署。开发时可把密钥写入本目录已忽略的 `.dev.vars`，执行 `npx wrangler dev --local`。本地预览使用 `http://127.0.0.1:8787/api/wolf-chat`。公开页面使用部署返回的 HTTPS 地址加上 `/api/wolf-chat`。

`wrangler.toml` 默认选用国内区和 MiniMax-M3.1-Flash。`MINIMAX_REGION` 可以设为 `cn`（api.minimax.cn）、`global`（api.minimax.io）或 `cn-legacy`（api.minimaxi.com）。`MINIMAX_MODEL` 可按账号权限调整。每次请求的生成上限是 512 tokens，包含思考。模型的思考内容不会转给访客。

全站每天最多发起 100 次模型请求，每个访客 IP 每天最多 15 次，UTC 零点重置。可以在配置里调整 `WOLF_DAILY_LIMIT` 和 `WOLF_IP_DAILY_LIMIT`。设为 0 会暂停模型调用。SQLite Durable Object 只保存请求计数和按日变更的访客标识。

使用 Node.js 24 执行 `node --test budget.test.mjs worker.test.mjs` 验证接口、模拟响应与限额。

[MiniMax 国内接口说明](https://platform.minimax.cn/docs/api-reference/text-openai-api) · [MiniMax 海外接口说明](https://platform.minimax.io/docs/api-reference/text-openai-api) · [Cloudflare Durable Objects 存储](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)
