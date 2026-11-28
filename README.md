# 大学岛 · University Island

在王晨旭的大学岛上开车逛八个地点，去教学楼翻课程作业，在研究工作室看毕设和论文，也可以把车停在北湖边看白石拱桥。

[进入大学岛](https://wcx12.github.io/university-island/zh/) · [English](https://wcx12.github.io/university-island/) · [TF-VPR 看图找地点](https://wcx12.github.io/university-island/zh/#photo-hunt)

## 本地预览

在仓库根目录运行以下命令。构建使用 Node.js 24，预览可用 Python 3 启动静态服务器。

```sh
npm ci --prefix harbor
npm run build --prefix harbor
python -m http.server 4330 --bind 127.0.0.1 --directory dist
```

打开 [本地中文版](http://127.0.0.1:4330/zh/)。选择目的地后可以用 WASD 或方向键驾驶，也可以右键点路面。停车后按 E 参观。

## 修改与发布

地点、课程与作品的中英文资料在 `harbor/university/content.js`，岛形与道路在 `harbor/university/geography.js`，地图样式和照片在 `assets/harbor/`。原始作品、论文和简历链接到个人主页或相应项目。

推送到 `main` 后，GitHub Actions 会构建中英文版本并发布到 GitHub Pages。工作流见 [.github/workflows/pages.yml](.github/workflows/pages.yml)。
