import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { convertGregorianDateTime, parseGregorianDateTime } from "../app/engines/calendar.js";
import { BIRTH_CYCLE_ENGINES } from "../app/engines/birth-cycles.js";
import { QUESTION_IMPLEMENT_ENGINES } from "../app/engines/question-implements.js";
import { castByLunarTime } from "../app/meihua.js";
import { getMethodById, METHODS } from "../app/methods.js";

test("公历日期时间统一换成农历年月日、年支和时支", () => {
  const newYear = convertGregorianDateTime("2024-02-10", "09:30");
  assert.deepEqual(newYear.lunar, { year: 2024, month: 1, day: 1, leap: false });
  assert.equal(newYear.yearBranch, "辰");
  assert.equal(newYear.hourBranch, "巳");
  assert.equal(newYear.gregorianLabel, "公历2024年2月10日09:30");
  assert.equal(newYear.lunarLabel, "农历2024年正月初一巳时");

  const leapMonth = parseGregorianDateTime("2023-03-22T23:30");
  assert.deepEqual(leapMonth.lunar, { year: 2023, month: 2, day: 1, leap: true });
  assert.equal(leapMonth.hourBranch, "子");
  assert.equal(leapMonth.lunarLabel, "农历2023年闰二月初一子时");

  const newYearEve = parseGregorianDateTime("2024-02-09T22:30");
  assert.deepEqual(newYearEve.lunar, { year: 2023, month: 12, day: 30, leap: false });
  assert.equal(newYearEve.yearBranch, "卯");

  const branchesByHour = ["子", "丑", "丑", "寅", "寅", "卯", "卯", "辰", "辰", "巳", "巳", "午", "午", "未", "未", "申", "申", "酉", "酉", "戌", "戌", "亥", "亥", "子"];
  for (let hour = 0; hour < 24; hour += 1) {
    assert.equal(convertGregorianDateTime("2024-02-10", `${String(hour).padStart(2, "0")}:30`).hourBranch, branchesByHour[hour]);
  }
});

test("梅花、小六壬、子平和紫微都从同一公历时刻取得所需历法数据", () => {
  const calendar = parseGregorianDateTime("2024-02-10T10:30");
  const meihua = castByLunarTime({
    yearBranch: calendar.yearBranch,
    lunarMonth: calendar.lunar.month,
    lunarDay: calendar.lunar.day,
    hourBranch: calendar.hourBranch,
  });
  assert.deepEqual(meihua.input, { yearBranch: "辰", yearNumber: 5, lunarMonth: 1, lunarDay: 1, hourBranch: "巳", hourNumber: 6 });

  const xiaoliuren = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2024-02-10T10:30" });
  assert.match(xiaoliuren.result.title, /空亡/u);
  assert.match(xiaoliuren.result.subtitle, /农历2024年正月初一巳时/u);

  const ziping = BIRTH_CYCLE_ENGINES.ziping.run({
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex: "男",
  });
  assert.equal(ziping.result.items.find((item) => item.label === "四柱")?.value, "甲辰｜丙寅｜甲辰｜己巳");
  assert.match(ziping.result.items.find((item) => item.label === "公历与农历")?.value ?? "", /公历2024年2月10日.*农历2024年1月1日/u);

  const ziwei = BIRTH_CYCLE_ENGINES.ziwei.run({ "birth-date": "2024-02-10", "birth-time": "10:30" });
  assert.equal(ziwei.result.items.find((item) => item.label === "公历与农历")?.value, "公历2024年2月10日10:30｜农历2024年1月1日巳时");
});

test("23时以后仍按输入的公历日期换农历，并在梅花、小六壬和紫微统一取子时", () => {
  const calendar = parseGregorianDateTime("2024-02-10T23:30");
  assert.deepEqual(calendar.lunar, { year: 2024, month: 1, day: 1, leap: false });
  assert.equal(calendar.hourBranch, "子");

  const meihua = castByLunarTime({
    yearBranch: calendar.yearBranch,
    lunarMonth: calendar.lunar.month,
    lunarDay: calendar.lunar.day,
    hourBranch: calendar.hourBranch,
  });
  assert.equal(meihua.input.lunarDay, 1);
  assert.equal(meihua.input.hourBranch, "子");

  const xiaoliuren = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2024-02-10T23:30" });
  assert.match(xiaoliuren.result.subtitle, /农历2024年正月初一子时/u);

  const ziwei = BIRTH_CYCLE_ENGINES.ziwei.run({ "birth-date": "2024-02-10", "birth-time": "23:30" });
  assert.equal(ziwei.result.items.find((item) => item.label === "公历与农历")?.value, "公历2024年2月10日23:30｜农历2024年1月1日子时");
});

test("公历换算拒绝不存在、超范围或不完整的日期时间", () => {
  assert.throws(() => convertGregorianDateTime("2024-02-30", "10:30"), /日期不存在/u);
  assert.throws(() => convertGregorianDateTime("1800-01-01", "10:30"), /1901.*2099/u);
  assert.throws(() => parseGregorianDateTime("2024-02-10"), /日期时间/u);
  assert.throws(() => convertGregorianDateTime("2024-02-10", "24:00"), /时间不存在/u);
});

test("需要农历或时支的玩法只向用户收公历", async () => {
  assert.deepEqual(getMethodById("meihua").fields.map((field) => field.id), ["category", "cast-time"]);
  assert.deepEqual(getMethodById("xiaoliuren").fields.map((field) => field.id), ["cast-time"]);
  assert.deepEqual(getMethodById("ziwei").fields.map((field) => field.id), ["birth-date", "birth-time"]);

  const zipingIds = getMethodById("ziping").fields.map((field) => field.id);
  assert.ok(zipingIds.includes("birth-date"));
  assert.ok(zipingIds.includes("birth-time"));

  const forbiddenIds = new Set(["calendar", "lunar-year", "lunar-month", "lunar-day", "leap-month", "year-branch", "hour-branch", "hour"]);
  for (const method of METHODS) {
    for (const field of method.fields) {
      assert.equal(forbiddenIds.has(field.id), false, `${method.name}仍要求手填${field.label}`);
      if (["date", "datetime-local", "time"].includes(field.type)) assert.match(field.label, /公历/u, `${method.name}的日期时间字段未标明公历`);
    }
  }

  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  assert.match(html, /id="meihua-datetime"[^>]+type="datetime-local"/u);
  assert.doesNotMatch(html, /id="meihua-(?:year|month|day|hour)"/u);
});
