# 大学岛 · 60 项修改对照

对应 6ce3066 版评审。末列是代码或测试入口，主程序在 harbor，场景在 harbor/university，浏览器测试在 harbor/scripts。

|编号|原问题|改动|入口|
|---|---|---|---|
|01|进入 #after-class 点“展开图论草稿”，纸和 D 点完全被屋顶遮挡。桌面等 6.5 秒、缩窄后再等 5 秒仍如此。底部按钮可推进。|讲桌近景裁掉屋顶并优先绘制纸面，D 点可直接点选。|[check-paper.mjs](harbor/scripts/check-paper.mjs)|
|02|展开前人影像站在楼顶，脚下能看到屋顶设备，实际位置难判断。|加大教学楼外俯角，近看纸面时隐藏人物。|[atlas.js](harbor/atlas.js)|
|03|直达 #hillside-sofa，第一人称等 8 秒仍面对深色立面，提示的沙发、音响均不可见。按 F 坐下才看到完整客厅。|进入沙发视角时向下看坐垫，坐下重置视线。|[first-person-camera.js](harbor/university/first-person-camera.js)|
|04|同一入口，墙面上突出显示“书房内廊·主页档案”，左边还有住宅正门，当前目标失去视觉优先级。|靠近沙发时压低其他住宅标签的优先级。|[field-activities.js](harbor/university/field-activities.js)|
|05|去九莲牌桌、去找十一号打球，自动行走途中都出现“六人黑板 / F 走到这里”。路过的项目抢走主要操作。|自动行走时隐藏沿路无关卡片并暂停其快捷操作。|[field-activities.js](harbor/university/field-activities.js)|
|06|上述途中左上只写“正在前往选定位置”，两条路线截图很难分辨各自要去哪。|行走提示带上目的地名称，区分球场和牌桌。|[guidance.js](harbor/university/guidance.js)|
|07|去球场途中，“主持一场数学讨论”浮签叠在速度和地名上。|避开状态栏和地图所在区域，减少浮签遮挡。|[field-activities.js](harbor/university/field-activities.js)|
|08|第一人称开车时车头、仪表和方向盘占下方约半屏，底部控件又压住双手。|第一人称车内可切换抬高视线，行驶时收起底部按键说明。|[first-person-camera.js](harbor/university/first-person-camera.js)|
|09|“从小窝出发”进入后已经停车，最强提示却叫人停车、下车试钥匙。按引导就往家里走。|从家出发时预设去教学楼的路线，保留自由驾驶。|[atlas.js](harbor/atlas.js)|
|10|最有个人特色的“下课以后”排在自由出行之后，首次访客容易错过能够收尾的故事。|首页首推下课以后，按存档显示继续。|[evening-journal.js](harbor/university/evening-journal.js)|
|11|三入口只告诉玩家活动名，无法区别短谜题、自由漫游和有存档的故事。|三个入口分别说明故事、三处拍照和自由漫游。|[home.mjs](harbor/university/home.mjs)|
|12|同一住宅门口同时有 F 下车和 E 参观，两者都像“进屋”。|把住宅介绍与下车动作分开命名。|[atlas.js](harbor/atlas.js)|
|13|“全岛、生活、校园、研究”筛选栏里混入“约十一号”，初访者不知道是人名还是日期。|约十一号移到人物区，地图筛选只保留地点类别。|[home.mjs](harbor/university/home.mjs)|
|14|左上“wcx12 主页”链接是 ./index.html，中文页点它仍在岛上，另一个“关于我”才去个人站。|站内品牌链接命名为大学岛首页。|[home.mjs](harbor/university/home.mjs)|
|15|“放学手记”里的三种逛法比首页更能回答“我来干什么”，但首页桌面首屏看不到这些选择。|首页引言提前展示解题、见朋友和散步。|[home.mjs](harbor/university/home.mjs)|
|16|手记推荐教学楼→图书馆→学创中心，讲桌却先推荐学创中心，下面卡片又把学创排第二。|默认先讨论再回家，图书馆作为支线。夹好纸后可直接选择路线。|[evening-studies.js](harbor/university/evening-studies.js)|
|17|讲桌主按钮“给 C 和 D 连一条边”和副按钮“画 C—D”调用同一函数，像有两种选择。|连边只保留一个按钮和纸面 D 热区。|[evening-studies.js](harbor/university/evening-studies.js)|
|18|学创讨论把从 C 失败的推理先演完，再强制玩家从 D 开始。主动作一直选首个合法邻点，连续确认即可解题。|自己选起点，走进死路可以撤销、重选或求助。|[graph-walk.js](harbor/university/graph-walk.js)|
|19|讨论只收 DCAB、DCBA。反向走也合法，但本轮不允许玩家发现。|正反四条可行路径都能批注、留存并回看。|[island-review.test.js](harbor/university/island-review.test.js)|
|20|3D 学创中心自动提供备用纸，文字版没草稿会让人回教学楼。同一存档的前置条件不一致。|两种模式在学创中心都能借纸。|[check-evening.mjs](harbor/scripts/check-evening.mjs)|
|21|六人问题只有四张固定关系表，下一局按固定顺序循环。|新一桌打乱座次，保留关系题的可解性。|[six-puzzle.js](harbor/university/six-puzzle.js)|
|22|六人题已选三人再点第四人时，保留前两人、替换第三人，用户未指定换谁。|选满三人要先取消一个座位，第四次点击不会顶替原选择。|[world-chalk.js](harbor/university/world-chalk.js)|
|23|荐读实验只有三篇、三类读者，偏好一一对应，按兴趣总是一篇 2 分、另两篇 0 分。|混合偏好的候选论文产生部分匹配与并列。|[recommendation-study.js](harbor/university/recommendation-study.js)|
|24|文字版只需切换一次排序再递一篇就可归档，未要求观察变化。|送出论文后解释名次变动、得分与缺少的偏好。|[evening-text-walk.js](harbor/university/evening-text-walk.js)|
|25|火炉火固定两轮各 4.5 秒，票根能导航，但 9 秒很难支持有意义的离店安排。|等位时可选择蜂蜜或孜然口味。|[dining-state.js](harbor/university/dining-state.js)|
|26|三块肉各翻一次即熟，不看时机或顺序。操作一致，视觉上的火候不参与判定。|首块翻面顺序与调味共同决定出炉评价。|[world-grill.js](harbor/university/world-grill.js)|
|27|麻辣渔夫辣度可选，但吃完和盖章条件与辣度无关，吃一口后可直接结束。|辣度改变试吃反馈和饮品建议。|[world-fish.js](harbor/university/world-fish.js)|
|28|看图找地点固定三处，换起点只是轮换同一批线索。|原有三处地标各有全景和裁切特写。复玩切换难度，特写用 4×4 格判定。|[photo-hunt.js](harbor/university/photo-hunt.js)|
|29|北湖图文版直接框出三处拍摄点，玩家不用辨认动物也能逐框点击。|默认隐藏动物取景框，保留提示开关和键盘焦点。|[lake-observation.js](harbor/university/lake-observation.js)|
|30|文字版“打印路条”和“复印草稿”取出后都变成同一种纸票，手记看不出来源。|路条与复印件分开收藏，分别记录转向和图上路径。|[evening-lane.js](harbor/university/evening-lane.js)|
|31|首页承诺北理工四年，最显眼的出发点却是洛杉矶 Hillside 私宅。不了解创作背景的访客容易当成真实住所。|首页地图和地点卡标明住宅是想象改建。|[content.js](harbor/university/content.js)|
|32|首页“我”、草稿上的“晨旭”和任务里的“你”交替出现，玩家难判断是在扮演作者、拜访作者还是记录自己的大学。|开场交代玩家以晨旭的身份体验。|[home.mjs](harbor/university/home.mjs)|
|33|“四年”的时间线主要靠年份与资料传递，主路线从一个傍晚直接走到毕业行李箱。|在同一张课桌翻看四个学年，文字版同步。|[evening-studies-art.js](harbor/university/evening-studies-art.js)|
|34|大一座位回忆正文只有“基本在教学楼自习，或者家里睡觉。”有性格但缺少能在场景里找的具体物证。|大一自习回忆加入可在纸旁寻找的黄铅笔。|[evening-studies.js](harbor/university/evening-studies.js)|
|35|钥匙始终可留、可装箱。尚未获得别的纪念物时，结尾的选择只有一个。|仅有钥匙时可以选择交还。|[evening-home.js](harbor/university/evening-home.js)|
|36|毕业箱 packed 是单个值，选下一件会替换上一件，容易理解成逐件装箱。|行李箱明确限一件，重选会替换并显示当前物件。|[evening-home.js](harbor/university/evening-home.js)|
|37|一起吃饭、和朋友碰面有状态，但桌面纪念物只接收草稿、票、落叶和钥匙等，人物关系很难成为结尾主角。|朋友纪念物可留桌、收藏和装箱。|[evening-home-items.js](harbor/university/evening-home-items.js)|
|38|文字版和狼二夏并肩走只回一句脚步合拍，能反复点同一动作，情景没有进展。|和狼二夏散步推进到岔路，可选北湖或火炉火。|[evening-text-walk.js](harbor/university/evening-text-walk.js)|
|39|聊天卡把“约在火炉火附近见”和“一起玩碰碰车”并列，后者涉及把路人弹飞，与安静的个人回忆反差很大。|碰撞弹飞只在主动选择的碰碰车模式生效。|[bumper-ride.js](harbor/university/bumper-ride.js)|
|40|“下课以后”“放学手记”“离岛手册”“毕业行李箱”在短流程内换了四种说法，玩家难预判去哪找旧记录。|手记汇总傍晚状态、桌上收藏和毕业选择。|[evening-journal.js](harbor/university/evening-journal.js)|
|41|整岛俯瞰中红砖建筑、树冠、路面都在接近的明度区间，去掉白签后教学楼与学创中心不易区分。|图书馆蓝屋顶与学创中心金属几何地标区分建筑。|[academics.js](harbor/university/academics.js)|
|42|右侧与下方长段环路穿过相似草地，中心建筑密集，沿外圈看不到明显的下一个停靠理由。|环路两侧加入不同颜色的取景框和长椅。|[scenery.js](harbor/university/scenery.js)|
|43|触屏地图中部白签压住建筑和路口，玩家看到的是名称，难靠图形记路。|手机远景显示编号，放大后显示名称。|[atlas.js](harbor/atlas.js)|
|44|学创中心附近，主角有精细发型和衣褶，讨论桌同学却是低面数几何人，近景像两套比例规范。|调整同学比例并补充头发与衣着细节。|[neighborhood.js](harbor/university/neighborhood.js)|
|45|步行主角与身后红车同时出现时，车顶很低、整车只略长于人物身高，像玩具车。|汽车放大约 27%，同步调整车轮、转向和碰撞尺寸。|[car.js](harbor/car.js)|
|46|狼二夏名片使用黑底像素头像，旁边是纸张式排版，进入世界又是立体角色，缺少过渡。|狼二夏名片改用现有立体角色的肖像。|[island-polish.css](assets/harbor/island-polish.css)|
|47|临池客厅材质和窗景丰富，但从坐姿看几乎没有能识别出这位学生的东西。|客厅茶几加入图论草稿与黄铅笔。|[hillside-social.js](harbor/university/hillside-social.js)|
|48|坐下休息后依旧出现 0 km/h、停车提示、全岛路网和看图找地点，削弱休息情绪。|坐下休息时收起速度、路网和任务入口，保留现场操作。|[island-polish.css](assets/harbor/island-polish.css)|
|49|桌面静音入口夹在画质与重置附近，北湖水声和脚步等细节容易整个旅程都被错过。|静音初到北湖时可点按试听，不自动开声。|[atlas.js](harbor/atlas.js)|
|50|390 宽触屏行走时，小地图约 100×68，玩家、朋友和地点标记都接近小点，缺少朝向说明。|小地图支持点击和键盘放大，箭头、圆点、方形与目标分辨方向和对象。|[atlas.js](harbor/atlas.js)|
|51|手机“手记”只剩一本书的图标，主角头像又是动作入口。玩家难猜哪一个看进度。|窄屏保留手记与动作文字。|[island-polish.css](assets/harbor/island-polish.css)|
|52|手机地图标签约 23 像素高，底部多个现场动作也只有约 32 像素高，单手点相邻项容错小。|移动端现场按钮至少 42 像素，地图编号至少 32 像素。|[island-polish.css](assets/harbor/island-polish.css)|
|53|北湖卡片的“设为目的地”和“立即到湖边”紧挨着，方形和胶囊形基线不齐，导航与瞬移容易混淆。|导航与立即抵达的按钮区分动作、对齐并留出间距。|[guidance.js](harbor/university/guidance.js)|
|54|第一人称步行时左右方向键转头，A/D 横移，底部仍写“WASD 或方向键移动”。|第一人称分别提示横移和转头。|[home.mjs](harbor/university/home.mjs)|
|55|看图找地点的说明把拍摄、定位细节、研究背景和判定规则挤进一段文字。|找地点、取景、标记及研究说明按进度出现。|[photo-hunt.js](harbor/university/photo-hunt.js)|
|56|普通傍晚进度写入失败后仍发布内存状态，刷新可能丢失。手写笔记另有失败处理，不能代表所有进度都安全。|普通进度写入失败时提示仅本次有效，允许重试并保留独立笔记。|[evening-state.js](harbor/university/evening-state.js)|
|57|订单用会话存储，印章与手记用本地存储，聊天刷新会重开。同一段晚饭有三种保留期限。|手记注明订单、收藏、聊天各自的保留期限。|[evening-markup.mjs](harbor/university/evening-markup.mjs)|
|58|本地人物卡提供自由输入，界面未见预写与联网模式说明。配置服务后会发最近对话和现场信息，README 提到 MiniMax。线上是否启用未核实。|输入前说明模拟角色、本地或联网状态、会发送的内容与刷新行为。|[wolf-ai.js](harbor/university/wolf-ai.js)|
|59|构建后 university.js 约 1.76 MB，WebGL2 可用就导入主程序。自动画质在普通 1280×720、DPR 1 下像素比下限和上限都为 1，能减光照预算但不能继续降分辨率。|自动模式可降至 0.75 倍，低画质限制像素预算并降低接触光开销。|[render-scale.js](harbor/university/render-scale.js)|
|60|Pages 冒烟脚本用 Chromium 1280×800 检查交互和错误，未发现草稿特写的图像断言。按钮能点并不能证明纸能看见。|三种窗口下检查最终截图的四个顶点，点击 D 后验证 C 到 D 的实线。|[check-paper.mjs](harbor/scripts/check-paper.mjs)|

## 复验

从项目根目录运行 `node --test` 和 `npm --prefix harbor run build`。将 dist 作为网站根目录提供服务，在另一个终端运行 `npm --prefix harbor run smoke -- http://127.0.0.1:4361/`。端口按本地服务调整。

检查 3D 草稿时，测试读取浏览器合成后的截图，定位四个圆环与 D 点，比较点击前后的笔画。存档测试模拟写入被拒，从死路重选 ABCD，重试后回家装箱并刷新。

手机尺寸用桌面浏览器模拟。低画质的像素预算可自动验证，低端真机的首次可操作时间、持续帧率和触感仍需实机测试。聊天按本地配置检查，未发送线上消息。
