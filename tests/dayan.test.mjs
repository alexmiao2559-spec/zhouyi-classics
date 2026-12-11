import assert from "node:assert/strict";
import test from "node:test";

import {
  castHexagram,
  completeHexagram,
  completeLine,
  performChange,
  performChangeAt,
  splitPositionFromGesture,
} from "../app/dayan.js";

const validValues = new Set([6, 7, 8, 9]);
const movingValues = new Set([6, 9]);

function expectedRemainder(stalks) {
  return stalks % 4 || 4;
}

test("固定字符串种子可完整复现六爻起卦", () => {
  const first = castHexagram("dayan-fixed-seed");
  const second = castHexagram("dayan-fixed-seed");

  assert.deepEqual(first, second);
  assert.equal(first.seed, "dayan-fixed-seed");
  assert.equal(first.method, "朱子三变皆挂");
  assert.equal(first.lines.length, 6);
  assert.deepEqual(first.lines.map((line) => line.position), [1, 2, 3, 4, 5, 6]);
  assert.ok(first.lines.every((line) => line.changes.length === 3));
  assert.deepEqual(first.lines.map((line) => line.value), [9, 7, 9, 7, 8, 7]);
  assert.equal(first.primaryBits, "111101");
  assert.equal(first.relatingBits, "010101");
  assert.deepEqual(first.movingLines, [1, 3]);
  assert.notDeepEqual(first.lines, castHexagram("dayan-other-seed").lines);
});

test("每爻三变日志符合分二、挂一、揲四、归奇的数量守恒", () => {
  const result = castHexagram("dayan-conservation-seed");

  for (const line of result.lines) {
    let expectedCurrent = 49;

    line.changes.forEach((change, index) => {
      assert.equal(change.step, index + 1);
      assert.equal(change.current, expectedCurrent);
      assert.equal(change.current, change.left + change.right);
      assert.equal(change.taken, 1);
      assert.equal(change.rightAfterTaken, change.right - change.taken);
      assert.ok(change.left >= 1);
      assert.ok(change.rightAfterTaken >= 1);
      assert.equal(change.leftRemainder, expectedRemainder(change.left));
      assert.equal(change.rightRemainder, expectedRemainder(change.rightAfterTaken));
      assert.ok(change.leftRemainder >= 1 && change.leftRemainder <= 4);
      assert.ok(change.rightRemainder >= 1 && change.rightRemainder <= 4);
      assert.equal(
        change.removed,
        change.taken + change.leftRemainder + change.rightRemainder,
      );
      assert.equal(change.remaining, change.current - change.removed);
      assert.equal(
        change.remaining,
        change.left - change.leftRemainder
          + change.rightAfterTaken - change.rightRemainder,
      );
      assert.equal(change.remaining % 4, 0);
      assert.ok((index === 0 ? [5, 9] : [4, 8]).includes(change.removed));

      expectedCurrent = change.remaining;
    });

    assert.equal(line.value, expectedCurrent / 4);
    assert.ok(validValues.has(line.value));
  }
});

test("分蓍最右边界在挂一后仍留一策以供揲四归奇", () => {
  const change = performChange(49, 1, () => 1 - Number.EPSILON);

  assert.deepEqual(change, {
    step: 1,
    current: 49,
    left: 47,
    right: 2,
    taken: 1,
    rightAfterTaken: 1,
    leftRemainder: 3,
    rightRemainder: 1,
    removed: 5,
    remaining: 44,
  });
});

test("用户指定的三个分点可生成一爻，并由六爻组成完整卦象", () => {
  const lines = Array.from({ length: 6 }, (_, index) => {
    const changes = [
      performChangeAt(49, 1, 24),
      performChangeAt(40, 2, 20),
      performChangeAt(32, 3, 16),
    ];
    return completeLine(index + 1, changes);
  });
  const cast = completeHexagram(lines, { inputMode: "manual" });

  assert.ok(lines.every((line) => line.value === 6));
  assert.equal(cast.inputMode, "manual");
  assert.equal(cast.primaryBits, "000000");
  assert.equal(cast.relatingBits, "111111");
  assert.deepEqual(cast.movingLines, [1, 2, 3, 4, 5, 6]);
});

test("亲手分蓍拒绝会让右侧挂一后空掉的分点", () => {
  for (const invalidLeft of [0, 48, 49, 1.5, Number.NaN]) {
    assert.throws(
      () => performChangeAt(49, 1, invalidLeft),
      /分蓍位置必须是1至47之间的整数/u,
    );
  }
});

test("亲手分蓍拒绝无效的当轮策数和变次", () => {
  for (const current of [3, 49.5, Number.NaN]) {
    assert.throws(
      () => performChangeAt(current, 1, 1),
      /本变蓍策数必须是大于等于4的整数/u,
    );
  }
  for (const step of [0, 4, 1.5, Number.NaN]) {
    assert.throws(
      () => performChangeAt(49, step, 24),
      /变次必须是1至3之间的整数/u,
    );
  }
});

test("信手划动与当轮草束暗码共同生成不外显数量的合法分点", () => {
  const gestures = Array.from({ length: 128 }, (_, index) => ({
    startX: (index * 37) % 1000,
    startY: (index * 61) % 1000,
    endX: (index * 97 + 13) % 1000,
    endY: (index * 53 + 29) % 1000,
    durationMs: 80 + index * 11,
  }));
  const positions = gestures.map((gesture, index) =>
    splitPositionFromGesture(49, gesture, `bundle-${index}`),
  );

  assert.ok(positions.every((position) => Number.isInteger(position)));
  assert.ok(positions.every((position) => position >= 1 && position <= 47));
  assert.ok(new Set(positions).size > 30);
  assert.equal(
    splitPositionFromGesture(49, gestures[0], "bundle-fixed"),
    splitPositionFromGesture(49, gestures[0], "bundle-fixed"),
  );
});

test("各轮所有可选分点都不会形成空堆或零余策", () => {
  for (const current of [49, 44, 40, 36, 32, 28, 24]) {
    const splitCount = current - 2;

    for (let targetLeft = 1; targetLeft <= splitCount; targetLeft += 1) {
      const randomValue = (targetLeft - 0.5) / splitCount;
      const change = performChange(current, 1, () => randomValue);

      assert.equal(change.left, targetLeft);
      assert.ok(change.right >= 2);
      assert.ok(change.rightAfterTaken >= 1);
      assert.ok(change.leftRemainder >= 1 && change.leftRemainder <= 4);
      assert.ok(change.rightRemainder >= 1 && change.rightRemainder <= 4);
    }
  }
});

test("本卦、动爻和之卦按初爻至上爻给出阴阳位", () => {
  const result = castHexagram("dayan-lines-seed");

  assert.match(result.primaryBits, /^[01]{6}$/);
  assert.match(result.relatingBits, /^[01]{6}$/);
  assert.equal(
    result.primaryBits,
    result.lines.map((line) => line.primaryBit).join(""),
  );
  assert.equal(
    result.relatingBits,
    result.lines.map((line) => line.relatingBit).join(""),
  );

  for (const line of result.lines) {
    const primaryBit = line.value === 7 || line.value === 9 ? 1 : 0;
    const relatingBit = movingValues.has(line.value) ? 1 - primaryBit : primaryBit;

    assert.equal(line.primaryBit, primaryBit);
    assert.equal(line.relatingBit, relatingBit);
    assert.equal(line.primary, primaryBit === 1 ? "阳" : "阴");
    assert.equal(line.relating, relatingBit === 1 ? "阳" : "阴");
    assert.equal(line.changing, movingValues.has(line.value));
  }

  assert.deepEqual(
    result.movingLines,
    result.lines.filter((line) => line.changing).map((line) => line.position),
  );
});

test("多个种子的结果始终落在六七八九且能产生四种爻值", () => {
  const observed = new Set();

  for (let index = 0; index < 256; index += 1) {
    const result = castHexagram(`dayan-boundary-${index}`);
    for (const line of result.lines) {
      assert.ok(validValues.has(line.value));
      observed.add(line.value);
    }
  }

  assert.deepEqual([...observed].sort(), [6, 7, 8, 9]);
});

test("大量固定种子的四种爻值比例无明显偏置", () => {
  const counts = new Map([6, 7, 8, 9].map((value) => [value, 0]));
  const castCount = 4096;

  for (let index = 0; index < castCount; index += 1) {
    const result = castHexagram(`dayan-distribution-${index}`);
    for (const line of result.lines) {
      counts.set(line.value, counts.get(line.value) + 1);
    }
  }

  const total = castCount * 6;
  // 古籍不规定现代随机概率；区间同时覆盖常见的1:5:7:3参照和均匀分蓍实现，只拦截明显偏置。
  const reasonableRanges = new Map([
    [6, [0.04, 0.08]],
    [7, [0.26, 0.34]],
    [8, [0.4, 0.48]],
    [9, [0.16, 0.24]],
  ]);

  for (const [value, [minimum, maximum]] of reasonableRanges) {
    const ratio = counts.get(value) / total;
    assert.ok(
      ratio >= minimum && ratio <= maximum,
      `${value}爻比例${ratio.toFixed(4)}超出${minimum}—${maximum}`,
    );
  }
});

test("拒绝空种子和非字符串种子", () => {
  for (const invalidSeed of [undefined, null, 0, {}, [], "", "   "]) {
    assert.throws(
      () => castHexagram(invalidSeed),
      { name: "TypeError", message: "seed 必须是非空字符串" },
    );
  }
});
