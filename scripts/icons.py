import glob
import json
import pathlib
import sys

import UnityPy

p = pathlib.Path(sys.argv[1])
names = {}
for d in (p / "Towers").iterdir():
    if len(list(d.glob("*.json"))) >= 64:
        t = json.load(open(d / (d.name + ".json")))
        names[t["icon"]["guidRef"].split("[")[-1].rstrip("]").lower()] = d.name
for f in p.glob("Maps/*/*.json"):
    m = json.load(open(f))
    names[m["mapSprite"]["guidRef"].split("[")[-1].rstrip("]").lower()] = m["id"]
names["tackshootericon"] = "TackShooter"
print(names, flush=True)
e = UnityPy.load(glob.glob(sys.argv[2] + "/sprite*")[0])
for o in e.objects:
    if o.type.name == "Sprite" and o.peek_name().lower() in names:
        n = names.pop(o.peek_name().lower())
        im = o.read().image
        im.thumbnail((520, 320))
        im.save("public/img/" + n + ".webp", quality=90)
print(names)
