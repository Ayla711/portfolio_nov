import assert from "node:assert/strict";
import test from "node:test";
import { aylaLoop } from "../src/data/ayla-loop";
import { bowlKeys, loopTracks } from "../src/utils/ayla-loop-keyframes";

const linear = "0 0 1 1";
const { track, tilt } = loopTracks(4, linear);
const commands = (path: string) => path.replace(/[^A-Za-z]/g, "");

test("a track starts and ends on the resting pose and scales its times to the cycle", () => {
  const attributes = track(0, [
    [1, 5],
    [3, 2, ".1 0 .2 1"],
  ]);
  assert.equal(attributes.dur, "4s");
  assert.equal(attributes.repeatCount, "indefinite");
  assert.equal(attributes.calcMode, "spline");
  assert.equal(attributes.values, "0;5;2;0");
  assert.equal(attributes.keyTimes, "0;0.25;0.75;1");
  // One curve per move, with the default where a key names none.
  assert.equal(attributes.keySplines, `${linear};.1 0 .2 1;${linear}`);
});

test("a tilt turns every pose around the same centre", () => {
  assert.equal(tilt("47 70", [[2, -7]]).values, "0 47 70;-7 47 70;0 47 70");
});

test("the bowl passes through its turns on the way out and back", () => {
  const keys = bowlKeys("M0 0", ["M10 4"], "M20 0", 1, 3);
  const poses = keys.map(([, pose]) => pose);
  assert.equal(poses[0], "M0 0");
  assert.equal(poses.at(-1), "M0 0");
  assert.equal(poses.filter((pose) => pose === "M10 4").length, 2);
  assert.equal(poses.filter((pose) => pose === "M20 0").length, 2);
  // Six steps per move, so 13 poses each way; the way back is slightly faster.
  assert.equal(keys.length, 26);
  const times = keys.map(([time]) => +time.toFixed(2));
  assert.deepEqual([times[0], times[12]], [1, 2.03]);
  assert.deepEqual([times[13], times[25]], [3, 3.96]);
  // Halfway to the turn in time, less than halfway in distance: it starts slowly.
  assert.equal(poses[3], "M3.75 2");
  // The smoothing is in the poses, so the browser moves evenly between them.
  assert.ok(keys.every(([, , easing]) => easing === linear));
});

test("the word and the cat are drawn with matching commands, so one can become the other", () => {
  for (const { word, cat } of aylaLoop.letters)
    assert.equal(commands(word), commands(cat));
  const bowl = aylaLoop.letters[3].word.split(/ (?=M)/)[1];
  for (const turn of aylaLoop.bowlTurns)
    assert.equal(commands(turn), commands(bowl));
});
