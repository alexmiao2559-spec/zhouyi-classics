import assert from "node:assert/strict";
import test from "node:test";

import { BIRTH_CYCLE_ENGINES } from "../app/engines/birth-cycles.js";
import { solarTermTimestamp } from "../app/engines/calendar.js";
import { CHART_PLACE_REFERENCE_ENGINES } from "../app/engines/charts-place-reference.js";
import { HUOZHULIN_ENGINE } from "../app/engines/huozhulin.js";

const LINES = "7 8 7 8 7 8";

function resultItem(output, label) {
  const item = output.result.items.find((entry) => entry.label === label);
  assert.ok(item, `缺少结果项：${label}`);
  return String(item.value);
}

function runZiping(time) {
  return BIRTH_CYCLE_ENGINES.ziping.run({
    calendar: "公历",
    "birth-date": "2024-02-04",
    "birth-time": time,
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex: "男",
  });
}

function runHuozhulin(time) {
  return HUOZHULIN_ENGINE.run({
    question: "交节边界",
    "input-mode": "逐爻录入",
    lines: LINES,
    "cast-time": `2024-02-04T${time}`,
  });
}

test("2024立春前后一分钟在子平、纳甲和奇门使用同一交节时刻", () => {
  const localTimestamp = solarTermTimestamp(2024, 2) + 8 * 3600000;
  assert.ok(localTimestamp > Date.UTC(2024, 1, 4, 16, 26));
  assert.ok(localTimestamp < Date.UTC(2024, 1, 4, 16, 27));

  assert.match(resultItem(runZiping("16:26"), "四柱"), /^癸卯｜乙丑/u);
  assert.match(resultItem(runZiping("16:27"), "四柱"), /^甲辰｜丙寅/u);

  assert.deepEqual(
    [runHuozhulin("16:26"), runHuozhulin("16:27")].map((output) => output.record.calendar.monthBranch),
    ["丑", "寅"],
  );

  assert.match(
    CHART_PLACE_REFERENCE_ENGINES.qimen.run({ "cast-time": "2024-02-04T16:26", question: "交节前" }).result.title,
    /^大寒/u,
  );
  assert.match(
    CHART_PLACE_REFERENCE_ENGINES.qimen.run({ "cast-time": "2024-02-04T16:27", question: "交节后" }).result.title,
    /^立春/u,
  );

  assert.deepEqual(
    ["16:26", "16:27"].map((time) => resultItem(
      CHART_PLACE_REFERENCE_ENGINES.daliuren.run({ "cast-time": `2024-02-04T${time}`, question: "交节边界" }),
      "月将",
    )),
    ["神后·子将", "神后·子将"],
  );
});

test("协纪在2024立春当天按同一交节日列出丑寅两个月建", () => {
  const output = CHART_PLACE_REFERENCE_ENGINES.xieji.run({
    "date-start": "2024-02-04",
    "date-end": "2024-02-04",
  });
  const item = output.result.items[0];

  assert.match(item.detail, /交节双值/u);
  assert.match(item.detail, /丑月建/u);
  assert.match(item.detail, /寅月建/u);
});
