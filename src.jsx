import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Hammer,
  Calculator,
  LockKeyhole,
  RotateCcw,
  Layers3,
  Map,
  Trophy,
  Swords,
  Download,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  X,
  Info,
  Check,
  Plus,
  Minus,
  Coins,
  Zap,
  ScanEye,
  ChartColumn,
  Table2,
  Crosshair,
  Activity,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/nunito";
import "./style.css";
import {
  stats,
  path,
  id,
  title,
  num,
  cash,
  classes,
  wave,
  profiles,
} from "./math.js";
const [data, maps] =
  window.popIndex?.models ??
  (await Promise.all(
    ["data", "maps"].map((n) => fetch("./" + n + ".json").then((r) => r.json())),
  ));
const towers = [...new Set(data.rows.map((t) => t.n))];
const get = (k) => data.rows.find((t) => id(t) === k);
const start = [
  "TackShooter204",
  "DartMonkey024",
  "NinjaMonkey402",
  "BoomerangMonkey302",
  "SniperMonkey023",
];
const milestones = [
  ["Camo", "Camo"],
  ["Lead", "Lead"],
  ["Purple", "Purple"],
  ["Moab", "MOAB"],
  ["LeadCamo", "Camo Lead"],
  ["Ddt", "DDT"],
  ["Bad", "BAD"],
].map(([key, label]) => [
  label,
  1 + data.rounds.findIndex((gs) => gs.some(([n]) => n.includes(key))),
]);
const pages = [
  "Tower explorer",
  "Round analyzer",
  "Best value",
  "Wombo combos",
  "Tower builder",
];
const icons = [Layers3, Map, Trophy, Swords, Hammer];
const pic = (n) =>
  window.popIndex?.images[n] ?? "./img/" + encodeURIComponent(n) + ".webp";
const Img = ({ n }) => <img className="monkey" src={pic(n)} alt="" />;
const Path = ({ p }) => <span className="path">{path(p)}</span>;
const Badge = ({ g }) => <span className={"badge b" + g}>{classes[g]}</span>;
function Select({ options, value, onChange, label, icon: Icon }) {
  return (
    <label className="select">
      {Icon && <Icon size={16} />}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((x) => (
          <option
            key={Array.isArray(x) ? x[0] : x}
            value={Array.isArray(x) ? x[0] : x}
          >
            {Array.isArray(x) ? x[1] : x}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
function Field({ label, value, set, min = 0, max = 1e7 }) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(Math.max(min, Math.min(max, +e.target.value)))}
      />
    </label>
  );
}
function Modal({ name, close, children }) {
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="modal card"
        role="dialog"
        aria-modal="true"
        aria-label={name}
      >
        <div className="between">
          <h2>{name}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function exportRows(rows) {
  const csv = [
    [
      "Tower",
      "Path",
      "Class",
      "Cost",
      "Max PPS",
      "Estimated PPS",
      "PPS per $1000",
      "Style",
      "Hit fraction",
      "Camo",
      "Cash/round",
      "Payback rounds",
      "Range",
      "Upgrades",
    ],
    ...rows.map((t) => [
      title(t.n),
      path(t.p),
      classes[t.g],
      t.cost,
      t.max,
      t.avg,
      t.value,
      t.style,
      t.hit,
      t.camo,
      t.income,
      t.roi,
      t.r,
      t.u.join(" + "),
    ]),
  ]
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(typeof x === "number" ? +x.toFixed(3) : x).replaceAll(
              '"',
              '""',
            ) +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "PopIndex.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function Compare({ rows, selected, choose, rank = false, farm = false }) {
  const [metric, set] = useState(farm ? "income" : rank ? "value" : "avg");
  const list = [...rows].sort((a, b) => b[metric] - a[metric]),
    top = list[0]?.[metric] || 1;
  return (
    <section className="card compare">
      <div className="between">
        <h2>
          <ChartColumn /> {rank ? "Leading builds" : "Build comparison"}
        </h2>
        <Select
          label="Chart metric"
          options={[
            ["avg", "Avg PPS"],
            ["max", "Max PPS"],
            ["value", "PPS / $1k"],
            ["income", "Cash / round"],
            ["cost", "Cost"],
          ]}
          value={metric}
          onChange={set}
        />
      </div>
      {list.map((t) => (
        <button
          key={id(t)}
          className={"barrow " + (id(t) === selected ? "picked" : "")}
          onClick={() => choose(id(t))}
        >
          <Img n={t.n} />
          <strong>{title(t.n)}</strong>
          <Path p={t.p} />
          <span className="track">
            <i style={{ width: (t[metric] / top) * 100 + "%" }} />
          </span>
          <b>{num(t[metric])}</b>
        </button>
      ))}
      {!list.length && (
        <p>Add builds using the comparison buttons in the table.</p>
      )}
    </section>
  );
}
function Spot({ t, open, economy }) {
  const farm = t.income > 0 && (economy || !t.max);
  return (
    <section className="card spot">
      <div className="scene">
        <div className="sun" />
        <div className="hills" />
        <Img n={t.n} />
        <div className="sceneText">
          <small>
            <Crosshair size={15} /> SELECTED BUILD
          </small>
          <h2>{title(t.n)}</h2>
          <div className="line">
            <Path p={t.p} />
            <Badge g={t.g} />
          </div>
          <button className="detail" onClick={open}>
            Build details <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <div className="numbers">
        {[
          [Coins, "Total cost", cash(t.cost)],
          [
            Zap,
            farm ? "Cash / round" : "Max PPS",
            farm ? cash(t.income) : num(t.max),
          ],
          [
            Activity,
            farm ? "Payback" : "Avg PPS",
            farm ? num(t.roi) + " rds" : num(t.avg),
          ],
        ].map(([Icon, l, v]) => (
          <div key={l}>
            <span>
              <Icon size={16} />
              {l}
            </span>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
function Detail({ t, choose, close, pins, toggle }) {
  return (
    <Modal name="Build details" close={close}>
      <div className="identity">
        <Img n={t.n} />
        <h2>{title(t.n)}</h2>
        <Path p={t.p} />
      </div>
      <Select
        label="Tower"
        options={towers.map((n) => [n, title(n)])}
        value={t.n}
        onChange={(n) => choose(n + t.p)}
      />
      <div className="tiers">
        {["Top", "Middle", "Bottom"].map((l, i) => (
          <div key={i} className="line">
            <strong>{l}</strong>
            {[0, 1, 2, 3, 4, 5].map((v) => {
              const k = t.n + t.p.slice(0, i) + v + t.p.slice(i + 1);
              return (
                <button
                  className={+t.p[i] === v ? "blue" : ""}
                  disabled={!get(k)}
                  key={k}
                  onClick={() => choose(k)}
                >
                  {v}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p>{t.u.join(" · ") || "Base tower"}</p>
      <div className="metrics">
        {[
          ["Total cost", cash(t.cost)],
          ["Max PPS", num(t.max)],
          ["Avg PPS", num(t.avg)],
          ["PPS / $1k", num(t.value)],
          ["Camo", t.camo ? "Yes" : "No"],
          ["Range", num(t.r)],
          ["Cash / round", cash(t.income)],
          ["Payback", t.roi ? num(t.roi) + " rds" : "—"],
        ].map(([l, v]) => (
          <div key={l}>
            {l}
            <b>{v}</b>
          </div>
        ))}
      </div>
      <h3>
        {t.style} · {num(100 * t.hit)}% estimated utilization
      </h3>
      {t.a
        .filter((a) => a[2] < 100000)
        .map(([f, c, p, d], i) => (
          <p key={i}>
            {num(60 / f)} volleys/s × {c} shots × {p} pierce × {d} damage
          </p>
        ))}
      {!t.max && (
        <p>
          No direct damage modeled for this build or target. Support, summons
          and triggered attacks can still contribute.
        </p>
      )}
      {t.income > 0 && (
        <p>
          Gross round income before bank interest, abilities or conditional
          bonuses.
        </p>
      )}
      <button className="blue" onClick={() => toggle(id(t))}>
        {pins.includes(id(t))
          ? "Remove from comparison"
          : pins.length === 5
            ? "Replace last comparison build"
            : "Add to comparison"}
      </button>
    </Modal>
  );
}
function Scenario({ opts, set }) {
  const change = (key, v) => set({ ...opts, [key]: v });
  return (
    <div className="controls">
      <label>
        Track layout
        <Select
          label="Track layout"
          options={layouts}
          value={opts.bend}
          onChange={(x) => change("bend", +x)}
        />
      </label>
      <label>
        Target
        <Select
          label="Target"
          value={opts.target}
          options={["All bloons", "Camo", "Lead", "Camo Lead", "DDT"]}
          onChange={(x) => change("target", x)}
        />
      </label>
      <Field
        label="Targets per shot"
        value={opts.density}
        min={1}
        set={(v) => change("density", v)}
      />
      <Field
        label="Bonus damage"
        value={opts.bonus}
        set={(v) => change("bonus", v)}
      />
      {[
        ["drums", "Jungle Drums"],
        ["radar", "Camo support"],
      ].map(([k, l]) => (
        <label className="check" key={k}>
          <input
            type="checkbox"
            checked={opts[k]}
            onChange={() => change(k, !opts[k])}
          />
          {l}
        </label>
      ))}
    </div>
  );
}
const layouts = [
  [1, "Mixed track"],
  [0, "Straight track"],
  [2, "Curved track"],
];
function Explorer({ rank, opts, set, selected, choose, open, pins, toggle }) {
  const [q, search] = useState(""),
    [group, filter] = useState("All classes"),
    [page, go] = useState(0),
    [sort, order] = useState([rank ? "value" : "", -1]),
    [budget, spend] = useState(5000),
    [more, expand] = useState(false),
    [mode, view] = useState("Combat"),
    [tower, pick] = useState("");
  const rows = data.rows.map((t) => stats(t, opts));
  const key = sort[0],
    farm = mode === "Economy";
  const analysis = (
    <Select
      label="Analysis"
      options={["Combat", "Economy"]}
      value={mode}
      onChange={(v) => {
        view(v);
        order(v === "Economy" ? ["roi", 1] : [rank ? "value" : "", -1]);
        go(0);
      }}
    />
  );
  const filtered = rows.filter(
    (t) =>
      (!rank || (t.cost <= budget && (farm ? t.income : t.avg) > 0)) &&
      (!tower || tower === t.n) &&
      (group === "All classes" || group === classes[t.g]) &&
      (!farm || t.income) &&
      q
        .toLowerCase()
        .replaceAll("-", "")
        .trim()
        .split(/\s+/)
        .every((part) =>
          [t.n + t.p, ...t.u].join(" ").toLowerCase().includes(part),
        ),
  );
  const preferred = [
    ...new Set([...pins, ...start, "BombShooter420", "BananaFarm320"]),
  ];
  const priority = (t) =>
    preferred.includes(id(t)) ? preferred.indexOf(id(t)) : 100 + Number(t.p);
  filtered.sort((a, b) =>
    key
      ? sort[1] *
        (typeof a[key] === "string"
          ? a[key].localeCompare(b[key])
          : a[key] - b[key])
      : priority(a) - priority(b),
  );
  const limit = 20,
    last = Math.max(0, Math.ceil(filtered.length / limit) - 1),
    current = Math.min(last, page),
    slice = filtered.slice(current * limit, current * limit + limit);
  const top = filtered.slice(0, 5);
  const compared = rank
    ? top
    : farm
      ? [
          ...new Set([
            ...pins
              .map((k) => rows.find((t) => id(t) === k))
              .filter((t) => t.income),
            ...top,
          ]),
        ].slice(0, 5)
      : pins.map((k) => rows.find((t) => id(t) === k));
  const focus =
    rank || farm
      ? filtered.find((t) => id(t) === selected) || top[0]
      : rows.find((t) => id(t) === selected);
  const cols = [
    ["n", "Tower"],
    ["p", "Path"],
    ["cost", "Cost"],
    ...(farm
      ? [
          ["income", "Cash / round"],
          ["roi", "Payback (rds)"],
        ]
      : [
          ["max", "Max PPS"],
          ["avg", "Avg PPS"],
          ["value", "PPS / $1k"],
          ["style", "Attack type"],
          ["hit", "Hit est."],
          ["camo", "Camo"],
        ]),
  ];
  return (
    <>
      <div className="intro between">
        <div>
          <h1>{rank ? "Best value" : "Tower explorer"}</h1>
          <p>
            {rank
              ? "Find the strongest builds for your budget and track layout."
              : "Compare damage, cost efficiency, and upgrade paths across all towers."}
          </p>
        </div>
        <div className="line">
          <Select
            icon={Map}
            label="Track"
            options={layouts}
            value={opts.bend}
            onChange={(v) => set({ ...opts, bend: +v })}
          />
          <button className="blue" onClick={() => exportRows(filtered)}>
            <Download /> Export CSV
          </button>
        </div>
      </div>
      {rank && (
        <section className="card settings">
          <div className="line">
            <Field label="Tower budget ($)" value={budget} set={spend} />
            {[1000, 5000, 10000, 50000].map((x) => (
              <button
                key={x}
                className={budget === x ? "blue" : ""}
                onClick={() => spend(x)}
              >
                {cash(x)}
              </button>
            ))}
          </div>
          <Scenario opts={opts} set={set} />
          <p>
            Buffs are assumed to be on the map already. Budget covers one tower
            and its upgrades.
          </p>
        </section>
      )}
      {focus && (
        <div className="hero">
          <Spot economy={farm} t={focus} open={() => open(id(focus))} />
          <Compare
            farm={farm}
            key={mode}
            rows={compared}
            selected={id(focus)}
            choose={choose}
            rank={rank}
          />
        </div>
      )}
      <section className="card sheet">
        <div className="tools">
          <h2>
            <Table2 />
            {rank ? "Rankings" : "Tower stats"}{" "}
            <span className="counter">{num(filtered.length)}</span>
          </h2>
          <div className="line">
            <label className="search">
              <Search size={17} />
              <input
                value={q}
                placeholder="Search towers or paths..."
                onChange={(e) => {
                  search(e.target.value);
                  go(0);
                }}
              />
            </label>
            {analysis}
            <Select
              label="Tower class"
              options={["All classes", ...Object.values(classes)]}
              value={group}
              onChange={(v) => {
                filter(v);
                go(0);
              }}
            />
            <button
              className={more || farm || tower ? "on" : ""}
              onClick={() => expand(!more)}
            >
              <SlidersHorizontal />
              Filters
            </button>
          </div>
        </div>
        {more && (
          <div className="filters">
            <div className="line">
              <Select
                label="Tower filter"
                options={[
                  ["", "All towers"],
                  ...towers.map((n) => [n, title(n)]),
                ]}
                value={tower}
                onChange={(v) => {
                  pick(v);
                  go(0);
                }}
              />
            </div>
            {!rank && <Scenario opts={opts} set={set} />}
          </div>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {cols.map(([k, l]) => (
                  <th key={k}>
                    <button
                      onClick={() => {
                        order([
                          k,
                          key === k
                            ? -sort[1]
                            : k === "n" || k === "cost" || k === "roi"
                              ? 1
                              : -1,
                        ]);
                        go(0);
                      }}
                    >
                      {l}
                      {key !== k ? (
                        <ArrowUpDown />
                      ) : sort[1] === 1 ? (
                        <ArrowUp />
                      ) : (
                        <ArrowDown />
                      )}
                    </button>
                  </th>
                ))}
                <th>{rank ? "Details" : "Compare"}</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((t) => (
                <tr
                  key={id(t)}
                  className={id(t) === selected ? "active" : ""}
                  onClick={() => choose(id(t))}
                >
                  <td>
                    <button
                      className="name"
                      onClick={(e) => {
                        e.stopPropagation();
                        open(id(t));
                      }}
                    >
                      <Img n={t.n} />
                      {title(t.n)}
                    </button>
                  </td>
                  <td>
                    <Path p={t.p} />
                  </td>
                  <td className="money">{cash(t.cost)}</td>
                  {farm ? (
                    <>
                      <td>{cash(t.income)}</td>
                      <td>{num(t.roi)}</td>
                    </>
                  ) : (
                    <>
                      <td>
                        {t.income && !t.max
                          ? cash(t.income) + "/rd"
                          : num(t.max)}
                      </td>
                      <td>
                        <strong>
                          {t.income && !t.max
                            ? num(t.roi) + " rds"
                            : num(t.avg)}
                        </strong>
                      </td>
                      <td>
                        <div className="eff">
                          {num(t.value)}
                          <span className="track">
                            <i
                              style={{
                                width:
                                  Math.min(
                                    100,
                                    (t.value /
                                      Math.max(
                                        ...slice.map((a) => a.value),
                                        1,
                                      )) *
                                      100,
                                  ) + "%",
                              }}
                            />
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={"style " + t.style}>{t.style}</span>
                      </td>
                      <td>{num(t.hit * 100)}%</td>
                      <td>
                        {t.camo ? (
                          <Check className="yes" />
                        ) : (
                          <Minus className="no" />
                        )}
                      </td>
                    </>
                  )}
                  <td>
                    <button
                      aria-label={"Compare " + title(t.n) + " " + path(t.p)}
                      className={
                        "add " + (!rank && pins.includes(id(t)) ? "on" : "")
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        rank ? open(id(t)) : toggle(id(t));
                      }}
                    >
                      {rank ? (
                        <ChevronRight />
                      ) : pins.includes(id(t)) ? (
                        <Check />
                      ) : (
                        <Plus />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <p className="empty">
            No matching builds. Try a different path, class or budget.
          </p>
        )}
        <div className="pager between">
          <span>
            {filtered.length ? current * limit + 1 : 0}–
            {current * limit + slice.length} of {num(filtered.length)} builds
          </span>
          <div className="line">
            <button
              aria-label="Previous"
              disabled={!current}
              onClick={() => go(current - 1)}
            >
              <ChevronLeft />
            </button>
            {current + 1} / {last + 1}
            <button
              aria-label="Next"
              disabled={current === last}
              onClick={() => go(current + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
function Rounds() {
  const [map, change] = useState("DarkCastle"),
    [r, round] = useState(63),
    [pct, pos] = useState(60),
    [pierce, set] = useState(3),
    [lane, pick] = useState(0);
  const routes = maps[map];
  const length = routes[lane] || routes[0] || 0;
  const w = wave(data, r, (length * pct) / 100);
  return (
    <>
      <div className="intro">
        <h1>Round analyzer</h1>
        <p>
          Inspect standard rounds and measure pressure at a point along the
          track.
        </p>
      </div>
      <div className="roundGrid">
        <section className="card map">
          <img src={pic(map)} alt={title(map)} />
          <div className="pad">
            <Select
              label="Map"
              options={Object.keys(maps)
                .filter((n) => n !== "BaseEditorMap")
                .sort()
                .map((n) => [n, title(n)])}
              value={map}
              onChange={(n) => {
                change(n);
                pick(0);
              }}
            />
            <div className="line">
              <button
                aria-label="Previous round"
                disabled={r === 1}
                onClick={() => round(r - 1)}
              >
                <ChevronLeft />
              </button>
              <Select
                label="Round"
                options={data.rounds.map((_, i) => [i + 1, "Round " + (i + 1)])}
                value={r}
                onChange={(v) => round(+v)}
              />
              <button
                aria-label="Next round"
                disabled={r === 140}
                onClick={() => round(r + 1)}
              >
                <ChevronRight />
              </button>
            </div>
            {routes.length > 1 && (
              <Select
                label="Route"
                options={routes.map((l, i) => [
                  i,
                  (map === "DarkCastle" ? "Lane " : "Segment ") +
                    (i + 1) +
                    " · " +
                    l +
                    " units",
                ])}
                value={lane}
                onChange={(v) => pick(+v)}
              />
            )}
            {length ? (
              <label>
                Checkpoint · {pct}% of {length} units
                <input
                  type="range"
                  value={pct}
                  onChange={(e) => pos(+e.target.value)}
                />
              </label>
            ) : (
              <p>Path unavailable. Showing spawn timing.</p>
            )}
          </div>
        </section>
        <section className="card pad">
          <h2>
            <Activity /> Round {r} pressure
          </h2>
          <div className="metrics">
            {[
              ["Peak PPS", w.peak],
              ["Average PPS", Math.round(w.avg)],
              ["Peak bloons/s", w.flow],
              ["Total pops", w.total],
            ].map(([l, v]) => (
              <div key={l}>
                {l}
                <b>{num(v)}</b>
              </div>
            ))}
          </div>
          <h3>Pops arriving per second</h3>
          <div className="timeline">
            {w.bins.map((x, i) => (
              <i
                key={i}
                title={i + "s · " + num(x) + " pops"}
                style={{ height: (100 * x) / w.peak + "%" }}
              />
            ))}
          </div>
          <div className="between axis">
            <span>0s</span>
            <span>{w.bins.length}s</span>
          </div>
          <div className="line">
            <Field label="Pierce per dart" value={pierce} min={1} set={set} />
            <p>
              At <b>{num(w.when)}s</b> the busiest second needs{" "}
              <b>{num(Math.ceil(w.peak / pierce))} darts/s</b> at one damage per
              hit and full pierce.
            </p>
          </div>
          <div className="tags">
            {w.needs.map((x) => (
              <span key={x}>{x}</span>
            ))}
            {!w.needs.length && "No special detection required"}
          </div>
        </section>
      </div>
      <section className="card settings">
        <h2>
          <ScanEye /> First appearances
        </h2>
        <div className="tags">
          {milestones.map(([l, v]) => (
            <button
              key={l}
              className={r === v ? "blue" : ""}
              onClick={() => round(v)}
            >
              {l} · R{v}
            </button>
          ))}
        </div>
      </section>
      <section className="card sheet">
        <h2 className="pad">
          <Layers3 /> Spawn groups
        </h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Bloon",
                  "Count",
                  "Spawn window",
                  "Speed (units/s)",
                  "Pops each",
                  "Total pops",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {w.groups.map(({ n, count, start, end, speed, rbe }, i) => (
                <tr key={i}>
                  <td>
                    <strong>{title(n)}</strong>
                  </td>
                  <td>{count}</td>
                  <td>
                    {num(start)}–{num(end)}s
                  </td>
                  <td>{num(speed)}</td>
                  <td>{num(rbe)}</td>
                  <td>{num(count * rbe)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p>
        All spawns are projected onto the selected route. Other than Dark
        Castle, paths are scene segments and may omit merges or include
        alternate lanes. This estimates demand before any damage, stalls or
        regrowth. Later-round speed and health scaling are approximate. The
        chart uses fixed seconds, while peak demand uses a sliding second.
      </p>
    </>
  );
}
const recipes = [
  [
    "Drum line",
    "TackShooter204",
    ["MonkeyVillage200"],
    "Place the village inside a cluster of Overdrives. Jungle Drums reduces the time between volleys by 15%.",
    0,
    1,
  ],
  [
    "Frozen crossfire",
    "TackShooter204",
    ["IceMonkey420", "MonkeyVillage230"],
    "Embrittlement adds one damage to each hit on affected targets. MIB lets the tacks hit frozen bloons. Keep both effects on the same bend.",
    1,
    1,
  ],
  [
    "Glue zone",
    "NinjaMonkey402",
    ["GlueGunner050", "MonkeyVillage200"],
    "Use Glue Storm during a dense wave. Each shuriken and caltrop benefits from the two extra damage while the debuff is active.",
    2,
    1,
  ],
  [
    "Shinobi squad",
    "NinjaMonkey402",
    ["NinjaMonkey030"],
    "Keep the Bloonjitsu group in range of a Shinobi. This models one 8% attack interval reduction, excluding extra pierce.",
    0,
    0,
  ],
  [
    "Brew crew",
    "TackShooter204",
    ["Alchemist420"],
    "Stronger Stimulant rewards high projectile counts. The model includes one bonus damage, three extra pierce and faster attacks. Rapid attacks can exhaust the brew early.",
    1,
    2,
  ],
];
function Combos() {
  const [count, set] = useState(4),
    [uptime, apply] = useState(75),
    [bend, b] = useState(1);
  return (
    <>
      <div className="intro">
        <h1>Wombo combos</h1>
        <p>See when support beats spending the same cash on more attackers.</p>
      </div>
      <section className="card settings line">
        <Field label="Attackers" min={1} max={100} value={count} set={set} />
        <Field
          label="Debuff / brew uptime (%)"
          value={uptime}
          max={100}
          set={apply}
        />
        <Select
          label="Track layout"
          value={bend}
          onChange={(x) => b(+x)}
          options={layouts}
        />
      </section>
      <div className="combos">
        {recipes.map(([name, k, helpers, desc, bonus, speed]) => {
          const t = get(k),
            base = stats(t, { bend }).avg,
            support = helpers.reduce((s, h) => s + get(h).cost, 0);
          const always =
              stats(t, { bend, drums: speed === 1 }).avg /
              (speed === 0 ? 0.92 : 1),
            buff =
              stats(t, {
                bend,
                bonus,
                extraPierce: speed === 2 ? 3 : 0,
                drums: speed === 1,
              }).avg / (speed === 2 ? 0.85 : 1);
          const output = always + ((buff - always) * uptime) / 100,
            lift = output / base - 1,
            price = t.cost * count + support,
            breakeven =
              lift > 0 ? Math.floor(support / (t.cost * lift)) + 1 : Infinity;
          return (
            <section key={name} className="card pad">
              <h2>{name}</h2>
              <div className="squad">
                {[k, ...helpers].map((h, i) => (
                  <div key={h}>
                    <Img n={get(h).n} />
                    <strong>
                      {i ? "" : count + " × "}
                      {title(get(h).n)}
                    </strong>
                    <Path p={get(h).p} />
                  </div>
                ))}
              </div>
              <p>{desc}</p>
              <div className="metrics">
                {[
                  ["Total cost", cash(price)],
                  ["Group avg PPS", num(count * output)],
                  ["PPS / $1k", num((count * output * 1000) / price)],
                  ["Damage gain", "+" + num(100 * lift) + "%"],
                ].map(([l, v]) => (
                  <div key={l}>
                    {l}
                    <b>{v}</b>
                  </div>
                ))}
              </div>
              <div className="notice">
                {isFinite(breakeven)
                  ? "Better value from " + breakeven + " attackers in range."
                  : "No gain at this uptime."}
              </div>
            </section>
          );
        })}
      </div>
      <p>
        Break-even compares continuous PPS per dollar with the same unbuffed
        attacker. Support damage, placement limits and cooldowns are excluded.
        Uptime is the share of hits receiving the effect across the group.
      </p>
    </>
  );
}
function Notes() {
  return (
    <>
      <p>
        Base prices, upgrade prices, build IDs, artwork and track geometry come
        from your Steam installation, build 27219645. Attack models, farm
        production, upgrade lists, standard rounds and bloon children use the{" "}
        <a href="https://github.com/Btd6ModHelper/btd6-game-data/tree/ecbe17b39eea7218afee4963bc4129abc6da0df2">
          BTD Mod Helper 58.1 export
        </a>
        . Values can differ across versions.
      </p>
      <h3>Reading the numbers</h3>
      <p>
        Max PPS sums projectiles × pierce × damage × volleys per second on a
        dense, vulnerable wave. Avg PPS caps pierce at the targets per shot
        setting, then applies the utilization estimates below. PPS / $1k divides
        average output by total Medium cost in thousands.
      </p>
      <table>
        <thead>
          <tr>
            {["Style", "Straight", "Mixed", "Curved"].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(profiles).map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              {v.map((x, i) => (
                <td key={i}>{num(x * 100)}%</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Seeking Shuriken assumes 100% utilization up to the target cap. These
        are planning estimates, not measured in-game results. Each build uses
        one attack profile. Secondary attacks, damage over time, pets and
        conditional weapons are approximate. Abilities, triggered income,
        merges, sacrifices, special bonuses and most spawned units are excluded.
        Zero means no modeled output. Camo and Lead checks use attack filters
        and damage immunities.
      </p>
      <p>
        All 64 standard paths for each of 27 towers are included. Heroes and
        Paragons are outside the three-path system. Use Filters → Economy to
        sort income builds by simple payback in rounds.
      </p>
    </>
  );
}
const laneNames = ["Top path", "Middle path", "Bottom path"];
function singlePath(i, v) {
  return "0".repeat(i) + v + "0".repeat(2 - i);
}
function upgradeName(name) {
  return name.replace(/^Buccaneer-|^Alchemist /, "");
}
function Builder() {
  const [key, pick] = useState(""),
    [metric, explain] = useState(""),
    [bend, layout] = useState(1),
    [density, cap] = useState(20);
  const select = (k) => {
    pick(k);
    window.scrollTo(0, 0);
  };
  React.useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape") explain("");
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  if (!key)
    return (
      <div className="builder">
        <div className="intro">
          <h1>Tower builder</h1>
          <p>
            Choose a tower to start at 0-0-0, explore upgrades, and see the math
            behind each stat.
          </p>
        </div>
        {Object.entries(classes).map(([g, label]) => (
          <section className="shelf" key={g}>
            <h2>
              <span className={"dot b" + g} />
              {label}
            </h2>
            <div className="gallery">
              {towers
                .map((n) => get(n + "000"))
                .filter((t) => t.g === +g)
                .map((t) => (
                  <button
                    key={t.n}
                    className={"card unit group" + g}
                    onClick={() => select(id(t))}
                  >
                    <Img n={t.n} />
                    <strong>{title(t.n)}</strong>
                    <span>{cash(t.cost)}</span>
                  </button>
                ))}
            </div>
          </section>
        ))}
      </div>
    );
  const t = stats(get(key), { bend, density }),
    base = get(t.n + "000");
  const metrics = [
    ["Total cost", cash(t.cost), Coins],
    ["Max PPS", num(t.max), Zap],
    ["Average PPS", num(t.avg), Activity],
    ["Cost per avg PPS", t.avg ? cash(t.cost / t.avg) : "—", Calculator],
  ];
  return (
    <div className="builder">
      <div className="between builderHead">
        <button onClick={() => select("")}>
          <ChevronLeft /> All towers
        </button>
        <button onClick={() => pick(id(base))} disabled={key === id(base)}>
          <RotateCcw />
          Reset upgrades
        </button>
      </div>
      <div className="workbench">
        <section className="card showcase">
          <div className="scene">
            <div className="sun" />
            <div className="hills" />
            <Img n={t.n} />
          </div>
          <div className="between">
            <h1>{title(t.n)}</h1>
            <Path p={t.p} />
          </div>
          <div className="line">
            <Badge g={t.g} />
            {t.style} · {num(t.hit * 100)}% utilization
          </div>
          {t.income > 0 && (
            <p>
              {cash(t.income)} per round · {num(t.roi)} rounds to pay back
            </p>
          )}
        </section>
        <section className="card lanes">
          <div className="between">
            <h2>
              <Layers3 />
              Upgrades
            </h2>
            <span>Click an applied tier to undo it and higher tiers.</span>
          </div>
          {laneNames.map((label, i) => (
            <div key={label} className="lane">
              <strong>
                {label}
                <small>Tier {t.p[i]}</small>
              </strong>
              {[1, 2, 3, 4, 5].map((v) => {
                const slug = t.n + singlePath(i, v),
                  up = get(slug).u.at(-1),
                  active = +t.p[i] >= v,
                  next =
                    t.n +
                    t.p.slice(0, i) +
                    (active ? v - 1 : v) +
                    t.p.slice(i + 1),
                  locked = !get(next);
                return (
                  <button
                    key={slug}
                    className={active ? "applied" : ""}
                    disabled={locked}
                    aria-pressed={active}
                    title={
                      locked
                        ? "This crosspath is unavailable"
                        : active
                          ? "Remove " + upgradeName(up) + " and higher tiers"
                          : "Apply " + upgradeName(up) + " and prerequisites"
                    }
                    onClick={() => pick(next)}
                  >
                    <Img n={slug} />
                    <strong>{upgradeName(up)}</strong>
                    <span>{cash(data.costs[up])}</span>
                    {active ? <Check /> : locked ? <LockKeyhole /> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </section>
      </div>
      <div className="between statHead">
        <h2>
          <ChartColumn />
          Build stats
        </h2>
        <div className="line">
          <Select
            label="Track layout"
            options={layouts}
            value={bend}
            onChange={(v) => layout(+v)}
          />
          <Field label="Targets per shot" min={1} value={density} set={cap} />
        </div>
      </div>
      <div className="results">
        {metrics.map(([label, val, Icon]) => (
          <button key={label} className="card" onClick={() => explain(label)}>
            <span>
              <Icon />
              {label}
            </span>
            <b>{val}</b>
            <small>
              Show math <ChevronRight />
            </small>
          </button>
        ))}
      </div>
      {metric && (
        <Modal name={metric} close={() => explain("")}>
          <div className="identity">
            <Img n={t.n} />
            <strong>{title(t.n)}</strong>
            <Path p={t.p} />
          </div>
          <Breakdown {...{ t, base, metric, density, metrics }} />
        </Modal>
      )}
    </div>
  );
}
function Formula({ terms, result }) {
  return (
    <div className="formula">
      {terms.map(([op, v, l], i) => (
        <React.Fragment key={i}>
          {op && <b>{op}</b>}
          <div>
            <strong>{v}</strong>
            <small>{l}</small>
          </div>
        </React.Fragment>
      ))}
      <b>≈</b>
      <div className="answer">
        <strong>{result[0]}</strong>
        <small>{result[1]}</small>
      </div>
    </div>
  );
}
function Breakdown({ t, base, metric, density }) {
  const avg = metric === "Average PPS";
  const receipt = [
    [title(t.n) + " · Base", base.cost],
    ...t.u.map((u) => [upgradeName(u), data.costs[u]]),
  ];
  if (metric === "Total cost")
    return (
      <div className="receipt">
        {receipt.map(([name, price], i) => (
          <div className="between" key={name}>
            <span>{name}</span>
            <strong>
              {i ? "+ " : ""}
              {cash(price)}
            </strong>
          </div>
        ))}
        <div className="between">
          <b>Total · Medium</b>
          <b>{cash(t.cost)}</b>
        </div>
      </div>
    );
  if (!t.max)
    return (
      <p>
        This build has no modeled direct damage. Max and average PPS are zero,
        so cost per PPS is undefined. Income and support effects are separate.
      </p>
    );
  if (metric === "Cost per avg PPS")
    return (
      <>
        <Formula
          terms={[
            [null, cash(t.cost), "Total cost"],
            ["÷", num(t.avg), "Average PPS"],
          ]}
          result={[cash(t.cost / t.avg), "Per avg PPS"]}
        />
        <p>
          This is the upfront cost for one sustained pop per second. Lower is
          better.
        </p>
      </>
    );
  return (
    <>
      {avg && (
        <p>
          {t.u.includes("Seeking Shuriken")
            ? "Seeking Shuriken assumes all available hits connect."
            : t.style +
              " attacks use an estimated " +
              num(t.hit * 100) +
              "% of available hits on this layout."}{" "}
          Each shot can use up to {num(density)} targets.
        </p>
      )}
      {t.attacks.map((a, i) => {
        const unit =
          t.n === "NinjaMonkey" && i === 0
            ? "Shurikens"
            : t.n === "NinjaMonkey" && i === 1 && t.u.includes("Caltrops")
              ? "Caltrops"
              : "Shots";
        return (
          <section className="attack" key={i}>
            <h3>{unit === "Shots" ? "Attack " + (i + 1) : unit}</h3>
            <Formula
              terms={[
                [null, 60, "Frames / sec"],
                ["÷", num(a.interval), "Frames / volley"],
                ["×", num(a.count), unit + " / volley"],
              ]}
              result={[num(a.shots), unit + " / sec"]}
            />
            <Formula
              terms={[
                [null, num(a.shots), unit + " / sec"],
                [
                  "×",
                  avg ? num(a.used) : num(a.capacity),
                  avg ? "Usable pierce" : "Pierce",
                ],
                ["×", num(a.power), "Damage / hit"],
                ...(avg ? [["×", num(t.hit * 100) + "%", "Utilization"]] : []),
              ]}
              result={[num(avg ? a.average : a.peak), "PPS"]}
            />
            {avg && a.used < a.capacity && (
              <p>
                {num(a.capacity)} pierce is capped at {num(a.used)} available
                targets.
              </p>
            )}
          </section>
        );
      })}
      <div className="equation">
        {t.attacks.length > 1 &&
          t.attacks.map((a) => num(avg ? a.average : a.peak)).join(" + ") +
            " ≈ "}
        {num(avg ? t.avg : t.max)} PPS
      </div>
      <p>
        Pierce is the number of bloons a shot can hit before disappearing.
        Totals use unrounded values.
      </p>
    </>
  );
}

function App() {
  const [page, go] = useState(
      Math.max(0, pages.indexOf(decodeURI(location.hash.slice(1)))),
    ),
    [selected, choose] = useState("NinjaMonkey402"),
    [modal, show] = useState(""),
    [pins, pin] = useState(start),
    [opts, set] = useState({
      bend: 1,
      density: 20,
      bonus: 0,
      target: "All bloons",
      drums: false,
      radar: false,
    });
  React.useEffect(() => {
    const key = (e) => {
        if (e.key === "Escape") show("");
      },
      hash = () =>
        go(Math.max(0, pages.indexOf(decodeURI(location.hash.slice(1)))));
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", hash);
    };
  }, []);
  const toggle = (k) =>
    pin(
      pins.includes(k) ? pins.filter((x) => x !== k) : [...pins.slice(0, 4), k],
    );
  const open = (k) => {
    choose(k);
    show("detail");
  };
  return (
    <>
      <header>
        <div className="wrap nav">
          <a className="logo" href="#">
            <Img n="DartMonkey" />
            Pop<span>Index</span>
          </a>
          <nav>
            {[0, 4, 1, 2, 3].map((i) => {
              const p = pages[i];
              const Icon = icons[i];
              return (
                <a
                  key={p}
                  href={"#" + p}
                  className={page === i ? "current" : ""}
                >
                  <Icon />
                  {p}
                </a>
              );
            })}
          </nav>
          <button className="notes" onClick={() => show("notes")}>
            <Info />
            Data guide
          </button>
        </div>
      </header>
      <main className="wrap">
        {page === 4 ? (
          <Builder />
        ) : page === 1 ? (
          <Rounds />
        ) : page === 3 ? (
          <Combos />
        ) : (
          <Explorer
            key={page}
            {...{ opts, set, selected, choose, open, pins, toggle }}
            rank={page === 2}
          />
        )}
        <footer className="between">
          <span>PopIndex · BTD6 analytics · Medium prices</span>
          <button onClick={() => show("notes")}>
            Data sources & methodology <Info size={15} />
          </button>
        </footer>
      </main>
      {modal === "detail" && (
        <Detail
          t={stats(get(selected), opts)}
          {...{ choose, pins, toggle }}
          close={() => show("")}
        />
      )}
      {modal === "notes" && (
        <Modal name="Data guide" close={() => show("")}>
          <Notes />
        </Modal>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
