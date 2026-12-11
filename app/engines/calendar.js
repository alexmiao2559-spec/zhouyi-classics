const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const LUNAR_MONTH_NAMES = new Map([
  ["正", 1], ["一", 1], ["二", 2], ["三", 3], ["四", 4], ["五", 5], ["六", 6],
  ["七", 7], ["八", 8], ["九", 9], ["十", 10], ["十一", 11], ["十二", 12], ["冬", 11], ["腊", 12],
]);
const LUNAR_MONTH_DISPLAY = ["", "正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
const LUNAR_DAY_DISPLAY = [
  "", "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

const LUNAR_FORMATTER = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "UTC",
});

const SOLAR_TERM_MINUTES = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693,
  263343, 285989, 308563, 331033, 353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758,
];

// VSOP87 地球黄经、日地距离的截断项。分钟表仅作为迭代初值，
// 再以太阳视黄经求交节时刻，供所有按节气分界的入口共同使用。
const EARTH_LONGITUDE_TERMS = [
  [
    [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517],
    [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
    [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698],
    [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
    [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
    [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523],
    [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298],
    [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
    [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299],
    [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98],
    [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114],
  ],
  [
    [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517],
    [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344],
    [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
    [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
    [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11],
    [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3],
    [17, 2.99, 6275.96], [16, 0.03, 2544.31], [16, 1.43, 2146.17],
    [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
    [12, 5.27, 1194.45], [12, 2.08, 4694], [11, 0.77, 553.57],
    [10, 1.3, 6286.6], [10, 4.24, 1349.87],
  ],
  [
    [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152],
    [27, 0.05, 3.52], [16, 5.19, 26.3], [16, 3.68, 155.42],
    [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52],
    [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
  ],
  [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15], [3, 5.2, 155.42]],
  [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]],
  [[1, 3.14, 0]],
];

const EARTH_RADIUS_TERMS = [
  [
    [100013989, 0, 0], [1670700, 3.0984635, 6283.07585], [13956, 3.05525, 12566.1517],
    [3084, 5.1985, 77713.7715], [1628, 1.1739, 5753.3849], [1576, 2.8469, 7860.4194],
    [925, 5.453, 11506.77], [542, 4.564, 3930.21], [472, 3.661, 5884.927],
    [346, 0.964, 5507.553], [329, 5.9, 5223.694], [307, 0.299, 5573.143],
    [243, 4.273, 11790.629], [212, 5.847, 1577.344], [186, 5.022, 10977.079],
    [175, 3.012, 18849.228], [110, 5.055, 5486.778], [98, 0.89, 6069.78],
    [86, 5.69, 15720.84], [86, 1.27, 161000.69], [65, 0.27, 17260.15],
    [63, 0.92, 529.69], [57, 2.01, 83996.85], [56, 5.24, 71430.7],
  ],
  [
    [103019, 1.10749, 6283.07585], [1721, 1.0644, 12566.1517], [702, 3.142, 0],
    [32, 1.02, 18849.23], [31, 2.84, 5507.55], [25, 1.32, 5223.69],
    [18, 1.42, 1577.34], [10, 5.91, 10977.08], [9, 1.42, 6275.96],
  ],
  [[4359, 5.7846, 6283.0758], [124, 5.579, 12566.152], [12, 3.14, 0], [9, 3.63, 77713.77]],
  [[145, 4.273, 6283.076], [7, 3.92, 12566.15]],
  [[4, 2.56, 6283.08]],
];

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function deltaTSeconds(timestamp) {
  const date = new Date(timestamp);
  const year = date.getUTCFullYear() + (date.getUTCMonth() + 0.5) / 12;
  if (year < 1920) {
    const t = year - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  if (year < 1941) {
    const t = year - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3;
  }
  if (year < 1961) {
    const t = year - 1950;
    return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547;
  }
  if (year < 1986) {
    const t = year - 1975;
    return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718;
  }
  if (year < 2005) {
    const t = year - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3
      + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  if (year < 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t ** 2;
  }
  return -20 + 32 * ((year - 1820) / 100) ** 2 - 0.5628 * (2150 - year);
}

function vsopSeries(terms, time) {
  return terms.reduce((total, series, power) => total + series.reduce(
    (subtotal, [amplitude, phase, frequency]) => subtotal + amplitude * Math.cos(phase + frequency * time),
    0,
  ) * time ** power, 0) / 1e8;
}

function apparentSolarLongitude(timestamp) {
  const julianDay = timestamp / 86400000 + 2440587.5 + deltaTSeconds(timestamp) / 86400;
  const julianMillennia = (julianDay - 2451545) / 365250;
  const centuries = julianMillennia * 10;
  const earthLongitude = vsopSeries(EARTH_LONGITUDE_TERMS, julianMillennia) * 180 / Math.PI;
  const radius = vsopSeries(EARTH_RADIUS_TERMS, julianMillennia);
  const solarMeanLongitude = (280.4665 + 36000.7698 * centuries) * Math.PI / 180;
  const lunarMeanLongitude = (218.3165 + 481267.8813 * centuries) * Math.PI / 180;
  const ascendingNode = (125.04452 - 1934.136261 * centuries + 0.0020708 * centuries ** 2
    + centuries ** 3 / 450000) * Math.PI / 180;
  const nutationArcSeconds = -17.2 * Math.sin(ascendingNode) - 1.32 * Math.sin(2 * solarMeanLongitude)
    - 0.23 * Math.sin(2 * lunarMeanLongitude) + 0.21 * Math.sin(2 * ascendingNode);
  const aberrationArcSeconds = -20.4898 / radius;
  return mod(earthLongitude + 180 + (nutationArcSeconds + aberrationArcSeconds) / 3600, 360);
}

export function solarTermTimestamp(year, termIndex) {
  if (!Number.isInteger(year) || !Number.isInteger(termIndex) || termIndex < 0 || termIndex > 23) {
    throw new RangeError("节气年份或序号无效");
  }
  const base = Date.UTC(1900, 0, 6, 2, 5);
  let timestamp = base + 31556925974.7 * (year - 1900) + SOLAR_TERM_MINUTES[termIndex] * 60000;
  const targetLongitude = mod(285 + termIndex * 15, 360);
  for (let iteration = 0; iteration < 6; iteration += 1) {
    const difference = mod(apparentSolarLongitude(timestamp) - targetLongitude + 180, 360) - 180;
    timestamp -= difference / 0.98564736 * 86400000;
  }
  return timestamp;
}

export function parseGregorianDate(value, options = {}) {
  const { minimumYear = 1901, maximumYear = 2099, label = "公历日期" } = options;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(String(value ?? "").trim());
  if (!match) throw new RangeError(`${label}必须使用YYYY-MM-DD格式`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < minimumYear || year > maximumYear) throw new RangeError(`${label}只支持${minimumYear}至${maximumYear}年`);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError(`${label}不存在`);
  }
  return { year, month, day };
}

export function parseClockTime(value, label = "公历时间") {
  const match = /^(\d{1,2}):(\d{2})$/u.exec(String(value ?? "").trim());
  if (!match) throw new RangeError(`${label}必须使用HH:MM格式`);
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new RangeError(`${label}不存在`);
  return { hour, minute };
}

function lunarParts(date) {
  const parts = Object.fromEntries(LUNAR_FORMATTER.formatToParts(date).map((part) => [part.type, part.value]));
  const rawMonth = parts.month;
  const leap = rawMonth.startsWith("闰");
  const monthName = rawMonth.replace(/^闰/u, "").replace(/月$/u, "");
  const month = Number(monthName) || LUNAR_MONTH_NAMES.get(monthName);
  if (!month) throw new Error(`无法识别农历月份：${rawMonth}`);
  return { year: Number(parts.relatedYear), month, day: Number(parts.day), leap };
}

export function gregorianToLunar(gregorian) {
  return lunarParts(new Date(Date.UTC(gregorian.year, gregorian.month - 1, gregorian.day, 12)));
}

export function lunarToGregorian(year, month, day, leap) {
  const first = Date.UTC(year, 0, 1, 12);
  const last = Date.UTC(year + 1, 11, 31, 12);
  for (let timestamp = first; timestamp <= last; timestamp += 86400000) {
    const lunar = lunarParts(new Date(timestamp));
    if (lunar.year === year && lunar.month === month && lunar.day === day && lunar.leap === leap) {
      const date = new Date(timestamp);
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
    }
  }
  throw new RangeError("农历日期不存在或闰月标记不符");
}

export function hourBranchIndex(hour) {
  return Math.floor(((hour + 1) % 24) / 2);
}

export function convertGregorianDateTime(dateValue, timeValue) {
  const gregorian = parseGregorianDate(dateValue);
  const time = parseClockTime(timeValue);
  const lunar = gregorianToLunar(gregorian);
  const hourIndex = hourBranchIndex(time.hour);
  const hourBranch = BRANCHES[hourIndex];
  const yearBranch = BRANCHES[((lunar.year - 4) % 12 + 12) % 12];
  const clock = `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`;
  return {
    gregorian,
    time,
    lunar,
    yearBranch,
    hourBranch,
    hourIndex,
    gregorianLabel: `公历${gregorian.year}年${gregorian.month}月${gregorian.day}日${clock}`,
    lunarLabel: `农历${lunar.year}年${lunar.leap ? "闰" : ""}${LUNAR_MONTH_DISPLAY[lunar.month]}月${LUNAR_DAY_DISPLAY[lunar.day]}${hourBranch}时`,
  };
}

export function parseGregorianDateTime(value) {
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})$/u.exec(String(value ?? "").trim());
  if (!match) throw new RangeError("公历日期时间必须使用YYYY-MM-DDTHH:MM格式");
  return convertGregorianDateTime(match[1], match[2]);
}
