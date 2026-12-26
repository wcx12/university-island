# 大学岛 · 放学以后的几条路

[从大学岛出发](https://wcx12.github.io/university-island/zh/) · [只用文字游玩](https://wcx12.github.io/university-island/zh/?view=read#evening-journal) · [English](https://wcx12.github.io/university-island/)

## 今天想去哪儿

| 想做的事 | 到岛上试试 | 阅读版 |
| --- | --- | --- |
| 帮同学带两个橘子 | [一舍楼下](https://wcx12.github.io/university-island/zh/#orange-walk) | [带一袋橘子](https://wcx12.github.io/university-island/zh/?view=read#orange-walk) |
| 找一张空长椅，坐下留一句话 | [图书馆花园](https://wcx12.github.io/university-island/zh/#reading-garden) | [长椅四行诗](https://wcx12.github.io/university-island/zh/?view=read#reading-garden) |
| 接一封摄影委托 | [书店留言板](https://wcx12.github.io/university-island/zh/#campus-post) | [挑一张底片](https://wcx12.github.io/university-island/zh/?view=read#campus-post) |
| 和三个同桌接着画 | [学创黑板](https://wcx12.github.io/university-island/zh/#chalk-circle) | [黑板接力](https://wcx12.github.io/university-island/zh/?view=read#chalk-circle) |
| 收好高中岛的毕业明信片 | [打开收件页](https://wcx12.github.io/university-island/zh/#huanghuayuan) | [黄花园来信](https://wcx12.github.io/university-island/zh/?view=read#huanghuayuan) |
| 选出三帧大学记忆 | [给毕业留三帧](https://wcx12.github.io/university-island/zh/#last-roll) | [挑选、试排、下载](https://wcx12.github.io/university-island/zh/?view=read#last-roll) |

英文入口使用同样的片段，例如 [Four benches](https://wcx12.github.io/university-island/#reading-garden) 和 [The last roll](https://wcx12.github.io/university-island/?view=read#last-roll)。在同一个浏览器和网站内切换语言，可以接着上次的进度走。

### 一袋橘子

从「手记 → 找个朋友」出发。选图书馆或半场，看看对面还有谁没到。到场后可以当场分橘子，或给晚来的人留一个。回一舍讲完你看到的事，再翻开手记里的橘皮书签。两条路各留第一次的书签，重走可以听见另一种回答。去图书馆送过橘子，东边长椅上的书也会记得。

### 长椅四行诗

从「手记 → 教室和实验桌」去柳树下。坐下翻书，在两句话里挑一句。每一处都可以慢跑到下一张椅子，或按「直接到下一处」。中途离开，从入口回来会从还没写的一行继续。四句写好后点「翻看四行诗」可以下载 1200 × 1440 的插图诗页。改一行，纸上的小景也跟着变。改写会更新这份草稿，想保留上一版可先下载。

### 书店的六个取景框

狼二夏在意图书馆的灯和书架，十一号想看火炉火的小火苗和屋顶那对排风帽，钟星宇想记下黑板上的线和围桌的人。选一位和一个角度再出发。取景时，两个排风帽都要入镜，拍围桌要把三位同学都拍进去。没拍中可以重新取景。交片后可以保留回信，挑照片排一张合影。阅读版可以从现有底片完成委托。留言板的故事都在本地运行。

### 黑板接力

在六个座位中挑一组相连的三个点，把另一种关系的三角形交给同桌。也可以反过来开局。卡住时听听桌边同学的提示。两种起手各留第一张拓印，手记中可以下载。

### 黄花园来信和毕业页

在[高中岛](https://wcx12.github.io/highschool-island/#read)主动导出明信片，再打开大学岛的收件页，选择本地文件、预览、确认。明信片为明文，分享文件前请自己检查内容。收件页只接收约定的第 1 版 JSON，大小最多 12 KiB，正文最多 240 个 Unicode 码点。看到预览时仍然可以取消。没有来信也可以在大学岛完成毕业。

毕业页有到校、中间、离开三帧。先试排，再确认。可以把已确认的叶色、路线、黑板画、书签、照片或合影放进相应位置，也可恢复自动排版。毕业相片不会印入明信片正文和私人手记。毕业行李的选择和毕业相片的排版分开保存。

## 操作与数据

- 打开放学手记选路线。方向键可以在路线建议间移动。靠近地面标记时，点击提示或按 F。选了小跑后仍可按停。想找十一号，晨光先看健身房，白天和暮色先看食堂，夕阳看半场，夜晚看学创中心。也可以在见面地点直接约他。
- 新内容使用分开的本地记录。清理浏览器网站数据会清掉这些记录。换设备前可把喜欢的图片保存下来，PNG 仅供查看。明信片有单独的导入协议。
- 橘子与诗页遇到写入失败会提示临时状态，释放空间后可重试。别的标签页已修改同一份进度时，会保留已写入的数据。遇到不认识的版本会保护原记录。
- 站点链接只定位玩法。正文、照片、选择记录和本机书签不会随链接发给别人。没有向其他岛写入本地存储的步骤。

## 验证与复现

在仓库根目录使用 Node.js 24。按 [README](README.md) 安装依赖、构建并启动 4330 端口的本地预览。在另一个 PowerShell 窗口运行下列命令。首次使用需要在 `harbor` 目录执行 `npx --no-install playwright install chromium`。云端还会按 [Pages 工作流](.github/workflows/pages.yml) 在项目子路径复测。测试使用独立浏览器上下文和临时示例数据。每次指定全新的输出目录，避免覆盖原有实拍。

```powershell
node --test
npm --prefix harbor run build
$site = 'http://127.0.0.1:4330/'
npm --prefix harbor run smoke -- $site
$root = 'output/playwright/campus-' + (Get-Date -Format yyyyMMdd-HHmmss)
$env:SAMPLES = '32'
node harbor/scripts/landscape-audit.mjs $site "$root/land"
node harbor/scripts/garden-audit.mjs "$root/gardens"
node harbor/scripts/print-camera.mjs $site "$root/camera"
node harbor/scripts/postcard-journey.mjs $site "$root/mail"
node harbor/scripts/chalk-audit.mjs $site "$root/chalk"
node harbor/scripts/roll-audit.mjs $site "$root/roll"
node harbor/scripts/orange-audit.mjs $site "$root/orange"
node harbor/scripts/bench-audit.mjs $site "$root/benches"
$env:WORLD = '1'
$env:JOG = '1'
$env:PROFILES = 'touch'
node harbor/scripts/bench-audit.mjs $site "$root/benches-on-foot"
node harbor/scripts/orange-audit.mjs $site "$root/orange-on-foot"
```

`landscape-audit` 统计正常玩法镜头实际绘制的帧间隔、绘制调用与三角面。默认测试白天和暮色，桌面与手机尺寸。长椅特写脚本使用相同的地形生成器、光照和相机，隔离掉建筑与游玩界面；可把另一份已装依赖的检出目录作为第二个参数来核对旧场景。浏览器触控与尺寸模拟不代表实体手机的发热、显存和帧率。请在同一台电脑单独跑每次计时，保留原始 `measurements.jsonl`。

要分辨浏览器刷新抖动与地图绘制间隔，可以在单独的 PowerShell 窗口运行下面的长采样。全岛地图的目标是每秒 30 帧，步行跟随屏幕刷新。输出中的 `display` 记录浏览器相邻回调间隔，`samples` 每行依次记录相对起始时间、两次绘制间隔、期间回调次数、测量回调开始时与帧时间戳的差值、绘制调用数。时间单位为毫秒。

```powershell
$env:TRACE = '1'
$env:SIZES = '390x844'
$env:PERIODS = 'blue'
$env:VIEWS = 'map,walk-science'
$env:SAMPLES = '540'
$dest = 'output/playwright/pacing-' + (Get-Date -Format yyyyMMdd-HHmmss)
node harbor/scripts/landscape-audit.mjs 'http://127.0.0.1:4330/' $dest
```
