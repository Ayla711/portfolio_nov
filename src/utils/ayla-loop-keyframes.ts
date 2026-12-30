// Turns the timed poses of the name loop in
// src/components/home/AylaLoop.astro into SVG animation attributes.

// Each key gives the arrival time in seconds, pose and easing into that pose.
// The first and last poses are identical, including when the browser loops.
type Key = [time: number, value: string | number, spline?: string];

// Smooth the tip's change of direction between the hand-drawn poses.
// Sample a Catmull–Rom spline at build time; the browser only plays SVG.
// Reflect the neighbours at either end for zero speed on the two holds.
export function bowlKeys(
  from: string,
  turns: readonly string[],
  to: string,
  start: number,
  back: number,
): Key[] {
  const number = /-?[\d.]+/g;
  const poses = [from, ...turns, to].map((d) => d.match(number)!.map(Number));
  const steps = 6;
  const frames = [from];
  for (let i = 0; i < poses.length - 1; i++) {
    const a = poses[i],
      b = poses[i + 1];
    const prev = poses[i - 1] ?? b,
      next = poses[i + 2] ?? a;
    for (let frame = 1; frame <= steps; frame++) {
      const t = frame / steps;
      let n = 0;
      frames.push(
        from.replace(number, () => {
          const j = n++;
          const rise = (b[j] - prev[j]) / 2,
            fall = (next[j] - a[j]) / 2;
          const position =
            a[j] +
            (b[j] - a[j]) * t * t * (3 - 2 * t) +
            t * (1 - t) * ((1 - t) * rise - t * fall);
          return String(+position.toFixed(2));
        }),
      );
    }
  }
  const run = (at: number, length: number, paths: string[]) =>
    paths.map((d, i): Key => [
      at + (length * i) / (paths.length - 1),
      d,
      "0 0 1 1",
    ]);
  return [...run(start, 1.03, frames), ...run(back, 0.96, frames.reverse())];
}

// `duration` is one cycle in seconds; `easing` is used by the keys that name none.
export function loopTracks(duration: number, easing: string) {
  function track(rest: string | number, keys: Key[]) {
    const frames: Key[] = [[0, rest], ...keys, [duration, rest]];
    return {
      dur: `${duration}s`,
      repeatCount: "indefinite",
      calcMode: "spline",
      values: frames.map(([, value]) => value).join(";"),
      keyTimes: frames.map(([t]) => +(t / duration).toFixed(5)).join(";"),
      keySplines: frames
        .slice(1)
        .map(([, , curve]) => curve ?? easing)
        .join(";"),
    };
  }

  function tilt(centre: string, keys: [number, number][]) {
    return track(
      "0 " + centre,
      keys.map(([t, deg]) => [t, deg + " " + centre]),
    );
  }

  return { track, tilt };
}
