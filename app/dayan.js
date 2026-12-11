const METHOD = "朱子三变皆挂";
const STALKS_PER_LINE = 49;
const CHANGES_PER_LINE = 3;

function validateSeed(seed) {
  if (typeof seed !== "string" || seed.trim().length === 0) {
    throw new TypeError("seed 必须是非空字符串");
  }
}

function hashSeed(seed) {
  let hash = 0x811c9dc5;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
}

function createRandom(seed) {
  let state = hashSeed(seed);

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInteger(random, minimum, maximum) {
  return minimum + Math.floor(random() * (maximum - minimum + 1));
}

export function splitPositionFromGesture(current, gesture, bundleToken) {
  if (!Number.isInteger(current) || current < 4) {
    throw new RangeError("本变蓍策数必须是大于等于4的整数");
  }
  if (typeof bundleToken !== "string" || bundleToken.length === 0) {
    throw new TypeError("草束暗码不能为空");
  }

  const fields = ["startX", "startY", "endX", "endY", "durationMs"];
  const values = fields.map((field) => Number(gesture?.[field]));
  if (values.some((value) => !Number.isFinite(value))) {
    throw new TypeError("分蓍划动记录不完整");
  }

  const gestureKey = values.map((value) => Math.round(value)).join(":");
  const mixed = hashSeed(`${current}|${bundleToken}|${gestureKey}`);
  return 1 + (mixed % (current - 2));
}

function remainderAfterGroupsOfFour(stalks) {
  return stalks % 4 || 4;
}

export function performChangeAt(current, step, left) {
  if (!Number.isInteger(current) || current < 4) {
    throw new RangeError("本变蓍策数必须是大于等于4的整数");
  }
  if (!Number.isInteger(step) || step < 1 || step > CHANGES_PER_LINE) {
    throw new RangeError("变次必须是1至3之间的整数");
  }
  const maximumLeft = current - 2;
  if (!Number.isInteger(left) || left < 1 || left > maximumLeft) {
    throw new RangeError(`分蓍位置必须是1至${maximumLeft}之间的整数`);
  }

  const right = current - left;
  const taken = 1;
  const rightAfterTaken = right - taken;
  const leftRemainder = remainderAfterGroupsOfFour(left);
  const rightRemainder = remainderAfterGroupsOfFour(rightAfterTaken);
  const removed = taken + leftRemainder + rightRemainder;
  const remaining = current - removed;

  return {
    step,
    current,
    left,
    right,
    taken,
    rightAfterTaken,
    leftRemainder,
    rightRemainder,
    removed,
    remaining,
  };
}

export function performChange(current, step, random) {
  const left = randomInteger(random, 1, current - 2);
  return performChangeAt(current, step, left);
}

export function completeLine(position, changes) {
  if (!Number.isInteger(position) || position < 1 || position > 6) {
    throw new RangeError("爻位必须是1至6之间的整数");
  }
  if (!Array.isArray(changes) || changes.length !== CHANGES_PER_LINE) {
    throw new TypeError("每爻必须包含三变记录");
  }

  let current = STALKS_PER_LINE;
  changes.forEach((change, index) => {
    const expected = performChangeAt(current, index + 1, change?.left);
    for (const field of Object.keys(expected)) {
      if (change?.[field] !== expected[field]) {
        throw new Error(`第${position}爻第${index + 1}变记录不一致`);
      }
    }
    current = change.remaining;
  });

  const value = current / 4;
  if (![6, 7, 8, 9].includes(value)) {
    throw new Error(`第${position}爻没有得到六、七、八、九之一`);
  }
  const changing = value === 6 || value === 9;
  const primaryBit = value === 7 || value === 9 ? 1 : 0;
  const relatingBit = changing ? 1 - primaryBit : primaryBit;

  return {
    position,
    value,
    changing,
    primaryBit,
    relatingBit,
    primary: primaryBit === 1 ? "阳" : "阴",
    relating: relatingBit === 1 ? "阳" : "阴",
    changes,
  };
}

export function completeHexagram(lines, metadata = {}) {
  if (!Array.isArray(lines) || lines.length !== 6) {
    throw new TypeError("一卦必须包含六爻");
  }
  lines.forEach((line, index) => {
    if (line?.position !== index + 1 || ![6, 7, 8, 9].includes(line?.value)) {
      throw new Error(`第${index + 1}爻记录无效`);
    }
  });

  return {
    ...metadata,
    method: METHOD,
    bitsOrder: "bottom-up",
    lines,
    primaryBits: lines.map((line) => line.primaryBit).join(""),
    relatingBits: lines.map((line) => line.relatingBit).join(""),
    movingLines: lines.filter((line) => line.changing).map((line) => line.position),
  };
}

function castLine(position, random) {
  const changes = [];
  let current = STALKS_PER_LINE;

  for (let step = 1; step <= CHANGES_PER_LINE; step += 1) {
    const change = performChange(current, step, random);
    changes.push(change);
    current = change.remaining;
  }

  return completeLine(position, changes);
}

export function castHexagram(seed) {
  validateSeed(seed);

  const random = createRandom(seed);
  const lines = Array.from({ length: 6 }, (_, index) => castLine(index + 1, random));

  return completeHexagram(lines, { seed, inputMode: "simulated" });
}
