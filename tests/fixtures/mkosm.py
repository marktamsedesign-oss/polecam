#!/usr/bin/env python3
"""(beta 7.24, houses and reference) A made-up OpenStreetMap extract, as Geofabrik's "free" shapefiles are laid out, for the road pack maker's test
(tests/houses-reference.test.cjs runs tools/osm-pack/make_road_packs.py on it). Every name and place is made up (around Davao, "Demo Region").

    python3 mkosm.py FOLDER

Writes into FOLDER: gis_osm_adminareas_a_free_1 (a region, a province, a city, two barangays), gis_osm_roads_free_1 (three roads, one a bridge),
gis_osm_pois_free_1 (a chapel) and gis_osm_buildings_a_free_1 (the houses: rectangles along the roads, one with a courtyard (a hole, left out), one
drawn the other way round, one with its many corners simplified, one far out of the region). Only the Python standard library is used."""
import os, struct, sys


def write_layer(folder, base, kind, fields, recs):
    """A shapefile layer (kind: 1 point, 3 line, 5 polygon): recs = [(parts, {field: text})], parts a list of point lists [(x, y), ...]."""
    shp, shx = [], []
    xs = [x for parts, _ in recs for r in parts for x, y in r] or [0]; ys = [y for parts, _ in recs for r in parts for x, y in r] or [0]
    box = (min(xs), min(ys), max(xs), max(ys))
    off = 50  # (in 16-bit words: after the 100-byte header)
    for n, (parts, _) in enumerate(recs, 1):
        pts = [p for r in parts for p in r]
        if kind == 1:
            c = struct.pack('<i2d', 1, *pts[0])
        else:
            bx = (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))
            idx, k = [], 0
            for r in parts: idx.append(k); k += len(r)
            c = struct.pack('<i4d2i', kind, *bx, len(parts), len(pts)) + struct.pack('<%di' % len(idx), *idx) + b''.join(struct.pack('<2d', *p) for p in pts)
        shp.append(struct.pack('>2i', n, len(c) // 2) + c); shx.append(struct.pack('>2i', off, len(c) // 2)); off += 4 + len(c) // 2

    def head(words):
        return struct.pack('>7i', 9994, 0, 0, 0, 0, 0, words) + struct.pack('<2i', 1000, kind) + struct.pack('<8d', *box, 0, 0, 0, 0)
    body = b''.join(shp)
    with open(os.path.join(folder, base + '.shp'), 'wb') as f: f.write(head(50 + len(body) // 2) + body)
    with open(os.path.join(folder, base + '.shx'), 'wb') as f: f.write(head(50 + 4 * len(recs)) + b''.join(shx))
    rlen = 1 + sum(l for _, l in fields); hlen = 32 + 32 * len(fields) + 1
    dbf = struct.pack('<B3BIHH20x', 3, 126, 11, 30, len(recs), hlen, rlen)
    for name, l in fields: dbf += name.encode('ascii').ljust(11, b'\0') + b'C' + b'\0' * 4 + bytes([l, 0]) + b'\0' * 14
    dbf += b'\r'
    for _, at in recs:
        dbf += b' ' + b''.join(str(at.get(name, '')).encode('utf-8')[:l].ljust(l, b' ') for name, l in fields)
    with open(os.path.join(folder, base + '.dbf'), 'wb') as f: f.write(dbf + b'\x1a')
    with open(os.path.join(folder, base + '.cpg'), 'w') as f: f.write('UTF-8')


def rect(x0, y0, w, h):
    """a clockwise ring (a shapefile's outer ring), closed"""
    return [(x0, y0), (x0, y0 + h), (x0 + w, y0 + h), (x0 + w, y0), (x0, y0)]


def main(folder):
    os.makedirs(folder, exist_ok=True)
    adm = [rect(125.55, 7.05, 0.15, 0.10), rect(125.55, 7.05, 0.15, 0.10), rect(125.56, 7.06, 0.12, 0.08), rect(125.56, 7.06, 0.06, 0.08), rect(125.62, 7.06, 0.06, 0.08)]
    write_layer(folder, 'gis_osm_adminareas_a_free_1', 5, [('osm_id', 12), ('code', 4), ('fclass', 28), ('name', 100)], [
        ([adm[0]], {'osm_id': '1', 'fclass': 'admin_level3', 'name': 'Demo Region'}), ([adm[1]], {'osm_id': '2', 'fclass': 'admin_level4', 'name': 'Demo Province'}),
        ([adm[2]], {'osm_id': '3', 'fclass': 'admin_level6', 'name': 'Demo City'}), ([adm[3]], {'osm_id': '4', 'fclass': 'admin_level10', 'name': 'Barangay Uno'}),
        ([adm[4]], {'osm_id': '5', 'fclass': 'admin_level10', 'name': 'Barangay Dos'})])
    write_layer(folder, 'gis_osm_roads_free_1', 3, [('osm_id', 12), ('code', 4), ('fclass', 28), ('name', 100), ('ref', 20), ('oneway', 1), ('maxspeed', 3), ('layer', 4), ('bridge', 1), ('tunnel', 1)], [
        ([[(125.600, 7.1000), (125.6100, 7.1000)]], {'osm_id': '101', 'fclass': 'residential', 'name': 'Made-up Street', 'bridge': 'F', 'tunnel': 'F'}),
        ([[(125.610, 7.1000), (125.6100, 7.1100)]], {'osm_id': '102', 'fclass': 'tertiary', 'name': 'Sample Avenue', 'bridge': 'F', 'tunnel': 'F'}),
        ([[(125.605, 7.0990), (125.6050, 7.0970)]], {'osm_id': '103', 'fclass': 'residential', 'name': 'Demo Bridge Road', 'bridge': 'T', 'tunnel': 'F'})])
    write_layer(folder, 'gis_osm_pois_free_1', 1, [('osm_id', 12), ('code', 4), ('fclass', 28), ('name', 100)], [
        ([[(125.6030, 7.1003)]], {'osm_id': '201', 'fclass': 'place_of_worship', 'name': 'Made-up Chapel'})])
    H = []
    for i in range(8):  # houses along Made-up Street, both sides (about 11 m x 9 m, 13 m apart)
        H.append(([rect(125.6005 + i * 0.00012, 7.10008, 0.0001, 0.00008)], {'osm_id': str(300 + i), 'fclass': 'building', 'type': 'house'}))
        H.append(([rect(125.6005 + i * 0.00012, 7.09984, 0.0001, 0.00008)], {'osm_id': str(320 + i), 'fclass': 'building', 'type': 'house'}))
    H.append(([rect(125.6080, 7.1020, 0.0004, 0.0004), [(125.6081, 7.1021), (125.6083, 7.1021), (125.6083, 7.1023), (125.6081, 7.1023), (125.6081, 7.1021)]], {'osm_id': '340', 'fclass': 'building', 'name': 'Demo School', 'type': 'school'}))  # (a courtyard: its hole runs the other way round)
    H.append(([list(reversed(rect(125.6110, 7.1040, 0.0001, 0.0001)))], {'osm_id': '341', 'fclass': 'building', 'type': 'house'}))  # (drawn anticlockwise)
    import math
    H.append(([[(125.6120 + 0.00008 * math.cos(-k * math.pi / 20), 7.1060 + 0.00008 * math.sin(-k * math.pi / 20)) for k in range(41)]], {'osm_id': '342', 'fclass': 'building', 'name': 'Demo Water Tank', 'type': 'storage_tank'}))  # (a round one: 40 corners)
    H.append(([rect(126.9000, 8.5000, 0.0001, 0.0001)], {'osm_id': '343', 'fclass': 'building', 'type': 'house'}))  # (far out of the region: in no pack)
    write_layer(folder, 'gis_osm_buildings_a_free_1', 5, [('osm_id', 12), ('code', 4), ('fclass', 28), ('name', 100), ('type', 20)], H)


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
