# 记忆里的北理工

从[大学岛](https://wcx12.github.io/university-island/zh/)进入地图，在“出行与视角”里选时段。宽屏可直接使用画质旁的时段菜单。选择“自动”后，每次进入和停留期间都会读取设备当前的本地时间。手选时段会在当前浏览器保存，无法存储时仍可在本页使用。

|设备时间|室外光照|地图纸色与文字|
|---|---|---|
|05:00 至 08:00 前|晨光|薄荷绿|
|08:00 至 16:00 前|薄荷晴天|薄荷绿|
|16:00 至 18:00 前|杏色夕阳|杏色|
|18:00 至 20:00 前|莓紫暮色|莓紫|
|20:00 至次日 05:00 前|深蓝夜晚|莓紫|

自动模式在时段边界换景。卧室入睡、醒来和泳池蓝调情节使用剧情光照，剧情结束后恢复原选择。阅读版不加载 3D 场景。校园路线延续个人记忆和想象的布局。北湖里的荷花、沿岸灯影和亭子参考了[北理工校园建设报道](https://bit.edu.cn/xww/lgxb21/03ba20c7c0d54a1cb84ecce2da9b2443.htm)。

## 逐项对照

下表文件默认位于 [harbor/university](harbor/university)。界面样式集中在 [campus-memory.css](assets/harbor/campus-memory.css)。

|序号|看哪里|改动和实现入口|
|---|---|---|
|01|人物近景|颧骨、鼻梁的暖高光和阴影过渡更柔和。hero-complexion.js|
|02|发束|减少密集噪点，拓宽顺发束的高光。hero-hair.js|
|03|表情|面颊着色、眼神和听歌时的微笑随动作变化。hero-rig.js、rock-wardrobe.js|
|04|同行者和同学|协调坐姿、人物比例与面部用色，远处同学保留轻量模型。neighborhood.js、class-change.js|
|05|衣料|肩袖和上衣加入布纹、暗褶，拉远时减弱细纹。ink.js、hero-limbs.js、hero-torso.js|
|06|轮廓|在转折处压暗细边，和人物共用渲染过程。ink.js|
|07|树冠|重排叶层的色块和叶缘笔触。campus-trees.js|
|08|林下|草地深浅变化，树旁加入成簇野花和草叶。ground-surfaces.js、verge.js|
|09|北湖|天空、岸边浅水、碎光和亭桥灯影联动，补荷花，调整鸭群与游鱼构图。lake-water.js、lake-bank.js、lake-bridge.js、world-lake-observation.js|
|10|道路|减弱沥青黑度和噪点，保留骑行道、斑马线辨识度。ground-surfaces.js|
|11|窗景|窗帘、书架和银杏、树、轨道小幅海报，点灯后保留轮廓。campus-glazing.js、campus-blocks.js|
|12|远景|区分地图和眼平视角的雾色、天空与远山。observer-sky.js|
|13|时段|设备时钟、双语菜单和手动偏好共同控制五段光照。campus-time.js、daylight.js|
|14|树下|斑驳光点随天色收暗，暂停动态时仍更新。verge.js|
|15|逆光|头发、肩部轮廓光取自场景主光方向。hero-hair.js、ink.js|
|16|室内|调整局部暖光，保留房间开关与剧情照明。hillside-evening-light.js|
|17|夜行|路灯光池、窗光、餐厅招牌分级，海岸水色随天空变化。scenery.js、building-finishes.js、neighborhood.js、coastal-water.js|
|18|微动|沿用秋叶，增加逆光尘点和草木轻摆，响应减少动态效果设置。campus-trees.js、verge.js|
|19|地图|路牌式地点标记，小屏保留编号，放大地图可用 Esc 收起。harbor/atlas.js、drive-activities.js|
|20|手记|浅横线纸、钢笔色留言和胶带照片，窄屏给关闭键留空。evening-markup.mjs|
|21|对话|狼二夏、十一号和 sun123zxy 的头像与颜色跟随角色发言，联网说明独立显示。campus-memory.css|
|22|地点|八个地点的色彩贯穿路牌、目录、详情页和现场卡片。harbor/atlas.js、field-activities.js|
|23|[一起听歌](https://wcx12.github.io/university-island/zh/#play-headphones)|屏幕近距离映亮两个人的脸和衣服，离开时清除。横屏小卡可收起。rock-visitor.js、rock-visitor-art.js、hero-complexion.js|
|24|[毕业回顾](https://wcx12.github.io/university-island/zh/#after-class)|装箱或还钥匙后展示校园、北湖或图论路线、屋内场景和留言。优先使用本地 3D 快照，其次使用阅读版拍过的对象，再回退到草稿路线或北湖景色。farewell.js、evening-journal.js、evening-text-walk.js|

## 回归检查

从 9f97c1a 接续 [60 项修订](REVIEW-60.md) 和摇滚演出。音乐、演出播放脚本和原有演出图片保持原样。新增的时段偏好使用独立的 university-island.campus-time 键。相册读取现有本地记录，无需重建存档。

- 在仓库根目录执行 `node --test` 和 `npm --prefix harbor run build`。本地 186 项测试通过。时段边界、禁用存储、剧情优先级与静止海水检查见 [campus-time.test.js](harbor/university/campus-time.test.js)。
- 将 dist 作为站点根目录提供服务后运行 `npm --prefix harbor run smoke -- http://127.0.0.1:4361/`。按本地服务修改端口。14 条浏览器流程覆盖三套纸色、画质和时段持久化、八处展览、草稿点选、存档恢复、毕业相册、摇滚演出等。
- 专项复查包括北湖三组动物各五时段拍照、五种尺寸下的演出小卡和重播、三种毕业选择、三位角色的双语对话框。对话仅检查界面，没有向线上聊天服务发送消息。
- 手机尺寸和触控由桌面 Chrome 模拟。结果不能代替低端真机的帧率、发热和长时间耗电测试。

## 六小时分轮复查

2026 年 12 月 26 日 10:59 至 16:59 UTC，每四分钟启动一轮独立的 Chrome 场景，轮间关闭浏览器。共 90 轮，中英文各 45 轮，12 种窗口尺寸，记录了 1174 个画面检查点。测试期间根据发现逐步修改程序并增加检查项，单轮使用独立浏览器上下文，没有对单页连续运行六小时的内存占用作结论。

|观察|调整与复查|
|---|---|
|第 11、15 轮，展开的小地图挡住部分控制区|调整横竖屏展开位置，Esc 可收起，成功右键选路后自动收起。五种尺寸复测。|
|第 17 轮，阅读版拍照后回顾仍显示草稿|兼容只保存对象编号的旧记录。补充阅读版拍照再进相册的常驻浏览器检查。|
|第 74 轮，390 像素宽的英文住宅入口路牌裁切|限制标签边缘位置，指示线仍指向原坐标。中英文各十种宽度复查，390 像素下左右两种语言的标签均留出 6 像素左边距。|

人工看图另查到沙发前的初始视角、演出小卡下方按钮、书店窗光和窄屏手记标题等问题，均已调整。发布前重新运行完整测试。
