class_name PropsStarter
extends RefCounted

# Phase 1 starter furniture tier (port of js/props.js starter props: caja, torre, puff, libros, maleta, lavadora).
# Each maker returns a Dictionary:
#   { "g": Node3D, "h": float, "hit": Dictionary, "foot": Array (optional),
#     "soft": float, "mat": String, "kind": String, "grow": float, "sq": float,
#     "on_land": Callable, "tick": Callable }

const INTRO_ORDER := ["caja", "maleta", "libros", "puff", "lavadora", "torre"]

const NAMES := {
	"caja": "Caja",
	"torre": "Torre de cajas",
	"lavadora": "Lavadora",
	"maleta": "Maleta",
	"libros": "Libros",
	"puff": "Puf",
}

const MAT_SOUND := {
	"caja": "carton",
	"torre": "carton",
	"lavadora": "metal",
	"maleta": "plastico",
	"libros": "madera",
	"puff": "suave",
}

const SOFT_GIVE := {
	"puff": 0.22,
}

static func reach(p: Dictionary, dir: Vector3) -> float:
	if p.has("foot") and p["foot"] != null:
		var f: Array = p["foot"]
		return float(f[0]) if absf(dir.x) > 0.5 else float(f[1])
	var hit: Dictionary = p["hit"]
	if hit.has("box"):
		var b: Array = hit["box"]
		return float(b[0]) if absf(dir.x) > 0.5 else float(b[1])
	return float(hit.get("r", 0.6)) + 0.06

static func make(kind: String, seed_val: int) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	var p: Dictionary
	match kind:
		"torre":
			p = _make_torre(rng)
		"lavadora":
			p = _make_lavadora(rng)
		"maleta":
			p = _make_maleta(rng)
		"libros":
			p = _make_libros(rng)
		"puff":
			p = _make_puff(rng)
		_:
			p = _make_caja(rng, true)
	p["kind"] = kind
	p["mat"] = MAT_SOUND.get(kind, "carton")
	p["soft"] = SOFT_GIVE.get(kind, 0.0)
	p["grow"] = 1.0
	p["sq"] = 9.0
	return p

static func _make_caja(rng: RandomNumberGenerator, floor_shadow: bool = true) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.05, 1.7)
	var d := rng.randf_range(1.05, 1.6)
	var h := rng.randf_range(0.65, 1.15)
	var bul := rng.randf_range(0.012, 0.026)
	var sag := rng.randf_range(0.004, 0.014)
	var has_dent := rng.randf() < 0.65
	var dent_pos := Vector3((1.0 if rng.randf() < 0.5 else -1.0) * w * 0.5, h, (1.0 if rng.randf() < 0.5 else -1.0) * d * 0.5)
	var dent_amp := rng.randf_range(0.04, 0.07)

	var deform_fn := func(v: Vector3) -> Vector3:
		var u := v.y / h
		var ex := pow(2.0 * v.x / w, 2.0)
		var ez := pow(2.0 * v.z / d, 2.0)
		var mid := 1.0 - pow(2.0 * u - 1.0, 2.0)
		var dx := signf(v.x) * bul * mid * (1.0 - ez) * pow(ex, 3.0)
		var dz := signf(v.z) * bul * 0.8 * mid * (1.0 - ex) * pow(ez, 3.0)
		var dy := -sag * (1.0 - ex) * (1.0 - ez) * pow(u, 8.0)
		if has_dent:
			var k := MeshBuilder.bump(v, dent_pos, 0.3) * dent_amp
			dx -= signf(dent_pos.x) * k * 0.7
			dz -= signf(dent_pos.z) * k * 0.7
			dy -= k
		return Vector3(dx, dy, dz)

	var rooms := ["COCINA", "LIBROS", "ROPA", "TRASTES", "JUGUETES", "SALA", "DISCOS", "VARIOS"]
	var stamps := [["FRAGIL", 0xd9483b], ["COCINA", 0x2f6f9f], ["LIBROS", 0x3c8a4f], ["ROPA", 0x8a4fb0]]
	var room: String = rooms[rng.randi() % rooms.size()]
	var st_pair: Array = stamps[rng.randi() % stamps.size()]
	var n_num := rng.randi_range(1, 9)
	var of_num := n_num + rng.randi_range(2, 9)
	var tex := SkinPainter.cardboard_atlas(room, str(st_pair[0]), int(st_pair[1]), "%d/%d" % [n_num, of_num], rng.randi())

	var box_mesh := MeshBuilder.soft_box(w, h, d, 0.05, 4, 2, deform_fn, true)
	var box_mat := Look.cel_mat(0xffffff, { "surface": "cardboard", "map": tex })
	box_mat.set_meta("base_color", Look.hex(0xd9a066))
	g.add_child(Look.part(box_mesh, box_mat))

	if floor_shadow:
		MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] } }

static func _make_torre(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var a := _make_caja(rng, true)
	var b := _make_caja(rng, false)
	g.add_child(a["g"])
	var bg: Node3D = b["g"]
	bg.scale = Vector3.ONE * 0.72
	bg.position.y = float(a["h"])
	bg.rotation.y = rng.randf_range(-0.25, 0.25)
	g.add_child(bg)
	var bh: float = float(b["h"]) * 0.72
	var b_box: Array = b["hit"]["box"]
	var hb := minf(float(b_box[0]), float(b_box[1])) * 0.72 * 0.92
	return { "g": g, "h": float(a["h"]) + bh, "hit": { "box": [hb, hb] }, "foot": a["hit"]["box"] }

static func _make_lavadora(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.25, 1.4)
	var h := rng.randf_range(1.2, 1.35)
	var hb := h - 0.06
	var body := Node3D.new()
	body.position.y = 0.06
	g.add_child(body)

	body.add_child(Look.part(MeshBuilder.soft_box(w, hb, w, 0.09, 3, 2), Look.cel_mat(0xf4f3ee, { "surface": "enamel" })))

	# Feet
	var foot_m := Look.cel_mat(0x3a3b45)
	var foot_cyl := CylinderMesh.new()
	foot_cyl.top_radius = 0.07
	foot_cyl.bottom_radius = 0.06
	foot_cyl.height = 0.06
	for sx in [-1.0, 1.0]:
		for sz in [-1.0, 1.0]:
			var ft := Look.part(foot_cyl, foot_m, { "line": false, "cast": false })
			ft.position = Vector3(sx * (w * 0.5 - 0.14), 0.03, sz * (w * 0.5 - 0.14))
			g.add_child(ft)

	# Control panel band on front top
	var panel_mesh := BoxMesh.new()
	panel_mesh.size = Vector3(w * 0.86, 0.16, 0.04)
	var panel := Look.part(panel_mesh, Look.cel_mat(0xe0e4ea, { "surface": "glossy" }), { "cast": false })
	panel.position = Vector3(0.0, hb - 0.14, w * 0.5 + 0.01)
	body.add_child(panel)

	# Dial knob
	var knob_cyl := CylinderMesh.new()
	knob_cyl.top_radius = 0.045
	knob_cyl.bottom_radius = 0.045
	knob_cyl.height = 0.04
	var knob := Look.part(knob_cyl, Look.cel_mat(0x4b93d6, { "surface": "glossy" }), { "line": false, "cast": false })
	knob.rotation.x = PI * 0.5
	knob.position = Vector3(w * 0.25, hb - 0.14, w * 0.5 + 0.035)
	body.add_child(knob)

	# Round front door on a hinge that pops open when the cat lands!
	var door_r := w * 0.31
	var hinge := Node3D.new()
	hinge.position = Vector3(-door_r, hb * 0.44, w * 0.5 + 0.015)
	body.add_child(hinge)

	var rim_cyl := CylinderMesh.new()
	rim_cyl.top_radius = door_r
	rim_cyl.bottom_radius = door_r
	rim_cyl.height = 0.06
	var rim := Look.part(rim_cyl, Look.cel_mat(0xdce2ea, { "surface": "glossy" }))
	rim.rotation.x = PI * 0.5
	rim.position = Vector3(door_r, 0.0, 0.02)
	hinge.add_child(rim)

	var glass_cyl := CylinderMesh.new()
	glass_cyl.top_radius = door_r * 0.72
	glass_cyl.bottom_radius = door_r * 0.72
	glass_cyl.height = 0.07
	var glass := Look.part(glass_cyl, Look.cel_mat(0x5a7fa6, { "surface": "glossy" }), { "line": false, "cast": false })
	glass.rotation.x = PI * 0.5
	glass.position = Vector3(door_r, 0.0, 0.025)
	hinge.add_child(glass)

	MeshBuilder.contact_shadow(g, w, w)

	var door_state := { "t": 9.0 }
	var on_land := func() -> void:
		if door_state["t"] > 0.3:
			door_state["t"] = 0.0
	var tick := func(dt: float) -> void:
		if door_state["t"] > 3.0:
			return
		door_state["t"] += dt
		var t_val: float = door_state["t"]
		var a := 0.2
		var hold := 0.55
		var c := 0.32
		var v := 0.0
		if t_val < a:
			v = sin(t_val / a * PI * 0.5) * 1.06
		elif t_val < a + 0.12:
			v = 1.06 - 0.06 * (t_val - a) / 0.12
		elif t_val < a + hold:
			v = 1.0
		else:
			var u := (t_val - a - hold) / c
			v = 1.0 - u * u if u < 1.0 else 0.1 * exp(-(u - 1.0) * 5.0) * absf(sin((u - 1.0) * 9.0))
		hinge.rotation.y = -0.85 * v

	return { "g": g, "h": h, "hit": { "box": [w * 0.5, w * 0.5] }, "on_land": on_land, "tick": tick }

static func _make_maleta(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.25, 1.55)
	var d := rng.randf_range(0.95, 1.15)
	var h := rng.randf_range(0.55, 0.72)
	var palette := [0xd95b4b, 0x3f849c, 0x4b8a64, 0x8a5ea8, 0xd69638]
	var col: int = palette[rng.randi() % palette.size()]

	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.08, 3, 2), Look.cel_mat(col, { "surface": "leather" })))

	# Straps
	var strap_mat := Look.cel_mat(0x523428, { "surface": "leather" })
	for sx in [-w * 0.28, w * 0.28]:
		var sbox := BoxMesh.new()
		sbox.size = Vector3(0.08, h + 0.015, d + 0.015)
		var sm := Look.part(sbox, strap_mat, { "line": false, "cast": false })
		sm.position = Vector3(sx, h * 0.5, 0.0)
		g.add_child(sm)

	# Side handle
	var handle_mesh := BoxMesh.new()
	handle_mesh.size = Vector3(0.32, 0.07, 0.06)
	var hm := Look.part(handle_mesh, strap_mat)
	hm.position = Vector3(0.0, h * 0.52, d * 0.5 + 0.03)
	g.add_child(hm)

	# Jiggling luggage tag
	var tag_piv := Node3D.new()
	tag_piv.position = Vector3(0.18, h * 0.5, d * 0.5 + 0.05)
	g.add_child(tag_piv)
	var tag_mesh := BoxMesh.new()
	tag_mesh.size = Vector3(0.11, 0.17, 0.015)
	var tm := Look.part(tag_mesh, Look.cel_mat(0xfff4dc), { "cast": false })
	tm.position.y = -0.09
	tag_piv.add_child(tm)

	MeshBuilder.contact_shadow(g, w, d)

	var jig := { "t": 9.0 }
	var on_land := func() -> void: jig["t"] = 0.0
	var tick := func(dt: float) -> void:
		if jig["t"] > 3.0:
			return
		jig["t"] += dt
		var t_val: float = jig["t"]
		tag_piv.rotation.z = 0.55 * exp(-3.0 * t_val) * sin(13.0 * t_val)

	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "on_land": on_land, "tick": tick }

static func _make_libros(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var cols := [0xc84b4b, 0x3b7a9e, 0x4d8c57, 0xd49a3a, 0x7d5ba6, 0xb85c38]
	var n := rng.randi_range(4, 6)
	var y := 0.0
	var base_w := rng.randf_range(1.15, 1.38)
	var base_d := rng.randf_range(0.95, 1.15)
	var top_w := base_w
	var top_d := base_d
	for i in range(n):
		var bw := base_w * rng.randf_range(0.86, 1.0)
		var bd := base_d * rng.randf_range(0.86, 1.0)
		var bh := rng.randf_range(0.13, 0.19)
		var b_node := Node3D.new()
		b_node.position = Vector3(rng.randf_range(-0.05, 0.05), y, rng.randf_range(-0.05, 0.05))
		b_node.rotation.y = rng.randf_range(-0.18, 0.18)
		g.add_child(b_node)

		var col: int = cols[(i + rng.randi()) % cols.size()]
		var cov := Look.part(MeshBuilder.soft_box(bw, bh, bd, 0.025, 2, 2), Look.cel_mat(col))
		b_node.add_child(cov)

		var pages := BoxMesh.new()
		pages.size = Vector3(bw * 0.94, bh * 0.76, bd * 0.96)
		var pm := Look.part(pages, Look.cel_mat(0xfaf2dc), { "line": false, "cast": false })
		pm.position = Vector3(0.03, bh * 0.5, 0.0)
		b_node.add_child(pm)

		y += bh
		top_w = bw
		top_d = bd

	MeshBuilder.contact_shadow(g, base_w, base_d)
	return { "g": g, "h": y, "hit": { "box": [top_w * 0.5, top_d * 0.5] }, "foot": [base_w * 0.5, base_d * 0.5] }

static func _make_puff(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := rng.randf_range(0.62, 0.78)
	var h := rng.randf_range(0.48, 0.62)
	var cols := [0xe07a7a, 0x6ea8a6, 0xdba958, 0x9b82c9, 0x7ab588]
	var col: int = cols[rng.randi() % cols.size()]

	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.16, 32), Look.cel_mat(col, { "surface": "fabric" })))

	# Tufted button on top
	var btn := SphereMesh.new()
	btn.radius = 0.065
	btn.height = 0.045
	var bm := Look.part(btn, Look.cel_mat(col), { "line": false, "cast": false })
	bm.position = Vector3(0.0, h - 0.005, 0.0)
	g.add_child(bm)

	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h, "hit": { "r": r } }
