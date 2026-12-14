"""Resolve upgrade GUIDs via the local Addressables catalog and export icons."""

import json, sys, struct, pathlib
import UnityPy

p = pathlib.Path(sys.argv[1])
full = pathlib.Path(sys.argv[2]).resolve()
catalog = (full.parent.parent / "catalog.bin").read_bytes()


def ref(i):
    return struct.unpack_from("<I", catalog, i)[0] & 0x3FFFFFFF


models = {}
for f in p.glob("Upgrades/*.json"):
    m = json.loads(f.read_text())
    models[m["name"]] = m
env = UnityPy.load(str(next(full.glob("asset_library*"))))
assets = {
    k.split("/UpgradeIcons/")[1].replace("/", "_"): v
    for k, v in env.container.items()
    if "/UpgradeIcons/" in k and v.type.name == "Sprite"
}
for t in json.load(open("public/data.json"))["rows"]:
    if len(t["p"].replace("0", "")) != 1:
        continue
    name = t["u"][-1]
    guid = models[name]["icon"]["guidRef"]
    # Each sprite GUID follows a pair of references for texture and sprite.
    i = catalog.index(guid.encode())
    start = ref(ref(ref(i - 12)))
    file = (
        "PouākaiUpgradeIcon.png"
        if name == "Pouakai"
        else catalog[start : start + ref(start - 4)].decode()
    )
    candidates = [f for f in assets if f.endswith("_" + file)]
    key = candidates[0] if len(candidates) == 1 else t["n"] + "_" + file
    if key not in assets:
        raise KeyError((name, key, candidates))
    dest = pathlib.Path("public/img") / (t["n"] + t["p"] + ".webp")
    im = assets[key].read().image
    im.thumbnail((100, 100))
    im.save(dest, quality=86)
