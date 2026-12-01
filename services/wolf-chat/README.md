# 大学岛居民聊天服务

GitHub Pages 上的角色面板向这个 Cloudflare Worker 发送 `POST /api/wolf-chat`。Worker 根据 `resident` 区分狼二夏（默认）、sun123zxy 和十一号（`eleven`），带上对应人物设定与当前地点，从服务端调用 MiniMax。请求最多包含最近六条对话，服务不保存对话。十一号支持食堂（`canteen`）、学创中心（`center`）、球场（`court`）和健身房（`gym`）。

## 配置

本地预览可以直接使用 Node.js 24。将 `MINIMAX_API_KEY` 和 `MINIMAX_REGION` 注入服务进程的环境，再运行 `node local.mjs`。服务监听 `http://127.0.0.1:4331/api/wolf-chat`。本地网页通过浏览器的 `Origin` 请求头连接。密钥只在进程环境中读取。

在本目录内运行 Wrangler。线上用 `npx wrangler secret put MINIMAX_API_KEY` 添加与账号区域对应的密钥，随后用 `npx wrangler deploy` 部署。开发时可把密钥写入本目录已忽略的 `.dev.vars`，执行 `npx wrangler dev --local`。本地预览使用 `http://127.0.0.1:8787/api/wolf-chat`。公开页面使用部署返回的 HTTPS 地址加上 `/api/wolf-chat`。

`wrangler.toml` 默认选用国内区和 MiniMax-M3.1-Flash。`MINIMAX_REGION` 可以设为 `cn`（api.minimax.cn）、`global`（api.minimax.io）或 `cn-legacy`（api.minimaxi.com）。`MINIMAX_MODEL` 可按账号权限调整。狼二夏的生成上限是 512 tokens，sun123zxy 和十一号为 2048 tokens，包含思考。网页只显示角色台词。

每条有效消息都会发往 MiniMax。若供应商限流，服务向网页返回 HTTP 429，并转交 MiniMax 提供的重试时间。

使用 Node.js 24 执行 `node --test worker.test.mjs` 验证接口与模拟响应。

[MiniMax 国内接口说明](https://platform.minimax.cn/docs/api-reference/text-openai-api) · [MiniMax 海外接口说明](https://platform.minimax.io/docs/api-reference/text-openai-api)
