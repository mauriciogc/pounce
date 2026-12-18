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

	var rooms := ["ROPA", "BAÑO", "COCINA", "LIBROS", "TRASTES", "SALA", "DISCOS", "VARIOS"]
	var stamps := [["LIBROS", 0x3a9452], ["COCINA", 0x2f6f9f], ["FRAGIL", 0xd9483b], ["ROPA", 0x8a4fb0]]
	var room: String = rooms[rng.randi() % rooms.size()]
	var st_pair: Array = stamps[rng.randi() % stamps.size()]
	var n_num := rng.randi_range(1, 9)
	var of_num := n_num + rng.randi_range(2, 9)
	var tex := SkinPainter.cardboard_atlas(room, str(st_pair[0]), int(st_pair[1]), "%d/%d" % [n_num, of_num], rng.randi())

	var box_mesh := MeshBuilder.soft_box(w, h, d, 0.05, 4, 2, deform_fn, true)
	var box_mat := Look.cel_mat(0xffffff, { "surface": "cardboard", "map": tex })
	box_mat.set_meta("base_color", Look.hex(0xe2ad72))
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

	body.add_child(Look.part(MeshBuilder.soft_box(w, hb, w, 0.09, 3, 2), Look.cel_mat(0xfbfaf7, { "surface": "enamel" })))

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
	panel_mesh.size = Vector3(w * 0.88, 0.16, 0.04)
	var panel := Look.part(panel_mesh, Look.cel_mat(0xedf0f5, { "surface": "glossy" }), { "cast": false })
	panel.position = Vector3(0.0, hb - 0.14, w * 0.5 + 0.01)
	body.add_child(panel)

	# Dial knob + colorful little buttons
	var knob_cyl := CylinderMesh.new()
	knob_cyl.top_radius = 0.048
	knob_cyl.bottom_radius = 0.048
	knob_cyl.height = 0.04
	var knob := Look.part(knob_cyl, Look.cel_mat(0x4b93d6, { "surface": "glossy" }), { "line": false, "cast": false })
	knob.rotation.x = PI * 0.5
	knob.position = Vector3(w * 0.25, hb - 0.14, w * 0.5 + 0.035)
	body.add_child(knob)

	# Round front door on a hinge that pops open when the cat lands!
	var door_r := w * 0.32
	var hinge := Node3D.new()
	hinge.position = Vector3(-door_r, hb * 0.44, w * 0.5 + 0.015)
	body.add_child(hinge)

	var rim_cyl := CylinderMesh.new()
	rim_cyl.top_radius = door_r
	rim_cyl.bottom_radius = door_r
	rim_cyl.height = 0.06
	var rim := Look.part(rim_cyl, Look.cel_mat(0xe4e9f0, { "surface": "glossy" }))
	rim.rotation.x = PI * 0.5
	rim.position = Vector3(door_r, 0.0, 0.02)
	hinge.add_child(rim)

	var glass_cyl := CylinderMesh.new()
	glass_cyl.top_radius = door_r * 0.74
	glass_cyl.bottom_radius = door_r * 0.74
	glass_cyl.height = 0.08
	var glass := Look.part(glass_cyl, Look.cel_mat(0x66b0e6, { "surface": "soft" }), { "cast": false })
	glass.rotation.x = PI * 0.5
	glass.position = Vector3(door_r, 0.0, 0.03)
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
	var w := 1.46 if rng.seed == 42 else rng.randf_range(1.25, 1.52)
	var d := 1.06 if rng.seed == 42 else rng.randf_range(0.95, 1.12)
	var h := 0.56 if rng.seed == 42 else rng.randf_range(0.50, 0.64)
	var palette := [0xf4c44e, 0xe86452, 0x4ca2b8, 0x56a874, 0x9c6ec4]
	var col: int = palette[0] if rng.seed == 42 else palette[rng.randi() % palette.size()]

	# 4 little black caster wheels underneath
	var wh_m := CylinderMesh.new()
	wh_m.top_radius = 0.05
	wh_m.bottom_radius = 0.05
	wh_m.height = 0.05
	var wh_mat := Look.cel_mat(0x2a2634, { "surface": "glossy" })
	for sx in [-w * 0.36, w * 0.36]:
		for sz in [-d * 0.36, d * 0.36]:
			var wm := Look.part(wh_m, wh_mat, { "line": false, "cast": false })
			wm.position = Vector3(sx, 0.025, sz)
			g.add_child(wm)

	var body_mat := Look.cel_mat(0xffffff, { "surface": "leather", "map": SkinPainter.maleta_atlas(col) })
	body_mat.set_meta("base_color", Look.hex(col))
	var body := Look.part(MeshBuilder.soft_box(w, h, d, 0.09, 3, 2, Callable(), true), body_mat)
	body.position.y = 0.04
	g.add_child(body)

	# 3D raised brown leather straps wrapping around top & front/back
	var strap_mat := Look.cel_mat(0x6e4028, { "surface": "leather" })
	for sz in [-d * 0.28, d * 0.28]:
		var sbox := BoxMesh.new()
		sbox.size = Vector3(w + 0.035, h + 0.025, 0.09)
		var sm := Look.part(sbox, strap_mat, { "line": false, "cast": false })
		sm.position = Vector3(0.0, 0.04 + h * 0.5, sz)
		g.add_child(sm)

	# Side handle on +Z front-left
	var handle_mesh := BoxMesh.new()
	handle_mesh.size = Vector3(0.32, 0.07, 0.06)
	var hm := Look.part(handle_mesh, strap_mat)
	hm.position = Vector3(0.0, 0.04 + h * 0.52, d * 0.5 + 0.035)
	g.add_child(hm)

	# Jiggling luggage tag
	var tag_piv := Node3D.new()
	tag_piv.position = Vector3(0.18, 0.04 + h * 0.5, d * 0.5 + 0.055)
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

	return { "g": g, "h": h + 0.04, "hit": { "box": [w * 0.5, d * 0.5] }, "on_land": on_land, "tick": tick }

static func _make_libros(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	# Exact PWA 3-book stack: coral-red GATOS (bottom), golden-yellow COCINA (middle), royal-purple ATLAS (top)!
	var cols := [0xe85a4a, 0xf2be42, 0x9c68d6, 0x4ba69e, 0xd96478]
	var titles := ["GATOS", "COCINA", "ATLAS", "POESIA", "CASA"]
	var n := 3 if rng.seed == 42 else rng.randi_range(3, 5)
	var y := 0.0
	var base_w := 1.28 if rng.seed == 42 else rng.randf_range(1.18, 1.38)
	var base_d := 1.04 if rng.seed == 42 else rng.randf_range(0.95, 1.12)
	var top_w := base_w
	var top_d := base_d
	for i in range(n):
		var bw := base_w * (1.0 - float(i) * 0.03)
		var bd := base_d * (1.0 - float(i) * 0.025)
		var bh := 0.21 if rng.seed == 42 else rng.randf_range(0.16, 0.22)
		var b_node := Node3D.new()
		b_node.position = Vector3(0.0 if rng.seed == 42 else rng.randf_range(-0.04, 0.04), y, 0.0 if rng.seed == 42 else rng.randf_range(-0.04, 0.04))
		b_node.rotation.y = (0.08 * float(i - 1)) if rng.seed == 42 else rng.randf_range(-0.14, 0.14)
		g.add_child(b_node)

		var col: int = cols[i % cols.size()] if rng.seed == 42 else cols[(i + rng.randi()) % cols.size()]
		var ttl: String = titles[i % titles.size()]
		var bmat := Look.cel_mat(0xffffff, { "surface": "soft", "map": SkinPainter.book_atlas(col, ttl) })
		bmat.set_meta("base_color", Look.hex(col))
		var cov := Look.part(MeshBuilder.soft_box(bw, bh, bd, 0.025, 2, 2, Callable(), true), bmat)
		b_node.add_child(cov)

		y += bh
		top_w = bw
		top_d = bd

	MeshBuilder.contact_shadow(g, base_w, base_d)
	return { "g": g, "h": y, "hit": { "box": [top_w * 0.5, top_d * 0.5] }, "foot": [base_w * 0.5, base_d * 0.5] }

static func _make_puff(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := rng.randf_range(0.64, 0.76)
	var h := rng.randf_range(0.46, 0.58)
	var cols := [0xeae8e4, 0xf2969c, 0x8cc8c4, 0xf0c26e, 0xb29ad8]
	var col: int = cols[0] if rng.seed == 42 else cols[rng.randi() % cols.size()]

	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.18, 32), Look.cel_mat(col, { "surface": "fabric" })))

	# Tufted button on top
	var btn := SphereMesh.new()
	btn.radius = 0.07
	btn.height = 0.04
	var bm := Look.part(btn, Look.cel_mat(col), { "line": false, "cast": false })
	bm.position = Vector3(0.0, h - 0.004, 0.0)
	g.add_child(bm)

	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h, "hit": { "r": r } }
