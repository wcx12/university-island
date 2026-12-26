# 大学岛 · University Island

在王晨旭的大学岛上开车、骑行或步行逛八个地点，约狼二夏一起烤肉，或到学习与创新中心找 sun123zxy 试一手九莲宝灯。

[放学以后的几条路](CAMPUS-LIFE.md)收录了[一袋橘子](https://wcx12.github.io/university-island/zh/#orange-walk)、[长椅四行诗](https://wcx12.github.io/university-island/zh/#reading-garden)、[书店摄影委托](https://wcx12.github.io/university-island/zh/#campus-post)、黑板接力、黄花园来信和[毕业三帧](https://wcx12.github.io/university-island/zh/#last-roll)的地图与阅读版入口。

[进入大学岛](https://wcx12.github.io/university-island/zh/) · [English](https://wcx12.github.io/university-island/) · [和狼二夏聊聊](https://wcx12.github.io/university-island/zh/#lang-er-xia) · [TF-VPR 看图找地点](https://wcx12.github.io/university-island/zh/#photo-hunt)

[下课以后](https://wcx12.github.io/university-island/zh/#after-class)从教学楼的草稿桌开始。可以带着纸到学创中心主持讨论，去图书馆试一轮论文推荐，或在校门口改道去吃饭、见朋友、到北湖坐一会儿。回到小窝，用钥匙开门、打开台灯、坐到桌前，挑一样随身物件留到下次。毕业行李箱里也能装进自己留下的纪念物。

校外住所采用洛杉矶 Hillside 私宅的设计。从[落客门廊](https://wcx12.github.io/university-island/zh/#hillside-arrival)开门，沿地面铜线走进树庭。可以在[客厅沙发](https://wcx12.github.io/university-island/zh/#hillside-sofa)坐下放音乐，到[池边日床](https://wcx12.github.io/university-island/zh/#hillside-daybed)躺到蓝调时刻，或到[私人影院](https://wcx12.github.io/university-island/zh/#hillside-cinema)放映晨旭的谱聚类课程动画。在[主卧床边](https://wcx12.github.io/university-island/zh/#hillside-bed)可以躺下休息，清晨醒来后自己拉开纱帘。[住宅图集](https://wcx12.github.io/university-island/zh/#visit-home)可与[室内团队的实景画册](https://www.massbeverly.com/static/pdf/Hillside.pdf)对照。

[放学手记](https://wcx12.github.io/university-island/zh/#evening-journal)能为选中的地点指路。物件、草稿上的实际路线和自己写下的回忆保存在当前浏览器。无法显示 3D 时，可以从同一入口用文字走完这个傍晚，沿用同一份存档。

[近看主角](https://wcx12.github.io/university-island/zh/#protagonist)可以切换步行、骑行和驾驶。点「暂停动作」能定格在某一步，拖动模型可以从侧面看鞋底落地，也可以切到特写看脸。

[到学校食堂找十一号](https://wcx12.github.io/university-island/zh/#meet-eleven-canteen)，把桌上的烤串挪一挪，给他的餐盘腾个位置。你也可以[约他去半场打球](https://wcx12.github.io/university-island/zh/#meet-eleven-court)，或去学创中心从不同的初始状态放开单摆，看摆角和动量如何在相图上留下轨迹。[十一号的名片与对话](https://wcx12.github.io/university-island/zh/#eleven)

[打开 sun123zxy 的名片](https://wcx12.github.io/university-island/zh/#sun123zxy)可以与他自由对话、访问他的 GitHub。[去九莲牌桌](https://wcx12.github.io/university-island/zh/#play-sun123zxy)可以在学习与创新中心东侧和他一起摸牌。先从一万到九万任挑一张，再换掉手里的一张五万，试试哪几张还能和。坐在牌桌边聊天时，他能看到你正在试的那手牌。

[论文实验桌](https://wcx12.github.io/university-island/zh/#nine-gates-lab)可以摆出 6、9 或 12 种点数下的八类全听牌型。先试九点数的 B 型，点六，再切换每种牌的张数限制，就能看到四张全在手里时所缺的第五张。也可以从广义九莲取走一组顺子，试试哪些点数还能和。游戏依据 Shubin Xue 和 Xingyu Zhong 的预印本 [Beyond Nine Gates](https://arxiv.org/abs/2611.06944)。

## 本地预览

在中文预览地址后加上 `#follow-campus`，从教学楼沿自行车道出发。按 M 打开地图，在「校园漫步」里选择路线。跟随视角可以向上拖动或按 I 看楼顶，按 C 回正。

也可以直接用 `#walk-gate`、`#walk-residence`、`#walk-science`、`#walk-books` 或 `#walk-track` 步行抵达校门、学生公寓、理学楼、校园书店和操场。这些建筑按岛上的空间重新设计。公寓和书店等新增楼房展示外观与窗内陈设，新增的操场可以绕圈，八处个人经历仍保留原有入口。

在仓库根目录运行以下命令。构建使用 Node.js 24，预览可用 Python 3 启动静态服务器。

```sh
npm ci --prefix harbor
npm run build --prefix harbor
python -m http.server 4330 --bind 127.0.0.1 --directory dist
```

打开 [本地中文版](http://127.0.0.1:4330/zh/)。可以开车、骑自行车或步行，用 WASD、方向键或右键点路面前进。途中可以原地换交通方式，到站按 E 参观。

主角展台可以切换 2D 设定与 3D 模型，拖动旋转、滚轮或双指缩放。选步行能试站立、走路、跑步、挥手、看表和伸懒腰。点「去岛上体验」会用当前出行方式从教学楼前出发。分享展台地址会保留全景、特写和出行方式。

步行时点左上角头像打开动作菜单。按住 Shift 加速，或按 R 切换跑步。按 H 挥手，路边的同学会停下来回应，遇见狼二夏也可以直接打招呼。按 B 查看腕表上的本地时间，按 X 伸懒腰。第一人称手动看表会短暂移向左腕，拖动视角可打断，启用减少动态效果后视角保持不动。

在「出行与视角」里选「跟随」或按 G，可以近距离看自己。拖动或按 I、J、K、L 环顾，按 C 回正，按 G 回到俯视。牌桌、烤桌等现场互动会临时使用便于操作的镜头。音效默认关闭，打开扬声器按钮后可以听到脚步、自行车、汽车和北湖的声音。

点出行工具旁的「第一人称」或按 P，可以从主角自己的眼睛看路。步行用 WASD 移动，拖动画面环顾，手机用方向按钮和滑动操作。骑车和开车时也能转头。点「俯视」或再按 P 回到原来的画面。[第一人称出发](https://wcx12.github.io/university-island/zh/#first-person)。

点「狼二夏视角」或按 V，可以从他的眼里看自己步行、骑车或开车。再点一次或按 V 回到俯视。[从狼二夏的视角出发](https://wcx12.github.io/university-island/zh/#second-person)。

在地点附近按 3 下车步行。点地图上的小标记可以走到物件旁，靠近后按 F 或点操作按钮。[从火炉火店外出发](https://wcx12.github.io/university-island/zh/#play-grill)可以在门口取号，看前面的食客进店，叫号后走到烤桌，亲手点三块肉翻面。麻辣渔夫可以在窗口选辣度，到鱼桌上吃鱼。两家店的印章保存在小窝书桌的同一张明信片上。

从地图上选目的地后，路面的箭头会指向出发方向和前方路口的出口。火炉火的等位号票会随身携带，叫到时可以点票根选回店路线。和狼二夏一起来吃饭时，等他走到桌边，可以邀请他坐对面，再挑一块已经翻熟的肉夹给他。

只有在主动开启碰碰车玩法后，开车或骑车碰到狼二夏、sun123zxy 或火炉火门口等位的客人，可以把他们弹起来。车速会影响弹跳的高度和距离。打开[和狼二夏玩碰碰车](https://wcx12.github.io/university-island/zh/#bumper-ride)，按住前进就能试一次。人物落地后会接着散步、上桌或排队。

北湖岸边的观察点可以拍鸭群、游鱼和羊驼，收齐三张后能保存三联照。学习与创新中心的黑板上可以选座位解六人问题，教学楼前可以沿图论模型连出一条哈密顿路径。图书馆外的目录柜可以按主题抽荐读卡，翻过「图模型」卡片可以读到晨旭对第一个实验室项目的回忆。研究工作室的照片台可以领取 TF-VPR 线索。

在「岛上人物」里可以联系狼二夏或约见。他从当天对应的地点出发，会散步、停下思考和扶墨镜。小地图上的金色菱形标出他的位置。靠近按 T 选择「一起走走」即可结伴，再次交谈可以告别。同一次进岛期间关掉再打开聊天，记录会保留，他也能接着聊一起烤肉的事。刷新页面会开始一次新对话。

聊天服务在 `services/wolf-chat/`。每次发送时，服务端会把角色设定、最近的对话和新问题传给 MiniMax。密钥存放在服务端的 `MINIMAX_API_KEY` 中。GitHub Pages 构建只读取公开地址变量 `WOLF_CHAT_ENDPOINT`。本地纯静态预览未设置这个变量时使用预写台词。更改仓库变量后，重新运行 Pages 发布工作流即可启用新地址。

## 修改与发布

地点、课程与作品的中英文资料在 `harbor/university/content.js`，岛形与道路在 `harbor/university/geography.js`，地图样式和照片在 `assets/harbor/`。原始作品、论文和简历链接到个人主页或相应项目。

推送到 `main` 后，GitHub Actions 会构建中英文版本并发布到 GitHub Pages。工作流见 [.github/workflows/pages.yml](.github/workflows/pages.yml)。
