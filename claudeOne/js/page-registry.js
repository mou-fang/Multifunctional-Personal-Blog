/* ===== claudeOne :: page-registry.js =====
 * Central metadata registry for all SPA pages.
 * Used by router.js to load routes and shell.js to highlight their navSection.
 * Every route, including aliases, must declare its parent navigation section.
 */
(function (root, factory) {
  var pages = factory();
  if (typeof module === "object" && module.exports) module.exports = pages;
  if (root) root.__CLAUDEONE_PAGES = pages;
})(typeof window !== "undefined" ? window : null, function () {
return Object.freeze({
  home: {
    path: "/",
    indexable: true,
    updated: "2026-11-09",
    help: {
      "steps": [
        "在首页拖动魔方可转视角，点按字母按钮可转面。",
        "从顶部选择工具箱、游戏或游戏发售。",
        "工具处理完成后可按各页提供的方式预览或导出。"
      ],
      "limits": [
        "部分功能依赖浏览器能力、服务器接口或用户自己的 API Key。"
      ],
      "faq": [
        [
          "内容会持续更新吗？",
          "本站会继续维护已上线功能；敬请期待的内容不代表已实现。游戏发售以每期实际发布的清单和来源为准。"
        ]
      ]
    },
    navSection: "home",
    title: "魔方工作台",
    description: "在线工具、网页小游戏与游戏发售清单，支持两套主题和连续播放的音乐播放器。",
    templateId: "page-home",
    css: ["css/cube.css?v=20261005-theme-advice"],
    js: ["js/cube.js"],
    lifecycle: "__page_home"
  },
  games: {
    path: "/games",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "选择已上线的游戏卡片，在页面内开始游戏。",
        "查看各游戏的操作说明，再进入游戏或调整设置。"
      ],
      "limits": [
        "字符城市等游戏需要桌面键鼠或 WebGL；敬请期待的卡片尚未开放。"
      ],
      "faq": [
        [
          "内容会持续更新吗？",
          "本站会继续维护已上线功能；敬请期待的内容不代表已实现。游戏发售以每期实际发布的清单和来源为准。"
        ]
      ]
    },
    navSection: "games",
    title: "游戏中心",
    description: "在线网页小游戏合集：中式八球、DOOM、推箱子、重力扫雷、贪吃蛇、Only Up、深渊协议和字符城市。",
    templateId: "page-games",
    css: ["css/games.css"],
    js: ["js/tool-cards.js?v=20261120-city-mending-hall"],
    lifecycle: "__page_games"
  },
  "game-releases": {
    path: "/game-releases",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "按平台或游戏中英文名称筛选本期清单。",
        "展开信息来源核对日期；可查看速报原图或进入往期记录。"
      ],
      "limits": [
        "日期可能延期，以来源页面公布的信息为准；倒计时不代表商店已解锁。"
      ],
      "faq": [
        [
          "内容会持续更新吗？",
          "本站会继续维护已上线功能；敬请期待的内容不代表已实现。游戏发售以每期实际发布的清单和来源为准。"
        ]
      ]
    },
    navSection: "game-releases",
    title: "游戏发售",
    description: "近期游戏发售日历：查看未来约 8 周的游戏名称、发售日期、平台和信息来源，每周二更新。",
    templateId: "page-game-releases",
    prepare: true,
    // Bump these URLs and the registry URL in index.html when release assets change.
    css: ["css/game-releases.css?v=20261025-reveal"],
    js: ["js/game-releases-core.js?v=20261025-current-list", "js/game-releases-render.js", "js/game-releases.js?v=20261025-current-list"],
    lifecycle: "__page_game_releases"
  },
  "game-releases-archive": {
    path: "/game-releases/archive",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "按日期从近到远浏览已过发售日的记录。",
        "使用搜索、平台筛选或分页查找游戏，再打开来源核对。"
      ],
      "limits": [
        "记录来自历期发布的清单，并非所有游戏的完整数据库；不同平台可能有不同日期。"
      ],
      "faq": [
        [
          "内容会持续更新吗？",
          "本站会继续维护已上线功能；敬请期待的内容不代表已实现。游戏发售以每期实际发布的清单和来源为准。"
        ]
      ]
    },
    navSection: "game-releases",
    title: "往期已发售游戏",
    description: "往期游戏发售记录：按发售日期回看历期游戏，支持平台和名称筛选、分页及来源核对。",
    templateId: "page-game-releases",
    prepare: true,
    css: ["css/game-releases.css?v=20261025-reveal"],
    js: ["js/game-releases-core.js?v=20261025-current-list", "js/game-releases-render.js", "js/game-releases.js?v=20261025-current-list"],
    lifecycle: "__page_game_releases_archive"
  },
  "city-shuttle": {
    path: "/games/city-shuttle",
    indexable: true,
    updated: "2026-12-10",
    mobile: { required: true, reason: "三维城市需要桌面键盘、鼠标、WebGL2 与 WebAssembly。" },
    help: {
      "steps": [
        "点击进入城市。默认从南倉里的菜市西口出发。用 W A S D 行走，按住 Shift 快跑，按住 X 慢走。鼠标或方向键转向。",
        "步行时按住 C 蹲伏。选「石井围 · 井背巷 · 檐下低梁」可试走店檐下的捷径。梁下松开 C 会继续保持蹲姿，到了有净空的位置才起身。也可以沿横街从外侧绕行。",
        "步行时面向低障碍，靠近后按空格翻越。选「银湾叠台 · 江岸检修墩」可翻到另一边的江岸步道，选「石渠坊 · 后巷收货台」可翻上矮台，也可走旁边的台阶。",
        "按 V 或点视角按钮切换第一、第三人称。第三人称可看到主角的步态，身后有墙时镜头会靠近。P 或 Esc 暂停，F 全屏，H 隐藏信息。",
        "选择「雨巷大道 · 路边出租车」等出发点，靠近可驾驶的停放车辆，提示出现后按 E。W/S 前进和倒车，A/D 转向，空格制动。停稳后按 E 下车，车辆留在停车处。",
        "选择「花城西路 · 补衣后巷站 · 搭乘 17 路」，公交到站开门后在前门按 E 候乘。按 V 切车内视角和车外跟随视角，到站开门后按 E 下车。",
        "选择「花城西路 · 补衣后巷站 · 17 路驾驶交班」，等公交开门后在黄色标线里按 E。Q 申请关门，R 辅助出站。W/S 前进和倒车，A/D 转向，空格制动。减速到 17 公里每小时以下，从下一站后方约 40 米内按 Q 辅助入站。停稳全开门后按 E 交班。",
        "从「东港站 · 街面地铁入口」沿步道走到高架下，走折返楼梯，从楼梯口侧廊去站台中段。按站台提示候车，列车靠稳全开门后，在中间车厢的上车线按 E。按 V 换车内视角，到站开门后按 E 下车。",
        "载入后可从「西湾站 · 北侧驾驶入口」接管待发列车。驾驶入口设在两端车厢。行驶中 W 加速，S 或空格制动。到站停稳后 Q 开关门，终点站按 R 换驾驶室。车门完全打开后按 E 下车。",
        "选择「西湾空港 · A2 观景航班」，从候机厅走上 A2 楼梯，穿过玻璃廊桥。舱门全开时在入口按 E 登机，按 V 切换靠窗和客舱视角。搭乘约五分钟，飞机返航接稳登机桥后按 E 下机。",
        "选择「望潮岬 · 海堤步道」，沿着灯台路牌上坡，穿过木栈道到观景台。按 G 查看灯台、沙洲和海岸，也可以沿步道往北走回骑楼老城。",
        "在「西湾空港 · 教练机坪」按 E 上机。W 加油门，S 减油门，A/D 转向，R 爬升，C 申请沿机场航线降落。滑回可步行的停机坪后停车并按 E 下机。",
        "从「东港 · 滨江直升机坪 · 驾驶入口」步行到海雀直升机侧门，按 E 登机。R/C 升降，W/S 前后飞，A/D 转向，空格悬停。飞近标有 H 的机坪后按 Q 进近，停稳打开舱门后按 E 下机。",
        "从「老城渡口 · 小艇泊位」按 E 上船。W/S 前进和倒车，A/D 转向，空格减速。在南北两岸的木栈桥泊位停稳后按 E 下船。",
        "从「過江小輪 · 老城候船口」或「過江小輪 · 金融區候船口」沿码头走到登船线。小轮靠岸放稳跳板后按 E 搭乘。到另一岸，跳板放稳后再按 E 下船。",
        "从「過江小輪 · 老城駕駛交班」或金融区交班点，在黄色标线内等跳板放稳后按 E。Q 收跳板，W/S 推进，A/D 转舵，空格减速。距码头约 37 米内、速度低于 15 公里每小时可按 Q 辅助靠岸，放稳跳板后按 E 下船交班。",
        "从「艾希城 · 石锅鱼档」找阮汐接单。取锅时选 03 桌牌或 30 叫号箭头，沿返程骑楼端到地图标出的餐桌，详细路线按 J 查看。",
        "从「艾希城 · 错帧里 · 广场后巷」沿蓝白窄巷走到街坊维修室。找邵蓝接任务，再去投递巷的寄件箱按 E。顺播时门牌灯指向楼梯，倒播时指回街口。可以沿实物楼梯走过二层连桥。",
        "沿错帧里主巷走到南端，向东接「补帧巷」。修伞、缝扣和退件柜台在骑楼内。找许岑接任务，可在试装台比较正装和反装的伞怎么接水。",
        "从「艾希城 · 二手箭头市集」穿过东西向小巷到摊棚前，按 E 找梁折。到蓝钢试向柜拨动箭头，看看顾客会走向街口还是绕去「还在这儿」路牌。",
        "从「石渠坊 · 花城西路鹅群路口」找许婶借饲料桶。等鹅群到东侧，沿白线过街，在鹅脚印旁按 E 摇桶。走在鹅群前面，把五只鹅领回西边旧院，再还桶。",
        "在「花城水上巴士 · 水巴驾驶交班」等沿江 3 号停稳，按 E 走登船桥和舱内楼梯接班。Q 收桥，W/S 推进与倒车，A/D 转舵，空格制动。在码头约 69 米内减到 16 公里每小时以下后按 Q 靠泊，放桥后按 E 下船交班。",
        "从「出发地点」选择菜市、城中村、滨江、金融区或青岬山谷。步行可以上台阶，走坡道和连廊。用「返回出发位置」回到所选入口。",
        "选择「南岸滨江绿道 · 借还单车」或「棉织巷 · 单车修理间试车」。车侧按 E 上车，W 踏车，A/D 转向，S 或空格刹车，Shift 慢骑。停下后按住 Shift + S 可后推。按 V 换视角，停车后按 E 下车。",
        "选择「浅湾球场 · 海风一号洞」，在借杆架前按 E。走到球旁按 E 瞄准，A/D 调整方向，Q 换杆，按住并松开空格击球。球进洞后走近按 E 捡球，沿池塘北边的石板步道走到芦影二号洞。也可从「浅湾会所 · 借杆练习」单独练推杆。",
        "选择「市东围 · 缝补楼」，从北侧市集穿过楼底到南侧后巷。也可走楼梯穿过二楼内廊，再从另一端下楼。",
        "靠近雾钟引路人、可邀约的街坊或摊主，看到 T 对决提示后可邀约切磋。附近有多人时可在对话里换人。对决中 Q 挥剑，空格翻滚，Shift 格挡，R 回复，C 投腐泥弹。返回街头后从入场前的位置继续。",
        "选择「艾希主题展街 · 旁白入口」走进蓝白黑展街。过桥后找检票员罗栖，按 E 接下「给走错的箭头办张证」，穿过骑楼复位箭头并打印通行条。",
        "选择「艾希城 · 创作广场」。从广场可步行进入艾希光学美术馆和《艾希：续》面谱美术馆，按 E 改变投影箭头的方向或阅读面谱册。",
        "进艾希城可看到约 45 米高的自由补丁像。去「创作广场」看真人大头照和面谱馆屋顶的巨幅广告牌，去「街演广场」看拍照、滑板、摊贩、巡逻和街头演出。",
        "从「艾希城 · 创作广场 · 返程照相亭」找周映，再去脚架前按 E。选巨像全景或真人大头特写，按空格拍照后可预览和保存 PNG 明信片。取景时按 Esc 可返回。",
        "在街演广场向明信片摊主兰隽领取蓝边点歌卡，走到舞台前按 E 使用点歌台。可以选歌手或小丑先开场，一场结束后可重复点演。",
        "按 G 打开城市漫游地图。点击地图或从地点列表设标记，关掉地图后可在右下角小地图看到方向。",
        "选择「渡口村 · 滨江夹巷」，从入口往东走到鱼档。出现提示时按 E，接下「看一眼隔壁鱼档的秤」，到下一家查看秤盘并返回报告。",
        "按 J 打开街坊任务并选择地图追踪。从「雨巷大道 · 旧钟表摊」可以接下送钟委托，把木箱放进蓝色出租车，开到丝带展厅门外的铜色停车位，再下车取箱并交给前台。",
        "选择「石井围 · 井背巷 · 街坊水房」，进门找梁姨。沿夹巷去上横街领备件，回水房试水，再告诉梁姨恢复开放。试水需要等待几秒游戏时间。",
        "选择「榕樹里 · 背街清運」，按 E 和廖姨交谈。搬起挡路的旧纸板，沿背街慢行，从收集棚东面绕到架子前。放上架后回来告诉廖姨。",
        "选择「陆家嘴 · 铜廊会客厅 · 会议鸽」，按 E 和主持人交谈。到南门旁的退件盘核对议程，再用席牌机安排正式董事席或观察席。看完后回退件盘收回单。",
        "选择「平安商圈 · 楼宇灯光秀」，把光照切到夜间并进入城市。楼群约每 66 秒循环播放河流、海港与节庆烟花。按 V 切到第一人称可看全楼面。",
        "从「青岬山谷 · 溪桥」走到岸边看阔叶树，从「石坎村 · 山脚石径」沿坡上行看梯田。山脊上的松树有分层枝冠。",
        "选择「青岬山谷 · 石坎村 · 蜂蜜装瓶」，按 E 找阿禾。沿农舍西边的石坡上蜂场，把蜜脾带回院里，摇蜜、装瓶、贴签后向阿禾回报。",
        "从「青岬山谷 · 石坎村 · 分水石径」找宋婶。在上层分水闸选稻田或菜畦，沿石径下坡到所选的田头，等水到后按 E 确认。",
        "选择「南倉里 · 菜市西口」往东走进市场。去「石井围 · 叠檐里 · 楼下茶市」可走进架空房下的小巷。选「石渠坊 · 石阶市口」往前走上石阶，可从下巷进入半山巷。",
        "用画质按钮切换标准与精细。昼夜循环用 20 分钟走过一天，暂停时停钟。也可在光照菜单固定黎明、日间、黄昏或夜间。M 切换城市音效。",
        "在探索设置用「对时」查看开档、通勤、午间、收档或夜班。从出发地点选「早秤檔」「玻璃咖啡室门口」或「二号装卸口」，可以在同一位置看到营业、清洁、巡更和装卸随时刻变化。",
        "天气可随城市时钟变化，也可固定晴天、雨势或雪势。从「榕樹里 · 接雨巷 · 鐵簷前看雨」出发，往铁檐下走可避雨。巷里下雨时可按 E 和跳舞的林岸说话。",
        "从「骑楼北街 · 雷雨灯站」出发。按 5 标记灯站，待灯线跳闸后可找刘回路并到室内记录盘抄下故障编号。",
        "从「东港修造街 · 听风值守室外」出发。龙卷风预警后按 4 标记入口，沿地面黄条进入值守室。可以找林值接下顺风件，警报解除后到指定街边核对编号。",
        "从「榕樹里 · 天降冰块摊」出发，在天气菜单选冰雹或超大冰雹。沿街可进铁檐下避雹，找江阿剪试用檐外的接雹秤。",
        "从「山海绿廊 · 雪地球场」出发，在天气菜单选择雪势。等积雪后按 Q 搓雪球，瞄准后按 R 投掷。街坊会加入接力，停雪后恢复日常。",
        "从「滨江南岸 · 候潮栏台」出发，选择天气「极光夜」并向北看。找栏边的麦青交谈，或换到「滨江生活街 · 观景临停位」看司机靠边停车，再一起沿坡道走去江边。",
        "陨石会落在东港焊接工棚、科创生活横街或山海绿廊樟林便道，约三到十个人高。起火时等消防员处置，再按 E 向巡警申请并去回收台拿镐。走到矿面旁按左键或 Q 开采，回台前按 E 换工具。超过九成后可找巡警交接。",
        "从「望潮岬 · 海堤避难口」进入。预警后按 1 或 2 标记防护室或高处应急平台，按住 Shift 跑上步道。防护室内按 E 打开实时监控，左右方向键切换机位，按 Esc 退出。",
        "从「乌砾山 · 岬口步道」跑上北湾观测台。预警后可按 3 标记观测台。找罗岑接观测记录，读取地震波形，等落灰后从采样盘收集样本，再交给罗岑。"
      ],
      "limits": [
        "三维城市需要 WebGL2、WebAssembly 和桌面键鼠。触控设备可以查看介绍和帮助。",
        "场景音效与全局音乐播放器分开控制，离开游戏会释放场景资源。",
        "可骑指定单车，驾驶运营中的 17 路公交、指定路边车辆、到站地铁、滨江小艇、教练机和直升机。教练机使用机场引导航线。"
      ],
      "faq": [
        [
          "手机可以直接操作吗？",
          "当前游戏需要桌面键鼠、WebGL2 和 WebAssembly。触控或小屏设备会显示适配提示。"
        ],
        [
          "怎样观察窄巷里的窗、线缆和店面？",
          "选择「楼下茶市」或「井边横街」，按住 X 慢走。松开移动键停下，按 V 切第一人称可近看立面。"
        ],
        [
          "提示 WebGL2 无法启动怎么办？",
          "请使用支持 WebGL2 的桌面浏览器并启用硬件加速。三维画面中断后可以刷新重试。"
        ]
      ]
    },
    navSection: "games",
    title: "字符城市",
    description: "从城中村菜市步行进入实时三维城市。可切换第一和第三人称，驾驶路边车辆、地铁、滨江小艇和机场教练机。",
    templateId: "page-city-shuttle",
    css: ["css/city-shuttle.css?v=20261210-cape-crossing", "css/city-shuttle-meteor.css?v=20261203-city-meteor-impact-r2"],
    js: ["js/city-shuttle-engine-url.js?v=20261202-shikan-irrigation", "js/city-shuttle-core.js?v=20261120-city-mending-hall", "js/city-shuttle-geometry.js?v=20261120-city-mending-hall", "js/city-shuttle-lighting.js?v=20261202-market-hall-shift", "js/city-shuttle-weather.js?v=20261203-city-thunder", "js/city-shuttle-weather-visual.js?v=20261203-city-tornado", "js/city-shuttle-streets.js?v=20261201-flower-geese", "js/city-shuttle-goose-sites.js?v=20261201-flower-geese", "js/city-shuttle-airport.js?v=20261128-airport-scenic-fit", "js/city-shuttle-neighborhoods.js?v=20261128-airport-scenic", "js/city-shuttle-wardrobe.js?v=20261117-balloon-coach", "js/city-shuttle-street-visits.js?v=20261117-balloon-coach", "js/city-shuttle-actors.js?v=20261203-city-meteor-r2","js/city-shuttle-cycle.js?v=20261129-city-cycle", "js/city-shuttle-helipads.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-rotorcraft.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-sky.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-waterbus-sites.js?v=20261201-water-bus-03","js/city-shuttle-transit.js?v=20261201-water-bus-03", "js/city-shuttle-alley.js?v=20261203-city-hail-r3", "js/city-shuttle-amenities.js?v=20261120-city-mending-hall", "js/city-shuttle-stool-lane-sites.js?v=20261117-city-lights", "js/city-shuttle-litchi-court.js?v=20261117-market-hoist", "js/city-shuttle-litchi.js?v=20261117-market-hoist", "js/city-shuttle-shijing.js?v=20261118-village-frontage", "js/city-shuttle-mill-sites.js?v=20261117-balloon-coach", "js/city-shuttle-passage-sites.js?v=20261120-city-mending-hall","js/city-shuttle-market-villages.js?v=20261120-city-mending-hall", "js/city-shuttle-flower-bus-sites.js?v=20261201-flower-crew", "js/city-shuttle-flower-bus.js?v=20261201-flower-crew", "js/city-shuttle-fish-sign.js?v=20261118-foothill-streets", "js/city-shuttle-steps-quarter.js?v=20261118-foothill-streets", "js/city-shuttle-wellback.js?v=20261120-city-mending-hall", "js/city-shuttle-eaves-roofs.js?v=20261117-balloon-coach", "js/city-shuttle-stair-supper-sites.js?v=20261117-balloon-coach", "js/city-shuttle-fan-repair.js?v=20261118-village-frontage", "js/city-shuttle-eaves.js?v=20261118-village-frontage", "js/city-shuttle-aquarium-sites.js?v=20261117-balloon-coach", "js/city-shuttle-river-terrace.js?v=20261202-city-routines", "js/city-shuttle-block-buildings.js?v=20261117-balloon-coach", "js/city-shuttle-frontages.js?v=20261118-foothill-streets", "js/city-shuttle-fabric.js?v=20261202-market-hall-shift", "js/city-shuttle-events.js?v=20261203-city-meteor-impact-r2", "js/city-shuttle-westland.js?v=20261120-city-mending-hall", "js/city-shuttle-foothill.js?v=20261118-foothill-streets", "js/city-shuttle-mountain-village.js?v=20261127-apiary-r2","js/city-shuttle-irrigation-gate.js?v=20261202-shikan-irrigation","js/city-shuttle-irrigation.js?v=20261202-shikan-irrigation-r2", "js/city-shuttle-apiary-errand.js?v=20261127-apiary-r2", "js/city-shuttle-capybara-sites.js?v=20261117-balloon-coach", "js/city-shuttle-zoo.js?v=20261118-foothill-streets", "js/city-shuttle-animal-models.js?v=20261117-balloon-coach", "js/city-shuttle-wildlife.js?v=20261117-balloon-coach", "js/city-shuttle-course.js?v=20261117-balloon-coach", "js/city-shuttle-club.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-golf.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-pet-sites.js?v=20261117-balloon-coach", "js/city-shuttle-wetland-walk-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-errand.js?v=20261127-banyan-carry-r2", "js/city-shuttle-boardroom-sites.js?v=20261126-copper-seat-r3", "js/city-shuttle-pigeon.js?v=20261117-balloon-coach", "js/city-shuttle-boardroom.js?v=20261126-copper-seat-r3", "js/city-shuttle-rain-sites.js?v=20261202-city-rain-front", "js/city-shuttle-rain.js?v=20261202-city-heat", "js/city-shuttle-woodland-sites.js?v=20261117-balloon-coach", "js/city-shuttle-woodland.js?v=20261117-balloon-coach", "js/city-shuttle-linen-sites.js?v=20261117-balloon-coach", "js/city-shuttle-linen.js?v=20261117-balloon-coach", "js/city-shuttle-balloon-bus-sites.js?v=20261117-balloon-coach", "js/city-shuttle-stool-lane.js?v=20261117-stool-lane", "js/city-shuttle-balloon-bus.js?v=20261117-balloon-coach", "js/city-shuttle-opening-sites.js?v=20261117-balloon-coach", "js/city-shuttle-ferry-sites.js?v=20261201-river-07-helm-r2", "js/city-shuttle-finance-show.js?v=20261120-city-mending-hall", "js/city-shuttle-boat-drive.js?v=20261201-river-07-helm-r2", "js/city-shuttle-icey-fish-sites.js?v=20261201-icey-stone-pot","js/city-shuttle-icey-neighborhood.js?v=20261201-icey-stone-pot", "js/city-shuttle-icey-arts.js?v=20261128-icey-portrait-r2", "js/city-shuttle-icey-show.js?v=20261126-icey-show", "js/city-shuttle-icey-visitors.js?v=20261202-icey-cut-lanes", "js/city-shuttle-icey-monument.js?v=20261128-icey-portrait-r3", "js/city-shuttle-icey-errand.js?v=20261126-icey-plaza-r3", "js/city-shuttle-icey-resident-frontages.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-resident-sites.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-photo-sites.js?v=20261202-icey-photo-r2", "js/city-shuttle-icey-service-frontage.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-service-lanes.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-arrow-stalls.js?v=20261202-icey-arrow-market", "js/city-shuttle-icey-arrow-swap.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-arrow-market.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-exhibit.js?v=20261202-icey-arrow-market", "js/city-shuttle-south-shore.js?v=20261128-south-shore-waterline", "js/city-shuttle-market-routine.js?v=20261202-market-hall-shift", "js/city-shuttle-traffic-routine.js?v=20261202-city-routines-r2", "js/city-shuttle-snow-sites.js?v=20261202-city-snow-r3", "js/city-shuttle-snow-visual.js?v=20261202-city-snow", "js/city-shuttle-heat-visual.js?v=20261202-city-heat", "js/city-shuttle-heat-sites.js?v=20261202-city-heat", "js/city-shuttle-aurora-sky.js?v=20261203-city-aurora", "js/city-shuttle-aurora-sites.js?v=20261203-city-aurora", "js/city-shuttle-aurora-traffic.js?v=20261203-city-aurora", "js/city-shuttle-meteor-sites.js?v=20261204-meteor-fall-r2", "js/city-shuttle-tsunami-sites.js?v=20261203-city-tsunami", "js/city-shuttle-volcano-sites.js?v=20261203-city-volcano-r2", "js/city-shuttle-hail-market.js?v=20261203-city-hail-r3", "js/city-shuttle-tornado-sites.js?v=20261203-city-tornado", "js/city-shuttle-lightning-sites.js?v=20261203-city-thunder", "js/city-shuttle-visitor-sites.js?v=20261204-city-visitor", "js/city-shuttle-visitor-ship.js?v=20261204-city-visitor", "js/city-shuttle-shift-sites.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-old.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-front.js?v=20261204-shift-lane-r2", "js/city-shuttle-swarm-sites.js?v=20261204-city-swarm-r3", "js/city-shuttle-swarm-gallery.js?v=20261204-city-swarm-r3", "js/city-shuttle-701-sites.js?v=20261205-forest-701", "js/city-shuttle-701-pen.js?v=20261205-forest-701", "js/city-shuttle-701-machine.js?v=20261205-forest-701", "js/city-shuttle-villa-sites.js?v=20261210-cape-crossing", "js/city-shuttle-villa-house.js?v=20261210-cape-crossing", "js/city-shuttle-villa-lower.js?v=20261210-cape-crossing", "js/city-shuttle-city.js?v=20261210-cape-crossing", "js/city-shuttle-delivery.js?v=20261127-banyan-carry-r2","js/city-shuttle-water-fixtures.js?v=20261120-city-mending-hall","js/city-shuttle-water-room.js?v=20261120-city-mending-hall","js/city-shuttle-low-passage.js?v=20261120-city-mending-hall","js/city-shuttle-traversal-sites.js?v=20261120-city-mending-hall","js/city-shuttle-duel-stage.js?v=20261126-city-duel-residents", "js/city-shuttle-scene.js?v=20261210-cape-crossing", "js/city-shuttle-map.js?v=20261203-city-thunder", "js/city-shuttle-audio.js?v=20261204-meteor-fall-r2", "js/city-shuttle-people.js?v=20261202-icey-cut-lanes", "js/city-shuttle-skyline.js?v=20261118-village-frontage", "js/city-shuttle-original.js?v=20261204-meteor-fall-r2", "js/city-shuttle-litchi-hoist.js?v=20261117-market-hoist", "js/city-shuttle-photo.js?v=20261202-icey-photo", "js/city-shuttle.js?v=20261210-cape-crossing"],
    lifecycle: "__page_city_shuttle"
  },
  "anomaly-bureau": {
    aliasOf: "city-shuttle",
    indexable: false,
    navSection: "games",
    title: "字符城市",
    description: "字符城市 — 旧游戏地址兼容入口",
    templateId: "page-city-shuttle",
    css: ["css/city-shuttle.css?v=20261210-cape-crossing", "css/city-shuttle-meteor.css?v=20261203-city-meteor-impact-r2"],
    js: ["js/city-shuttle-engine-url.js?v=20261202-shikan-irrigation", "js/city-shuttle-core.js?v=20261120-city-mending-hall", "js/city-shuttle-geometry.js?v=20261120-city-mending-hall", "js/city-shuttle-lighting.js?v=20261202-market-hall-shift", "js/city-shuttle-weather.js?v=20261203-city-thunder", "js/city-shuttle-weather-visual.js?v=20261203-city-tornado", "js/city-shuttle-streets.js?v=20261201-flower-geese", "js/city-shuttle-goose-sites.js?v=20261201-flower-geese", "js/city-shuttle-airport.js?v=20261128-airport-scenic-fit", "js/city-shuttle-neighborhoods.js?v=20261128-airport-scenic", "js/city-shuttle-wardrobe.js?v=20261117-balloon-coach", "js/city-shuttle-street-visits.js?v=20261117-balloon-coach", "js/city-shuttle-actors.js?v=20261203-city-meteor-r2","js/city-shuttle-cycle.js?v=20261129-city-cycle", "js/city-shuttle-helipads.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-rotorcraft.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-sky.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-waterbus-sites.js?v=20261201-water-bus-03","js/city-shuttle-transit.js?v=20261201-water-bus-03", "js/city-shuttle-alley.js?v=20261203-city-hail-r3", "js/city-shuttle-amenities.js?v=20261120-city-mending-hall", "js/city-shuttle-stool-lane-sites.js?v=20261117-city-lights", "js/city-shuttle-litchi-court.js?v=20261117-market-hoist", "js/city-shuttle-litchi.js?v=20261117-market-hoist", "js/city-shuttle-shijing.js?v=20261118-village-frontage", "js/city-shuttle-mill-sites.js?v=20261117-balloon-coach", "js/city-shuttle-passage-sites.js?v=20261120-city-mending-hall","js/city-shuttle-market-villages.js?v=20261120-city-mending-hall", "js/city-shuttle-flower-bus-sites.js?v=20261201-flower-crew", "js/city-shuttle-flower-bus.js?v=20261201-flower-crew", "js/city-shuttle-fish-sign.js?v=20261118-foothill-streets", "js/city-shuttle-steps-quarter.js?v=20261118-foothill-streets", "js/city-shuttle-wellback.js?v=20261120-city-mending-hall", "js/city-shuttle-eaves-roofs.js?v=20261117-balloon-coach", "js/city-shuttle-stair-supper-sites.js?v=20261117-balloon-coach", "js/city-shuttle-fan-repair.js?v=20261118-village-frontage", "js/city-shuttle-eaves.js?v=20261118-village-frontage", "js/city-shuttle-aquarium-sites.js?v=20261117-balloon-coach", "js/city-shuttle-river-terrace.js?v=20261202-city-routines", "js/city-shuttle-block-buildings.js?v=20261117-balloon-coach", "js/city-shuttle-frontages.js?v=20261118-foothill-streets", "js/city-shuttle-fabric.js?v=20261202-market-hall-shift", "js/city-shuttle-events.js?v=20261203-city-meteor-impact-r2", "js/city-shuttle-westland.js?v=20261120-city-mending-hall", "js/city-shuttle-foothill.js?v=20261118-foothill-streets", "js/city-shuttle-mountain-village.js?v=20261127-apiary-r2","js/city-shuttle-irrigation-gate.js?v=20261202-shikan-irrigation","js/city-shuttle-irrigation.js?v=20261202-shikan-irrigation-r2", "js/city-shuttle-apiary-errand.js?v=20261127-apiary-r2", "js/city-shuttle-capybara-sites.js?v=20261117-balloon-coach", "js/city-shuttle-zoo.js?v=20261118-foothill-streets", "js/city-shuttle-animal-models.js?v=20261117-balloon-coach", "js/city-shuttle-wildlife.js?v=20261117-balloon-coach", "js/city-shuttle-course.js?v=20261117-balloon-coach", "js/city-shuttle-club.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-golf.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-pet-sites.js?v=20261117-balloon-coach", "js/city-shuttle-wetland-walk-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-errand.js?v=20261127-banyan-carry-r2", "js/city-shuttle-boardroom-sites.js?v=20261126-copper-seat-r3", "js/city-shuttle-pigeon.js?v=20261117-balloon-coach", "js/city-shuttle-boardroom.js?v=20261126-copper-seat-r3", "js/city-shuttle-rain-sites.js?v=20261202-city-rain-front", "js/city-shuttle-rain.js?v=20261202-city-heat", "js/city-shuttle-woodland-sites.js?v=20261117-balloon-coach", "js/city-shuttle-woodland.js?v=20261117-balloon-coach", "js/city-shuttle-linen-sites.js?v=20261117-balloon-coach", "js/city-shuttle-linen.js?v=20261117-balloon-coach", "js/city-shuttle-balloon-bus-sites.js?v=20261117-balloon-coach", "js/city-shuttle-stool-lane.js?v=20261117-stool-lane", "js/city-shuttle-balloon-bus.js?v=20261117-balloon-coach", "js/city-shuttle-opening-sites.js?v=20261117-balloon-coach", "js/city-shuttle-ferry-sites.js?v=20261201-river-07-helm-r2", "js/city-shuttle-finance-show.js?v=20261120-city-mending-hall", "js/city-shuttle-boat-drive.js?v=20261201-river-07-helm-r2", "js/city-shuttle-icey-fish-sites.js?v=20261201-icey-stone-pot","js/city-shuttle-icey-neighborhood.js?v=20261201-icey-stone-pot", "js/city-shuttle-icey-arts.js?v=20261128-icey-portrait-r2", "js/city-shuttle-icey-show.js?v=20261126-icey-show", "js/city-shuttle-icey-visitors.js?v=20261202-icey-cut-lanes", "js/city-shuttle-icey-monument.js?v=20261128-icey-portrait-r3", "js/city-shuttle-icey-errand.js?v=20261126-icey-plaza-r3", "js/city-shuttle-icey-resident-frontages.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-resident-sites.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-photo-sites.js?v=20261202-icey-photo-r2", "js/city-shuttle-icey-service-frontage.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-service-lanes.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-arrow-stalls.js?v=20261202-icey-arrow-market", "js/city-shuttle-icey-arrow-swap.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-arrow-market.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-exhibit.js?v=20261202-icey-arrow-market", "js/city-shuttle-south-shore.js?v=20261128-south-shore-waterline", "js/city-shuttle-market-routine.js?v=20261202-market-hall-shift", "js/city-shuttle-traffic-routine.js?v=20261202-city-routines-r2", "js/city-shuttle-snow-sites.js?v=20261202-city-snow-r3", "js/city-shuttle-snow-visual.js?v=20261202-city-snow", "js/city-shuttle-heat-visual.js?v=20261202-city-heat", "js/city-shuttle-heat-sites.js?v=20261202-city-heat", "js/city-shuttle-aurora-sky.js?v=20261203-city-aurora", "js/city-shuttle-aurora-sites.js?v=20261203-city-aurora", "js/city-shuttle-aurora-traffic.js?v=20261203-city-aurora", "js/city-shuttle-meteor-sites.js?v=20261204-meteor-fall-r2", "js/city-shuttle-tsunami-sites.js?v=20261203-city-tsunami", "js/city-shuttle-volcano-sites.js?v=20261203-city-volcano-r2", "js/city-shuttle-hail-market.js?v=20261203-city-hail-r3", "js/city-shuttle-tornado-sites.js?v=20261203-city-tornado", "js/city-shuttle-lightning-sites.js?v=20261203-city-thunder", "js/city-shuttle-visitor-sites.js?v=20261204-city-visitor", "js/city-shuttle-visitor-ship.js?v=20261204-city-visitor", "js/city-shuttle-shift-sites.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-old.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-front.js?v=20261204-shift-lane-r2", "js/city-shuttle-swarm-sites.js?v=20261204-city-swarm-r3", "js/city-shuttle-swarm-gallery.js?v=20261204-city-swarm-r3", "js/city-shuttle-701-sites.js?v=20261205-forest-701", "js/city-shuttle-701-pen.js?v=20261205-forest-701", "js/city-shuttle-701-machine.js?v=20261205-forest-701", "js/city-shuttle-villa-sites.js?v=20261210-cape-crossing", "js/city-shuttle-villa-house.js?v=20261210-cape-crossing", "js/city-shuttle-villa-lower.js?v=20261210-cape-crossing", "js/city-shuttle-city.js?v=20261210-cape-crossing", "js/city-shuttle-delivery.js?v=20261127-banyan-carry-r2","js/city-shuttle-water-fixtures.js?v=20261120-city-mending-hall","js/city-shuttle-water-room.js?v=20261120-city-mending-hall","js/city-shuttle-low-passage.js?v=20261120-city-mending-hall","js/city-shuttle-traversal-sites.js?v=20261120-city-mending-hall","js/city-shuttle-duel-stage.js?v=20261126-city-duel-residents", "js/city-shuttle-scene.js?v=20261210-cape-crossing", "js/city-shuttle-map.js?v=20261203-city-thunder", "js/city-shuttle-audio.js?v=20261204-meteor-fall-r2", "js/city-shuttle-people.js?v=20261202-icey-cut-lanes", "js/city-shuttle-skyline.js?v=20261118-village-frontage", "js/city-shuttle-original.js?v=20261204-meteor-fall-r2", "js/city-shuttle-litchi-hoist.js?v=20261117-market-hoist", "js/city-shuttle-photo.js?v=20261202-icey-photo", "js/city-shuttle.js?v=20261210-cape-crossing"],
    lifecycle: "__page_city_shuttle"
  },
  "ascii-void": {
    aliasOf: "city-shuttle",
    indexable: false,
    navSection: "games",
    title: "字符城市",
    description: "字符城市 — 字符禁区旧地址兼容入口",
    templateId: "page-city-shuttle",
    css: ["css/city-shuttle.css?v=20261210-cape-crossing", "css/city-shuttle-meteor.css?v=20261203-city-meteor-impact-r2"],
    js: ["js/city-shuttle-engine-url.js?v=20261202-shikan-irrigation", "js/city-shuttle-core.js?v=20261120-city-mending-hall", "js/city-shuttle-geometry.js?v=20261120-city-mending-hall", "js/city-shuttle-lighting.js?v=20261202-market-hall-shift", "js/city-shuttle-weather.js?v=20261203-city-thunder", "js/city-shuttle-weather-visual.js?v=20261203-city-tornado", "js/city-shuttle-streets.js?v=20261201-flower-geese", "js/city-shuttle-goose-sites.js?v=20261201-flower-geese", "js/city-shuttle-airport.js?v=20261128-airport-scenic-fit", "js/city-shuttle-neighborhoods.js?v=20261128-airport-scenic", "js/city-shuttle-wardrobe.js?v=20261117-balloon-coach", "js/city-shuttle-street-visits.js?v=20261117-balloon-coach", "js/city-shuttle-actors.js?v=20261203-city-meteor-r2","js/city-shuttle-cycle.js?v=20261129-city-cycle", "js/city-shuttle-helipads.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-rotorcraft.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-sky.js?v=20261129-city-rotorcraft-r2", "js/city-shuttle-waterbus-sites.js?v=20261201-water-bus-03","js/city-shuttle-transit.js?v=20261201-water-bus-03", "js/city-shuttle-alley.js?v=20261203-city-hail-r3", "js/city-shuttle-amenities.js?v=20261120-city-mending-hall", "js/city-shuttle-stool-lane-sites.js?v=20261117-city-lights", "js/city-shuttle-litchi-court.js?v=20261117-market-hoist", "js/city-shuttle-litchi.js?v=20261117-market-hoist", "js/city-shuttle-shijing.js?v=20261118-village-frontage", "js/city-shuttle-mill-sites.js?v=20261117-balloon-coach", "js/city-shuttle-passage-sites.js?v=20261120-city-mending-hall","js/city-shuttle-market-villages.js?v=20261120-city-mending-hall", "js/city-shuttle-flower-bus-sites.js?v=20261201-flower-crew", "js/city-shuttle-flower-bus.js?v=20261201-flower-crew", "js/city-shuttle-fish-sign.js?v=20261118-foothill-streets", "js/city-shuttle-steps-quarter.js?v=20261118-foothill-streets", "js/city-shuttle-wellback.js?v=20261120-city-mending-hall", "js/city-shuttle-eaves-roofs.js?v=20261117-balloon-coach", "js/city-shuttle-stair-supper-sites.js?v=20261117-balloon-coach", "js/city-shuttle-fan-repair.js?v=20261118-village-frontage", "js/city-shuttle-eaves.js?v=20261118-village-frontage", "js/city-shuttle-aquarium-sites.js?v=20261117-balloon-coach", "js/city-shuttle-river-terrace.js?v=20261202-city-routines", "js/city-shuttle-block-buildings.js?v=20261117-balloon-coach", "js/city-shuttle-frontages.js?v=20261118-foothill-streets", "js/city-shuttle-fabric.js?v=20261202-market-hall-shift", "js/city-shuttle-events.js?v=20261203-city-meteor-impact-r2", "js/city-shuttle-westland.js?v=20261120-city-mending-hall", "js/city-shuttle-foothill.js?v=20261118-foothill-streets", "js/city-shuttle-mountain-village.js?v=20261127-apiary-r2","js/city-shuttle-irrigation-gate.js?v=20261202-shikan-irrigation","js/city-shuttle-irrigation.js?v=20261202-shikan-irrigation-r2", "js/city-shuttle-apiary-errand.js?v=20261127-apiary-r2", "js/city-shuttle-capybara-sites.js?v=20261117-balloon-coach", "js/city-shuttle-zoo.js?v=20261118-foothill-streets", "js/city-shuttle-animal-models.js?v=20261117-balloon-coach", "js/city-shuttle-wildlife.js?v=20261117-balloon-coach", "js/city-shuttle-course.js?v=20261117-balloon-coach", "js/city-shuttle-club.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-golf.js?v=20261201-shallow-bay-round-r5", "js/city-shuttle-pet-sites.js?v=20261117-balloon-coach", "js/city-shuttle-wetland-walk-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-sites.js?v=20261117-balloon-coach", "js/city-shuttle-street-care-errand.js?v=20261127-banyan-carry-r2", "js/city-shuttle-boardroom-sites.js?v=20261126-copper-seat-r3", "js/city-shuttle-pigeon.js?v=20261117-balloon-coach", "js/city-shuttle-boardroom.js?v=20261126-copper-seat-r3", "js/city-shuttle-rain-sites.js?v=20261202-city-rain-front", "js/city-shuttle-rain.js?v=20261202-city-heat", "js/city-shuttle-woodland-sites.js?v=20261117-balloon-coach", "js/city-shuttle-woodland.js?v=20261117-balloon-coach", "js/city-shuttle-linen-sites.js?v=20261117-balloon-coach", "js/city-shuttle-linen.js?v=20261117-balloon-coach", "js/city-shuttle-balloon-bus-sites.js?v=20261117-balloon-coach", "js/city-shuttle-stool-lane.js?v=20261117-stool-lane", "js/city-shuttle-balloon-bus.js?v=20261117-balloon-coach", "js/city-shuttle-opening-sites.js?v=20261117-balloon-coach", "js/city-shuttle-ferry-sites.js?v=20261201-river-07-helm-r2", "js/city-shuttle-finance-show.js?v=20261120-city-mending-hall", "js/city-shuttle-boat-drive.js?v=20261201-river-07-helm-r2", "js/city-shuttle-icey-fish-sites.js?v=20261201-icey-stone-pot","js/city-shuttle-icey-neighborhood.js?v=20261201-icey-stone-pot", "js/city-shuttle-icey-arts.js?v=20261128-icey-portrait-r2", "js/city-shuttle-icey-show.js?v=20261126-icey-show", "js/city-shuttle-icey-visitors.js?v=20261202-icey-cut-lanes", "js/city-shuttle-icey-monument.js?v=20261128-icey-portrait-r3", "js/city-shuttle-icey-errand.js?v=20261126-icey-plaza-r3", "js/city-shuttle-icey-resident-frontages.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-resident-sites.js?v=20261202-icey-cut-lanes","js/city-shuttle-icey-photo-sites.js?v=20261202-icey-photo-r2", "js/city-shuttle-icey-service-frontage.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-service-lanes.js?v=20261202-icey-service-lanes","js/city-shuttle-icey-arrow-stalls.js?v=20261202-icey-arrow-market", "js/city-shuttle-icey-arrow-swap.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-arrow-market.js?v=20261202-icey-arrow-market-r3", "js/city-shuttle-icey-exhibit.js?v=20261202-icey-arrow-market", "js/city-shuttle-south-shore.js?v=20261128-south-shore-waterline", "js/city-shuttle-market-routine.js?v=20261202-market-hall-shift", "js/city-shuttle-traffic-routine.js?v=20261202-city-routines-r2", "js/city-shuttle-snow-sites.js?v=20261202-city-snow-r3", "js/city-shuttle-snow-visual.js?v=20261202-city-snow", "js/city-shuttle-heat-visual.js?v=20261202-city-heat", "js/city-shuttle-heat-sites.js?v=20261202-city-heat", "js/city-shuttle-aurora-sky.js?v=20261203-city-aurora", "js/city-shuttle-aurora-sites.js?v=20261203-city-aurora", "js/city-shuttle-aurora-traffic.js?v=20261203-city-aurora", "js/city-shuttle-meteor-sites.js?v=20261204-meteor-fall-r2", "js/city-shuttle-tsunami-sites.js?v=20261203-city-tsunami", "js/city-shuttle-volcano-sites.js?v=20261203-city-volcano-r2", "js/city-shuttle-hail-market.js?v=20261203-city-hail-r3", "js/city-shuttle-tornado-sites.js?v=20261203-city-tornado", "js/city-shuttle-lightning-sites.js?v=20261203-city-thunder", "js/city-shuttle-visitor-sites.js?v=20261204-city-visitor", "js/city-shuttle-visitor-ship.js?v=20261204-city-visitor", "js/city-shuttle-shift-sites.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-old.js?v=20261204-shift-lane-r2", "js/city-shuttle-shift-front.js?v=20261204-shift-lane-r2", "js/city-shuttle-swarm-sites.js?v=20261204-city-swarm-r3", "js/city-shuttle-swarm-gallery.js?v=20261204-city-swarm-r3", "js/city-shuttle-701-sites.js?v=20261205-forest-701", "js/city-shuttle-701-pen.js?v=20261205-forest-701", "js/city-shuttle-701-machine.js?v=20261205-forest-701", "js/city-shuttle-villa-sites.js?v=20261210-cape-crossing", "js/city-shuttle-villa-house.js?v=20261210-cape-crossing", "js/city-shuttle-villa-lower.js?v=20261210-cape-crossing", "js/city-shuttle-city.js?v=20261210-cape-crossing", "js/city-shuttle-delivery.js?v=20261127-banyan-carry-r2","js/city-shuttle-water-fixtures.js?v=20261120-city-mending-hall","js/city-shuttle-water-room.js?v=20261120-city-mending-hall","js/city-shuttle-low-passage.js?v=20261120-city-mending-hall","js/city-shuttle-traversal-sites.js?v=20261120-city-mending-hall","js/city-shuttle-duel-stage.js?v=20261126-city-duel-residents", "js/city-shuttle-scene.js?v=20261210-cape-crossing", "js/city-shuttle-map.js?v=20261203-city-thunder", "js/city-shuttle-audio.js?v=20261204-meteor-fall-r2", "js/city-shuttle-people.js?v=20261202-icey-cut-lanes", "js/city-shuttle-skyline.js?v=20261118-village-frontage", "js/city-shuttle-original.js?v=20261204-meteor-fall-r2", "js/city-shuttle-litchi-hoist.js?v=20261117-market-hoist", "js/city-shuttle-photo.js?v=20261202-icey-photo", "js/city-shuttle.js?v=20261210-cape-crossing"],
    lifecycle: "__page_city_shuttle"
  },
  tools: {
    path: "/tools",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "选择已上线的工具卡片，按页面提示导入内容或设置参数。",
        "查看实际处理结果，再预览、复制或下载。"
      ],
      "limits": [
        "各工具的格式、大小和浏览器要求不同，请查看对应帮助；敬请期待的卡片尚未开放。"
      ],
      "faq": [
        [
          "文件会上传吗？",
          "不同工具的处理方式不同：浏览器本地处理和依赖服务端的功能会在各工具帮助中说明。"
        ]
      ]
    },
    navSection: "tools",
    title: "工具箱",
    description: "实用在线工具箱：音乐解锁、图片压缩、二维码制作与解析、图片转拼豆、颜色工具、视频转 GIF 和 ASCII 字符画。",
    templateId: "page-tools",
    css: ["css/tools.css"],
    js: ["js/tool-cards.js?v=20261120-city-mending-hall"],
    lifecycle: "__page_tools"
  },
  colors: {
    path: "/tools/colors",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "上传或粘贴图片取色，或输入 HEX、RGB、HSL。",
        "保存色卡、导出配色；实体颜料区可按库存和目标颜色查找预测配方。"
      ],
      "limits": [
        "屏幕取色依赖支持 EyeDropper 的浏览器及 HTTPS；图片最大 20 MB、4000 万像素。",
        "色号估算与实测标定分开标注，预测色差不等于实物调色成功率。"
      ],
      "faq": [
        [
          "预测颜色和实物混色完全一致吗？",
          "不保证。实测标定和色号估算有不同适用范围；请使用页面提供的精度说明，并用独立实体试调验证。"
        ]
      ]
    },
    navSection: "tools",
    title: "颜色工具",
    description: "颜色工具：屏幕和图片取色、色卡与渐变、对比度检查，以及品牌颜料查色和实体颜料调色预测。",
    templateId: "page-colors",
    css: ["css/color-tools.css?v=20261008-paint-1", "css/paint-mixer.css?v=20261008-chief-2"],
    js: ["js/color-tools-core.js", "libs/spectral-3.0.0/spectral.js", "js/paint-mixer-core.js?v=20261008-chief-2", "js/paint-mixer.js?v=20261008-chief-2", "js/color-tools.js?v=20261008-paint-help-2"],
    lifecycle: "__page_colors"
  },
  beads: {
    path: "/tools/beads",
    indexable: true,
    updated: "2026-11-04",
    mobile: { required: false, reason: "逐格精修和图层操作在手机小屏上较难准确完成，使用电脑会更方便。" },
    help: {
      "steps": [
        "导入图片并选择图纸尺寸和色卡。",
        "编辑网格、文字和图层，预览后按逐色引导制作或导出。"
      ],
      "limits": [
        "屏幕预览与实体拼豆颜色可能存在差异，实际效果受品牌、材质和照明影响。"
      ],
      "faq": [
        [
          "预览颜色与实体拼豆一致吗？",
          "预览用于制作参考。品牌、批次、材质和照明会改变实物观感，应先核对实际色卡。"
        ]
      ]
    },
    navSection: "tools",
    title: "拼豆工坊",
    description: "拼豆图纸制作工具：图片转拼豆图纸、色卡映射、逐格精修、文字形状、材质预览与逐色制作引导。",
    templateId: "page-beads",
    css: ["css/bead-studio.css"],
    js: ["js/bead-studio-core.js", "js/bead-studio.js"],
    lifecycle: "__page_beads"
  },
  scramble: {
    path: "/tools/scramble",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "导入图片并设置混淆参数，预览后导出 PNG。",
        "还原时导入原始导出的混淆文件，按页面提示操作。"
      ],
      "limits": [
        "这是视觉混淆，不应作为敏感资料的安全加密。",
        "重编码、截图或平台压缩可能丢失还原所需的信息。"
      ],
      "faq": [
        [
          "截图或转成 JPG 后还可以还原吗？",
          "不能保证。请保存工具原始导出的 PNG，截图、重新压缩和转码可能丢失还原信息。"
        ]
      ]
    },
    navSection: "tools",
    title: "图片加密（混淆）",
    description: "图片加密混淆工具 PixelFlux：可逆打散图片像素与颜色，导出混淆 PNG 并支持还原。",
    templateId: "page-scramble",
    css: ["css/image-scramble.css"],
    js: ["js/image-scramble-core.js", "js/image-scramble.js"],
    lifecycle: "__page_scramble"
  },
  game: {
    path: "/games/roulette",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "添加玩家并设置弹巢与游戏规则。",
        "开始后按页面按钮轮流操作，结束后可重新开始。"
      ],
      "limits": [
        "这是网页随机娱乐游戏；随机结果不代表现实预测。"
      ],
      "faq": [
        [
          "可以自行调整规则吗？",
          "可以，开始前可配置玩家、弹巢和结束规则；以界面提供的设置为准。"
        ]
      ]
    },
    navSection: "games",
    title: "俄罗斯转盘",
    description: "俄罗斯转盘聚会小游戏：自定义玩家、弹巢和结束规则，通过随机结果进行互动。",
    templateId: "page-game",
    css: [],
    js: ["js/roulette.js"],
    lifecycle: "__page_game"
  },
  sokoban: {
    path: "/games/sokoban",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "选择关卡或随机关卡，查看目标位置。",
        "使用方向键移动角色，把所有箱子推到目标格；卡住时可撤销或重开。"
      ],
      "limits": [
        "箱子只能推不能拉，需要给角色保留移动空间。"
      ],
      "faq": [
        [
          "箱子推到角落怎么办？",
          "如果已经无法移出，可使用撤销或重开；先规划角色通路，避免把箱子推到非目标死角。"
        ]
      ]
    },
    navSection: "games",
    title: "推箱子",
    description: "在线推箱子益智游戏：推动箱子到目标位置，包含固定关卡与随机生成的可解关卡。",
    templateId: "page-sokoban",
    css: ["css/sokoban.css"],
    js: ["js/sokoban.js"],
    lifecycle: "__page_sokoban"
  },
  minesweeper: {
    path: "/games/minesweeper",
    indexable: true,
    updated: "2026-11-09",
    help: {
      "steps": [
        "选择难度并开始，按页面提示翻格或标记。",
        "手机上轻点翻格、长按插旗，棋盘较宽时可左右滑动。",
        "同时观察数字与下落变化，逐步判断安全位置。"
      ],
      "limits": [
        "下落后数字会变化，应以当前棋盘为准；触雷会结束本局。"
      ],
      "faq": [
        [
          "方块下落后还能按原数字推理吗？",
          "应以当前棋盘为准。下落改变邻居关系后，数字平台会重新计算。"
        ]
      ]
    },
    navSection: "games",
    title: "重力扫雷",
    description: "重力扫雷：结合经典数字推理与方块下落机制，翻开空格后数字平台随邻居变化重新计算。",
    templateId: "page-minesweeper",
    css: ["css/minesweeper.css"],
    js: ["js/minesweeper.js"],
    lifecycle: "__page_minesweeper"
  },
  snake: {
    path: "/games/snake",
    indexable: true,
    updated: "2026-11-04",
    help: {
      "steps": [
        "电脑使用方向键或 W/A/S/D；手机点击方向按钮开始，也可在棋盘上滑动转向。",
        "进入竞技场后收集食物和道具，躲避对手及障碍。"
      ],
      "limits": [
        "对手由程序控制；本页不是网络多人匹配服务。"
      ],
      "faq": [
        [
          "对手是真人联网玩家吗？",
          "本页对手由 AI 控制，不提供联网匹配。"
        ]
      ]
    },
    navSection: "games",
    title: "贪吃蛇竞技场",
    description: "贪吃蛇竞技场：与 AI 对手争夺食物，利用能力道具、障碍和大地图进行生存竞技。",
    templateId: "page-snake",
    css: ["css/snake.css"],
    js: ["js/snake.js"],
    lifecycle: "__page_snake"
  },
  billiards: {
    path: "/games/billiards",
    indexable: true,
    updated: "2026-11-09",
    help: {
      "steps": [
        "选择练习或人机模式，按页面提示瞄准和控制力度。",
        "根据所选模式完成击球，可在规则说明中学习中式八球规则。"
      ],
      "limits": [
        "网页物理模拟用于娱乐练习，不能替代真实球台训练。"
      ],
      "faq": [
        [
          "有哪些游戏模式？",
          "支持单人练习和 AI 对战，也提供中式八球规则说明。"
        ]
      ]
    },
    navSection: "games",
    title: "中式八球",
    description: "中式八球台球小游戏：支持单人练习、AI 对战和规则学习，调整击球方向与力度。",
    templateId: "page-billiards",
    css: ["css/billiards.css"],
    js: ["js/billiards.js"],
    lifecycle: "__page_billiards"
  },
  onlyup: {
    path: "/games/onlyup",
    indexable: true,
    updated: "2026-11-09",
    help: {
      "steps": [
        "方向键或 A/D 移动，空格、上方向键或 W 跳跃，R 重开，Esc 暂停。",
        "触屏上使用画面下方的左右、跳跃和暂停按钮。",
        "沿平台逐步攀升，观察落脚点并控制跳跃。"
      ],
      "limits": [
        "本作没有存档和安全网，坠落可能回到较低位置。"
      ],
      "faq": [
        [
          "跌落后会回到存档点吗？",
          "本作没有存档和安全网，跌落可能损失已经攀爬的高度。"
        ]
      ]
    },
    navSection: "games",
    title: "Only Up",
    description: "Only Up 网页像素攀爬游戏：跨越多个场景向高处挑战，避免失足坠落。",
    templateId: "page-onlyup",
    css: ["css/onlyup.css"],
    js: ["js/onlyup.js"],
    lifecycle: "__page_onlyup"
  },
  abyss: {
    path: "/games/abyss",
    indexable: true,
    updated: "2026-11-09",
    help: {
      "steps": [
        "选择角色和难度，进入战场后移动并收集经验。",
        "W/A/S/D 或方向键移动，P/Esc 暂停，R 重开；升级时点击卡片或按 1、2、3 选择能力。",
        "触屏上用左侧摇杆移动，右侧按钮暂停，全屏时可点按退出全屏。"
      ],
      "limits": [
        "普通、困难、噩梦和无限模式有不同结束条件；各能力以游戏内说明为准。"
      ],
      "faq": [
        [
          "普通模式和无限模式有什么区别？",
          "普通、困难与噩梦在击败最终 Boss 后结算，无限模式继续进行并增强后续敌人。"
        ]
      ]
    },
    navSection: "games",
    title: "深渊协议",
    description: "深渊协议生存小游戏：自动攻击、升级选择、武器进化、遗物和逻辑模块构筑，挑战不同难度与 Boss。",
    templateId: "page-abyss",
    css: ["css/abyss.css"],
    js: ["js/abyss-data.js", "js/abyss-sfx.js", "js/abyss.js"],
    lifecycle: "__page_abyss"
  },
  lottery: {
    path: "/tools/lottery",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "录入参与者和奖项，核对名单与数量。",
        "开始转盘抽奖，按页面显示查看结果并继续后续轮次。"
      ],
      "limits": [
        "抽奖结果用于活动互动，不提供第三方公证或审计认证。"
      ],
      "faq": [
        [
          "抽奖结果有第三方认证吗？",
          "本工具用于随机活动互动，不提供第三方公证或审计认证；开始前请核对名单与奖项。"
        ]
      ]
    },
    navSection: "tools",
    title: "幸运抽奖",
    description: "幸运抽奖工具：管理参与者与奖项，通过网页转盘完成随机抽奖和互动。",
    templateId: "page-lottery",
    css: ["css/lottery.css"],
    js: ["js/lottery.js"],
    lifecycle: "__page_lottery"
  },
  music: {
    path: "/tools/music-unlock",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "选择或拖入音乐文件，等待自动处理。",
        "成功后试听或下载；失败时查看原因，需要登录的 QQ 文件按页面帮助处理。"
      ],
      "limits": [
        "单个文件不超过 200 MB，部分 QQ 音乐文件需要账号登录信息和服务端查询密钥。",
        "保留原文件中的音频格式，不重新压缩；无法保证所有加密版本均受支持。"
      ],
      "faq": [
        [
          "解锁会重新压缩音频吗？",
          "不会重新压缩，保留文件中原有的音频格式，常见为 MP3、FLAC 或 OGG；详情见本页使用帮助。"
        ]
      ]
    },
    navSection: "tools",
    title: "音乐解锁",
    description: "音乐解锁工具：在浏览器处理 NCM、QMC、MFLAC、MGG 等支持的音乐文件，试听并下载原有音频。",
    templateId: "page-music",
    css: ["css/music.css"],
    js: ["js/ncm-decrypt.js", "js/qq-music-decrypt.js", "libs/qmcwasm/qmcwasm.js", "js/music.js"],
    lifecycle: "__page_music"
  },
  playlist: {
    path: "/tools/playlist",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "从歌单选择歌曲，或使用全局播放器导入本机支持的音频。",
        "通过全局播放器暂停、切歌、调整音量或打开歌单。"
      ],
      "limits": [
        "自动播放受浏览器限制，需要用户主动点击播放；刷新网页会重新加载。"
      ],
      "faq": [
        [
          "切换工具时音乐会停止吗？",
          "站内正常切换保留同一个播放器；主动刷新、关闭网页或设备中断播放则会重新加载或停止。"
        ]
      ]
    },
    navSection: "tools",
    title: "播放歌单",
    description: "网页音乐播放器：浏览站点歌单、选择歌曲，并在切换工具与小游戏时保持音乐连续播放。",
    templateId: "page-playlist",
    css: ["css/playlist.css"],
    js: ["js/playlist-page.js?v=20261005-startup"],
    lifecycle: "__page_playlist"
  },
  ai: {
    path: "/tools/ai",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "按页面提示配置自己的 API Key 与模型。",
        "新建话题、输入问题发送，可调整提示词或切换话题。"
      ],
      "limits": [
        "请求需要网络和相应 API 服务权限，调用费用及可用性由所用服务决定。",
        "回复可能出错；不要把密钥、隐私信息或未核实的回答作为公开内容。"
      ],
      "faq": [
        [
          "需要自己的 API Key 吗？",
          "需要。请使用有服务权限的个人 API Key；模型、费用和可用性以相应服务为准。"
        ]
      ]
    },
    navSection: "tools",
    title: "DeepSeek 聊天",
    description: "DeepSeek AI 聊天工具：流式对话、话题管理、提示词和模型设置，需要用户提供自己的 API Key。",
    templateId: "page-ai",
    css: [],
    js: ["js/ai.js"],
    lifecycle: "__page_ai"
  },
  ascii: {
    path: "/tools/ascii",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "上传图片，选择输出风格并调整转换参数。",
        "运行转换，查看实际结果后按页面提供的格式导出。"
      ],
      "limits": [
        "转换依赖服务器安装 ascii-image-converter；服务不可用时会显示错误。"
      ],
      "faq": [
        [
          "为什么转换服务不可用？",
          "该工具依赖服务器上的 ascii-image-converter。后端没有安装或暂时无法访问时，需要站点管理员检查服务。"
        ]
      ]
    },
    navSection: "tools",
    title: "ASCII 艺术",
    description: "图片转 ASCII 字符画工具：将图片转换为彩色、灰度或盲文等字符画，调整参数后预览和导出。",
    templateId: "page-ascii",
    css: ["css/ascii.css"],
    js: ["js/ascii.js"],
    lifecycle: "__page_ascii"
  },
  pixel: {
    path: "/tools/pixel",
    indexable: true,
    updated: "2026-11-04",
    help: {
      "steps": [
        "选择图片并调整像素尺寸与调色板。",
        "查看预览、微调效果，完成后导出 PNG。"
      ],
      "limits": [
        "像素化会减少细节，无法恢复原图中已经丢失的信息。"
      ],
      "faq": [
        [
          "像素化以后还能恢复原图细节吗？",
          "导出的像素画不能恢复已经丢失的细节，请另外保存原始图片。"
        ]
      ]
    },
    navSection: "tools",
    title: "图片像素化",
    description: "图片像素化工具：把图片转换为像素风格，调整调色板和视觉效果后导出 PNG。",
    templateId: "page-pixel",
    css: ["css/pixel.css"],
    js: ["libs/pixelit/pixelit.js", "js/pixel.js"],
    lifecycle: "__page_pixel"
  },
  compress: {
    path: "/tools/image-compress",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "添加图片，选择目标格式、尺寸和质量。",
        "处理后比较文件大小与预览，再下载单张或打包结果。"
      ],
      "limits": [
        "压缩效果取决于原图；有损格式与尺寸缩小可能减少细节，透明度也受输出格式影响。"
      ],
      "faq": [
        [
          "压缩后的文件一定更小吗？",
          "不一定。原图已经高度压缩或换用不同格式时，结果可能变大，请比较页面显示的实际大小和预览效果。"
        ]
      ]
    },
    navSection: "tools",
    title: "图片压缩",
    description: "在线图片压缩与格式转换工具：在浏览器批量处理图片、调整尺寸，支持 JPG、PNG、WebP 和打包下载。",
    templateId: "page-compress",
    css: ["css/compress.css"],
    js: ["libs/jszip/jszip.min.js", "libs/browser-image-compression/browser-image-compression.js", "js/compress.js"],
    lifecycle: "__page_compress"
  },
  "qr-reader": {
    path: "/tools/qr-reader",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "上传、拖入或粘贴一张二维码图片。",
        "查看识别内容并复制；识别出的网页链接需要手动打开。"
      ],
      "limits": [
        "支持 PNG、JPG、WebP、GIF、BMP，每张最大 20 MB；清晰度、遮挡和变形可能影响识别。"
      ],
      "faq": [
        [
          "识别后会自动打开网址吗？",
          "不会。先展示识别内容，网页链接需要你主动点击后打开。"
        ]
      ]
    },
    navSection: "tools",
    title: "二维码解析",
    description: "二维码解析工具：在浏览器本地识别图片中的链接、文本、Wi-Fi 和联系人信息，支持上传、拖入和粘贴。",
    templateId: "page-qr-reader",
    css: ["css/qr-reader.css"],
    js: ["js/qr-reader-core.js", "js/qr-reader-animation.js", "js/qr-reader.js"],
    lifecycle: "__page_qr_reader"
  },
  qr: {
    path: "/tools/qr",
    indexable: true,
    updated: "2026-11-02",
    help: {
      "steps": [
        "输入需要编码的内容，再调整颜色、Logo 和样式。",
        "预览并用实际设备扫码验证后，导出 PNG 或 SVG。"
      ],
      "limits": [
        "过低对比度、过大的 Logo 或复杂样式可能影响扫码成功率。"
      ],
      "faq": [
        [
          "生成后为什么扫码困难？",
          "检查内容长度、对比度、Logo 大小和样式；导出后应在目标设备上进行实际扫码验证。"
        ]
      ]
    },
    navSection: "tools",
    title: "二维码制作",
    description: "二维码制作工具：输入内容生成二维码，自定义 Logo、颜色、渐变和点阵样式，导出 PNG 或 SVG。",
    templateId: "page-qr",
    css: ["css/qr.css"],
    js: ["libs/qr-code-styling/qr-code-styling.js", "js/qr.js"],
    lifecycle: "__page_qr"
  },
  videogif: {
    path: "/tools/videogif",
    indexable: true,
    updated: "2026-11-04",
    mobile: { required: false, reason: "视频裁剪和 GIF 编码较占内存，手机处理长视频或高分辨率素材时可能卡顿。" },
    help: {
      "steps": [
        "导入视频，选择起止片段和裁剪范围。",
        "设置帧率、尺寸和循环次数，生成并预览 GIF 后下载。"
      ],
      "limits": [
        "视频解码取决于浏览器支持；片段过长、尺寸或帧率过大会增加处理时间和内存。"
      ],
      "faq": [
        [
          "GIF 可以保留视频声音吗？",
          "GIF 不包含音轨。请根据需要另外保留原始视频。"
        ]
      ]
    },
    navSection: "tools",
    title: "视频转 GIF",
    description: "视频转 GIF 工具：在浏览器导入视频、裁剪画面和片段、设置帧率与尺寸，生成 GIF 动图。",
    templateId: "page-videogif",
    css: ["css/videogif.css"],
    js: ["js/videogif-core.js", "js/videogif.js"],
    lifecycle: "__page_videogif"
  },
  doom: {
    path: "/games/doom",
    indexable: true,
    updated: "2026-11-04",
    mobile: { required: true, reason: "当前版本需要键盘移动和射击，尚未提供手机触屏控制。" },
    help: {
      "steps": [
        "使用桌面键鼠，在开始界面查看控制说明并进入游戏。",
        "按页面提示移动、瞄准和射击，可使用暂停或全屏。"
      ],
      "limits": [
        "首次进入需下载游戏资源，设备需支持 WebAssembly 和键盘操作；手机端显示电脑使用提示，不加载游戏引擎。"
      ],
      "faq": [
        [
          "需要上传游戏文件吗？",
          "本站随页面提供 Freedoom 自由数据，按页面提示下载资源后开始游戏；不会提供原版商业 WAD 下载。"
        ]
      ]
    },
    navSection: "games",
    title: "DOOM",
    description: "DOOM 网页射击游戏：使用 doomgeneric 与 Freedoom 自由数据，在浏览器运行 WebAssembly 经典 FPS。",
    templateId: "page-doom",
    css: ["css/doom.css"],
    js: ["js/doom.js"],
    lifecycle: "__page_doom"
  }
});
});
