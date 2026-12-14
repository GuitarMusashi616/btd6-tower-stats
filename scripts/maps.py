import glob
import json
import math
import pathlib
import sys

import UnityPy

maps = {}


def points(t, offset=(0, 0, 0)):
    for child in t.m_Children:
        c = child.read()
        v = c.m_LocalPosition
        pos = tuple(a + b for a, b in zip(offset, (v.x, v.y, v.z)))
        if c.m_Children:
            yield from points(c, pos)
        else:
            yield pos


for f in pathlib.Path(sys.argv[1]).glob("Maps/*/*.json"):
    m = json.load(open(f))
    n = m["id"]
    files = glob.glob(sys.argv[2] + "/map_" + n.lower().replace("#", "-") + "_scenes*")
    if not files:
        continue
    e = UnityPy.load(files[0])
    lengths = []
    segments = {}
    for o in e.objects:
        if (
            o.type.name == "MonoBehaviour"
            and o.read_typetree().get("m_Script", {}).get("m_PathID")
            == 8016395993971341070
        ):
            g = o.read().m_GameObject.read()
            t = g.m_Component[0].component.read()
            if "boss" in g.m_Name.lower():
                continue
            pts = list(points(t))
            length = round(sum(math.dist(a, b) for a, b in zip(pts, pts[1:])))
            if length > 50:
                lengths.append(length)
                segments[g.m_Name] = length
    if n == "DarkCastle":
        # Four entries join the final straight. The two inner lanes merge first.
        lengths = [
            segments["Path" + str(i)]
            + segments["PathMerge2"]
            + (segments["PathMerge1"] if i in (2, 3) else 0)
            for i in range(1, 5)
        ]
    maps[n] = lengths
    print(n, lengths, flush=True)
json.dump(maps, open("public/maps.json", "w"))
