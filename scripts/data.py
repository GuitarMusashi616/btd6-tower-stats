import glob
import json
import pathlib
import re
import struct
import sys

p = pathlib.Path(sys.argv[1])


def read(f):
    return json.loads(f.read_text())


if len(sys.argv) > 2:
    import UnityPy

    e = UnityPy.load(glob.glob(sys.argv[2] + "/game_model*")[0])
    b = next(
        o.read().m_Script.encode("utf8", "surrogateescape")
        for o in e.objects
        if o.type.name == "TextAsset" and o.peek_name() == "sim_model"
    )
else:
    b = open("/tmp/sim_model", "rb").read()


def walk(a):
    if isinstance(a, list):
        for x in a:
            yield from walk(x)
    if isinstance(a, dict):
        yield a
        for x in a.values():
            yield from walk(x)


def typ(a):
    return a.get("$type", "").split(",")[0].split(".")[-1]


def models(a, t):
    return [x for x in walk(a) if typ(x) == t]


upgradesByName = [read(f) for f in (p / "Upgrades").glob("*.json")]


def price(name):
    u = next(v for v in upgradesByName if v["name"] == name)
    guid = u["icon"]["guidRef"].encode()
    pos = b.rfind(guid)
    while pos >= 9:
        c, xp = struct.unpack_from("ii", b, pos - 9)
        if xp == u["xpCost"] and 0 <= c < 2000000:
            return c
        pos = b.rfind(guid, 0, pos)
    print("export cost", name)
    return u["cost"]


rows = []
costs = {}
bases = {}
for d in sorted((p / "Towers").iterdir()):
    n = d.name
    if len(list(d.glob("*.json"))) < 64:
        continue
    base = read(d / (n + ".json"))
    mark = base["icon"]["guidRef"].encode()
    pos = b.find(mark)
    while pos > 25:
        c, r = struct.unpack_from("ff", b, pos - 25)
        if 0 < c < 100000 and c == int(c) and abs(r - base["range"]) < 0.1:
            break
        pos = b.find(mark, pos + 1)
    else:
        print("export base", n)
        c = base["cost"]
    bases[n] = int(c)
    for f in sorted(d.glob("*.json")):
        if not re.fullmatch(n + "(-[0-5]{3})?", f.stem):
            continue
        t = read(f)
        path = "".join(map(str, t["tiers"]))
        if not re.fullmatch("[0-5]{3}", path):
            continue
        assert f.stem.encode() in b, f
        upgrades = t["appliedUpgrades"] or []
        for u in upgrades:
            if u not in costs:
                costs[u] = price(u)
        attacks = []
        income = 0
        for a in t["behaviors"] + (
            [
                z
                for z in walk(t["behaviors"])
                if z.get("weapons") and z not in t["behaviors"]
            ]
            if n == "BeastHandler"
            else []
        ):
            income += a.get("cashPerRound", 0)
            for w in a.get("weapons") or []:
                proj = w.get("projectile")
                if not proj:
                    continue
                for cash in models(proj, "CashModel"):
                    for fil in models(w, "EmissionsPerRoundFilterModel"):
                        income += (
                            cash["minimum"]
                            * (1 + cash["bonusMultiplier"])
                            * fil["count"]
                        )
                rate = w.get("rateFrames") or (1 if w.get("rate", 0) > 0 else 0)
                if rate <= 0:
                    continue
                if models(w, "FireWhenAlternateWeaponIsReadyModel"):
                    primary = next(
                        (
                            z
                            for z in a["weapons"]
                            if z["name"].replace(" Primary", "")
                            == w["name"].replace(" Secondary", "")
                        ),
                        None,
                    )
                    if not primary:
                        continue
                    rate = primary["rateFrames"]
                em = w.get("emission") or {}
                count = (
                    em.get("count") or em.get("projectileCount") or em.get("Count") or 1
                )
                if n == "GlueGunner":
                    for dot in models(proj, "DamageOverTimeModel")[:1]:
                        attacks.append(
                            [dot["interval"] * 60, 1, proj["pierce"], dot["damage"], 0]
                        )
                if n == "BeastHandler":
                    for z in models(proj, "ProjectileModel"):
                        hits = [
                            m
                            for m in z.get("behaviors") or []
                            if typ(m) == "DamageModel"
                        ]
                        if hits:
                            attacks.append(
                                [
                                    rate,
                                    count,
                                    z["pierce"],
                                    hits[0]["damage"],
                                    hits[0]["immuneBloonProperties"],
                                ]
                            )
                            break
                    continue
                for q in [proj] + [
                    z.get("projectile")
                    for z in proj.get("behaviors") or []
                    if typ(z).startswith(
                        ("CreateProjectileOn", "CreateDistanceProjectileOn")
                    )
                    and not (
                        typ(z) == "CreateProjectileOnExpireModel"
                        and models(proj, "CreateProjectileOnExhaustFractionModel")
                    )
                ]:
                    if not q:
                        continue
                    for dm in q.get("behaviors") or []:
                        if typ(dm) != "DamageModel" or dm["damage"] <= 0:
                            continue
                        attacks.append(
                            [
                                rate,
                                count,
                                max(1, q["pierce"]),
                                dm["damage"],
                                dm["immuneBloonProperties"],
                            ]
                        )
        if n == "BeastHandler" and not attacks:
            bird = next(
                (z for z in walk(t["behaviors"]) if z.get("grabProjectileModel")), None
            )
            if bird:
                dm = bird["initialDamageModel"]
                attacks.append(
                    [
                        bird["cooldownFrames"],
                        1,
                        bird["grabProjectileModel"]["pierce"],
                        dm["damage"],
                        dm["immuneBloonProperties"],
                    ]
                )
        if n == "Bloonscrapper":
            scrap = models(t, "BloonscrapperModel")[0]
            suction = next(
                (
                    w
                    for a in t["behaviors"]
                    for w in a.get("weapons") or []
                    if models(w, "AddToScrapperModel")
                ),
                None,
            )
            if suction:
                dm = models(scrap, "DamageModel")[0]
                attacks.append(
                    [
                        suction["rateFrames"],
                        1,
                        min(suction["projectile"]["pierce"], scrap["maxCapacity"]),
                        dm["damage"] * scrap["shredBloonHits"],
                        dm["immuneBloonProperties"],
                    ]
                )
        camo = n == "SpikeFactory" or not any(
            x["isActive"] for x in models(t["behaviors"], "FilterInvisibleModel")
        )
        rows.append(
            dict(
                n=n,
                p=path,
                g=t["towerSet"],
                cost=bases[n] + sum(costs[u] for u in upgrades),
                r=t["range"],
                a=attacks,
                camo=camo,
                income=round(income, 2),
                u=upgrades,
            )
        )
print(bases, len(rows), len(costs))
rounds = []
bloons = {}


def bloon(n):
    if n in bloons:
        return
    f = next((p / "Bloons").glob("*/" + n + ".json"))
    v = read(f)
    kids = [k for z in models(v, "SpawnChildrenModel") for k in z["children"]]
    bloons[n] = [v["maxHealth"], v["speed"], kids]
    for k in kids:
        bloon(k)


for i in range(1, 141):
    groups = []
    for g in read(p / "Rounds/DefaultRoundSet" / f"{i}.json")["groups"]:
        n = g["bloon"]
        bloon(n)
        groups.append([n, g["count"], g["start"], g["end"]])
    rounds.append(groups)
json.dump(
    dict(rows=rows, rounds=rounds, bloons=bloons, costs=costs),
    open("public/data.json", "w"),
    separators=(",", ":"),
)
