export const title = (n) =>
  n
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace("Ddt", "DDT")
    .replace("Bfb", "BFB")
    .replace("Zomg", "ZOMG")
    .replace("Moab", "MOAB")
    .replace("Bad", "BAD");
export const path = (p) => p.split("").join("-");
export const id = (t) => t.n + t.p;
export const num = (x) =>
  Number(x).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const cash = (x) => "$" + num(x);
export const classes = {
  1: "Primary",
  2: "Military",
  4: "Magic",
  8: "Support",
};
export const profiles = {
  Straight: [0.86, 0.55, 0.32],
  Seeking: [0.97, 0.92, 0.85],
  Radial: [0.32, 0.52, 0.68],
  Splash: [0.86, 0.81, 0.76],
  Direct: [1, 0.99, 0.98],
  Returning: [0.82, 0.76, 0.61],
};
export function profile(t) {
  if (
    t.u.includes("Seeking Shuriken") ||
    t.n === "MonkeySub" ||
    (t.n === "WizardMonkey" && +t.p[0] > 0)
  )
    return "Seeking";
  if (
    [
      "IceMonkey",
      "BombShooter",
      "MortarMonkey",
      "Alchemist",
      "GlueGunner",
    ].includes(t.n) ||
    (t.n === "TackShooter" && t.p[0] >= 4)
  )
    return "Splash";
  if (["MonkeyAce", "TackShooter"].includes(t.n)) return "Radial";
  if (["SniperMonkey", "SpikeFactory"].includes(t.n)) return "Direct";
  if (t.n === "BoomerangMonkey") return "Returning";
  return "Straight";
}
export function stats(
  t,
  {
    bend = 1,
    density = 20,
    drums = false,
    bonus = 0,
    extraPierce = 0,
    target = "All bloons",
    radar = false,
  } = {},
) {
  const style = profile(t),
    hit = t.u.includes("Seeking Shuriken") ? 1 : profiles[style][bend];
  const attacks = [];
  let max = 0,
    avg = 0;
  for (const [frames, count, pierce, damage, immune] of t.a) {
    if (!frames || pierce > 100000 || !count || !damage) continue;
    if (
      (target.includes("Camo") && !t.camo && !radar) ||
      (target.includes("Lead") && immune & 1) ||
      (target === "DDT" && (immune & 3 || (!t.camo && !radar)))
    )
      continue;
    const interval = frames * (drums ? 0.85 : 1);
    const shots = (60 / interval) * count;
    const power = damage + Number(bonus);
    const capacity = pierce + extraPierce;
    const used = Math.min(capacity, density);
    const peak = shots * power * capacity;
    const average = shots * power * used * hit;
    attacks.push({
      interval,
      count,
      shots,
      power,
      capacity,
      used,
      peak,
      average,
    });
    max += peak;
    avg += average;
  }
  return {
    ...t,
    style,
    attacks,
    hit,
    max,
    avg,
    value: (avg * 1000) / t.cost,
    roi: t.income ? t.cost / t.income : 0,
  };
}
export function wave(data, round, distance) {
  const late = round > 80;
  const hp = (n) => {
    const [health, , children] = data.bloons[n];
    const ceramic = n.startsWith("Ceramic"),
      blimp = /^(Moab|Bfb|Zomg|Bad|Ddt)/.test(n);
    const shell =
      late && ceramic
        ? health * 6
        : health *
          (blimp
            ? 1 +
              0.02 * Math.max(0, Math.min(100, round) - 80) +
              0.05 * Math.max(0, Math.min(round, 124) - 100) +
              0.15 * Math.max(0, round - 124)
            : 1);
    return (
      Math.round(shell) +
      (late && !blimp ? children.slice(0, 1) : children).reduce(
        (a, c) => a + hp(c),
        0,
      )
    );
  };
  const events = [],
    needs = new Set();
  const groups = data.rounds[round - 1].map(([n, count, a, b]) => {
    const speed = data.bloons[n][1] * (1 + 0.02 * Math.max(0, round - 80)),
      rbe = hp(n);
    if (/Ddt|Bad/.test(n) || (n.includes("Camo") && n.includes("Lead")))
      needs.add("Camo Lead");
    if (/Ddt|Bad|Camo/.test(n)) needs.add("Camo detection");
    if (/Lead|Ddt|Bad/.test(n)) needs.add("Lead damage");
    if (/Ddt|Bad|Black|Zebra|Lead|Rainbow|Ceramic|Moab|Bfb|Zomg/.test(n))
      needs.add("Explosion resistance");
    if (n.includes("Purple")) needs.add("Purple immunity");
    if (n.includes("Regrow")) needs.add("Regrow");
    if (n.includes("Fortified")) needs.add("Fortified");
    if (/Moab|Ddt|Bad|Bfb|Zomg/.test(n)) needs.add("MOAB damage");
    for (let i = 0; i < count; i++)
      events.push({
        at:
          (a + ((b - a) * i) / Math.max(1, count - 1)) / 60 + distance / speed,
        rbe,
      });
    return { n, count, start: a / 60, end: b / 60, speed, rbe };
  });
  events.sort((a, b) => a.at - b.at);
  let peak = 0,
    when = 0,
    total = 0,
    left = 0,
    sum = 0,
    flow = 0;
  const bins = [];
  for (const [index, e] of events.entries()) {
    total += e.rbe;
    sum += e.rbe;
    while (e.at - events[left].at >= 1) sum -= events[left++].rbe;
    flow = Math.max(flow, index - left + 1);
    if (sum > peak) {
      peak = sum;
      when = events[left].at;
    }
    const i = Math.floor(e.at);
    bins[i] = (bins[i] || 0) + e.rbe;
  }
  const duration = Math.max(1, events.at(-1).at - events[0].at + 1);
  return {
    groups,
    needs: [...needs],
    peak,
    when,
    flow,
    total,
    avg: total / duration,
    bins: Array.from({ length: bins.length }, (_, i) => bins[i] || 0),
  };
}
