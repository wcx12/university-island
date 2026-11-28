# 大学岛 · University Island

在王晨旭的大学岛上开车逛八个地点，找狼二夏聊数学，或到北湖看看鸭舍和岸边的羊驼。

[进入大学岛](https://wcx12.github.io/university-island/zh/) · [English](https://wcx12.github.io/university-island/) · [和狼二夏聊聊](https://wcx12.github.io/university-island/zh/#lang-er-xia) · [TF-VPR 看图找地点](https://wcx12.github.io/university-island/zh/#photo-hunt)

## 本地预览

在仓库根目录运行以下命令。构建使用 Node.js 24，预览可用 Python 3 启动静态服务器。

```sh
npm ci --prefix harbor
npm run build --prefix harbor
python -m http.server 4330 --bind 127.0.0.1 --directory dist
```

打开 [本地中文版](http://127.0.0.1:4330/zh/)。选择目的地后可以用 WASD 或方向键驾驶，也可以右键点路面。停车后按 E 参观。

在「岛上人物」里可以直接聊天，也可以开车去找狼二夏，靠近后按 T。每次进岛时，游戏按北京时间选择他这次出现的地点。预写对话可直接使用。接好聊天服务后，访客还可以选择开启 MiniMax，让狼二夏即兴回答。开启后最近两轮对话和新问题会经大学岛的服务端发送给 MiniMax，关闭即可回到预写对话。

聊天服务在 `services/wolf-chat/`。MiniMax 密钥放在该服务的 `MINIMAX_API_KEY` 密钥设置中。GitHub Pages 构建只读取公开地址变量 `WOLF_CHAT_ENDPOINT`，未设置时显示预写对话。更改仓库变量后，重新运行 Pages 发布工作流即可启用新地址。

## 修改与发布

地点、课程与作品的中英文资料在 `harbor/university/content.js`，岛形与道路在 `harbor/university/geography.js`，地图样式和照片在 `assets/harbor/`。原始作品、论文和简历链接到个人主页或相应项目。

推送到 `main` 后，GitHub Actions 会构建中英文版本并发布到 GitHub Pages。工作流见 [.github/workflows/pages.yml](.github/workflows/pages.yml)。
