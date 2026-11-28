const github = "https://github.com/";
const course = github + "wcx12/BIT-The-mathematical-foundation-of-big-Data";
const fusion = github + "wcx12/FusionTrack";
const major = github + "wcx12/major-intel";
const classroom = github + "wcx12/hlpp-crossword";
const handouts = "https://wcx12.github.io/shuxuepeiyou/";
const tetrahedron = "https://wcx12.github.io/tetrahedron-visualizer/";
const tigerReading = "blog/posts/tiger-generative-retrieval-reading/";
const placePaper = "https://doi.org/10.1016/j.neucom.2026.133399";
const medicalPaper = "https://doi.org/10.1016/j.neucom.2026.134314";

export const stops = [
  {
    id: "campus", number: "01", district: "field",
    x: -74, z: 22, y: 7.5, parkX: -74, parkZ: 28,
    en: {
      name: "BIT Clustering Courtyard", short: "BIT Campus", category: "Education",
      artifact: "Data Science · Sep 2022–Jun 2026",
      intro: "I studied data science at Beijing Institute of Technology. For a second-year course, I wrote code, a report and a Manim animation to explain how spectral clustering groups points.",
      items: [
        { title: "Spectral clustering coursework", description: "The experiment code and report for Mathematical Foundations of Big Data.", href: course },
        { title: "My Manim explanation", description: "The visualization files that accompany the report.", href: course + "/tree/main/第二次作业/visualization" },
      ],
      all: { title: "My academic profile", href: "resume/" },
    },
    zh: {
      name: "北理谱聚类庭院", short: "北理校园", category: "求学经历",
      artifact: "数据科学 · 2022.09–2026.06",
      intro: "我在北京理工大学学习数据科学。大二的《大数据数学基础》课上，我写了一份谱聚类报告，做了代码实验，还用 Manim 把散点如何成组画成动画。",
      items: [
        { title: "谱聚类课程作业", description: "《大数据数学基础》的课程报告和配套实验代码。", href: course },
        { title: "Manim 讲解动画", description: "和报告一起制作的可视化材料。", href: course + "/tree/main/第二次作业/visualization" },
      ],
      all: { title: "查看学术履历", href: "zh/resume/" },
    },
  },
  {
    id: "fusion", number: "02", district: "field",
    x: -78, z: -22, y: 8.2, parkX: -78, parkZ: -16,
    en: {
      name: "FusionTrack Test Range", short: "FusionTrack", category: "Graduation project",
      artifact: "Thesis software · code and experiments",
      intro: "My graduation project covers multimodal target fusion, trajectory completion and anomaly detection. Its point-set registration module tackles another part of the problem: lining up observations in a shared frame.",
      items: [
        { title: "FusionTrack thesis repository", description: "Thesis sources, trajectory visualizations and the anomaly-detection benchmark.", href: fusion },
        { title: "Point-set registration", description: "Matching, pose estimation, and the experiments behind this part of the project.", href: fusion + "/tree/main/code/registration" },
      ],
      all: { title: "Read the registration experiment log", href: fusion + "/blob/main/code/registration/EXPERIMENT_RECORD.md" },
    },
    zh: {
      name: "FusionTrack 轨迹试验场", short: "轨迹试验场", category: "毕业设计",
      artifact: "毕业设计 · 代码与实验记录",
      intro: "我的毕业设计 FusionTrack 研究多模态目标融合、轨迹补全和异常检测。试验场里的两组点云对应仓库中的配准模块，它研究如何把不同观测对齐到同一坐标系。",
      items: [
        { title: "FusionTrack 毕设仓库", description: "查看论文源码、轨迹可视化，以及个体与群体异常检测基准。", href: fusion },
        { title: "点集配准模块", description: "查看匹配、位姿估计和配套评测代码。", href: fusion + "/tree/main/code/registration" },
      ],
      all: { title: "阅读配准实验记录", href: fusion + "/blob/main/code/registration/EXPERIMENT_RECORD.md" },
    },
  },
  {
    id: "vpr", number: "03", district: "field",
    x: -40, z: 36, y: 7.8, parkX: -40, parkZ: 42,
    en: {
      name: "TF-VPR Street Corner", short: "TF-VPR", category: "First-author paper",
      artifact: "Neurocomputing · 2026 · published",
      intro: "Can a model recognize the same street after the light or viewpoint changes? In TF-VPR, we use frozen visual features to retrieve places without fine-tuning on the recognition task.",
      items: [
        { title: "TF-VPR paper", description: "A novel benchmark for training-free visual place recognition. Neurocomputing 681, 133399.", href: placePaper },
        { title: "Official implementation", description: "The authors’ TF-VPR code, hosted by ddfs430.", href: github + "ddfs430/TF-VPR" },
      ],
      all: { title: "View the publication record", href: "publications/tf-vpr/" },
    },
    zh: {
      name: "TF-VPR 双景街口", short: "TF-VPR 街口", category: "第一作者论文",
      artifact: "Neurocomputing · 2026 · 已发表",
      intro: "换了视角或光照，还能认出同一条街吗？在 TF-VPR 中，我们用冻结的视觉特征检索地点，考察模型无需针对地点识别任务微调时的表现。",
      items: [
        { title: "TF-VPR 论文原文", description: "免任务微调的视觉地点识别基准，发表于 Neurocomputing 第 681 卷，文章号 133399。", href: placePaper },
        { title: "作者团队的官方实现", description: "TF-VPR 的实现代码，由 ddfs430 托管。", href: github + "ddfs430/TF-VPR" },
      ],
      all: { title: "查看论文记录", href: "zh/publications/tf-vpr/" },
    },
  },
  {
    id: "medical", number: "04", district: "field",
    x: -28, z: -33, y: 7.6, parkX: -28, parkZ: -27,
    en: {
      name: "Medical Image Lightbox", short: "Image Lab", category: "First-author paper",
      artifact: "Neurocomputing · 2026 · published",
      intro: "Once a small batch of images has been selected for labeling, how should a classifier train? Our study combines supervision from the available labels with a consistency objective across augmented views.",
      items: [
        { title: "Synergistic Learning for Active Learning", description: "A unified training objective for sample-efficient medical image classification. Neurocomputing 699, 134314.", href: medicalPaper },
        { title: "Official implementation", description: "The authors’ training code, hosted by ddfs430.", href: github + "ddfs430/Synergistic-Learning" },
      ],
      all: { title: "View the published record", href: "publications/synergistic-learning-active-learning/" },
    },
    zh: {
      name: "医学影像双视图灯箱", short: "影像灯箱", category: "第一作者论文",
      artifact: "Neurocomputing · 2026 · 已发表",
      intro: "主动学习挑出一批样本、拿到少量标注后，分类器该怎么训练？我们把已标注样本的交叉熵监督和不同增强视图之间的一致性约束写进同一个训练目标。",
      items: [
        { title: "Synergistic Learning 论文原文", description: "研究有限标注下的医学图像分类，发表于 Neurocomputing 第 699 卷，文章号 134314。", href: medicalPaper },
        { title: "作者团队的官方实现", description: "分类器训练代码，由 ddfs430 托管。", href: github + "ddfs430/Synergistic-Learning" },
      ],
      all: { title: "查看已发表的论文记录", href: "zh/publications/synergistic-learning-active-learning/" },
    },
  },
  {
    id: "major", number: "05", district: "retrieval",
    x: 15, z: -21, y: 7.7, parkX: 15, parkZ: -15,
    en: {
      name: "Major Intel Evidence Desk", short: "Major Intel", category: "Retrieval prototype",
      artifact: "major-intel · MySQL and tool calls",
      intro: "I built major-intel to answer college-major questions from local MySQL records. A tool call keeps the source table next to each result and logs gaps when the records run out.",
      items: [
        { title: "major-intel on GitHub", description: "Code, tests and setup for the SQL-first retrieval prototype.", href: major },
        { title: "What the prototype covers", description: "The project records its available tools, evidence gaps and unfinished data work.", href: major + "/blob/main/docs/status/current-state.md" },
      ],
      all: { title: "Read the tool-testing guide", href: major + "/blob/main/docs/status/retrieval-tool-manual-test-commands.md" },
    },
    zh: {
      name: "major-intel 专业查询台", short: "专业查询台", category: "检索智能体原型",
      artifact: "major-intel · MySQL 与工具调用",
      intro: "我做的 major-intel 用本地 MySQL 记录回答高校专业问题。每次查询留下工具轨迹和来源表，缺失的字段会进入证据缺口队列。",
      items: [
        { title: "major-intel 项目仓库", description: "SQL 优先检索原型的代码、测试和运行说明。", href: major },
        { title: "项目当前状态", description: "已接入的工具、数据范围和仍需补齐的证据。", href: major + "/blob/main/docs/status/current-state.md" },
      ],
      all: { title: "查看检索工具测试手册", href: major + "/blob/main/docs/status/retrieval-tool-manual-test-commands.md" },
    },
  },
  {
    id: "geometry", number: "06", district: "studio",
    x: 17, z: 27, y: 8.1, parkX: 17, parkZ: 33,
    en: {
      name: "Tetrahedron Studio", short: "Geometry", category: "Math teaching materials",
      artifact: "Lecture notes · interactive geometry",
      intro: "Alongside my LaTeX math handouts, I built a tetrahedron you can rotate and reshape. Moving point P makes the gap between the two sides of an inequality visible.",
      items: [
        { title: "Explore the tetrahedron", description: "Rotate it, change its shape and move point P in the original interactive demo.", href: tetrahedron },
        { title: "Mathematics enrichment handouts", description: "Public lecture PDFs covering topics such as convex functions and Taylor expansions.", href: handouts },
      ],
      all: { title: "Browse the teaching repository", href: github + "wcx12/shuxuepeiyou" },
    },
    zh: {
      name: "四面体数学工坊", short: "四面体工坊", category: "数学教学资源",
      artifact: "培优讲义 · 交互几何",
      intro: "除了用 LaTeX 写数学培优讲义，我还做了一个可以旋转、压扁的四面体。移动点 P，就能观察不等式左右两边的差值怎样变化。",
      items: [
        { title: "打开四面体不等式原作", description: "旋转图形、改变形状、移动点 P，逐项检验不等式。", href: tetrahedron },
        { title: "数学培优讲义", description: "下载凸函数、Taylor 展开等专题的公开 PDF。", href: handouts },
      ],
      all: { title: "浏览教学资料仓库", href: github + "wcx12/shuxuepeiyou" },
    },
  },
  {
    id: "classroom", number: "07", district: "studio",
    x: 68, z: 41, y: 7.0, parkX: 68, parkZ: 47,
    en: {
      name: "Crossword Classroom", short: "Crosswords", category: "Educational software",
      artifact: "hlpp-crossword · Web and Android",
      intro: "My crossword project brings a word bank onto a board. In the web editor, you draw open and blocked cells, then look for words whose letters agree at each crossing.",
      items: [
        { title: "Build a crossword on the web", description: "The React editor can generate puzzles from a word list or a custom grid.", href: classroom + "/tree/master/web" },
        { title: "Android app", description: "Explore the Kotlin and Jetpack Compose implementation.", href: classroom + "/tree/master/android" },
      ],
      all: { title: "Open the project and instructions", href: classroom },
    },
    zh: {
      name: "交叉填字教室", short: "填字教室", category: "教育软件",
      artifact: "hlpp-crossword · 网页版与 Android",
      intro: "我做了一个能把词库变成填字谜的工具。在网页编辑器里画好黑白格、选定词库，就可以尝试把词填进去，每个交叉格的字都要对得上。",
      items: [
        { title: "网页版出题工具", description: "React 编辑器支持从词表生成，也可以自定义格局后自动填词。", href: classroom + "/tree/master/web" },
        { title: "Android 客户端", description: "查看 Kotlin 和 Jetpack Compose 实现。", href: classroom + "/tree/master/android" },
      ],
      all: { title: "查看项目与玩法说明", href: classroom },
    },
  },
  {
    id: "tiger", number: "08", district: "retrieval",
    x: 78, z: -35, y: 8.3, parkX: 78, parkZ: -29,
    en: {
      name: "TIGER Codebook Press", short: "TIGER Press", category: "Research writing",
      artifact: "Experiment and reading notes · Jul–Aug 2026",
      intro: "In my experiment notes on TIGER, just one of 256 first-layer codewords was used in a run. I traced the collapse, then wrote a companion guide to how semantic IDs work in generative recommendation.",
      items: [
        { title: "Why TIGER’s Semantic IDs Collapse", description: "My July experiment notes on codeword use and the allocation of codebook capacity.", href: "blog/posts/tiger-semantic-id-codebook-capacity-en/" },
        { title: "From Semantic IDs to Generative Recommendation", description: "My August reading notes on TIGER and residual quantization, in Chinese.", href: tigerReading },
        { title: "How I built this writing system", description: "A short engineering note on turning Markdown drafts into published posts.", href: "blog/posts/building-a-research-writing-system/" },
      ],
      all: { title: "Browse all fieldnotes", href: "blog/" },
    },
    zh: {
      name: "TIGER 码本印刷所", short: "码本印刷所", category: "研究写作",
      artifact: "实验与阅读笔记 · 2026.07–08",
      intro: "在我记录的一次 TIGER 实验里，第一层的 256 个码字只用到了 1 个。我写下了排查码本坍缩的过程，又用一篇阅读笔记梳理语义 ID 如何用于生成式推荐。",
      items: [
        { title: "TIGER 的语义 ID 为什么会坍缩", description: "七月的实验笔记，追踪码字使用情况和分层容量分配。", href: "blog/posts/tiger-semantic-id-codebook-capacity/" },
        { title: "TIGER：从语义 ID 到生成式推荐", description: "八月的阅读笔记，梳理 TIGER、残差量化与生成式推荐之间的关系。", href: tigerReading },
        { title: "为我的主页搭建研究写作系统", description: "一篇工程随笔，记录 Markdown 草稿如何变成这里的博客。", href: "blog/posts/building-a-research-writing-system-zh/" },
      ],
      all: { title: "阅读全部文章", href: "blog/" },
    },
  },
];
