import { solarTermTimestamp } from "./calendar.js";

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const PALACE_NAMES = {
  1: "坎一",
  2: "坤二",
  3: "震三",
  4: "巽四",
  5: "中五",
  6: "乾六",
  7: "兑七",
  8: "艮八",
  9: "离九",
};

const SOLAR_TERMS = [
  "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
  "立夏", "小满", "芒种", "夏至", "小暑", "大暑", "立秋", "处暑",
  "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至",
];

const QIMEN_BUREAUS = {
  冬至: [1, 7, 4],
  小寒: [2, 8, 5],
  大寒: [3, 9, 6],
  立春: [8, 5, 2],
  雨水: [9, 6, 3],
  惊蛰: [1, 7, 4],
  春分: [3, 9, 6],
  清明: [4, 1, 7],
  谷雨: [5, 2, 8],
  立夏: [4, 1, 7],
  小满: [5, 2, 8],
  芒种: [6, 3, 9],
  夏至: [9, 3, 6],
  小暑: [8, 2, 5],
  大暑: [7, 1, 4],
  立秋: [2, 5, 8],
  处暑: [1, 4, 7],
  白露: [9, 3, 6],
  秋分: [7, 1, 4],
  寒露: [6, 9, 3],
  霜降: [5, 8, 2],
  立冬: [6, 9, 3],
  小雪: [5, 8, 2],
  大雪: [4, 7, 1],
};

const QIMEN_INSTRUMENTS = ["戊", "己", "庚", "辛", "壬", "癸", "丁", "丙", "乙"];
const YUAN_NAMES = ["上元", "中元", "下元"];
const UPPER_BRANCHES = new Set(["子", "午", "卯", "酉"]);
const MIDDLE_BRANCHES = new Set(["寅", "申", "巳", "亥"]);

const GENERAL_BY_TERM = {
  冬至: ["丑", "大吉"],
  小寒: ["丑", "大吉"],
  大寒: ["子", "神后"],
  立春: ["子", "神后"],
  雨水: ["亥", "登明"],
  惊蛰: ["亥", "登明"],
  春分: ["戌", "河魁"],
  清明: ["戌", "河魁"],
  谷雨: ["酉", "从魁"],
  立夏: ["酉", "从魁"],
  小满: ["申", "传送"],
  芒种: ["申", "传送"],
  夏至: ["未", "小吉"],
  小暑: ["未", "小吉"],
  大暑: ["午", "胜光"],
  立秋: ["午", "胜光"],
  处暑: ["巳", "太乙"],
  白露: ["巳", "太乙"],
  秋分: ["辰", "天罡"],
  寒露: ["辰", "天罡"],
  霜降: ["卯", "太冲"],
  立冬: ["卯", "太冲"],
  小雪: ["寅", "功曹"],
  大雪: ["寅", "功曹"],
};

const MONTH_BRANCH_BY_TERM = {
  立春: "寅",
  雨水: "寅",
  惊蛰: "卯",
  春分: "卯",
  清明: "辰",
  谷雨: "辰",
  立夏: "巳",
  小满: "巳",
  芒种: "午",
  夏至: "午",
  小暑: "未",
  大暑: "未",
  立秋: "申",
  处暑: "申",
  白露: "酉",
  秋分: "酉",
  寒露: "戌",
  霜降: "戌",
  立冬: "亥",
  小雪: "亥",
  大雪: "子",
  冬至: "子",
  小寒: "丑",
  大寒: "丑",
};

const BUILD_OFFICERS = ["建", "除", "满", "平", "定", "执", "破", "危", "成", "收", "开", "闭"];
const BUILD_FAVORABLE = new Set(["除", "危", "定", "执", "成", "开"]);

const DIRECTIONS = [
  { key: "N", name: "北", trigram: "坎", mountains: ["壬", "子", "癸"] },
  { key: "NE", name: "东北", trigram: "艮", mountains: ["丑", "艮", "寅"] },
  { key: "E", name: "东", trigram: "震", mountains: ["甲", "卯", "乙"] },
  { key: "SE", name: "东南", trigram: "巽", mountains: ["辰", "巽", "巳"] },
  { key: "S", name: "南", trigram: "离", mountains: ["丙", "午", "丁"] },
  { key: "SW", name: "西南", trigram: "坤", mountains: ["未", "坤", "申"] },
  { key: "W", name: "西", trigram: "兑", mountains: ["庚", "酉", "辛"] },
  { key: "NW", name: "西北", trigram: "乾", mountains: ["戌", "乾", "亥"] },
];

const TRIGRAM_POLARITY = {
  乾: "阳",
  坎: "阳",
  艮: "阳",
  震: "阳",
  巽: "阴",
  离: "阴",
  坤: "阴",
  兑: "阴",
};

const EIGHT_MANSION = {
  坎: { 坎: "伏位", 艮: "五鬼", 震: "天医", 巽: "生气", 离: "延年", 坤: "绝命", 兑: "祸害", 乾: "六煞" },
  离: { 离: "伏位", 坎: "延年", 震: "生气", 巽: "天医", 乾: "绝命", 兑: "五鬼", 坤: "六煞", 艮: "祸害" },
  震: { 震: "伏位", 离: "生气", 坎: "天医", 巽: "延年", 兑: "绝命", 乾: "五鬼", 艮: "六煞", 坤: "祸害" },
  巽: { 巽: "伏位", 坎: "生气", 离: "天医", 震: "延年", 艮: "绝命", 坤: "五鬼", 兑: "六煞", 乾: "祸害" },
  乾: { 乾: "伏位", 兑: "生气", 艮: "天医", 坤: "延年", 离: "绝命", 震: "五鬼", 坎: "六煞", 巽: "祸害" },
  坤: { 坤: "伏位", 艮: "生气", 兑: "天医", 乾: "延年", 坎: "绝命", 巽: "五鬼", 离: "六煞", 震: "祸害" },
  艮: { 艮: "伏位", 坤: "生气", 乾: "天医", 兑: "延年", 巽: "绝命", 坎: "五鬼", 震: "六煞", 离: "祸害" },
  兑: { 兑: "伏位", 乾: "生气", 坤: "天医", 艮: "延年", 震: "绝命", 离: "五鬼", 巽: "六煞", 坎: "祸害" },
};

const PHYSIOGNOMY_ENTRIES = {
  面相: [
    {
      label: "额广",
      aliases: ["额广", "額廣", "额头宽", "額頭寬"],
      original: "額廣壽如松。",
      explanation: "这句话把额部宽广列作古代相法中的长寿象征。",
      source: "《麻衣神相》卷一“五法·切相歌”",
    },
    {
      label: "眉长",
      aliases: ["眉长", "眉長", "眉毛长", "眉毛長"],
      original: "眉須要寬廣清長，雙分入鬢。",
      explanation: "这条把眉形宽、清、长并列观察，并不只凭长度单断。",
      source: "《麻衣神相》卷一“五官”",
    },
    {
      label: "目正",
      aliases: ["目正", "眼正", "瞳子端正", "瞳子端定", "黑白分明"],
      original: "眼須要含藏不露，黑白分明，瞳子端定。",
      explanation: "这条所说的目正，具体包括目光收敛、黑白分明和瞳子端定。",
      source: "《麻衣神相》卷一“五官”",
    },
    {
      label: "耳厚",
      aliases: ["耳厚", "耳朵厚", "贴肉敦厚", "貼肉敦厚"],
      original: "耳須要色鮮，高聳過於眉，輪廓完成，貼肉敦厚。",
      explanation: "这条把耳色、位置、轮廓和厚薄放在一起看。",
      source: "《麻衣神相》卷一“五官”",
    },
    {
      label: "鼻直",
      aliases: ["鼻直", "鼻梁直", "鼻柱端直", "梁柱端直"],
      original: "鼻須要梁柱端直，印堂平闊，山根連印。",
      explanation: "这条把鼻梁端直与印堂、山根的形态合并观察。",
      source: "《麻衣神相》卷一“五官”",
    },
    {
      label: "口方唇红",
      aliases: ["口方", "唇红", "唇紅", "口方唇红", "口方唇紅"],
      original: "口須方大，唇紅端成。",
      explanation: "这条把口形方正与唇色、轮廓并列。",
      source: "《麻衣神相》卷一“五官”",
    },
  ],
  手相: [
    {
      label: "掌厚",
      aliases: ["掌厚", "手掌厚", "细嫩隆厚", "細嫩隆厚"],
      original: "手掌宜細嫩隆厚，紋路鮮明，指節勻稱。",
      explanation: "这条同时观察掌肉、掌纹和指节，不能只取其中一个词。",
      source: "《麻衣神相》卷一“取手足”",
    },
    {
      label: "纹路鲜明",
      aliases: ["纹路鲜明", "紋路鮮明", "掌纹清", "掌紋清"],
      original: "手掌宜細嫩隆厚，紋路鮮明，指節勻稱。",
      explanation: "古籍把掌纹清楚列在手部整体形态的观察项中。",
      source: "《麻衣神相》卷一“取手足”",
    },
    {
      label: "掌软",
      aliases: ["掌软", "掌軟", "软如绵", "軟如綿"],
      original: "掌軟如綿，或掌紅如血。",
      explanation: "古籍所列特征是掌软如绵，或掌红如血。",
      source: "《麻衣神相》卷一“取手足”",
    },
  ],
};

const CHARACTER_ENTRIES = {
  日: [
    {
      method: "装头测法",
      operation: "日 → 春、皆、百",
      original: "日（春、皆、百）。",
      explanation: "在“日”字上装头，可得到“春、皆、百”三个固定例字。",
      source: "《测字秘牒》卷一“装头测法”",
    },
    {
      method: "观梅测字",
      operation: "日：实",
      original: "日，實也，完全而不虧。",
      explanation: "观梅条把“日”解释为充实完整。",
      source: "《测字秘牒》卷一“观梅测字”",
    },
  ],
  月: [
    {
      method: "穿心测法",
      operation: "月 → 舟、用、冉、角",
      original: "月（舟、用、冉、角）。",
      explanation: "“月”字穿心，可变为“舟、用、冉、角”四个固定例字。",
      source: "《测字秘牒》卷一“穿心测法”",
    },
    {
      method: "观梅测字",
      operation: "月：时有圆缺",
      original: "月，缺也，時有圓缺，然事之有根。",
      explanation: "观梅条以月的圆缺说明事情有基础但会变化。",
      source: "《测字秘牒》卷一“观梅测字”",
    },
  ],
  合: [
    {
      method: "装头测法",
      operation: "合 → 答",
      original: "合（答）。",
      explanation: "原书把“合”装头成“答”。",
      source: "《测字秘牒》卷一“装头测法”",
    },
    {
      method: "接脚测法",
      operation: "合 → 枿、會",
      original: "合（枿、會）。",
      explanation: "原书把“合”接脚后的“枿”和“会”并列。",
      source: "《测字秘牒》卷一“接脚测法”",
    },
  ],
  田: [
    {
      method: "装头测法",
      operation: "田 → 留、富、當",
      original: "田（留、富、當）。",
      explanation: "在“田”字上装头，可变为“留、富、当”三个固定例字。",
      source: "《测字秘牒》卷一“装头测法”",
    },
    {
      method: "破解测法",
      operation: "田 → 古",
      original: "田（古）。",
      explanation: "原书在破解法中把“田”列作“古”的固定例。",
      source: "《测字秘牒》卷一“破解测法”",
    },
  ],
  王: [
    {
      method: "添笔测法",
      operation: "王 → 玉、弄、全、旺",
      original: "王（玉、弄、全、旺）。",
      explanation: "“王”字添笔，可变为“玉、弄、全、旺”四个固定例字。",
      source: "《测字秘牒》卷一“添笔测法”",
    },
  ],
  里: [
    {
      method: "包笼测法",
      operation: "里 → 墨",
      original: "里（墨）。",
      explanation: "原书把“里”列作周围包裹后成“墨”的固定例字。",
      source: "《测字秘牒》卷一“包笼测法”",
    },
  ],
  寬: [
    {
      method: "减笔测法",
      operation: "寬 → 莧、見",
      original: "寬（莧、見）。",
      explanation: "原书把“寬”减笔后得到“莧”或“見”列为固定例字。",
      source: "《测字秘牒》卷一“减笔测法”",
    },
  ],
  宽: [
    {
      method: "减笔测法",
      operation: "寬 → 莧、見",
      original: "寬（莧、見）。",
      explanation: "输入的简体“宽”对应原书“寬”条，原书列出减笔后的“莧”或“見”。",
      source: "《测字秘牒》卷一“减笔测法”",
    },
  ],
  先: [
    {
      method: "对关测法",
      operation: "先 → 牛头虎足、生头死足",
      original: "先（牛頭虎足、生頭死足）。",
      explanation: "“先”字的头尾可拆成“牛头虎足”或“生头死足”两组。",
      source: "《测字秘牒》卷一“对关测法”",
    },
  ],
  哉: [
    {
      method: "摘字测法",
      operation: "哉 → 土、戈",
      original: "哉（土、戈）。",
      explanation: "原书从“哉”字中摘取“土”和“戈”两个固定部件。",
      source: "《测字秘牒》卷一“摘字测法”",
    },
  ],
  天: [observationalCharacter("天", "凡事空虛，然利於行動。", "所问之事目前还没有实在结果，但采取行动较为有利。")],
  地: [observationalCharacter("地", "凡事有成，但嫌其遲。", "所问之事能够办成，只是进展较慢。")],
  人: [observationalCharacter("人", "凡事可成可敗，只在真誠方安。", "所问之事成败都有可能，保持真诚才能安稳。")],
  金: [observationalCharacter("金", "世之寶，人之累，久煉則良。", "金既是世间珍宝，也会成为人的负担，经过长久锤炼才会成为良材。")],
  木: [observationalCharacter("木", "春旺秋衰。", "木在春季旺盛，到秋季转衰。")],
  水: [observationalCharacter("水", "流通無住，獨不利於冬。", "水不断流动，不停留在一处，唯独冬季不利。")],
  火: [observationalCharacter("火", "日中則晦，耀夜有功；逢水則衰，得木則旺。", "火在白昼不显，夜晚照明有用；遇水转弱，得木则旺。")],
  土: [observationalCharacter("土", "萬物之母，事事有基，但遲滯不能速就。", "土是万物生长的根基，所问之事有基础，但进展迟缓，不能很快完成。")],
};

const DREAM_ENTRIES = [
  {
    title: "乘船渡江河",
    matches: (text) => /(乘船|坐船|船上)/u.test(text) && /(过江|過江|渡江|过河|過河|渡河)/u.test(text),
    original: "乘船渡江河得官。",
    explanation: "古籍直断为可得官；这是原书的历史占辞。",
    source: "《周公解梦》“船车游行物件”",
    tone: "forward",
  },
  {
    title: "大水澄清",
    matches: (text) => /(大水|河水|江水|湖水).*(清|澄)|(清|澄).*(大水|河水|江水|湖水)/u.test(text),
    original: "大水澄清大吉利。",
    explanation: "梦见大水澄清，古籍判为大吉。",
    source: "《周公解梦》“水火盗贼灯烛”",
    tone: "forward",
  },
  {
    title: "跌水不出",
    matches: (text) => /(落水|掉进水|掉進水|跌入水).*(没出来|沒出來|出不来|出不來|未出)/u.test(text),
    original: "自跌水中不出凶。",
    explanation: "梦见自己跌入水中且没有出来，古籍判为凶象；这两个条件必须同时满足。",
    source: "《周公解梦》“水火盗贼灯烛”",
    tone: "caution",
  },
  {
    title: "火焰炎炎",
    matches: (text) => /(火焰|烈火|大火熊熊|火很旺)/u.test(text),
    original: "火焰炎炎主發財。",
    explanation: "古籍把旺盛火焰列作财事增盛的梦象。",
    source: "《周公解梦》“水火盗贼灯烛”",
    tone: "forward",
  },
  {
    title: "火烟黑色",
    matches: (text) => /(黑烟|黑煙|黑色烟|黑色煙)/u.test(text),
    original: "火煙黑色主疾病。",
    explanation: "古籍直断为主疾病；这是原书的历史占辞。",
    source: "《周公解梦》“水火盗贼灯烛”",
    tone: "caution",
  },
  {
    title: "龙当门",
    matches: (text) => /(龙|龍).*(门|門)|(门|門).*(龙|龍)/u.test(text),
    original: "龍當門者大吉昌。",
    explanation: "古籍直断为大吉昌；这是原书的历史占辞。",
    source: "《周公解梦》“龙蛇禽兽等类”",
    tone: "forward",
  },
  {
    title: "犬吠人",
    matches: (text) => !/(主人|我|自己)/u.test(text)
      && /((犬|狗).*(陌生人|路人|他人).*(吠|叫))|((犬吠|狗吠|狗叫).*(陌生人|路人|他人))/u.test(text),
    original: "犬吠人鬼來求食。",
    explanation: "古籍说，梦见狗对人叫，表示有鬼来求食。",
    source: "《周公解梦》“牛马猪羊六畜”",
    tone: "caution",
  },
  {
    title: "犬吠主人",
    matches: (text) => /((犬|狗).*(主人|我|自己).*(吠|叫))|((犬吠|狗吠|狗叫).*(主人|我|自己))/u.test(text),
    original: "犬吠主人失財凶。",
    explanation: "古籍说，梦见狗对主人叫，是失财的不利梦象。",
    source: "《周公解梦》“牛马猪羊六畜”",
    tone: "caution",
  },
  {
    title: "行路逢雨",
    matches: (text) => /(走路|行路|赶路|趕路).*(雨)|(雨).*(走路|行路|赶路|趕路)/u.test(text),
    original: "行路逢雨有酒食。",
    explanation: "古籍把行路时遇雨归为将有饮食款待的梦象。",
    source: "《周公解梦》“天地日月星辰”",
    tone: "forward",
  },
];

const LANDFORM_ENTRIES = [
  {
    label: "前水",
    matches: (text) => /(前有水|前方有水|明堂有水|水在前)/u.test(text),
    original: "經曰：氣乘風則散，界水則止。",
    explanation: "前方见水只命中“界水”这一原则，还要继续确认水是否真能收束地势。",
    source: "《葬书》内篇二",
  },
  {
    label: "后山",
    matches: (text) => /(后有山|後有山|后方有山|後方有山|背后有山|背後有山|后靠山|後靠山)/u.test(text),
    original: "夫葬以左為青龍，右為白虎，前為朱雀，後為玄武。",
    explanation: "这条先把后方山势归到玄武位，是否合格仍要看具体形态。",
    source: "《葬书》外篇四",
  },
  {
    label: "左右护砂",
    matches: (text) => /(左右.*(护砂|護砂|环抱|環抱)|两侧.*(护砂|護砂|环抱|環抱)|兩側.*(護砂|環抱))/u.test(text),
    original: "以支為龍虎者，來止跡乎岡阜，要如肘臂，謂之環抱。",
    explanation: "古籍要求两侧山支像肘臂环抱，单说左右都有山还不够。",
    source: "《葬书》外篇四",
  },
  {
    label: "四面受风",
    matches: (text) => /(四面受风|四面受風|风大无遮|風大無遮|无遮挡|無遮擋)/u.test(text),
    original: "經曰：氣乘風則散，界水則止。",
    explanation: "无遮挡而受风命中“乘风则散”这一条。",
    source: "《葬书》内篇二",
  },
  {
    label: "水势湍急",
    matches: (text) => /(水流急|水勢急|水势急|湍急|急流)/u.test(text),
    original: "以水為朱雀者，衰旺系乎形應，忌夫湍激，謂之悲泣。",
    explanation: "古籍明确把前方水流湍急列为需要避开的形态。",
    source: "《葬书》外篇四",
  },
  {
    label: "山水回环",
    matches: (text) => /(山来水回|山來水回|山水回环|山水回環|水绕山环|水繞山環)/u.test(text),
    original: "經曰：山來水迴，貴壽而財。",
    explanation: "山势来聚、水势回环，古籍直断为贵、寿、财。",
    source: "《葬书》外篇四",
  },
];

const OMEN_ENTRIES = [
  {
    label: "月晕",
    matches: (text) => /(月晕|月暈|月亮.*光环|月亮.*光環)/u.test(text),
    passages: [
      {
        title: "月晕形态",
        original: "石氏占曰：月傍有氣圓而周匝，黃白名為暈。",
        explanation: "古书先把月旁圆周形的黄白气带归为月晕。",
        source: "《唐开元占经》卷十五“月晕占”",
      },
      {
        title: "月晕旧占",
        original: "巫咸曰：月之暈者，臣專權之象。",
        explanation: "古代占候把月晕解释为臣下专权之象，这是历史占辞。",
        source: "《唐开元占经》卷十五“月晕占”",
      },
    ],
  },
  {
    label: "日晕",
    matches: (text) => /(日晕|日暈|太阳.*光环|太陽.*光環)/u.test(text),
    passages: [
      {
        title: "日晕形态",
        original: "石氏曰：日傍有氣圓而周匝，內赤外青，名為暈。",
        explanation: "古书以太阳周围成圈、内赤外青的气带定义日晕。",
        source: "《唐开元占经》卷八“日晕占”",
      },
    ],
  },
  {
    label: "虹",
    matches: (text) => /(彩虹|虹霓|虹蜺|虹)/u.test(text),
    passages: [
      {
        title: "虹蜺形态",
        original: "色著為虹，色微為蜺。",
        explanation: "古书以颜色鲜明或较淡区分虹与蜺。",
        source: "《唐开元占经》卷九十八“虹蜺占”",
      },
      {
        title: "晴雨旧占",
        original: "虹蜺見雨即晴，旱即雨。",
        explanation: "古代占候说，雨后见虹则转晴，旱时见虹则将雨；判断要结合当时天气。",
        source: "《唐开元占经》卷九十八“虹蜺占”",
      },
    ],
  },
  {
    label: "星陨",
    matches: (text) => /(流星雨|群星.*(坠|墜|落|陨|隕)|星.*(如雨|與雨偕|与雨偕))/u.test(text),
    passages: [
      {
        title: "星陨旧说",
        original: "左傳曰：星隕如雨，與雨偕也。",
        explanation: "这条记录的是众多星光同时下落的古代描述。",
        source: "《唐开元占经》卷七十六“星陨占”",
      },
    ],
  },
];

function observationalCharacter(character, original, explanation) {
  return {
    method: "观梅测字",
    operation: `${character}：固定物象条`,
    original,
    explanation,
    source: "《测字秘牒》卷一“观梅测字”",
  };
}

function mod(value, modulus) {
  return ((value % modulus) + modulus) % modulus;
}

function textValue(value) {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function requireText(inputs, keys, message) {
  for (const key of keys) {
    const value = textValue(inputs?.[key]);
    if (value) return value;
  }
  throw new Error(message);
}

function parseCivil(value, label, requireTime = true) {
  const raw = textValue(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/u.exec(raw);
  if (!match || (requireTime && match[4] == null)) {
    throw new Error(`${label}格式不完整，请按 YYYY-MM-DD${requireTime ? "THH:mm" : ""} 填写。`);
  }
  const [, yearText, monthText, dayText, hourText = "12", minuteText = "00"] = match;
  const civil = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
  };
  const check = new Date(Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute));
  if (
    check.getUTCFullYear() !== civil.year ||
    check.getUTCMonth() + 1 !== civil.month ||
    check.getUTCDate() !== civil.day ||
    civil.hour > 23 ||
    civil.minute > 59
  ) {
    throw new Error(`${label}不是有效日期，请重新填写。`);
  }
  civil.dayKey = Date.UTC(civil.year, civil.month - 1, civil.day);
  civil.timeKey = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute);
  return civil;
}

function formatCivilDate(civil) {
  return `${civil.year}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`;
}

function solarTermCandidates(year) {
  return [year - 1, year, year + 1].flatMap((candidateYear) => SOLAR_TERMS.map((name, termIndex) => ({
    name,
    termIndex,
    timeKey: solarTermTimestamp(candidateYear, termIndex) + 8 * 3600000,
  })));
}

function solarTermAtTimeKey(timeKey, year) {
  const elapsed = solarTermCandidates(year)
    .filter((term) => term.timeKey <= timeKey)
    .sort((a, b) => b.timeKey - a.timeKey);
  if (!elapsed.length) throw new Error("无法定位当前节气，请检查日期。");
  return elapsed[0];
}

function solarTermAt(civil) {
  if (civil.year < 1901 || civil.year > 2099) {
    throw new Error("当前节气换算支持 1901—2099 年，请换用该范围内的日期。 ".trim());
  }
  return solarTermAtTimeKey(civil.timeKey, civil.year);
}

function jieTransitionOnDay(civil) {
  const start = civil.dayKey;
  const end = start + 86400000;
  return solarTermCandidates(civil.year)
    .filter((term) => term.termIndex % 2 === 0 && term.timeKey > start && term.timeKey < end)
    .sort((a, b) => a.timeKey - b.timeKey)[0] ?? null;
}

function sexagenaryDayIndex(civil) {
  const anchor = Date.UTC(2000, 0, 7);
  return mod(Math.round((civil.dayKey - anchor) / 86400000), 60);
}

function sexagenaryName(index) {
  return `${STEMS[mod(index, 10)]}${BRANCHES[mod(index, 12)]}`;
}

function questionOr(inputs, fallback) {
  return textValue(inputs?.question) || fallback;
}

function makeEngine(run) {
  return Object.freeze({ run });
}

function runQimen(inputs) {
  const castTime = requireText(inputs, ["cast-time", "datetime"], "请填写起局时刻，再启动时家奇门。");
  const civil = parseCivil(castTime, "起局时刻");
  const term = solarTermAt(civil);
  const dayIndex = sexagenaryDayIndex(civil);
  let daysBack = 0;
  while (![0, 5].includes(mod(dayIndex - daysBack, 10))) daysBack += 1;
  const headIndex = mod(dayIndex - daysBack, 60);
  const headBranch = BRANCHES[headIndex % 12];
  const yuanIndex = UPPER_BRANCHES.has(headBranch) ? 0 : MIDDLE_BRANCHES.has(headBranch) ? 1 : 2;
  const yuan = YUAN_NAMES[yuanIndex];
  const yangTerms = new Set(["冬至", "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨", "立夏", "小满", "芒种"]);
  const dun = yangTerms.has(term.name) ? "阳遁" : "阴遁";
  const bureau = QIMEN_BUREAUS[term.name][yuanIndex];
  const palaceValues = {};
  QIMEN_INSTRUMENTS.forEach((instrument, index) => {
    const palace = mod(bureau - 1 + (dun === "阳遁" ? index : -index), 9) + 1;
    palaceValues[palace] = instrument;
  });
  const palaceText = Object.keys(PALACE_NAMES)
    .map(Number)
    .map((palace) => `${PALACE_NAMES[palace]}：${palaceValues[palace]}`)
    .join("｜");
  const question = questionOr(inputs, "本次占问");
  const startPalace = PALACE_NAMES[bureau];

  return {
    stages: [
      { title: "读取时刻", detail: `${formatCivilDate(civil)} ${String(civil.hour).padStart(2, "0")}:${String(civil.minute).padStart(2, "0")}。` },
      { title: "定位节气", detail: `所占时刻落在${term.name}节气段。` },
      { title: "分阴阳遁", detail: `${term.name}在${dun}半年的定局表内，本次用${dun}。` },
      { title: "寻找符头", detail: `${sexagenaryName(dayIndex)}日向前取${sexagenaryName(headIndex)}为符头，符头支为${headBranch}。` },
      { title: "分上中下元", detail: `${headBranch}属${yuan}组，取${term.name}${yuan}局数。` },
      { title: "布六仪三奇", detail: `${dun}${bureau}局从${startPalace}起${dun === "阳遁" ? "顺" : "逆"}布戊己庚辛壬癸丁丙乙。` },
      { title: "九宫地盘成盘", detail: palaceText },
    ],
    result: {
      title: `${term.name}${yuan}·${dun}${bureau}局地盘`,
      subtitle: `时家奇门·节气三元地盘｜占问记录：${question}`,
      items: [
        { label: "起局时刻", value: castTime },
        { label: "日辰与符头", value: `${sexagenaryName(dayIndex)}日｜${sexagenaryName(headIndex)}符头` },
        { label: "遁局", value: `${dun}${bureau}局`, detail: `${term.name}${yuan}` },
        { label: "地盘奇仪", value: palaceText },
      ],
    },
    passages: [
      {
        title: "节气定局",
        original: "冬至驚蟄一七四，夏至白露九三六，小寒二八五相隨，小暑八二五之間。大寒春分三九六，大暑秋分七一四，芒種六三九是儀，立秋二五八循環。穀雨小滿五二八，霜降小雪五八二，立春八五二相宜，大雪四七一相關。清明立夏四一七，處暑排來一四七，雨水九六三為奇，立冬寒露六九三。",
        explanation: `歌诀按节气依次给出上、中、下三元的局数，本次从${term.name}条取数。`,
        source: "《奇门遁甲统宗》卷一“阴阳二遁顺逆起例”",
      },
      {
        title: "三元符头",
        original: "符頭所臨之支值子午卯酉則為上元；值寅申巳亥則為中元；值辰戌丑未則為下元。",
        explanation: "符头地支落在哪一组，就决定本次采用上元、中元或下元。",
        source: "《奇门遁甲统宗》卷二“定三元法”",
      },
      {
        title: `${dun}布法`,
        original:
          dun === "阳遁"
            ? "陽遁九局，順布六儀，逆布三奇。"
            : "陰遁九局，逆布六儀，順布三奇。",
        explanation: `${dun}从局数所在宫起布九个奇仪，本次从${startPalace}开始。`,
        source: `《奇门遁甲统宗》卷二“${dun}”`,
      },
    ],
    analysis: {
      paragraphs: [
        { title: "定局", text: `本次以${term.name}、${sexagenaryName(headIndex)}符头定为${yuan}${dun}${bureau}局。` },
        { title: "地盘", text: `戊落${startPalace}，其余六仪三奇按${dun === "阳遁" ? "顺宫" : "逆宫"}排完，九宫没有留空。` },
        { title: "范围", text: "本入口只按当前节气、符头和三元表定位地盘，不处理超神、接气和置闰。" },
      ],
      direct: `这次按节气符头表排出${term.name}${yuan}${dun}${bureau}局，戊从${startPalace}起，随后${dun === "阳遁" ? "顺" : "逆"}排到乙；本入口不含超神、接气和置闰，也不排九星、八门、八神、值符和值使。`,
    },
  };
}

function runDaliuren(inputs) {
  const castTime = requireText(inputs, ["cast-time", "datetime"], "请填写占问时刻，再启动大六壬。");
  const civil = parseCivil(castTime, "占问时刻");
  const term = solarTermAt(civil);
  const [generalBranch, generalName] = GENERAL_BY_TERM[term.name];
  const hourIndex = Math.floor(mod(civil.hour + 1, 24) / 2);
  const hourBranch = BRANCHES[hourIndex];
  const generalIndex = BRANCHES.indexOf(generalBranch);
  const heavenByEarth = BRANCHES.map((earth, earthIndex) => ({
    earth,
    heaven: BRANCHES[mod(generalIndex + earthIndex - hourIndex, 12)],
  }));
  const plateText = heavenByEarth.map(({ earth, heaven }) => `${earth}上${heaven}`).join("｜");
  const shift = mod(generalIndex - hourIndex, 12);
  const question = questionOr(inputs, "本次占问");

  return {
    stages: [
      { title: "读取占时", detail: `${castTime}换得${hourBranch}时。` },
      { title: "定位节气", detail: `所占时刻已过${term.name}。` },
      { title: "确定月将", detail: `${term.name}节气段用${generalName}${generalBranch}将。` },
      { title: "月将加时", detail: `把${generalBranch}将加在地盘${hourBranch}时之上。` },
      { title: "顺布天盘", detail: plateText },
    ],
    result: {
      title: `${generalName}${generalBranch}将加${hourBranch}时天盘`,
      subtitle: `大六壬·月将加时天盘｜占问记录：${question}`,
      items: [
        { label: "占问时刻", value: castTime },
        { label: "月将", value: `${generalName}·${generalBranch}将`, detail: `${term.name}后取将` },
        { label: "占时", value: `${hourBranch}时` },
        { label: "天地盘", value: plateText },
      ],
    },
    passages: [
      {
        title: "月将取法",
        original: "正月雨水後日躔娵訾之次入亥宮，乃登明將也；二月春分後日躔降婁之次入戌宮，乃河魁將也；三月穀雨後日躔大梁之次入酉宮，乃從魁將也；四月小滿後日躔實沈之次入申宮，乃傳送將也；五月夏至後日躔鶉首之次入未宮，乃小吉將也；六月大暑後日躔鶉火之次入午宮，乃勝光將也；七月處暑後日躔鶉尾之次入巳宮，乃太乙將也；八月秋分後日躔壽星之次入辰宮，乃天罡將也；九月霜降後日躔大火之次入卯宮，乃太沖將也；十月小雪後日躔析木之次入寅宮，乃功曹將也；十一月冬至後日躔星紀之次入丑宮，乃大吉將也；十二月大寒後日躔玄枵之次入子宮，乃神後將也。",
        explanation: `十二个月将按中气轮换，本次${term.name}后取${generalBranch}为${generalName}将。`,
        source: "《六壬指南》卷一“月将”",
      },
      {
        title: "加时布盘",
        original: "每以此值月之將而加來人所占之正時上，順布十二宮辰，即天盤也。",
        explanation: "把月将放到占时地支上，再顺排十二支，就得到天盘。",
        source: "《六壬指南》卷一“月将加时”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "月将", text: `${term.name}后用${generalName}${generalBranch}将，不按公历月份直接替代。` },
        { title: "天盘", text: shift === 0 ? "月将与占时同支，天地盘十二支逐位相重。" : `天盘相对地盘顺移${shift}位，十二宫已经排全。` },
      ],
      direct:
        shift === 0
          ? `这次只排月将加时天盘：${generalBranch}将加${hourBranch}时，天地十二支一一相重，排成伏吟；四课、三传和天将不在本次结果内。`
          : `这次只排月将加时天盘：${generalBranch}将加${hourBranch}时，天盘相对地盘顺移${shift}位；四课、三传和天将不在本次结果内。`,
    },
  };
}

function runTaiyi(inputs) {
  const yearRaw = requireText(inputs, ["year"], "请填写所占年份，再启动太乙岁计。");
  const year = Number(yearRaw);
  if (!Number.isInteger(year) || year < 1 || year > 9999) throw new Error("所占年份必须是1至9999的整数。");
  const accumulatedYears = 1937281 + (year - 724);
  const remainder360 = mod(accumulatedYears - 1, 360) + 1;
  const remainder72 = mod(remainder360 - 1, 72) + 1;
  const remainder24 = mod(remainder72 - 1, 24) + 1;
  const palaceSequence = [1, 2, 3, 4, 6, 7, 8, 9];
  const palace = palaceSequence[Math.ceil(remainder24 / 3) - 1];
  const yearInPalace = mod(remainder24 - 1, 3) + 1;
  const question = questionOr(inputs, "本次占问");

  return {
    stages: [
      { title: "固定载法", detail: "本入口采用《太乙金镜式经》卷一的岁计太乙所在法。" },
      { title: "推上元积年", detail: `以开元十二年甲子积一百九十三万七千二百八十一算为锚，推到${year}年。` },
      { title: "去周纪与元法", detail: `积年${accumulatedYears}，三百六十余${remainder360}，七十二余${remainder72}。` },
      { title: "取二十四小周", detail: `再以二十四去之，余${remainder24}，每三年换一宫。` },
      { title: "顺行八宫", detail: `顺行一、二、三、四、六、七、八、九宫，不游中五，落${PALACE_NAMES[palace]}。` },
    ],
    result: {
      title: `${year}年岁计·太乙在${PALACE_NAMES[palace]}`,
      subtitle: `太乙岁计·三年一宫｜占问记录：${question}`,
      items: [
        { label: "固定载法", value: "岁计", detail: "三年一宫" },
        { label: "所占年份", value: `${year}年` },
        { label: "积年", value: String(accumulatedYears) },
        { label: "二十四小周余数", value: String(remainder24) },
        { label: "太乙所在", value: `${PALACE_NAMES[palace]}宫`, detail: `入宫第${yearInPalace}年` },
      ],
    },
    passages: [
      {
        title: "上元积年",
        original: "自上元混沌甲子之歲至今大唐開元十二年甲子歲，積得一百九十三萬七千二百八十一算。上考往古每年減一算，下檢將來每年加一算。",
        explanation: "以开元十二年甲子为固定锚点，往后每年加一算。",
        source: "《太乙金镜式经》卷一“推上元积年”",
      },
      {
        title: "太乙所在",
        original: "以太乙小周法二十四除之，又不盡以三約之為宮數；其宮數命起一宮，順行八宮，不遊中五。",
        explanation: "余数按三年一宫分组，再沿八宫顺行并跳过中五。",
        source: "《太乙金镜式经》卷一“推太乙所在法”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "积年", text: `${year}年距开元十二年甲子增${year - 724}算，得到积年${accumulatedYears}。` },
        { title: "行宫", text: `二十四小周余${remainder24}，落八宫顺序中的${PALACE_NAMES[palace]}，处在该宫第${yearInPalace}年。` },
      ],
      direct: `这个入口固定按岁计排局：${year}年的太乙落${PALACE_NAMES[palace]}，在该宫第${yearInPalace}年；本次问“${question}”就以这个年度位置为准。`,
    },
  };
}

function runXieji(inputs) {
  const startRaw = textValue(inputs?.["date-start"]);
  const endRaw = textValue(inputs?.["date-end"]);
  if (!startRaw || !endRaw) throw new Error("请同时填写起始日期和结束日期，再筛十二建。");
  const start = parseCivil(startRaw, "起始日期", false);
  const end = parseCivil(endRaw, "结束日期", false);
  const dayCount = Math.round((end.dayKey - start.dayKey) / 86400000) + 1;
  if (dayCount < 1) throw new Error("结束日期不能早于起始日期，请重新填写日期范围。");
  if (dayCount > 31) throw new Error("一次最多筛选31天，请缩短起止日期范围。");
  const rows = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = new Date(start.dayKey + offset * 86400000);
    const civil = {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: 12,
      minute: 0,
      dayKey: Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
      timeKey: Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12),
    };
    const term = solarTermAt(civil);
    const startTerm = solarTermAtTimeKey(civil.dayKey, civil.year);
    const transition = jieTransitionOnDay(civil);
    const monthBranches = transition
      ? [MONTH_BRANCH_BY_TERM[startTerm.name], MONTH_BRANCH_BY_TERM[transition.name]]
      : [MONTH_BRANCH_BY_TERM[term.name]];
    const dayIndex = sexagenaryDayIndex(civil);
    const dayBranch = BRANCHES[dayIndex % 12];
    const officers = [...new Set(monthBranches)].map((monthBranch) => {
      const officer = BUILD_OFFICERS[mod(BRANCHES.indexOf(dayBranch) - BRANCHES.indexOf(monthBranch), 12)];
      return { monthBranch, officer, favorable: BUILD_FAVORABLE.has(officer) };
    });
    rows.push({
      date: formatCivilDate(civil),
      term: transition ? `${startTerm.name}交${transition.name}` : term.name,
      transition,
      dayName: sexagenaryName(dayIndex),
      officers,
    });
  }
  const favorableDates = rows.flatMap((row) => row.officers
    .filter((entry) => entry.favorable)
    .map((entry) => `${row.date}${entry.officer}日`));
  const cautiousDates = rows.flatMap((row) => row.officers
    .filter((entry) => !entry.favorable)
    .map((entry) => `${row.date}${entry.officer}日`));

  return {
    stages: [
      { title: "读取日期范围", detail: `${startRaw}至${endRaw}，共${dayCount}天。` },
      { title: "按节定月建", detail: `逐日按节气换月建，不按农历初一换建。` },
      { title: "从月建起建", detail: `逐日把日支与当月月建对齐，顺排建除满平定执破危成收开闭。` },
      { title: "列出十二建", detail: rows.map((row) => `${row.date}${row.officers.map((entry) => `${entry.officer}日`).join("、")}`).join("｜") },
    ],
    result: {
      title: `${startRaw}至${endRaw}·十二建`,
      subtitle: `《钦定协纪辨方书》月建十二神（十二建）`,
      items: rows.map((row) => ({
        label: row.date,
        value: `${row.officers.map((entry) => `${entry.officer}日`).join("、")}（${row.dayName}）`,
        detail: row.transition
          ? `交节双值｜${row.officers.map((entry) => `${entry.monthBranch}月建取${entry.officer}`).join("；")}`
          : `${row.term}后${row.officers[0].monthBranch}月建｜十二建单项列为${row.officers[0].favorable ? "吉类" : "凶类"}`,
      })),
    },
    passages: [
      {
        title: "十二建次序",
        original: "厯家以建除滿平定執破危成收開閉，凡十二日周而復始；每月交節則疊兩值日，其法從月建上起建，順行十二辰。",
        explanation: "先找当月月建，再依日支顺排十二建；遇交节当天，旧月建和新月建的值日同时列出。",
        source: "《钦定协纪辨方书》卷四“月建十二神”",
      },
      {
        title: "本条取舍",
        original: "除危定執成開為吉，建破平收滿閉為凶。",
        explanation: "这句话只给十二建这一项的六吉类、六凶类，不能代替完整择日。",
        source: "《钦定协纪辨方书》卷四“月建十二神”",
      },
      {
        title: "不可执一而论",
        original: "大抵凡日吉神多則吉，凶神多則凶，又各視其神之宜忌以為趨避，亦未可以執一而論也。",
        explanation: "完整择日还要合看其他神煞和具体事项，不能只凭十二建一项决定。",
        source: "《钦定协纪辨方书》卷四“月建十二神”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "十二建吉类", text: favorableDates.length ? favorableDates.join("、") : "这段日期没有落入本条六个吉类。" },
        { title: "十二建凶类", text: cautiousDates.length ? cautiousDates.join("、") : "这段日期没有落入本条六个凶类。" },
        { title: "取用边界", text: "这里只完成月建十二神这一项；实际择日还须结合事项和其他神煞。" },
      ],
      direct: favorableDates.length
        ? `这${dayCount}天只按十二建一项看，${favorableDates.join("、")}属吉类，${cautiousDates.length ? `${cautiousDates.join("、")}属凶类` : "其余没有凶类"}；不能单独据此择日。`
        : `这${dayCount}天在十二建这一项中都不属六个吉类，${cautiousDates.join("、")}属凶类；这只是单项结果，不能单独据此择日。`,
    },
  };
}

function runZhaijing(inputs) {
  const facingText = requireText(inputs, ["facing"], "请填写房屋坐向，例如“坐北向南”。");
  const orientation = parseOrientation(facingText, "房屋坐向无法识别，请填写坐向，例如“坐北向南”或“子山午向”。");
  const sittingPolarity = TRIGRAM_POLARITY[orientation.sitting.trigram];
  const facingPolarity = TRIGRAM_POLARITY[orientation.facing.trigram];
  const relation = sittingPolarity === facingPolarity ? `重${sittingPolarity}` : `一${sittingPolarity}一${facingPolarity}`;

  return {
    stages: [
      { title: "识别坐向", detail: `${facingText}解析为坐${orientation.sitting.name}、向${orientation.facing.name}。` },
      { title: "归入八卦", detail: `坐方归${orientation.sitting.trigram}，向方归${orientation.facing.trigram}。` },
      { title: "分宅经阴阳", detail: `${orientation.sitting.trigram}属${sittingPolarity}位，${orientation.facing.trigram}属${facingPolarity}位。` },
      { title: "核对关系", detail: `本次坐向为${relation}。` },
    ],
    result: {
      title: `${orientation.sitting.trigram}坐·${orientation.facing.trigram}向`,
      subtitle: `《宅经》二十四路·坐向阴阳分位`,
      items: [
        { label: "坐方", value: `${orientation.sitting.name}·${orientation.sitting.trigram}位`, detail: `${sittingPolarity}位` },
        { label: "向方", value: `${orientation.facing.name}·${orientation.facing.trigram}位`, detail: `${facingPolarity}位` },
        { label: "阴阳关系", value: relation },
      ],
    },
    passages: [
      {
        title: "二十四路",
        original: "二十四路者，隨宅大小，中院分四面作二十四路，十幹十二支乾艮坤巽，共為二十四路是也。",
        explanation: "宅经把十干、十二支和四隅卦合成二十四个方位。",
        source: "《宅经》卷上“二十四路”",
      },
      {
        title: "阴阳分位",
        original: "乾將三男震坎艮悉屬於陽位，坤將三女巽離兌悉屬陰之位。",
        explanation: "乾、震、坎、艮归阳位，坤、巽、离、兑归阴位。",
        source: "《宅经》卷上“二十四路”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "坐方", text: `坐${orientation.sitting.name}归${orientation.sitting.trigram}${sittingPolarity}位。` },
        { title: "向方", text: `向${orientation.facing.name}归${orientation.facing.trigram}${facingPolarity}位。` },
      ],
      direct: `这套房是${orientation.sitting.trigram}坐、${orientation.facing.trigram}向，按《宅经》分位为${relation}；本次结论只落在坐向阴阳这一层。`,
    },
  };
}

function runBazhai(inputs) {
  const facingText = requireText(inputs, ["facing"], "请填写住宅坐向，例如“坐北向南”。");
  const doorText = requireText(inputs, ["door"], "请填写门位，例如“南”或“午门”。");
  const orientation = parseOrientation(facingText, "住宅坐向无法识别，请按“坐北向南”或“子山午向”填写。");
  const doorDirection = resolveDirection(doorText);
  if (!doorDirection) throw new Error("门位无法识别，请填写北、东北、东、东南、南、西南、西或西北。");
  const houseTrigram = orientation.sitting.trigram;
  const star = EIGHT_MANSION[houseTrigram][doorDirection.trigram];
  const category = ["生气", "天医", "延年"].includes(star) ? "三吉" : star === "伏位" ? "本位" : "四凶";

  return {
    stages: [
      { title: "定住宅坐向", detail: `${facingText}解析为坐${orientation.sitting.name}、向${orientation.facing.name}。` },
      { title: "定宅卦", detail: `坐${orientation.sitting.name}归${houseTrigram}宅。` },
      { title: "定门卦", detail: `${doorText}归${doorDirection.trigram}方。` },
      { title: "查游年", detail: `${houseTrigram}宅到${doorDirection.trigram}门，固定表中为${star}。` },
    ],
    result: {
      title: `${houseTrigram}宅·${doorDirection.trigram}门·${star}`,
      subtitle: `八宅游年·宅卦与门位`,
      items: [
        { label: "宅卦", value: `${houseTrigram}宅`, detail: `坐${orientation.sitting.name}` },
        { label: "门位", value: `${doorDirection.trigram}方`, detail: `${doorDirection.name}门` },
        { label: "游年", value: star, detail: category },
      ],
    },
    passages: [
      {
        title: "一卦管三山",
        original: "凡戌乾亥，皆乾宅也；壬子癸，皆坎宅；丑艮寅，皆艮宅；甲卯乙，皆震宅；辰巽巳皆巽宅；丙午丁，皆離宅；未坤申，皆坤宅；庚酉辛，皆兌宅；名曰連山卦。",
        explanation: "二十四山每三个归入一卦，本次据坐方所属三山确定宅卦。",
        source: "《入地眼全书》阳宅卷十“门路灶宫星生克方位总论”",
      },
      {
        title: "八宅游星",
        original: "乾六天五禍絕延生，坎五天生延絕禍六。艮六絕禍生延天五，震延生禍絕五天六。巽天五、六禍生絕延，離六五絕延禍生天。坤天延絕生禍五六，兌生禍延絕六、五天。",
        explanation: `八句分别列八宅的游星次序，本次查${houseTrigram}宅到${doorDirection.trigram}门为${star}。`,
        source: "《入地眼全书》阳宅卷十“游星”",
      },
      {
        title: "三吉四凶",
        original: "以生、天、延為三吉；絕命最凶，五鬼次之，禍與六又次之。",
        explanation: "生气、天医、延年列为三吉，绝命、五鬼、祸害、六煞列为四凶。",
        source: "《入地眼全书》阳宅卷十“游星”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "宅门关系", text: `${houseTrigram}宅的${doorDirection.name}门落${star}，在书中归${category}。` },
        { title: "查法", text: "本次以住宅坐方定宅卦，再以门位所属卦查固定游年表。" },
      ],
      direct: `${houseTrigram}宅的${doorDirection.name}门落${star}，${category === "三吉" ? "是这套门法的三吉之一" : category === "本位" ? "是宅卦本位" : "在这套门法中列入慎用方"}；先实测坐向和门位，再采用这条结果。`,
    },
  };
}

function runPhysiognomy(inputs) {
  const mode = requireText(inputs, ["mode"], "请选择面相或手相模式。");
  if (!PHYSIOGNOMY_ENTRIES[mode]) throw new Error("模式只能选“面相”或“手相”，请重新选择。");
  const features = requireText(inputs, ["features"], "请填写你已经确认的具体特征，再检索古籍条目。");
  if (/(照片|图片|圖中|图中|看起来|看起來|好像|似乎|可能|大概|帮我看|幫我看)/u.test(features)) {
    throw new Error("请只填写你已确认的特征，不要填写照片、图片或“看起来”等不确定描述。");
  }
  const matches = PHYSIOGNOMY_ENTRIES[mode].filter((entry) => entry.aliases.some((alias) => features.includes(alias)));
  if (!matches.length) {
    const examples = PHYSIOGNOMY_ENTRIES[mode].slice(0, 5).map((entry) => entry.label).join("、");
    throw new Error(`没有命中固定古籍条目，请改填已确认特征，例如：${examples}。`);
  }
  const directMeanings = matches.map((entry) => entry.explanation.replace(/[。！？]$/u, "")).join("；");

  return {
    stages: [
      { title: "确认模式", detail: `本次按${mode}固定词条检索。` },
      { title: "逐项匹配", detail: `从“${features}”中命中${matches.map((entry) => entry.label).join("、")}。` },
      { title: "列出原文", detail: `共列出${matches.length}条古文，每条紧跟一句解释。` },
    ],
    result: {
      title: `${mode}固定条目·命中${matches.length}项`,
      subtitle: `只按用户已确认特征检索`,
      items: [
        { label: "已确认特征", value: features },
        { label: "命中数量", value: `${matches.length}条` },
        ...matches.map((entry) => ({ label: entry.label, value: "命中古籍固定条目", detail: entry.explanation })),
      ],
    },
    passages: matches.map((entry) => ({
      title: entry.label,
      original: entry.original,
      explanation: entry.explanation,
      source: entry.source,
    })),
    analysis: {
      paragraphs: [
        { title: "命中范围", text: `只处理你写明并确认的${matches.map((entry) => entry.label).join("、")}，没有从照片推测其他特征。` },
        { title: "古籍含义", text: `${directMeanings}。这些只是古代相法的分类，不是现实能力、品格或命运的证明。` },
      ],
      direct: `你确认的${matches.map((entry) => entry.label).join("、")}${matches.length > 1 ? "都" : ""}命中固定古籍条目；直白说，${directMeanings}。这些说法只代表古代相法的原义。`,
    },
  };
}

function runCharacter(inputs) {
  const character = requireText(inputs, ["character"], "请选择一个固定字例，再启动测字。");
  if ([...character].length !== 1 || !/\p{Script=Han}/u.test(character)) throw new Error("请选择一个固定字例，不要输入词组或标点。");
  const entries = CHARACTER_ENTRIES[character];
  if (!entries) throw new Error("这个字没有固定十法条目，请从已收录的固定字例中选择。");
  const context = requireText(inputs, ["context", "question"], "请填写当时所问的具体情境，再查看固定条目。");

  return {
    stages: [
      { title: "读取固定字例", detail: `本次所测为“${character}”。` },
      { title: "遍历十法", detail: `只在装头、接脚、穿心、包笼、破解、添笔、减笔、对关、摘字、观梅十法的固定表中查找。` },
      { title: "列出命中", detail: `“${character}”命中${entries.map((entry) => entry.method).join("、")}。` },
    ],
    result: {
      title: `“${character}”字命中${entries.length}法`,
      subtitle: `《测字秘牒》十法·${entries.map((entry) => entry.method.replace("测法", "").replace("测字", "")).join("、")}`,
      items: [
        { label: "所测字", value: character },
        { label: "当时情境", value: context },
        ...entries.map((entry) => ({ label: entry.method, value: entry.operation, detail: entry.explanation })),
      ],
    },
    passages: entries.map((entry) => ({
      title: entry.method,
      original: entry.original,
      explanation: entry.explanation,
      source: entry.source,
    })),
    analysis: {
      paragraphs: [
        { title: "命中方法", text: `本次只有${entries.map((entry) => entry.method).join("、")}进入结果，没有临时拼出第十一种方法。` },
        { title: "对应情境", text: `你问的是“${context}”，结果只把这个情境与固定字形条目并列。` },
      ],
      direct: `“${character}”这次命中${entries.map((entry) => entry.method).join("、")}；直白说，${entries.map((entry) => entry.explanation.replace(/[。！？]$/u, "")).join("；")}。`,
    },
  };
}

function runDream(inputs) {
  const dream = requireText(inputs, ["dream"], "请填写梦境中的人物、动物、器物、动作或地点。");
  const matches = DREAM_ENTRIES.filter((entry) => entry.matches(dream));
  if (!matches.length) throw new Error("没有命中固定梦象条目，请补充明确动作和对象，例如“乘船过江”“行路逢雨”“看见火焰和黑烟”。");
  const date = textValue(inputs?.date) || "未填写日期";
  const tones = new Set(matches.map((entry) => entry.tone));
  const mixed = tones.has("mixed") || (tones.has("forward") && tones.has("caution"));
  const directMeanings = matches.map((entry) => entry.explanation.replace(/[。！？]$/u, "")).join("；");

  return {
    stages: [
      { title: "拆出梦象", detail: `从“${dream}”中只取有固定词条的动作和对象。` },
      { title: "检索原书", detail: `命中${matches.map((entry) => entry.title).join("、")}。` },
      { title: "并列结果", detail: mixed ? "命中条目方向不一，全部并列，不强行合成一个吉凶。" : `共列出${matches.length}条固定梦象。` },
    ],
    result: {
      title: `梦象命中${matches.length}条`,
      subtitle: `固定古籍词条检索`,
      items: [
        { label: "梦境记录", value: dream },
        { label: "做梦日期（仅记录）", value: date },
        ...matches.map((entry) => ({ label: entry.title, value: entry.original, detail: entry.explanation })),
      ],
    },
    passages: matches.map((entry) => ({
      title: entry.title,
      original: entry.original,
      explanation: entry.explanation,
      source: entry.source,
    })),
    analysis: {
      paragraphs: [
        { title: "命中内容", text: `本次命中${matches.map((entry) => entry.title).join("、")}，没有把未写出的细节补进梦里。` },
        { title: "合看", text: mixed ? "古籍条目有顺有逆，保留冲突比硬选一条更符合输入。" : `各条都围绕${matches.map((entry) => entry.title).join("、")}展开。` },
      ],
      direct: `你写的梦境命中${matches.map((entry) => `“${entry.title}”`).join("、")}；直白说，${directMeanings}。${mixed ? "这些古籍条目的方向不一，所以并列保留。" : ""}`,
    },
  };
}

function runLandform(inputs) {
  const features = requireText(inputs, ["features"], "请填写已经确认的现场特征，再检索形势条目。");
  if (/(照片|图片|圖中|图中|看起来|看起來|好像|似乎|可能|大概|帮我看|幫我看)/u.test(features)) {
    throw new Error("请填写你已确认的现场特征，不要让程序从照片或“看起来”推测。");
  }
  const matches = LANDFORM_ENTRIES.filter((entry) => entry.matches(features));
  if (!matches.length) {
    throw new Error("没有命中固定形势条目，请填写可核对特征，例如前有水、后有山、左右护砂、水流湍急或四面受风。");
  }
  const directMeanings = matches.map((entry) => entry.explanation.replace(/[。！？]$/u, "")).join("；");

  return {
    stages: [
      { title: "读取已确认特征", detail: `现场文字为“${features}”。` },
      { title: "逐项检索", detail: `命中${matches.map((entry) => entry.label).join("、")}。` },
      { title: "并列形势条目", detail: `共列出${matches.length}条，未从现场文字之外自动补充特征。` },
    ],
    result: {
      title: `峦头形势·命中${matches.length}项`,
      subtitle: `按用户已确认的龙、穴、砂、水等文字检索`,
      items: [
        { label: "已确认特征", value: features },
        ...matches.map((entry) => ({ label: entry.label, value: "命中古籍固定条目", detail: entry.explanation })),
      ],
    },
    passages: matches.map((entry) => ({
      title: entry.label,
      original: entry.original,
      explanation: entry.explanation,
      source: entry.source,
    })),
    analysis: {
      paragraphs: [
        { title: "当前命中", text: `已确认文字命中${matches.map((entry) => entry.label).join("、")}。` },
        { title: "还要补什么", text: `水势急缓、后山形态和左右高低仍需由现场记录补齐。` },
      ],
      direct: `你确认的${matches.map((entry) => entry.label).join("、")}命中固定条目；直白说，${directMeanings}。`,
    },
  };
}

function runOmens(inputs) {
  const phenomenon = requireText(inputs, ["phenomenon"], "请填写实际观察到的天象现象。");
  if (/(照片|图片|圖中|图中|看起来|看起來|好像|似乎|可能|大概|帮我看|幫我看)/u.test(phenomenon)) {
    throw new Error("请填写你实际确认的天象，不要填写照片、图片或“好像”等不确定描述。");
  }
  const datetime = requireText(inputs, ["datetime"], "请填写观察时间，再检索占候条目。");
  const place = requireText(inputs, ["place"], "请填写观察地点，再检索占候条目。");
  parseCivil(datetime, "观察时间");
  const matches = OMEN_ENTRIES.filter((entry) => entry.matches(phenomenon));
  if (!matches.length) throw new Error("没有命中固定占候条目，可填写月晕、日晕、虹或流星，并补充颜色、方向和持续时间。");
  const passages = matches.flatMap((entry) => entry.passages);
  const directMeanings = passages.map((entry) => entry.explanation.replace(/[。！？]$/u, "")).join("；");

  return {
    stages: [
      { title: "读取观测记录", detail: `${datetime}在${place}观察到“${phenomenon}”；时间和地点只作记录，不参与词条匹配。` },
      { title: "匹配固定词条", detail: `命中${matches.map((entry) => entry.label).join("、")}。` },
      { title: "列出古代占候", detail: `共列出${passages.length}段原文；多条同时命中时并列显示。` },
    ],
    result: {
      title: `天象占候·${matches.map((entry) => entry.label).join("、")}`,
      subtitle: `《唐开元占经》固定词条检索`,
      items: [
        { label: "观察现象", value: phenomenon },
        { label: "观测记录（不参与匹配）", value: `${datetime}｜${place}` },
        ...matches.map((entry) => ({ label: entry.label, value: `命中${entry.passages.length}条`, detail: entry.passages.map((passage) => passage.title).join("、") })),
      ],
    },
    passages,
    analysis: {
      paragraphs: [
        { title: "现象归类", text: `本次记录命中${matches.map((entry) => entry.label).join("、")}，没有从图片推测颜色、方位或范围。` },
        { title: "古籍说法", text: `原书把自然现象和政治、气象相联系；这里保留原义，不把它改写成现实预报。` },
      ],
      direct: `这次命中${matches.map((entry) => entry.label).join("、")}；直白说，${directMeanings}。这些是古代占候原义，不是现实预报。`,
    },
  };
}

function resolveDirection(value) {
  const text = textValue(value)
    .replace(/正/u, "")
    .replace(/方向|方位|门|門|山|向/gu, "")
    .toUpperCase();
  if (!text) return null;
  const names = [
    ["东北", "NE"],
    ["東北", "NE"],
    ["东南", "SE"],
    ["東南", "SE"],
    ["西南", "SW"],
    ["西北", "NW"],
    ["北", "N"],
    ["东", "E"],
    ["東", "E"],
    ["南", "S"],
    ["西", "W"],
  ];
  for (const [name, key] of names) {
    if (text.includes(name)) return DIRECTIONS.find((direction) => direction.key === key);
  }
  const english = DIRECTIONS.find((direction) => direction.key === text);
  if (english) return english;
  return DIRECTIONS.find((direction) => direction.trigram === text || direction.mountains.some((mountain) => text.includes(mountain))) || null;
}

function parseOrientation(value, errorMessage) {
  const text = textValue(value);
  const seated = /坐\s*([^向]{1,6})\s*向\s*(.+)/u.exec(text);
  if (seated) {
    const sitting = resolveDirection(seated[1]);
    const facing = resolveDirection(seated[2]);
    if (sitting && facing) return validateOppositeOrientation(sitting, facing);
  }
  const mountain = /([^山]{1,4})山\s*([^向]{1,4})向/u.exec(text);
  if (mountain) {
    const sitting = resolveDirection(mountain[1]);
    const facing = resolveDirection(mountain[2]);
    if (sitting && facing) return validateOppositeOrientation(sitting, facing);
  }
  if (!/[坐山向]/u.test(text)) {
    const facing = resolveDirection(text);
    if (facing) {
      const facingIndex = DIRECTIONS.indexOf(facing);
      return { sitting: DIRECTIONS[mod(facingIndex + 4, 8)], facing };
    }
  }
  throw new Error(errorMessage);
}

function validateOppositeOrientation(sitting, facing) {
  if (mod(DIRECTIONS.indexOf(facing) - DIRECTIONS.indexOf(sitting), 8) !== 4) {
    throw new Error("坐方和向方应为相对方位，例如“坐北向南”或“子山午向”。");
  }
  return { sitting, facing };
}

export const CHART_PLACE_REFERENCE_ENGINES = Object.freeze({
  qimen: makeEngine(runQimen),
  daliuren: makeEngine(runDaliuren),
  taiyi: makeEngine(runTaiyi),
  xieji: makeEngine(runXieji),
  zhaijing: makeEngine(runZhaijing),
  bazhai: makeEngine(runBazhai),
  physiognomy: makeEngine(runPhysiognomy),
  character: makeEngine(runCharacter),
  dream: makeEngine(runDream),
  landform: makeEngine(runLandform),
  omens: makeEngine(runOmens),
});
