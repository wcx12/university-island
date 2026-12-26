import { northLakeStop, residenceSite } from './sites.js';

const github = 'https://github.com/';
const coursework = github + 'wcx12/BIT-The-mathematical-foundation-of-big-Data';
const fusion = github + 'wcx12/FusionTrack';
const teachingMaterials = 'https://wcx12.github.io/shuxuepeiyou/领军计划/';
const calculusPdf = teachingMaterials + '讲义/2026-05-22-积分计算、微分方程与极值/积分计算、微分方程与极值.pdf';
const productRuleDemo = teachingMaterials + '可视化网页/2026-05-22-乘积微分法则可视化/';
const source = (title, href, description) => ({ title, href, description });
const publication = (title, href) => ({ title, href });

export const firstYearMemory = {
  zh: '“基本在教学楼自习，或者家里睡觉。”',
  en: '“I mostly studied on my own in the teaching building, or slept at home.”',
};

export const elevenMeetingPlaces = [
  {id:'canteen', zh:'学校食堂', en:'Campus canteen'},
  {id:'court', zh:'篮球半场', en:'Basketball half court'},
  {id:'gym', zh:'健身房门口', en:'Gym entrance'},
  {id:'center', zh:'学创中心 · 单摆实验板', en:'Innovation Center · Pendulum board'},
];

export const profileEditions = [
  {
    date: '2024-10-05',
    href: github + 'wcx12/wcx12/blob/4ab97d8f66df8671e47158a355d8916af4ed8c55/README.md',
    quote: 'My current research interests include spatio-temporal data mining, natural language processing, recommendation systems and large language models',
    zh: { term: '大三上', title: '时空数据、语言与推荐', note: '那时的我主要用 Python 做机器学习，也想往理论计算机的方向走，把理论和应用结合起来。' },
    en: { term: 'Third year', title: 'Mining data, language and recommendations', note: 'I was working mostly in Python and hoped to explore how theoretical computer science could connect with applications.' },
  },
  {
    date: '2025-12-26',
    href: github + 'wcx12/wcx12/blob/45fe27d7791799d1cceaea7ca3f9a90bd5324d9e/README.md',
    quote: 'My current research interests include point set registration and anomaly detection.',
    zh: { term: '大四上', title: '点集配准与异常检测', note: '这一版写下了预计 2026 年毕业，以及我正在申请硕士或博士项目。后来，这里提到的两个研究问题也出现在我的毕业设计里。' },
    en: { term: 'Fourth year', title: 'Point sets and anomaly detection', note: 'I expected to graduate in 2026 and was applying to graduate programmes. Both research interests would later appear in my undergraduate thesis.' },
  },
];

export const worksById = {
  combinatorics: {
    id: 'combinatorics',
    zh: {
      name: '组合数学与图论', short: '组合数学', category: '课堂与自学',
      artifact: '从组合数学读到图论',
      intro: '组合数学是我在学校很喜欢的一门课。趁着上这门课，我也把图论系统地学了一遍。',
      items: [],
    },
    en: {
      name: 'Combinatorics and graph theory', short: 'Combinatorics', category: 'Coursework and self-study',
      artifact: 'From combinatorics to graph theory',
      intro: 'Combinatorics was one of my favourite courses at university. While I was taking it, I worked my way through graph theory on my own.',
      items: [],
    },
  },
  spectral: {
    id: 'spectral',
    zh: {
      name: '大数据数学基础 · 谱聚类', short: '谱聚类', category: '大二课程作业',
      artifact: '2024 年 7 月 · 报告与 Manim 动画',
      intro: '大二《大数据数学基础》的作业要把谱聚类讲清楚。我用点团、双月和圆环比较不同的分组方法，调过近邻数，也用 Manim 做了一段讲解。原报告的日期是 2024 年 7 月 2 日。',
      items: [
        source('播放我的 Manim 讲解', 'https://raw.githubusercontent.com/wcx12/BIT-The-mathematical-foundation-of-big-Data/main/第二次作业/visualization/clustering.mp4', '课程作业里保留下来的原始动画。'),
        source('打开《谱聚类实现》报告', coursework + '/blob/main/第二次作业/report/谱聚类.pdf', '查看同一批双月形样本经过两种算法后的着色，以及三个实验的结果图。'),
      ],
      all: publication('查看作业源码', coursework),
    },
    en: {
      name: 'Mathematical Foundations of Big Data · spectral clustering', short: 'Spectral clustering', category: 'Second-year coursework',
      artifact: 'July 2024 · report and Manim film',
      intro: 'In my second-year Mathematical Foundations of Big Data course, I had to explain spectral clustering. I compared methods on blobs, moons and rings, changed how many neighbours each point had, and made a Manim animation. My report is dated July 2, 2024.',
      items: [
        source('Play my Manim film', 'https://raw.githubusercontent.com/wcx12/BIT-The-mathematical-foundation-of-big-Data/main/第二次作业/visualization/clustering.mp4', 'The original animation I made for the assignment.'),
        source('Open the course report', coursework + '/blob/main/第二次作业/report/谱聚类.pdf', 'See how two algorithms colour the same two moons, with figures from all three experiments.'),
      ],
      all: publication('Browse the coursework source', coursework),
    },
  },
  'calculus-handout': {
    id: 'calculus-handout',
    zh: {
      name: '积分计算、微分方程与极值', short: '大四讲义', category: '大四 · 教学作品 · 2026 年 5 月',
      intro: '讲义用乘积求导公式推导分部积分法。想看看这个公式的几何含义，可以打开配套演示，拖动增量滑块，看矩形多出的面积怎样分成两个长条和一个小角。',
      items: [
        source('翻开原讲义（PDF）', calculusPdf, '积分计算、微分方程与极值的题目和解答。'),
        source('动手试试乘积微分', productRuleDemo, '拖动滑块，比较一阶项和高阶项各占多大。'),
      ],
    },
    en: {
      name: 'Integration, Differential Equations and Extrema', short: 'Final-year handout', category: 'Final-year teaching materials · May 2026',
      intro: 'The handout uses the product rule to derive integration by parts. To see the geometry behind the rule, move the increment sliders in the companion demo and watch the rectangle’s extra area split into two strips and a small corner.',
      items: [
        source('Read the original handout (PDF)', calculusPdf, 'Problems and solutions on integration, differential equations and extrema. In Chinese.'),
        source('Try the product rule demo', productRuleDemo, 'Move the sliders to compare the first-order and higher-order terms. In Chinese.'),
      ],
    },
  },
  fusion: {
    id: 'fusion',
    zh: {
      name: 'FusionTrack 本科毕业设计', short: 'FusionTrack', category: '本科毕业设计',
      artifact: '两路观测，一条轨迹',
      intro: '我的毕设研究怎样把不同来源、不同时间留下的观测接成轨迹，再分析个体和群体的行为。打开演示，左边两幅图各显示一路观测，右边就是关联后的结果。',
      items: [
        source('播放毕设原始演示', 'https://media.githubusercontent.com/media/wcx12/FusionTrack/main/visualization_results/demo1.mp4', '看两路观测如何对应到同一条轨迹。'),
        source('打开结果看板', 'https://wcx12.github.io/FusionTrack/', '查看轨迹回放、群体关系和点集配准的实验材料。'),
      ],
      all: publication('查看毕业论文与代码', fusion),
    },
    en: {
      name: 'FusionTrack undergraduate thesis', short: 'FusionTrack', category: 'Undergraduate thesis',
      artifact: 'Two observations, one track',
      intro: 'For my thesis I studied how to connect observations from different sources and times into tracks, then analyse individual and group behaviour. In the original film the two views on the left feed the combined result on the right.',
      items: [
        source('Play the original thesis demo', 'https://media.githubusercontent.com/media/wcx12/FusionTrack/main/visualization_results/demo1.mp4', 'Watch two sources of observations resolve into a single track.'),
        source('Open the results dashboard', 'https://wcx12.github.io/FusionTrack/', 'Explore trajectory playback, group relationships and point-set registration experiments.'),
      ],
      all: publication('Read the thesis and source code', fusion),
    },
  },
  vpr: {
    id: 'vpr',
    zh: {
      name: 'TF-VPR 视觉地点识别', short: 'TF-VPR', category: '第一作者论文',
      artifact: '换个视角，认出同一个地方',
      intro: '如果手里只有一张照片，还能从另一个角度认出同一地点吗？我和三位合作者用冻结的视觉模型研究这个问题，考察在地点识别任务上无需额外微调时的检索效果。',
      items: [
        source('阅读 TF-VPR 论文', 'https://doi.org/10.1016/j.neucom.2026.133399', 'Neurocomputing 第 681 卷，卷期日期为 2026 年 6 月 7 日。'),
        source('查看团队的实现', github + 'ddfs430/TF-VPR', '官方实现包括基准流程、测试脚本和实验结果图。'),
      ],
      all: publication('看我的方法与结果解读', 'zh/publications/tf-vpr/'),
    },
    en: {
      name: 'TF-VPR visual place recognition', short: 'TF-VPR', category: 'First-author paper',
      artifact: 'Another viewpoint, the same place',
      intro: 'Could you recognise a place from a photo taken at a different angle? Three co-authors and I studied place retrieval with frozen visual models, without additional fine-tuning on the recognition task.',
      items: [
        source('Read the TF-VPR paper', 'https://doi.org/10.1016/j.neucom.2026.133399', 'Neurocomputing, volume 681, dated June 7, 2026.'),
        source('Browse the team implementation', github + 'ddfs430/TF-VPR', 'The official benchmark, test scripts and result figures.'),
      ],
      all: publication('Read my notes on the results', 'publications/tf-vpr/'),
    },
  },
  medical: {
    id: 'medical',
    zh: {
      name: 'Synergistic Learning 医学影像分类', short: '医学影像分类', category: '第一作者论文',
      artifact: '本科期间研究，毕业后发表',
      intro: '拿到少量标注好的医学影像以后，怎样用好它们？我和四位合作者把分类监督和同一张图像在不同增强视图下的预测一致性结合起来。我大四上学期的时候，团队就有了实现，论文在我毕业后发表。',
      items: [
        source('阅读 Synergistic Learning 论文', 'https://doi.org/10.1016/j.neucom.2026.134314', 'Neurocomputing 第 699 卷，卷期日期为 2026 年 10 月 28 日。'),
        source('查看大四上学期的代码记录', github + 'ddfs430/Synergistic-Learning/commit/7dae5e2b659a814e318bc7481f01b56ee24a3557', '团队在 2025 年 12 月 24 日提交的实现。'),
      ],
      all: publication('看我的方法与结果解读', 'zh/publications/synergistic-learning-active-learning/'),
    },
    en: {
      name: 'Synergistic Learning for medical image classification', short: 'Medical image classification', category: 'First-author paper',
      artifact: 'Undergraduate work, published after graduation',
      intro: 'Expert image labels are scarce. How could we make the most of a small labelled set? Four co-authors and I combined supervision from labels with a consistency objective across augmented views of an image. We had the implementation during my final year. The paper appeared after graduation.',
      items: [
        source('Read the Synergistic Learning paper', 'https://doi.org/10.1016/j.neucom.2026.134314', 'Neurocomputing, volume 699, dated October 28, 2026.'),
        source('See our code from my final year', github + 'ddfs430/Synergistic-Learning/commit/7dae5e2b659a814e318bc7481f01b56ee24a3557', 'The team committed this implementation on December 24, 2025.'),
      ],
      all: publication('Read my notes on the results', 'publications/synergistic-learning-active-learning/'),
    },
  },
};

// Pins mark destinations. Coursework and research share their building's entrance.
const places = [
  {
    id: 'home', district: 'life', x: residenceSite.x, z: residenceSite.z, y: 8.7,
    parkX:residenceSite.x-5.8,parkZ:residenceSite.z+4.25,
    arrival:{x:residenceSite.x-9.6,z:residenceSite.z+8.15,lookX:residenceSite.x-2.6,lookZ:residenceSite.z+2.4},
    parkedView: { x: residenceSite.x+1.7, y: 3.65, z: residenceSite.z-15, minWidth: 63, height: 37 },
    zh: {
      name: '校外的家 · 想象改建 Hillside', short: '小窝（想象改建）', category: '校外生活',
      artifact: '山麓私宅 · 泳池露台与三层起居空间',
      intro: '读北理时我在校外租房，大学几年基本都是一个人住。岛上的家照着洛杉矶的 Hillside 住宅重建。客厅和餐厅沿着树庭展开，穿过落地玻璃就是泳池露台。',
      items: [],
    },
    en: {
      name: 'Home reimagined · Hillside', short: 'Imagined home', category: 'Off-campus life',
      artifact: 'A pool terrace and three floors of living space',
      intro: 'I rented a place off campus at BIT and lived alone for most of my degree. For my home on the island, I chose Hillside in Los Angeles. The living and dining rooms look onto a planted courtyard and open out to the pool terrace.',
      items: [],
    },
  },
  {
    id: 'center', district: 'campus', x: -34, z: 1, y: 7.2,
    zh: {
      name: '学习与创新中心', short: '学习与创新中心', category: '校园生活',
      artifact: '一起讨论数学的人',
      intro: '我在学习与创新中心当过部长，也是在这里认识了很多有趣的人。大家凑在一起，聊得最多的就是数学。',
      items: [],
    },
    en: {
      name: 'Learning and Innovation Center', short: 'Innovation Center', category: 'Campus life',
      artifact: 'The people I talked maths with',
      intro: 'I was a department head at the Learning and Innovation Center. I met so many interesting people there. When we got together, we mostly talked about mathematics.',
      items: [],
    },
  },
  {
    id: 'teaching', district: 'campus', x: 9, z: -45, y: 7.0,
    workIds: ['combinatorics', 'spectral', 'calculus-handout'],
    zh: {
      name: '教学楼', short: '教学楼', category: '自习、课程与教学作品',
      artifact: '大一的自习、图论草稿和大四的讲义',
      intro: firstYearMemory.zh + ' —— 王晨旭，回忆大一',
      items: [],
    },
    en: {
      name: 'Teaching Building', short: 'Teaching Building', category: 'Self-study, coursework and teaching materials',
      artifact: 'First-year memories, graph paper and a final-year handout',
      intro: firstYearMemory.en + ' — Chenxu Wang, on his first year at BIT',
      items: [],
    },
  },
  {
    id: 'library', district: 'campus', x: -37, z: -61, y: 9.0,
    zh: {
      name: '学校图书馆', short: '图书馆', category: '第一个实验室项目',
      artifact: '给图书馆读者推荐论文',
      intro: '我进实验室做的第一个项目，是学校图书馆的论文推荐系统。那阵子我把能找到的推荐系统知识学了个遍。最后没有做出让我满意的成果，回想起来还是很可惜。',
      items: [
        source('大三时留下的推荐系统自述', github + 'wcx12/wcx12/blob/4ab97d8f6/README.md', '2024 年 10 月，我把推荐系统写进了自己的研究兴趣。'),
        source('我后来问过的一个评测问题', github + 'RUCAIBox/UniSRec/issues/26', '2025 年 6 月，在 UniSRec 的公开讨论里，我问验证和测试时该怎样组织候选集。'),
      ],
    },
    en: {
      name: 'The university library', short: 'Library', category: 'My first lab project',
      artifact: 'Recommending papers to library readers',
      intro: 'My first lab project was a paper recommender for the university library. I read everything I could find about recommender systems. In the end I never got a result I was happy with. I still wish it had turned out better.',
      items: [
        source('My profile from third year', github + 'wcx12/wcx12/blob/4ab97d8f6/README.md', 'In October 2024 I listed recommender systems among my research interests.'),
        source('An evaluation question I asked later', github + 'RUCAIBox/UniSRec/issues/26', 'In June 2025 I asked the UniSRec authors how to construct validation and test candidate sets.'),
      ],
    },
  },
  {
    id: 'studio', district: 'research', x: 115, z: -40, y: 7.8,
    workIds: ['fusion', 'vpr', 'medical'],
    zh: {
      name: '研究工作室', short: '研究工作室', category: '本科研究',
      artifact: '一份毕设，两篇论文',
      intro: '我把本科期间的三项研究摆进了岛上的这间工作室。主桌上的 FusionTrack 是我的毕设。旁边可以玩 TF-VPR 的看图认路挑战，也可以翻看我做的医学影像分类研究。',
      items: [],
    },
    en: {
      name: 'Research Studio', short: 'Research Studio', category: 'Undergraduate research',
      artifact: 'One thesis and two papers',
      intro: 'I put three projects from my undergraduate years in this island studio. FusionTrack, my thesis, sits on the main bench. The other two displays hold the TF-VPR photo hunt and my work on medical image classification.',
      items: [],
    },
  },
  {
    id: 'grill', district: 'life', x: -118, z: 82, y: 6.4,
    zh: {
      name: '火炉火', short: '火炉火', category: '大学时喜欢的餐馆',
      artifact: '等位、烤肉和明信片上的火焰章',
      intro: '火炉火是我大学时喜欢去的烤肉店。岛上的取号台就在门口，轮到你了就进来烤一盘肉。',
      items: [],
    },
    en: {
      name: 'Huo Lu Huo · 火炉火', short: 'Huo Lu Huo', category: 'A favourite restaurant',
      artifact: 'A queue ticket, a grill and a flame stamp',
      intro: 'Huo Lu Huo was one of my favourite places for barbecue at university. On the island, take a ticket by the door. When your table is ready, come in and cook.',
      items: [],
    },
  },
  {
    id: 'fish', district: 'life', x: 6, z: 79, y: 6.5,
    zh: {
      name: '麻辣渔夫', short: '麻辣渔夫', category: '大学时喜欢的餐馆',
      artifact: '选个辣度，吃鱼盖章',
      intro: '麻辣渔夫是我大学时喜欢的另一家餐馆。今天想吃多辣的鱼，由你点。',
      items: [],
    },
    en: {
      name: 'Mala Yufu · 麻辣渔夫', short: 'Mala Yufu', category: 'A favourite restaurant',
      artifact: 'Pick the heat, share the fish and collect a stamp',
      intro: 'Mala Yufu was another favourite restaurant of mine at university. You get to choose how spicy the fish will be today.',
      items: [],
    },
  },
  {
    id: 'north-lake', district: 'campus', ...northLakeStop, y: 3.15, apron: false,
    parkedView: { x: 36, z: -72, minWidth: 32, height: 25 },
    zh: {
      name: '北湖', short: '北湖', category: '良乡校区',
      artifact: '湖中的鸭舍，岸边的羊驼小屋',
      intro: '北湖在良乡校区中轴线的北端。除了白石拱桥，我还记得水里的鱼和鸭子。湖中间有间专门给鸭子住的小屋，岸边的羊驼也有自己的家。站在南岸，两间小屋都能看见。',
      items: [
        source('看学校拍的北湖全景', 'https://www.bit.edu.cn/xww/zhxw/xyjs/a190603.htm', '良乡校区管理处拍摄的改造前后全景，还有桥和步道的来历。'),
        source('翻看同学们镜头里的北湖', 'https://liangxiang.bit.edu.cn/2019gb/xyfc/b104043.htm', '学生摄影作品里，有晨光里的芦苇，也有落日下的水面。'),
      ],
    },
    en: {
      name: 'North Lake', short: 'North Lake', category: 'Liangxiang campus',
      artifact: 'The duck house and the alpaca’s shelter',
      intro: 'North Lake sits at the north end of the Liangxiang campus’s central axis. Alongside the white stone bridge, I remember the fish and ducks. The ducks have a little house in the middle of the lake. An alpaca lives by the shore and has a shelter of its own. You can see both from the south bank.',
      items: [
        source('See BIT’s panoramas of North Lake', 'https://www.bit.edu.cn/xww/zhxw/xyjs/a190603.htm', 'The campus team photographed the lake before and after the renovation and documented the bridge and path.'),
        source('North Lake through students’ lenses', 'https://liangxiang.bit.edu.cn/2019gb/xyfc/b104043.htm', 'A student photography collection, from sunlit reeds to reflections at dusk.'),
      ],
    },
  },
];

export const stops = places.map((place, index) => ({
  ...place,
  workIds: place.workIds ?? [],
  number: String(index + 1).padStart(2, '0'),
  parkX: place.parkX ?? place.x,
  parkZ: place.parkZ ?? place.z + 6,
}));
