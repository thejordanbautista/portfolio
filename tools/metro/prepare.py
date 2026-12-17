"""Build the offline map from a Metro rail GTFS zip and coplanla places.geojson.

Run from the repo root with Python 3.11+ and Shapely 2 installed.
"""
import csv
from collections import defaultdict
import io
import json
import math
from pathlib import Path
import sys
import zipfile

import shapely as geo

archive = zipfile.ZipFile(sys.argv[1])


def table(name):
    with archive.open(name + ".txt") as stream:
        yield from csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))


def points(line):
    return [[round(y, 5), round(x, 5)] for x, y in line.coords]


routes = {r["route_id"]: r["route_long_name"].split()[1] for r in table("routes")}
trips, shapes = {}, {}
for trip in table("trips"):
    letter = routes[trip["route_id"]]
    trips[trip["trip_id"]] = letter
    if trip["direction_id"] == "0":
        shapes[trip["shape_id"]] = letter

tracks = defaultdict(list)
for row in table("shapes"):
    if row["shape_id"] in shapes:
        tracks[row["shape_id"]].append((int(row["shape_pt_sequence"]), float(row["shape_pt_lon"]), float(row["shape_pt_lat"])))
lines = {}
for key, track in tracks.items():
    geometry = geo.LineString([(x, y) for _, x, y in sorted(track)])
    lines[shapes[key]] = points(geometry.simplify(.00012))

stops = {s["stop_id"]: s for s in table("stops")}
serves = defaultdict(set)
for stop in table("stop_times"):
    station = stops[stop["stop_id"]]["parent_station"]
    # Metro publishes two platform groups for this interchange.
    serves["80128S" if station == "80709S" else station].add(trips[stop["trip_id"]])

stations = []
for code, letters in sorted(serves.items()):
    stop = stops[code]
    name = stop["stop_name"]
    if name != "Union Station":
        name = name.removesuffix(" Station").removesuffix(" E-Line")
    stations.append(dict(id=code, name=name, lines="".join(sorted(letters)),
                         point=[round(float(stop[k]), 5) for k in ("stop_lat", "stop_lon")]))
assert set(lines) == set(routes.values()) and len(stations) > 100
Path("src/metro/rail.json").write_text(json.dumps(dict(lines=lines, stations=stations), separators=(",", ":")) + "\n")

# Pre-project county polygons into a single lightweight Web Mercator overlay.
features = json.loads(Path(sys.argv[2]).read_text())["features"]
polys = [geo.make_valid(geo.geometry.shape(f["geometry"])) for f in features if f["properties"]["kind"] != "neighborhood"]
region = geo.union_all(polys).buffer(.001).buffer(-.001)
land = max(region.geoms, key=lambda g: g.area)
coast = list(land.simplify(.00065).exterior.coords)
start = min(range(len(coast)), key=lambda i: coast[i][0])
coast = coast[start:] + coast[:start]
if coast[1][1] > coast[-1][1]:
    coast = coast[:1] + coast[:0:-1]
end = min(range(len(coast)), key=lambda i: math.dist(coast[i], (-118.12, 33.736)))
shore = coast[:end+1]
assert min(y for x, y in shore) < 33.72 and max(y for x, y in shore) < 34.1


def merc(lat):
    return math.asinh(math.tan(math.radians(lat)))


def path(coords):
    return "M" + " ".join(f"{round((x+120)*4000)},{round((merc(36)-merc(y))*240000)}" for x, y in coords)


height = round((merc(36)-merc(32))*240000)
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16000 {height}" preserveAspectRatio="none">',
       '<rect width="100%" height="100%" fill="#efede3"/>']
for poly in polys:
    for g in geo.get_parts(poly.simplify(.0008)):
        if g.geom_type != "Polygon" or g.area < .00002:
            continue
        color = "#e1e6d2" if g.area > .09 else "#ece9dd"
        svg.append(f'<path d="{path(g.exterior.coords)}Z" fill="{color}" stroke="#fffdf6" stroke-width="4"/>')
water = [(-120, 34.05)] + shore + [(-117.93, 33.59), (-117.7, 33.44), (-117.35, 33.11), (-117, 32), (-120, 32)]
svg.append(f'<path d="{path(water)}Z" fill="#b9dbe0" stroke="#fdfbf1" stroke-width="7"/>')
svg.append('</svg>')
Path("public/drop-the-map/basin.svg").write_text("\n".join(svg) + "\n")
