"""Bake the CC0 MakeHuman residents into the game's compact, static asset pack."""

import argparse
from dataclasses import dataclass
from io import BytesIO
import json
from pathlib import Path
import struct
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageOps


TILE = 512
VERTEX = struct.Struct("<3h3b2Bx2H4B4B")
OUTFITS = {
    "casual": ("asian-male-young", "male_casualsuit06", "shoes05", "short04"),
    "sleeved": ("asian-male-young", "male_casualsuit05", "shoes01", "short01"),
    "woman": ("asian-female-young", "female_casualsuit01", "shoes05", "ponytail01"),
    "skirt": ("asian-female-young", "female_casualsuit02", "shoes05", "ponytail01"),
    "apron": ("asian-male-young", "male_casualsuit06", "shoes01", "short03"),
    "elder": ("asian-male-old", "male_casualsuit01", "shoes01", "short03"),
    "child": ("asian-male-child", "male_casualsuit06", "shoes05", "short04"),
}


@dataclass
class Mesh:
    xyz: np.ndarray
    uv: np.ndarray
    faces: list


def read_obj(source, group=None):
    xyz, uv, faces = [], [], []
    active = None
    for line in source.splitlines():
        words = line.split()
        if not words:
            continue
        token, *values = words
        if token == "v":
            xyz.append(tuple(map(float, values[:3])))
        elif token == "vt":
            uv.append(tuple(map(float, values[:2])))
        elif token == "g":
            active = values[0]
        elif token == "f" and (group is None or group == active):
            corners = []
            for value in values:
                position, texcoord, *_ = value.split("/")
                corners.append((int(position) - 1, int(texcoord) - 1))
            faces.append(corners)
    return Mesh(np.array(xyz), np.array(uv), faces)


def apply_morph(base, source):
    result = base.copy()
    for line in source.splitlines():
        if line and line[0].isdigit():
            index, x, y, z = line.split()
            result[int(index)] += [float(x), float(y), float(z)]
    return result


def bind_pose(rig, body):
    joints = {name: body[vertices].mean(axis=0) for name, vertices in rig["joints"].items()}

    def end(name, which="head"):
        return joints[rig["bones"][name][which]]

    hips = (end("upperleg01.R") + end("upperleg01.L")) * 0.5
    rest = [hips, end("spine04", "tail"), end("neck01"), end("neck03"), end("head", "tail")]
    for side in (".R", ".L"):
        rest += [end(joint + side) for joint in ("upperarm01", "lowerarm01", "wrist")]
        rest.append(end("finger3-3" + side, "tail"))
    for side in (".R", ".L"):
        rest += [end(joint + side) for joint in ("upperleg01", "lowerleg01", "foot")]
        rest.append(end("toe1-2" + side, "tail"))
    return np.array(rest)


def compact_bone(name):
    bone = name.split(".")[0]
    right = name.endswith(".R")
    if bone.startswith(("upperarm", "lowerarm", "wrist", "metacarpal", "finger")):
        return (4 if right else 7) + (0 if bone.startswith("upperarm") else 1 if bone.startswith("lowerarm") else 2)
    if bone.startswith(("upperleg", "lowerleg", "foot", "toe")):
        return (10 if right else 13) + (0 if bone.startswith("upperleg") else 1 if bone.startswith("lowerleg") else 2)
    if bone in {"root", "pelvis", "spine04", "spine05"}:
        return 0
    if bone in {"spine01", "spine02", "spine03", "clavicle", "shoulder01", "breast"}:
        return 1
    if bone.startswith("neck"):
        return 2
    return 3


def skin_weights(source, count):
    weights = np.zeros((count, 16), dtype=np.float64)
    for bone, data in source["weights"].items():
        column = compact_bone(bone)
        for index, weight in data:
            weights[index, column] += weight
    return weights


def fit_proxy(mesh, proxy, base, weights):
    mapping, mixes, offset, hidden, scales = [], [], [], [], np.ones(3)
    state = "header"
    for line in proxy.splitlines():
        words = line.split("#", 1)[0].split()
        if not words:
            continue
        key = words[0]
        if key.endswith("_scale"):
            a, b, standard = words[1:]
            axis = "xyz".index(key[0])
            scales[axis] = abs(base[int(a), axis] - base[int(b), axis]) / float(standard)
        elif key == "verts":
            state = "map"
        elif key == "delete_verts":
            state = "hide"
        elif key.isdigit() and state == "map":
            if len(words) == 1:
                mapping.append([int(key)] * 3)
                mixes.append([1.0, 0.0, 0.0])
                offset.append([0.0, 0.0, 0.0])
            else:
                mapping.append(list(map(int, words[:3])))
                mixes.append(list(map(float, words[3:6])))
                offset.append(list(map(float, words[6:9])))
        elif key.isdigit() and state == "hide":
            i = 0
            while i < len(words):
                if i + 2 < len(words) and words[i + 1] == "-":
                    hidden.extend(range(int(words[i]), int(words[i + 2]) + 1))
                    i += 3
                else:
                    hidden.append(int(words[i]))
                    i += 1
    if len(mapping) != len(mesh.xyz):
        raise ValueError("Proxy mapping and mesh have different vertex counts")
    mix = np.array(mixes)[:, :, None]
    points = (base[mapping] * mix).sum(axis=1) + np.array(offset) * scales
    skin = (weights[mapping] * mix).sum(axis=1).clip(0)
    return Mesh(points, mesh.uv, mesh.faces), skin, set(hidden)


def clothing_slots(mesh, waist):
    parents = list(range(len(mesh.xyz)))

    def root(i):
        while parents[i] != i:
            parents[i] = parents[parents[i]]
            i = parents[i]
        return i

    for face in mesh.faces:
        for index, _ in face[1:]:
            parents[root(index)] = root(face[0][0])
    components = np.array([root(i) for i in range(len(parents))])
    centres = np.bincount(components, weights=mesh.xyz[:, 1]) / np.maximum(1, np.bincount(components))
    return [1 if centres[components[face[0][0]]] >= waist else 2 for face in mesh.faces]


def shoe_weights(shoes, weights, rest):
    # The sole and shoe stay rigid below the ankle. Blend the top of the sock
    # back into the shin so the shaft can follow a bent knee.
    for side, ankle, foot in ((-1, 15, 12), (1, 19, 15)):
        mask = shoes.xyz[:, 0] * side > 0
        flex = np.clip((shoes.xyz[mask, 1] - rest[ankle, 1] - .018) / .098, 0, 1)
        flex = flex * flex * (3 - 2 * flex)
        weights[mask] *= flex[:, None]
        weights[mask, foot] += 1 - flex
    return weights


def skirt(rest):
    # Narrow waistband and pleated, lightly flared hem. Thigh weights spread
    # the lower pleats across a step while leaving the waistband attached.
    xyz, uv, faces, skin = [], [], [], []
    rings = [(1, 0.179, 0.111), (0.91, 0.194, 0.119), (0.57, 0.222, 0.136), (0, 0.249, 0.159)]
    knee, hip = rest[14, 1], rest[0, 1]
    sides = 32
    for height, width, depth in rings:
        for i in range(sides):
            angle = 2 * np.pi * i / sides
            pleat = 1.0 + 0.023 * (1 - height) * np.cos(8 * angle)
            x, z = np.sin(angle) * width * pleat, np.cos(angle) * depth * pleat
            xyz.append([x, knee + .07 + height * (hip - knee + .06), z + rest[0, 2]])
            uv.append([i / sides, height])
            weights = np.zeros(16)
            leg = (1 - height) * .62
            weights[0] = 1 - leg
            weights[10] = leg * (.5 - .5 * np.sin(angle))
            weights[13] = leg - weights[10]
            skin.append(weights)
    for row in range(len(rings) - 1):
        for i in range(sides):
            a, b = row * sides + i, row * sides + (i + 1) % sides
            faces.append([(j, j) for j in (a, a + sides, b + sides, b)])
    return Mesh(np.array(xyz), np.array(uv), faces), np.array(skin)


def apron(rest, suit):
    # A fitted bib above the waist and a broader front flap below it.
    xyz, uv, faces, skin = [], [], [], []
    for row, (y, width) in enumerate([(rest[0, 1] - .23, .173), (rest[0, 1], .181),
                                      (rest[1, 1], .149), (rest[2, 1] - .19, .111),
                                      (rest[2, 1] - .095, .092)]):
        for column in range(9):
            x = (column / 4 - 1) * width
            area = suit.xyz[(abs(suit.xyz[:, 0] - x) < .052) & (abs(suit.xyz[:, 1] - y) < .105), 2]
            z = max(.085, float(np.quantile(area, .92))) if len(area) else .125
            xyz.append([x, y, z + .026])
            uv.append([column / 8, row / 4])
            weights = np.zeros(16)
            weights[1] = np.clip((y - rest[0, 1]) / (rest[1, 1] - rest[0, 1]), 0, 1)
            weights[0] = 1 - weights[1]
            skin.append(weights)
    for row in range(4):
        for column in range(8):
            a = row * 9 + column
            faces.append([(j, j) for j in (a, a + 1, a + 10, a + 9)])
    return Mesh(np.array(xyz), np.array(uv), faces), np.array(skin)


class Tiles:
    def __init__(self):
        self.images = {}

    def add(self, name, source, cloth=False):
        if name not in self.images:
            image = Image.open(BytesIO(source)).convert("RGBA").resize((TILE, TILE), Image.Resampling.LANCZOS)
            if cloth:
                grayscale = ImageOps.grayscale(image).point(lambda p: min(255, round(106 + p * .73)))
                image = Image.merge("RGBA", (grayscale, grayscale, grayscale, image.getchannel("A")))
            self.images[name] = (len(self.images), image)
        return self.images[name][0]

    def cotton(self):
        name = "cotton"
        if name not in self.images:
            y, x = np.mgrid[:TILE, :TILE]
            thread = (215 + 9 * np.cos(x * np.pi / 2) + 8 * np.sin(y * np.pi / 3) + 5 * np.cos(y * .059)).astype(np.uint8)
            self.images[name] = (len(self.images), Image.fromarray(thread).convert("RGBA"))
        return self.images[name][0]

    def save(self, path):
        atlas = Image.new("RGBA", (TILE, TILE * len(self.images)))
        for index, image in self.images.values():
            atlas.paste(image, (0, index * TILE))
        atlas.save(path, "WEBP", quality=84, method=6, exact=True)


class PackMesh:
    def __init__(self):
        self.vertices, self.indices = bytearray(), []

    def add(self, mesh, skin, layer, slots, hidden=None):
        triangles = []
        for face, slot in zip(mesh.faces, slots, strict=True):
            if hidden and all(i in hidden for i, _ in face):
                continue
            triangles.extend(((face[0], face[i], face[i + 1]), slot) for i in range(1, len(face) - 1))
        if not triangles:
            return
        xyz = mesh.xyz
        indices = np.array([[i for i, _ in corners] for corners, _ in triangles])
        a, b, c = xyz[indices].transpose(1, 0, 2)
        normals = np.cross(b - a, c - a)
        smooth = np.zeros_like(xyz)
        for i in range(3):
            np.add.at(smooth, indices[:, i], normals)
        smooth /= np.maximum(1e-8, np.linalg.norm(smooth, axis=1)[:, None])
        normals8 = np.round(smooth * 127).astype(np.int8)
        uv = np.clip(mesh.uv * [1, -1] + [0, 1], 0, 1)
        uv16 = np.round(uv * 65535).astype(np.uint16)
        weights = np.argsort(-skin, axis=1, kind="stable")[:, :4]
        values = np.take_along_axis(skin, weights, axis=1)
        values = np.rint(values * 255 / np.maximum(.00001, values.sum(axis=1)[:, None])).astype(np.int16)
        values[:, 0] += 255 - values.sum(axis=1)
        if np.any(abs(xyz[indices]) > 2.0):
            raise ValueError("Mesh extends beyond the two-metre quantization range")
        position16 = np.round(xyz * (32767 / 2)).astype(np.int16)
        cache = {}
        for corners, slot in triangles:
            for index, texcoord in corners:
                key = (index, texcoord, slot)
                packed = cache.get(key)
                if packed is None:
                    packed = len(self.vertices) // VERTEX.size
                    cache[key] = packed
                    self.vertices.extend(VERTEX.pack(*position16[index], *normals8[index], layer, slot,
                                                     *uv16[texcoord], *weights[index], *values[index]))
                self.indices.append(packed)

    def write(self, file, rest):
        vertices = len(self.vertices) // VERTEX.size
        if not 0 < vertices <= 65535:
            raise ValueError(f"Expected 1–65535 vertices, got {vertices}")
        file.write(struct.pack("<II", vertices, len(self.indices)))
        file.write(rest.astype("<f4").tobytes())
        file.write(self.vertices)
        file.write(np.asarray(self.indices, dtype="<u2").tobytes())
        if len(self.indices) % 2:
            file.write(b"\x00\x00")
        return vertices, len(self.indices) // 3


def material_image(directory, name):
    for line in (directory / f"{name}.mhmat").read_text(encoding="utf-8").splitlines():
        if line.startswith("diffuseTexture "):
            return (directory / line.split(maxsplit=1)[1]).read_bytes()
    raise ValueError(f"No diffuse map for {name}")


def bake(upstream, system, output):
    tiles = Tiles()
    with ZipFile(upstream) as archive:
        data = next(n.removesuffix("3dobjs/base.obj") for n in archive.namelist() if n.endswith("/3dobjs/base.obj"))

        def read(name):
            return archive.read(data + name).decode("utf-8")

        body_mesh = read_obj(read("3dobjs/base.obj"), group="body")
        body_vertices = sorted({index for face in body_mesh.faces for index, _ in face})
        rig = json.loads(read("rigs/default.mhskel"))
        skin = skin_weights(json.loads(read("rigs/default_weights.mhw")), len(body_mesh.xyz))
        eye_mesh = read_obj(read("eyes/low-poly/low-poly.obj"))
        eye_proxy = read("eyes/low-poly/low-poly.mhclo")
        eye_layer = tiles.add("eyes", archive.read(data + "eyes/materials/brown_eye.png"))
        result = BytesIO()
        for outfit, (morph, suit, shoe, hair) in OUTFITS.items():
            body = apply_morph(body_mesh.xyz, read(f"targets/macrodetails/{morph}.target"))
            rest = bind_pose(rig, body)
            morph_skin = "old_asian_male" if outfit == "elder" else "young_asian_female" if "female" in morph else "young_asian_male"
            diffuse = tiles.add(morph_skin, material_image(system / "skins" / morph_skin, morph_skin))

            def proxy(kind, name, cloth=False):
                directory = system / kind / name
                mesh = read_obj((directory / f"{name}.obj").read_text(encoding="utf-8"))
                mesh, weights, hidden = fit_proxy(mesh, (directory / f"{name}.mhclo").read_text(encoding="utf-8"), body, skin)
                return mesh, weights, hidden, tiles.add(name, material_image(directory, name), cloth)

            clothes, clothes_skin, covered, clothes_layer = proxy("clothes", suit, True)
            shoes, shoe_skin, covered_feet, shoe_layer = proxy("clothes", shoe)
            haircut, hair_skin, covered_hair, hair_layer = proxy("hair", hair)
            eyes, eye_skin, _ = fit_proxy(eye_mesh, eye_proxy, body, skin)
            ground = shoes.xyz[:, 1].min()
            head_top = body[body_vertices, 1].max()
            scale = 1.77 / (head_top - ground)
            origin = np.array([0, ground, 0])
            rest = (rest - origin) * scale

            def normalized(mesh):
                return Mesh((mesh.xyz - origin) * scale, mesh.uv, mesh.faces)

            pack = PackMesh()
            body = Mesh(body, body_mesh.uv, body_mesh.faces)
            pack.add(normalized(body), skin, diffuse, [0] * len(body.faces), covered | covered_feet | covered_hair)
            clothes = normalized(clothes)
            slots = clothing_slots(clothes, rest[0, 1] + .015)
            pack.add(clothes, clothes_skin, clothes_layer, slots)
            shoes = normalized(shoes)
            pack.add(shoes, shoe_weights(shoes, shoe_skin, rest), shoe_layer, [4] * len(shoes.faces))
            pack.add(normalized(haircut), hair_skin, hair_layer, [3] * len(haircut.faces))
            pack.add(normalized(eyes), eye_skin, eye_layer, [4] * len(eyes.faces))
            if outfit == "skirt":
                garment, garment_skin = skirt(rest)
                pack.add(garment, garment_skin, tiles.cotton(), [2] * len(garment.faces))
            if outfit == "apron":
                garment, garment_skin = apron(rest, clothes)
                pack.add(garment, garment_skin, tiles.cotton(), [5] * len(garment.faces))
            print(outfit, *pack.write(result, rest), flush=True)
    output.mkdir(parents=True, exist_ok=True)
    (output / "people.data").write_bytes(struct.pack("<4sHHHH", b"CSP2", len(OUTFITS), TILE, len(tiles.images), 21) + result.getvalue())
    tiles.save(output / "people.webp")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("upstream", type=Path, help="MakeHuman v1.3.0 source archive")
    parser.add_argument("system", type=Path, help="Extracted MakeHuman CC0 system asset pack")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parent.parent / "libs/city-shuttle-people-20261110")
    args = parser.parse_args()
    bake(args.upstream, args.system, args.output)
