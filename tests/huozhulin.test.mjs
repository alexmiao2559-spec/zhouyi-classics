import assert from "node:assert/strict";
import test from "node:test";

import { HUOZHULIN_ENGINE, runHuozhulin } from "../app/engines/huozhulin.js";
import { HEXAGRAMS_BY_BITS } from "../app/data/question-implements-data.js";

const FIXED_CONTEXT = {
  random: () => 0.314159,
  now: () => new Date("2026-08-25T10:30:00+08:00"),
};

const RELATIVES = new Set(["父母", "兄弟", "子孙", "妻财", "官鬼"]);
const SPIRITS = new Set(["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"]);

function manualInput(values, castTime = "2026-08-25T12:00") {
  return {
    question: "这件事现在能不能推进？",
    "input-mode": "逐爻录入",
    lines: values.join(" "),
    "cast-time": castTime,
  };
}

function assertComplete(output) {
  assert.ok(output.stages.length >= 3);
  assert.ok(output.result.title.trim());
  assert.ok(output.result.subtitle.trim());
  assert.ok(output.result.items.length >= 2);
  assert.ok(output.passages.length >= 1);
  for (const passage of output.passages) {
    assert.ok(passage.title.trim());
    assert.ok(passage.original.trim());
    assert.ok(passage.explanation.trim());
    assert.ok(passage.source.trim());
    assert.doesNotMatch(passage.source, /https?:|版本|哈希|校勘|修订/u);
  }
  assert.ok(output.analysis.paragraphs.length >= 1);
  assert.match(output.analysis.direct, /这件事现在能不能推进/u);
}

test("P03 固定入口按自下而上六次钱值装出完整结果", () => {
  const output = HUOZHULIN_ENGINE.run(manualInput([7, 8, 9, 6, 7, 8]), FIXED_CONTEXT);

  assertComplete(output);
  assert.equal(output.record.primary.name, "既濟");
  assert.equal(output.record.changed.name, "隨");
  assert.deepEqual(output.record.movingPositions, [3, 4]);
  assert.equal(output.record.palace.name, "坎");
  assert.equal(output.record.palace.worldLine, 3);
  assert.equal(output.record.palace.responseLine, 6);
  assert.match(output.result.items.find((item) => item.label === "动爻").value, /三、四/u);
  assert.match(output.result.items.find((item) => item.label === "六爻装卦").detail, /世|应/u);
  assert.match(output.result.items.find((item) => item.label === "六爻装卦").detail, /父母|兄弟|子孙|妻财|官鬼/u);
});

test("P03 六十四卦的卦名、宫属、世应和纳甲结构全部可得", () => {
  const seen = new Set();

  for (const [bits, [number, name]] of Object.entries(HEXAGRAMS_BY_BITS)) {
    const values = [...bits].map((bit) => bit === "1" ? 7 : 8);
    const output = runHuozhulin(manualInput(values), FIXED_CONTEXT);
    const record = output.record;

    seen.add(record.primary.number);
    assert.equal(record.primary.number, number);
    assert.equal(record.primary.name, name);
    assert.equal(record.primary.bits, bits);
    assert.equal(record.changed.bits, bits);
    assert.equal(record.lines.length, 6);
    assert.ok(record.palace.name);
    assert.ok(record.palace.element);
    assert.ok(record.palace.rankName);
    assert.ok(record.palace.worldLine >= 1 && record.palace.worldLine <= 6);
    assert.ok(record.palace.responseLine >= 1 && record.palace.responseLine <= 6);
    assert.equal(record.lines.filter((line) => line.role.includes("世")).length, 1);
    assert.equal(record.lines.filter((line) => line.role.includes("应")).length, 1);
    for (const line of record.lines) {
      assert.match(line.naJia, /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u);
      assert.ok(RELATIVES.has(line.relative));
      assert.ok(SPIRITS.has(line.spirit));
    }
  }

  assert.equal(seen.size, 64);
});

test("P03 八宫每宫八卦的本宫、一至五世、游魂、归魂次序固定", () => {
  const expected = {
    乾: ["乾", "姤", "遯", "否", "觀", "剝", "晉", "大有"],
    坎: ["坎", "節", "屯", "既濟", "革", "豐", "明夷", "師"],
    艮: ["艮", "賁", "大畜", "損", "睽", "履", "中孚", "漸"],
    震: ["震", "豫", "解", "恒", "升", "井", "大過", "隨"],
    巽: ["巽", "小畜", "家人", "益", "无妄", "噬嗑", "頤", "蠱"],
    離: ["離", "旅", "鼎", "未濟", "蒙", "渙", "訟", "同人"],
    坤: ["坤", "復", "臨", "泰", "大壯", "夬", "需", "比"],
    兌: ["兌", "困", "萃", "咸", "蹇", "謙", "小過", "歸妹"],
  };
  const bitsByName = Object.fromEntries(Object.entries(HEXAGRAMS_BY_BITS).map(([bits, entry]) => [entry[1], bits]));

  for (const [palaceName, names] of Object.entries(expected)) {
    names.forEach((name, rank) => {
      const values = [...bitsByName[name]].map((bit) => bit === "1" ? 7 : 8);
      const record = runHuozhulin(manualInput(values), FIXED_CONTEXT).record;
      assert.equal(record.palace.name, palaceName, `${name}的宫属不符`);
      assert.equal(record.palace.rankName, ["本宫", "一世", "二世", "三世", "四世", "五世", "游魂", "归魂"][rank]);
    });
  }
});

test("P03 乾卦内外卦纳甲地支与六亲固定", () => {
  const record = runHuozhulin(manualInput([7, 7, 7, 7, 7, 7]), FIXED_CONTEXT).record;

  assert.deepEqual(record.lines.map((line) => line.naJia), ["甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌"]);
  assert.deepEqual(record.lines.map((line) => line.relative), ["子孙", "妻财", "父母", "官鬼", "兄弟", "父母"]);
  assert.equal(record.palace.worldLine, 6);
  assert.equal(record.palace.responseLine, 3);
});

test("P03 六十四卦的三百八十四个单动爻都能准确翻转", () => {
  let checked = 0;

  for (const bits of Object.keys(HEXAGRAMS_BY_BITS)) {
    for (let position = 1; position <= 6; position += 1) {
      const values = [...bits].map((bit, index) => {
        if (index === position - 1) return bit === "1" ? 9 : 6;
        return bit === "1" ? 7 : 8;
      });
      const output = runHuozhulin(manualInput(values), FIXED_CONTEXT);
      const expectedChanged = [...bits];
      expectedChanged[position - 1] = expectedChanged[position - 1] === "1" ? "0" : "1";

      assert.deepEqual(output.record.movingPositions, [position]);
      assert.equal(output.record.changed.bits, expectedChanged.join(""));
      assert.equal(output.record.lines[position - 1].moving, true);
      checked += 1;
    }
  }

  assert.equal(checked, 384);
});

test("P03 程序摇钱每爻独立掷三枚钱，共调用十八次随机函数", () => {
  const samples = [
    0.1, 0.2, 0.3,
    0.8, 0.2, 0.3,
    0.8, 0.9, 0.3,
    0.8, 0.9, 0.7,
    0.1, 0.8, 0.2,
    0.9, 0.1, 0.8,
  ];
  let calls = 0;
  const output = runHuozhulin({
    question: "程序摇钱是否逐枚执行？",
    "input-mode": "程序摇钱六次",
    "cast-time": "2026-08-25T12:00",
  }, {
    ...FIXED_CONTEXT,
    random: () => samples[calls++],
  });

  assert.equal(calls, 18);
  assert.deepEqual(output.record.values, [6, 7, 8, 9, 7, 8]);
  assert.equal(output.record.coinThrows.length, 6);
  assert.equal(output.record.coinThrows.every((row) => row.length === 3), true);
  assert.equal(output.stages.filter((stage) => /^第[一二三四五六]爻$/u.test(stage.title)).length, 6);
});

test("P03 问事时间参与月建、日辰和六神排列", () => {
  const summer = runHuozhulin(manualInput([7, 8, 7, 8, 7, 8], "2026-08-25T12:00"), FIXED_CONTEXT);
  const winter = runHuozhulin(manualInput([7, 8, 7, 8, 7, 8], "2026-12-25T12:00"), FIXED_CONTEXT);

  assert.equal(summer.record.calendar.monthBranch, "申");
  assert.equal(winter.record.calendar.monthBranch, "子");
  assert.notEqual(summer.record.calendar.dayPillar, winter.record.calendar.dayPillar);
  assert.notDeepEqual(summer.record.lines.map((line) => line.spirit), winter.record.lines.map((line) => line.spirit));
  assert.match(summer.result.items.find((item) => item.label === "月建").value, /申月/u);
  assert.match(summer.result.items.find((item) => item.label === "日辰").value, /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]日$/u);
});

test("P03 手动模式严格拒绝缺爻、越界值和无效时间", () => {
  assert.throws(() => runHuozhulin(manualInput([7, 8, 9]), FIXED_CONTEXT), /六次/u);
  assert.throws(() => runHuozhulin(manualInput([7, 8, 9, 6, 5, 8]), FIXED_CONTEXT), /六、七、八或九/u);
  assert.throws(() => runHuozhulin(manualInput([7, 8, 9, 6, 7, 8], "2026-02-30T12:00"), FIXED_CONTEXT), /问事时间/u);
  assert.throws(() => runHuozhulin({ ...manualInput([7, 8, 9, 6, 7, 8]), "input-mode": "别的方式" }, FIXED_CONTEXT), /起卦方式/u);
});
