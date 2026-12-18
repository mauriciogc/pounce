class_name PropsCatalog
extends RefCounted

# Complete catalog of all 28 plain home furniture pieces + 17 living pieces
# Ported from js/props.js, js/nuevas.js, and js/vivas.js (synced to upstream 12f8fe1).

const PLAIN_ORDER := [
	"caja", "maleta", "libros", "cobijas", "lavadora", "puff", "estufa",
	"canasta", "microondas", "bolsa", "tele", "frigobar", "torre",
	"olla", "tapete", "sillas", "banco",
	"baul", "sillon", "papel", "galletas", "buro", "cubeta", "pastel", "rascador", "pecera", "platos",
]

const LIVE_ORDER := [
	"almohada", "gelatina", "fragil", "libro", "hielo", "charola", "silla", "globo",
	"ventilador", "tostador", "sorpresa", "hamaca", "estambre", "presion", "despertador", "tren", "aspiradora",
]

const NAMES := {
	"caja": "Caja", "torre": "Torre de cajas", "lavadora": "Lavadora", "maleta": "Maleta",
	"libros": "Libros", "puff": "Puf", "banco": "Banco alto", "canasta": "Canasta de ropa",
	"garrafon": "Garrafón de agua", "olla": "Olla de barro", "microondas": "Microondas",
	"frigobar": "Frigobar", "tele": "Tele de bulto", "sillas": "Sillas apiladas",
	"cobijas": "Cobijas dobladas", "tapete": "Tapete enrollado", "bolsa": "Bolsa del mandado",
	"estufa": "Estufa", "baul": "Baúl de juguetes", "sillon": "Sillón de la abuela",
	"papel": "Papel de baño", "galletas": "Lata de galletas", "buro": "Buró con lámpara",
	"cubeta": "Cubeta volteada", "pastel": "Pastel de tres pisos", "rascador": "Rascador",
	"pecera": "Pecera con tabla", "platos": "Pila de platos",
	"fragil": "Caja frágil", "gelatina": "Gelatina", "almohada": "Cojín de piso",
	"hielo": "Bloque de hielo", "globo": "Caja con globos", "libro": "Recetario gigante",
	"silla": "Silla de oficina", "charola": "Mesa con charola giratoria",
	"ventilador": "Ventilador de piso", "tostador": "Tostador", "sorpresa": "Caja sorpresa",
	"hamaca": "Hamaca", "estambre": "Bola de estambre", "presion": "Olla exprés",
	"despertador": "Despertador", "tren": "Vagón de tren", "aspiradora": "Aspiradora robot",
}

const MAT_SOUND := {
	"lavadora": "metal", "microondas": "metal", "frigobar": "metal", "estufa": "metal",
	"galletas": "metal", "tostador": "metal", "presion": "metal", "despertador": "metal", "ventilador": "metal",
	"libros": "madera", "tele": "madera", "libro": "madera", "charola": "madera", "baul": "madera", "buro": "madera", "banco": "madera", "tren": "madera",
	"puff": "suave", "canasta": "suave", "cobijas": "suave", "tapete": "suave", "bolsa": "suave",
	"almohada": "suave", "silla": "suave", "sillon": "suave", "papel": "suave", "rascador": "suave", "hamaca": "suave", "estambre": "suave",
	"maleta": "plastico", "garrafon": "plastico", "sillas": "plastico", "cubeta": "plastico", "aspiradora": "plastico",
	"olla": "loza", "hielo": "loza", "pecera": "loza", "platos": "loza",
	"gelatina": "pastel", "pastel": "pastel",
}

const SOFT_GIVE := {
	"puff": 0.22, "cobijas": 0.13, "almohada": 0.24, "canasta": 0.14, "sillon": 0.16,
}

const ALIGN := {
	"tren": "x", "estambre": "z", "hamaca": "x",
}

static func is_live(kind: String) -> bool:
	return LIVE_ORDER.has(kind)

static func name_of(kind: String) -> String:
	return str(NAMES.get(kind, kind))

static func intro_order() -> Array[String]:
	var out: Array[String] = [PLAIN_ORDER[0]]
	var i := 1
	var j := 0
	while i < PLAIN_ORDER.size() or j < LIVE_ORDER.size():
		for _k in range(2):
			if i < PLAIN_ORDER.size():
				out.append(PLAIN_ORDER[i])
				i += 1
		if j < LIVE_ORDER.size():
			out.append(LIVE_ORDER[j])
			j += 1
	return out

static func all_album_ids() -> Array[String]:
	var out := intro_order()
	out.append("garrafon")
	return out

static func reach(p: Dictionary, dir: Vector3) -> float:
	if p.has("space") and p["space"] != null:
		var sp: Array = p["space"]
		return float(sp[0]) if absf(dir.x) > 0.5 else float(sp[1])
	if p.has("foot") and p["foot"] != null:
		var f: Array = p["foot"]
		return float(f[0]) if absf(dir.x) > 0.5 else float(f[1])
	var hit: Dictionary = p["hit"]
	if hit.has("box"):
		var b: Array = hit["box"]
		return float(b[0]) if absf(dir.x) > 0.5 else float(b[1])
	return float(hit.get("r", 0.6)) + 0.06

static func shrink(p: Dictionary, s: float) -> void:
	var g: Node3D = p["g"]
	var inner := Node3D.new()
	inner.scale = Vector3.ONE * s
	for c in g.get_children():
		g.remove_child(c)
		inner.add_child(c)
	g.add_child(inner)
	var hit: Dictionary = p["hit"]
	if hit.has("r"):
		hit["r"] = float(hit["r"]) * s
	elif hit.has("box"):
		hit["box"] = [float(hit["box"][0]) * s, float(hit["box"][1]) * s]
	if p.has("foot") and p["foot"] != null:
		p["foot"] = [float(p["foot"][0]) * s, float(p["foot"][1]) * s]
	if p.has("space") and p["space"] != null:
		p["space"] = [float(p["space"][0]) * s, float(p["space"][1]) * s]
	p["h"] = float(p["h"]) * s
	if p.has("magnet"):
		p["magnet"] = float(p["magnet"]) * s

static func make(kind: String, seed_val: int, env: Dictionary = {}) -> Dictionary:
	# Delegate Phase 1 starter pieces to PropsStarter for full detail
	if ["caja", "torre", "lavadora", "maleta", "libros", "puff"].has(kind):
		return PropsStarter.make(kind, seed_val)

	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	var p: Dictionary
	match kind:
		# --- Plain furniture ---
		"cobijas": p = _make_cobijas(rng)
		"estufa": p = _make_estufa(rng)
		"canasta": p = _make_canasta(rng)
		"microondas": p = _make_microondas(rng)
		"bolsa": p = _make_bolsa(rng)
		"tele": p = _make_tele(rng)
		"frigobar": p = _make_frigobar(rng)
		"olla": p = _make_olla(rng)
		"tapete": p = _make_tapete(rng)
		"sillas": p = _make_sillas(rng)
		"banco": p = _make_banco(rng)
		"garrafon": p = _make_garrafon(rng)
		"baul": p = _make_baul(rng)
		"sillon": p = _make_sillon(rng)
		"papel": p = _make_papel(rng)
		"galletas": p = _make_galletas(rng)
		"buro": p = _make_buro(rng)
		"cubeta": p = _make_cubeta(rng)
		"pastel": p = _make_pastel(rng)
		"rascador": p = _make_rascador(rng)
		"pecera": p = _make_pecera(rng)
		"platos": p = _make_platos(rng)
		# --- Living pieces ---
		"almohada": p = _make_almohada(rng)
		"gelatina": p = _make_gelatina(rng)
		"fragil": p = _make_fragil(rng, env)
		"libro": p = _make_libro(rng)
		"hielo": p = _make_hielo(rng)
		"charola": p = _make_charola(rng, env)
		"silla": p = _make_silla_oficina(rng, env)
		"globo": p = _make_globo(rng, env)
		"ventilador": p = _make_ventilador(rng)
		"tostador": p = _make_tostador(rng)
		"sorpresa": p = _make_sorpresa(rng)
		"hamaca": p = _make_hamaca(rng)
		"estambre": p = _make_estambre(rng)
		"presion": p = _make_presion(rng)
		"despertador": p = _make_despertador(rng)
		"tren": p = _make_tren(rng)
		"aspiradora": p = _make_aspiradora(rng)
		_: p = PropsStarter.make("caja", seed_val)

	p["kind"] = kind
	p["mat"] = MAT_SOUND.get(kind, "carton")
	p["soft"] = SOFT_GIVE.get(kind, p.get("soft", 0.0))
	p["grow"] = 1.0
	p["sq"] = 9.0
	return p

# ==============================================================================
# PLAIN FURNITURE PIECES
# ==============================================================================

static func _make_cobijas(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var pal := [0xe24b4b, 0xf2a516, 0x3d8fb5, 0x4fae6a, 0x9a6cc4, 0xf28fb1, 0x2f4858, 0xfff4e0]
	var n := rng.randi_range(3, 5)
	var y := 0.0
	var tw := 1.45
	var td := 1.05
	for i in range(n):
		var w := rng.randf_range(1.35, 1.58)
		var d := rng.randf_range(0.95, 1.1)
		var t := rng.randf_range(0.13, 0.18)
		var bk := Node3D.new()
		bk.position.y = y
		bk.rotation.y = rng.randf_range(-0.09, 0.09)
		g.add_child(bk)
		var col: int = pal[rng.randi() % pal.size()]
		bk.add_child(Look.part(MeshBuilder.soft_box(w, t, d, t * 0.4, 2, 2), Look.cel_mat(col, { "surface": "fabric" })))
		# Accent stripe
		var st_m := BoxMesh.new()
		st_m.size = Vector3(w * 0.9, 0.01, d * 0.22)
		var stripe := Look.part(st_m, Look.cel_mat(pal[(rng.randi() + 3) % pal.size()], { "surface": "fabric" }), { "line": false, "cast": false })
		stripe.position = Vector3(0.0, t + 0.002, 0.0)
		bk.add_child(stripe)
		y += t - 0.006
		tw = w
		td = d
	MeshBuilder.contact_shadow(g, 1.5, 1.05)
	return { "g": g, "h": y, "hit": { "box": [tw * 0.5, td * 0.5] } }

static func _make_estufa(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.3, 1.45)
	var d := rng.randf_range(1.2, 1.35)
	var h := rng.randf_range(1.22, 1.34)
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.06, 3, 2), Look.cel_mat(0xf2efe8, { "surface": "enamel" })))
	# 4 Burners on top
	var b_mat := Look.cel_mat(0x2d303c, { "surface": "glossy" })
	var b_cyl := CylinderMesh.new()
	b_cyl.top_radius = 0.16
	b_cyl.bottom_radius = 0.17
	b_cyl.height = 0.04
	for sx in [-0.32, 0.32]:
		for sz in [-0.28, 0.28]:
			var br := Look.part(b_cyl, b_mat, { "cast": false })
			br.position = Vector3(sx, h + 0.02, sz)
			g.add_child(br)
	# Oven door hinged at bottom that pops open on landing
	var dh := h * 0.62
	var hinge := Node3D.new()
	hinge.position = Vector3(0.0, 0.08, d * 0.5 + 0.01)
	g.add_child(hinge)
	var door := Look.part(MeshBuilder.soft_box(w * 0.84, dh, 0.05, 0.02, 2, 1), Look.cel_mat(0xe6e3dc, { "surface": "enamel" }))
	door.position = Vector3(0.0, 0.0, 0.02)
	hinge.add_child(door)
	var win_m := BoxMesh.new()
	win_m.size = Vector3(w * 0.56, dh * 0.48, 0.02)
	var win := Look.part(win_m, Look.cel_mat(0x28324a, { "surface": "glossy" }), { "line": false, "cast": false })
	win.position = Vector3(0.0, dh * 0.48, 0.05)
	hinge.add_child(win)
	var bar_m := CylinderMesh.new()
	bar_m.top_radius = 0.025
	bar_m.bottom_radius = 0.025
	bar_m.height = w * 0.62
	var bar := Look.part(bar_m, Look.cel_mat(0xc9cfd2, { "surface": "glossy" }), { "cast": false })
	bar.rotation.z = PI * 0.5
	bar.position = Vector3(0.0, dh - 0.08, 0.08)
	hinge.add_child(bar)

	MeshBuilder.contact_shadow(g, w, d)
	var st := { "t": 9.0 }
	var on_land := func() -> void:
		if st["t"] > 0.3: st["t"] = 0.0
	var tick := func(dt: float) -> void:
		if st["t"] > 3.0: return
		st["t"] += dt
		var tv: float = st["t"]
		var v := sin(tv / 0.2 * PI * 0.5) * 1.06 if tv < 0.2 else (1.0 if tv < 0.8 else maxf(0.0, 1.0 - pow((tv - 0.8) / 0.32, 2.0)))
		hinge.rotation.x = 1.15 * v
	return { "g": g, "h": h + 0.04, "hit": { "box": [w * 0.5, d * 0.5] }, "on_land": on_land, "tick": tick }

static func _make_canasta(rng: RandomNumberGenerator) -> Dictionary:
	# Wicker laundry basket with folded towels (synced with upstream 56c7743)
	var g := Node3D.new()
	var w := rng.randf_range(1.25, 1.42)
	var d := rng.randf_range(0.95, 1.12)
	var h := rng.randf_range(0.66, 0.78)
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.09, 3, 2), Look.cel_mat(0xc89a64, { "surface": "fabric" })))
	# Folded colorful towels on top
	var cols := [0x6fa8dc, 0xf2a6b3, 0xf6d58e, 0x8fc9a3]
	var top_y := h
	for i in range(3):
		var tw := w * (0.82 - float(i) * 0.06)
		var td := d * (0.8 - float(i) * 0.06)
		var th := 0.09
		var tow := Look.part(MeshBuilder.soft_box(tw, th, td, 0.04, 2, 1), Look.cel_mat(cols[(i + rng.randi()) % cols.size()], { "surface": "fabric" }))
		tow.position = Vector3(rng.randf_range(-0.04, 0.04), top_y - 0.02, rng.randf_range(-0.04, 0.04))
		tow.rotation.y = rng.randf_range(-0.12, 0.12)
		g.add_child(tow)
		top_y += th - 0.015
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": top_y, "hit": { "box": [w * 0.48, d * 0.48] } }

static func _make_microondas(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.3, 1.48)
	var d := rng.randf_range(0.95, 1.08)
	var h := rng.randf_range(0.72, 0.84)
	var dark := rng.randf() < 0.5
	var body_col := 0x383b4e if dark else 0xf2f0eb
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.06, 2, 2), Look.cel_mat(body_col, { "surface": "enamel" })))
	# Painted front face with glass door, reflection, glowing green 12:00 clock & keypad
	var face_m := PlaneMesh.new()
	face_m.size = Vector2(w * 0.94, h * 0.88)
	var face := MeshInstance3D.new()
	face.mesh = face_m
	face.material_override = Look.flat_mat(0xffffff, { "map": SkinPainter.microwave_front_tex(dark) })
	face.rotation.x = PI * 0.5
	face.position = Vector3(0.0, h * 0.5, d * 0.5 + 0.005)
	g.add_child(face)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] } }

static func _make_bolsa(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.15, 1.32)
	var d := rng.randf_range(0.85, 1.0)
	var h := rng.randf_range(0.86, 1.02)
	var plaid_opts := [[0xfaf8f2, 0x4ca66b, 0xf2a538], [0xfaf8f2, 0xd95b6a, 0x3b7a9e], [0xfaf8f2, 0x4b89c4, 0xf2a538]]
	var po: Array = plaid_opts[rng.randi() % plaid_opts.size()]
	var ptex := SkinPainter.plaid_tex(int(po[0]), int(po[1]), int(po[2]))
	var bmat := Look.cel_mat(0xffffff, { "surface": "fabric", "map": ptex })
	bmat.set_meta("base_color", Look.hex(int(po[1])))
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.1, 3, 2), bmat))
	# Curved woven handle on front
	var hdl := TorusMesh.new()
	hdl.inner_radius = 0.14
	hdl.outer_radius = 0.19
	var hm := Look.part(hdl, Look.cel_mat(int(po[1]), { "surface": "fabric" }), { "cast": false })
	hm.rotation.x = PI * 0.5
	hm.position = Vector3(0.0, h * 0.72, d * 0.5 + 0.02)
	g.add_child(hm)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.48, d * 0.48] } }

static func _make_tele(rng: RandomNumberGenerator) -> Dictionary:
	# CRT TV with bird channel that turns ON when landed on (synced with upstream 56c7743!)
	var g := Node3D.new()
	var w := rng.randf_range(1.22, 1.38)
	var d := rng.randf_range(1.05, 1.18)
	var h := rng.randf_range(0.95, 1.08)
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.08, 3, 2), Look.cel_mat(0x7c5338, { "surface": "wood" })))
	var scr_mat := Look.flat_mat(0x28303b)
	var scr_m := BoxMesh.new()
	scr_m.size = Vector3(w * 0.68, h * 0.66, 0.04)
	var scr := MeshInstance3D.new()
	scr.mesh = scr_m
	scr.material_override = scr_mat
	scr.position = Vector3(-w * 0.08, h * 0.52, d * 0.5 + 0.01)
	g.add_child(scr)
	# Rabbit-ear antennas
	var ant_mat := Look.cel_mat(0xb8c0cc, { "surface": "glossy" })
	for s in [-1.0, 1.0]:
		var ac := CylinderMesh.new()
		ac.top_radius = 0.014
		ac.bottom_radius = 0.014
		ac.height = 0.52
		var an := Look.part(ac, ant_mat, { "line": false, "cast": false })
		an.position = Vector3(s * 0.16, h + 0.2, -d * 0.15)
		an.rotation.z = -s * 0.42
		g.add_child(an)
	MeshBuilder.contact_shadow(g, w, d)

	var tv_state := { "on": false }
	var on_land := func() -> void:
		if not tv_state["on"]:
			tv_state["on"] = true
			scr_mat.albedo_color = Color.WHITE
			scr_mat.albedo_texture = SkinPainter.tv_bird_tex()
			SoundSynth.play_tv_on()
	var on_leave := func() -> void:
		if tv_state["on"]:
			tv_state["on"] = false
			scr_mat.albedo_texture = null
			scr_mat.albedo_color = Look.hex(0x28303b)
			SoundSynth.play_tv_off()
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "on_land": on_land, "on_leave": on_leave }

static func _make_frigobar(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.15, 1.28)
	var d := rng.randf_range(1.08, 1.22)
	var h := rng.randf_range(1.32, 1.48)
	var cols := [0x88c9c4, 0xf2b5b5, 0xf5e8c7, 0xe8edf2]
	var col: int = cols[rng.randi() % cols.size()]
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.1, 3, 2), Look.cel_mat(col, { "surface": "enamel" })))
	var handle := BoxMesh.new()
	handle.size = Vector3(0.06, 0.32, 0.08)
	var hm := Look.part(handle, Look.cel_mat(0xd5dbe3, { "surface": "glossy" }), { "cast": false })
	hm.position = Vector3(w * 0.34, h * 0.72, d * 0.5 + 0.04)
	g.add_child(hm)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] } }

static func _make_olla(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := rng.randf_range(0.56, 0.66)
	var h := rng.randf_range(0.75, 0.9)
	g.add_child(Look.part(MeshBuilder.round_cyl(r * 1.08, h, 0.18, 28, r * 0.88), Look.cel_mat(0xb85a38, { "surface": "enamel" })))
	# Lid
	var lid := Look.part(MeshBuilder.round_cyl(r * 0.9, 0.1, 0.04, 24, r * 0.65), Look.cel_mat(0xa04b2c, { "surface": "enamel" }))
	lid.position.y = h - 0.02
	g.add_child(lid)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h + 0.08, "hit": { "r": r * 0.92 } }

static func _make_tapete(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var len_x := rng.randf_range(1.45, 1.65)
	var r := rng.randf_range(0.32, 0.38)
	var cols := [0xc84b4b, 0x3b7a9e, 0xd49a3a, 0x6f589e]
	var cyl := CylinderMesh.new()
	cyl.top_radius = r
	cyl.bottom_radius = r
	cyl.height = len_x
	var m := Look.part(cyl, Look.cel_mat(cols[rng.randi() % cols.size()], { "surface": "fabric" }))
	m.rotation.z = PI * 0.5
	m.position.y = r
	g.add_child(m)
	MeshBuilder.contact_shadow(g, len_x, r * 2.0)
	return { "g": g, "h": r * 2.0, "hit": { "box": [len_x * 0.5, r * 0.95] } }

static func _make_sillas(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.05
	var d := 1.05
	var n := rng.randi_range(2, 3)
	var col: int = [0xf0ece0, 0x52a87a, 0x4b89c4, 0xd96658][rng.randi() % 4]
	var seat_h := 0.52
	var step := 0.22
	var mat := Look.cel_mat(col, { "surface": "glossy" })
	for i in range(n):
		var ch := Node3D.new()
		ch.position.y = float(i) * step
		g.add_child(ch)
		var seat := Look.part(MeshBuilder.soft_box(w, 0.08, d, 0.03, 2, 1), mat)
		seat.position.y = seat_h - 0.08
		ch.add_child(seat)
		if i == 0:
			var leg_m := CylinderMesh.new()
			leg_m.top_radius = 0.04
			leg_m.bottom_radius = 0.05
			leg_m.height = seat_h
			for sx in [-0.42, 0.42]:
				for sz in [-0.42, 0.42]:
					var lg := Look.part(leg_m, mat, { "cast": false })
					lg.position = Vector3(sx, seat_h * 0.5, sz)
					ch.add_child(lg)
		var back := Look.part(MeshBuilder.soft_box(w * 0.9, 0.45, 0.06, 0.02, 2, 1), mat)
		back.position = Vector3(0.0, seat_h, -d * 0.45)
		ch.add_child(back)
	var top_h := float(n - 1) * step + seat_h
	# Seat cushion on top chair
	var cush := Look.part(MeshBuilder.soft_box(w * 0.82, 0.09, d * 0.78, 0.04, 2, 1), Look.cel_mat(0xe8457a, { "surface": "fabric" }))
	cush.position = Vector3(0.0, top_h, 0.02)
	g.add_child(cush)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": top_h + 0.09, "hit": { "box": [w * 0.48, d * 0.44] } }

static func _make_banco(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := rng.randf_range(0.46, 0.54)
	var h := rng.randf_range(1.15, 1.32)
	var wood := Look.cel_mat(0xc28a54)
	var top := Look.part(MeshBuilder.round_cyl(r, 0.1, 0.03, 24), wood)
	top.position.y = h - 0.1
	g.add_child(top)
	var leg_m := CylinderMesh.new()
	leg_m.top_radius = 0.04
	leg_m.bottom_radius = 0.045
	leg_m.height = h - 0.08
	for i in range(4):
		var a := float(i) * PI * 0.5 + PI * 0.25
		var lg := Look.part(leg_m, wood, { "cast": false })
		lg.position = Vector3(cos(a) * r * 0.62, (h - 0.08) * 0.5, sin(a) * r * 0.62)
		g.add_child(lg)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h, "hit": { "r": r } }

static func _make_garrafon(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.44
	var h := 1.15
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h * 0.78, 0.12, 24), Look.cel_mat(0x6ec6e8, { "surface": "glossy" })))
	var neck := Look.part(MeshBuilder.round_cyl(0.16, h * 0.26, 0.04, 18), Look.cel_mat(0x6ec6e8, { "surface": "glossy" }))
	neck.position.y = h * 0.74
	g.add_child(neck)
	var cap := Look.part(MeshBuilder.round_cyl(0.18, 0.08, 0.02, 18), Look.cel_mat(0x2f6fd6, { "surface": "glossy" }))
	cap.position.y = h - 0.04
	g.add_child(cap)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h + 0.04, "hit": { "r": 0.36 } }

static func _make_baul(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.48
	var d := 1.05
	var h := 0.85
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.07, 2, 2), Look.cel_mat(0x4b8bc9)))
	var lid := Look.part(MeshBuilder.soft_box(w + 0.06, 0.12, d + 0.06, 0.04, 2, 1), Look.cel_mat(0xf2b838))
	lid.position.y = h - 0.06
	g.add_child(lid)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h + 0.06, "hit": { "box": [w * 0.5, d * 0.5] } }

static func _make_sillon(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.55
	var d := 1.35
	var h := 0.76
	var col := 0x9c4a6b
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.14, 3, 2), Look.cel_mat(col, { "surface": "fabric" })))
	var back := Look.part(MeshBuilder.soft_box(w, 0.55, 0.34, 0.12, 2, 1), Look.cel_mat(col, { "surface": "fabric" }))
	back.position = Vector3(0.0, h - 0.08, -d * 0.38)
	g.add_child(back)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.48, d * 0.42] } }

static func _make_papel(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.52
	var h := 0.72
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.06, 24), Look.cel_mat(0xfaf8f5, { "surface": "fabric" })))
	var core := Look.part(MeshBuilder.round_cyl(0.16, 0.02, 0.01, 16), Look.cel_mat(0xc2986b), { "line": false, "cast": false })
	core.position.y = h
	g.add_child(core)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h, "hit": { "r": r } }

static func _make_galletas(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.68
	var h := 0.44
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.05, 28), Look.cel_mat(0x2858a8, { "surface": "enamel" })))
	var rim := Look.part(MeshBuilder.round_cyl(r + 0.03, 0.1, 0.03, 28), Look.cel_mat(0x3469bd, { "surface": "enamel" }))
	rim.position.y = h - 0.08
	g.add_child(rim)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h + 0.02, "hit": { "r": r } }

static func _make_buro(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.18
	var d := 1.05
	var h := 1.02
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.06, 2, 2), Look.cel_mat(0x9c6c46)))
	# Drawer that pops out on landing
	var drw := Look.part(MeshBuilder.soft_box(w * 0.82, 0.28, 0.08, 0.02, 2, 1), Look.cel_mat(0x825736))
	drw.position = Vector3(0.0, h * 0.6, d * 0.5)
	g.add_child(drw)
	MeshBuilder.contact_shadow(g, w, d)
	var st := { "t": 9.0 }
	var on_land := func() -> void: st["t"] = 0.0
	var tick := func(dt: float) -> void:
		if st["t"] > 2.5: return
		st["t"] += dt
		var tv: float = st["t"]
		var v := sin(tv / 0.2 * PI * 0.5) if tv < 0.2 else (1.0 if tv < 0.7 else maxf(0.0, 1.0 - (tv - 0.7) / 0.35))
		drw.position.z = d * 0.5 + 0.24 * v
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "on_land": on_land, "tick": tick }

static func _make_cubeta(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.58
	var h := 0.88
	g.add_child(Look.part(MeshBuilder.round_cyl(r * 1.12, h, 0.06, 24, r * 0.88), Look.cel_mat(0x3a94c9, { "surface": "glossy" })))
	MeshBuilder.contact_shadow(g, r * 2.2, r * 2.2, true)
	return { "g": g, "h": h, "hit": { "r": r * 0.9 } }

static func _make_pastel(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var tiers := [[0.76, 0.36, 0xfff0dc], [0.56, 0.32, 0xf7b2c4], [0.38, 0.28, 0xfff5e4]]
	var y := 0.0
	for t in tiers:
		var m := Look.part(MeshBuilder.round_cyl(t[0], t[1], 0.05, 24), Look.cel_mat(t[2], { "surface": "soft" }))
		m.position.y = y
		g.add_child(m)
		y += float(t[1]) - 0.02
	MeshBuilder.contact_shadow(g, 1.55, 1.55, true)
	return { "g": g, "h": y, "hit": { "r": 0.56 } }

static func _make_rascador(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var base := Look.part(MeshBuilder.soft_box(1.15, 0.14, 1.15, 0.04, 2, 1), Look.cel_mat(0xd8c3a5, { "surface": "fabric" }))
	g.add_child(base)
	var post := Look.part(MeshBuilder.round_cyl(0.18, 0.92, 0.03, 18), Look.cel_mat(0xc9a068))
	post.position.y = 0.12
	g.add_child(post)
	var top := Look.part(MeshBuilder.round_cyl(0.58, 0.12, 0.04, 24), Look.cel_mat(0xd8c3a5, { "surface": "fabric" }))
	top.position.y = 1.0
	g.add_child(top)
	MeshBuilder.contact_shadow(g, 1.2, 1.2)
	return { "g": g, "h": 1.12, "hit": { "r": 0.58 } }

static func _make_pecera(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.4
	var d := 0.95
	var h := 0.88
	g.add_child(Look.part(MeshBuilder.soft_box(w, h - 0.06, d, 0.04, 2, 1), Look.cel_mat(0x6ecce6, { "surface": "glossy" })))
	var board := Look.part(MeshBuilder.soft_box(w + 0.08, 0.08, d + 0.08, 0.02, 2, 1), Look.cel_mat(0x8c5e3c))
	board.position.y = h - 0.06
	g.add_child(board)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h + 0.02, "hit": { "box": [w * 0.5, d * 0.5] } }

static func _make_platos(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.58
	var y := 0.0
	for i in range(6):
		var pl := Look.part(MeshBuilder.round_cyl(r, 0.1, 0.04, 24), Look.cel_mat(0xf7f5ef if i % 2 == 0 else 0xe5edf5, { "surface": "enamel" }))
		pl.position = Vector3(sin(float(i) * 1.3) * 0.03, y, cos(float(i) * 1.7) * 0.03)
		g.add_child(pl)
		y += 0.095
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": y, "hit": { "r": r } }

# ==============================================================================
# LIVING PIECES (17 interactive mechanics!)
# ==============================================================================

static func _make_almohada(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.48
	var d := 1.48
	var h := 0.42
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.18, 4, 2), Look.cel_mat(0x7c9ad9, { "surface": "fabric" })))
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "magnet": 0.46, "soft": 0.24 }

static func _make_gelatina(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.72
	var h := 0.62
	var body := Look.part(MeshBuilder.round_cyl(r, h, 0.16, 28, r * 0.74), Look.cel_mat(0xf25278, { "surface": "glossy" }))
	g.add_child(body)
	var plate := Look.part(MeshBuilder.round_cyl(r * 1.2, 0.06, 0.02, 28), Look.cel_mat(0xfaf8f2, { "surface": "enamel" }))
	g.add_child(plate)
	MeshBuilder.contact_shadow(g, r * 2.3, r * 2.3, true)
	var wob := { "t": 9.0 }
	var start_fn := func() -> void:
		wob["t"] = 0.0
		SoundSynth.play_sfx("boing")
	var tick := func(dt: float) -> void:
		if wob["t"] > 2.2: return
		wob["t"] += dt
		var tv: float = wob["t"]
		var s := 0.24 * exp(-tv * 3.5) * sin(tv * 18.0)
		body.scale = Vector3(1.0 + s, maxf(0.65, 1.0 - s * 1.4), 1.0 + s)
	return { "g": g, "h": h, "hit": { "r": r * 0.85 }, "bounce": true, "start": start_fn, "tick": tick }

static func _make_fragil(_rng: RandomNumberGenerator, _env: Dictionary) -> Dictionary:
	var g := Node3D.new()
	var w := 1.45
	var d := 1.3
	var h := 0.92
	g.add_child(Look.part(MeshBuilder.soft_box(w, h - 0.04, d, 0.05, 3, 2), Look.cel_mat(0xd9a066)))
	# Dark interior recess
	var inner_m := BoxMesh.new()
	inner_m.size = Vector3(w * 0.92, 0.04, d * 0.92)
	var inner := Look.part(inner_m, Look.cel_mat(0x5a3820), { "line": false, "cast": false })
	inner.position.y = h - 0.03
	g.add_child(inner)
	# Two hinged flaps + red fragile tape
	var flap_l := Node3D.new()
	flap_l.position = Vector3(-w * 0.48, h - 0.02, 0.0)
	g.add_child(flap_l)
	var fl_m := Look.part(MeshBuilder.soft_box(w * 0.48, 0.04, d * 0.96, 0.01, 1, 1), Look.cel_mat(0xd9a066))
	fl_m.position.x = w * 0.24
	flap_l.add_child(fl_m)
	var flap_r := Node3D.new()
	flap_r.position = Vector3(w * 0.48, h - 0.02, 0.0)
	g.add_child(flap_r)
	var fr_m := Look.part(MeshBuilder.soft_box(w * 0.48, 0.04, d * 0.96, 0.01, 1, 1), Look.cel_mat(0xd9a066))
	fr_m.position.x = -w * 0.24
	flap_r.add_child(fr_m)
	var tape_m := BoxMesh.new()
	tape_m.size = Vector3(0.24, 0.018, d * 0.98)
	var tape_node := Look.part(tape_m, Look.cel_mat(0xd9483b), { "line": false, "cast": false })
	tape_node.position = Vector3(0.0, h + 0.02, 0.0)
	g.add_child(tape_node)
	MeshBuilder.contact_shadow(g, w, d)

	var p := { "g": g, "h": h + 0.02, "hit": { "box": [w * 0.5, d * 0.5] }, "opened": false, "sunk": false }
	var st := { "active": false, "t": 0.0, "ripped": false }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		var tv: float = st["t"]
		if tv < 1.35:
			var u := tv / 1.35
			tape_node.scale.z = maxf(0.01, 1.0 - u)
			tape_node.position.z = -d * 0.48 * u
			if not st["ripped"] and tv > 0.25:
				st["ripped"] = true
				SoundSynth.play_sfx("rip")
		elif not p["opened"]:
			p["opened"] = true
			tape_node.visible = false
			SoundSynth.play_sfx("open")
		else:
			var ou := minf(1.0, (tv - 1.35) / 0.22)
			flap_l.rotation.z = ou * 1.9
			flap_r.rotation.z = -ou * 1.9
	return p

static func _make_libro(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.65
	var d := 1.25
	var h := 0.36
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.04, 2, 1), Look.cel_mat(0x9e3a3a)))
	var pages := Look.part(MeshBuilder.soft_box(w * 0.92, h * 0.72, d * 0.9, 0.02, 2, 1), Look.cel_mat(0xfcf5e3))
	pages.position.y = 0.06
	g.add_child(pages)
	# Hinged left cover that slams shut after countdown
	var cover_hinge := Node3D.new()
	cover_hinge.position = Vector3(0.0, h, 0.0)
	g.add_child(cover_hinge)
	var cov := Look.part(MeshBuilder.soft_box(w * 0.5, 0.05, d, 0.02, 1, 1), Look.cel_mat(0x9e3a3a))
	cov.position.x = -w * 0.25
	cover_hinge.add_child(cov)
	MeshBuilder.contact_shadow(g, w, d)

	var p := { "g": g, "h": h + 0.04, "hit": { "box": [w * 0.5, d * 0.5] }, "closed": false, "thrown": false }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		var tv: float = st["t"]
		if tv < 1.3:
			cover_hinge.rotation.z = -0.18 * sin(tv * 12.0) * (tv / 1.3)
		elif not p["closed"]:
			p["closed"] = true
			cover_hinge.rotation.z = -PI + 0.08
			SoundSynth.play_sfx("clap")
	return p

static func _make_hielo(_rng: RandomNumberGenerator) -> Dictionary:
	# Melting ice block with orange fish inside (synced with upstream 56c7743!)
	var g := Node3D.new()
	var w := 1.48
	var d := 1.35
	var h := 0.76
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.1, 3, 2), Look.cel_mat(0xa8e2f8, { "surface": "glossy" })))
	# Little fish frozen near top
	var fish := Look.part(MeshBuilder.soft_box(0.34, 0.12, 0.16, 0.05, 1, 1), Look.cel_mat(0xf28b38), { "line": false, "cast": false })
	fish.position = Vector3(0.1, h * 0.55, 0.0)
	g.add_child(fish)
	MeshBuilder.contact_shadow(g, w, d)
	var on_land := func() -> void: SoundSynth.play_ice()
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "slide": 0.85, "on_land": on_land }

static func _make_charola(_rng: RandomNumberGenerator, env: Dictionary) -> Dictionary:
	var g := Node3D.new()
	var base := Look.part(MeshBuilder.round_cyl(0.65, 0.72, 0.06, 24), Look.cel_mat(0x8a5a3a))
	g.add_child(base)
	var spin := Node3D.new()
	spin.position.y = 0.72
	g.add_child(spin)
	var tray := Look.part(MeshBuilder.round_cyl(0.92, 0.12, 0.04, 32), Look.cel_mat(0xc98f54))
	spin.add_child(tray)
	# Clay jarrito on the edge so rotation is visually obvious
	var jar := Look.part(MeshBuilder.round_cyl(0.1, 0.2, 0.03, 14), Look.cel_mat(0xc4643a, { "surface": "enamel" }), { "cast": false })
	jar.position = Vector3(0.68, 0.12, 0.0)
	spin.add_child(jar)
	MeshBuilder.contact_shadow(g, 1.6, 1.6, true)

	var p := { "g": g, "h": 0.84, "hit": { "r": 0.92 }, "aim": true, "hold": false }
	p["tick"] = func(dt: float) -> void:
		if p["hold"]: return
		var da := 1.5 * dt
		spin.rotation.y += da
		if env.has("carry"): env["carry"].call(p, da)
	return p

static func _make_silla_oficina(_rng: RandomNumberGenerator, env: Dictionary) -> Dictionary:
	var g := Node3D.new()
	var pole := Look.part(MeshBuilder.round_cyl(0.08, 0.62, 0.02, 14), Look.cel_mat(0x3a3e4a, { "surface": "glossy" }))
	g.add_child(pole)
	var spin := Node3D.new()
	spin.position.y = 0.62
	g.add_child(spin)
	var seat := Look.part(MeshBuilder.soft_box(1.12, 0.16, 1.08, 0.07, 2, 2), Look.cel_mat(0x3b6fa8, { "surface": "fabric" }))
	spin.add_child(seat)
	var back := Look.part(MeshBuilder.soft_box(1.02, 0.56, 0.14, 0.06, 2, 1), Look.cel_mat(0x3b6fa8, { "surface": "fabric" }))
	back.position = Vector3(0.0, 0.12, -0.48)
	spin.add_child(back)
	MeshBuilder.contact_shadow(g, 1.2, 1.2, true)

	var p := { "g": g, "h": 0.78, "hit": { "r": 0.62 }, "aim": true, "hold": false }
	var st := { "w": 0.0 }
	p["start"] = func() -> void:
		st["w"] = 2.6
		SoundSynth.play_sfx("spin")
	p["tick"] = func(dt: float) -> void:
		if p["hold"]: return
		if st["w"] > 0.02:
			var da: float = st["w"] * dt
			spin.rotation.y += da
			st["w"] *= exp(-dt * 0.45)
			if env.has("carry"): env["carry"].call(p, da)
	return p

static func _make_globo(_rng: RandomNumberGenerator, _env: Dictionary) -> Dictionary:
	var g := Node3D.new()
	var w := 1.22
	var d := 1.15
	var h := 0.72
	var crate := Node3D.new()
	g.add_child(crate)
	crate.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.06, 2, 1), Look.cel_mat(0xd9a066)))
	var balloons: Array[MeshInstance3D] = []
	var bcols := [0xe8496a, 0x4fa3d9, 0xf2c14e]
	for i in range(3):
		var sp := SphereMesh.new()
		sp.radius = 0.24
		sp.height = 0.56
		var bm := Look.part(sp, Look.cel_mat(bcols[i], { "surface": "glossy" }), { "cast": false })
		var ang := float(i) * TAU / 3.0
		bm.position = Vector3(cos(ang) * 0.24, h + 0.95, sin(ang) * 0.24)
		crate.add_child(bm)
		balloons.append(bm)
	MeshBuilder.contact_shadow(g, w, d)

	var p := { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "state": "idle", "lift": 0.0 }
	p["boost"] = func() -> float: return 1.0 + clampf(float(p["lift"]) * 0.22, 0.0, 0.35)
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		p["state"] = "rise"
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		var tv: float = st["t"]
		if tv < 2.4:
			p["lift"] = minf(1.3, tv * 0.55)
			crate.position.y = float(p["lift"])
			p["h"] = h + float(p["lift"])
		elif p["state"] == "rise":
			p["state"] = "pop"
			for bm in balloons: bm.visible = false
			SoundSynth.play_sfx("pop")
		elif p["state"] == "pop" or p["state"] == "falling":
			p["state"] = "falling"
			p["lift"] = maxf(0.0, float(p["lift"]) - dt * 5.5)
			crate.position.y = float(p["lift"])
			p["h"] = h + float(p["lift"])
			if float(p["lift"]) <= 0.01:
				p["state"] = "down"
	return p

static func _make_ventilador(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.72
	var h := 0.42
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.08, 28), Look.cel_mat(0x4b93b8, { "surface": "glossy" })))
	var blades := Node3D.new()
	blades.position.y = h - 0.04
	g.add_child(blades)
	for i in range(4):
		var bm := BoxMesh.new()
		bm.size = Vector3(r * 1.4, 0.03, 0.16)
		var b := Look.part(bm, Look.cel_mat(0xdfe6ee), { "line": false, "cast": false })
		b.rotation.y = float(i) * PI * 0.25
		blades.add_child(b)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	var p := { "g": g, "h": h, "hit": { "r": r }, "lifts": true, "riding": false }
	p["boost"] = func() -> float: return 1.28
	p["tick"] = func(dt: float) -> void: blades.rotation.y += dt * (14.0 if p["riding"] else 5.0)
	return p

static func _make_tostador(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.22
	var d := 0.88
	var h := 0.74
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.1, 3, 2), Look.cel_mat(0xd8dde5, { "surface": "glossy" })))
	var toast := Look.part(MeshBuilder.soft_box(w * 0.7, 0.16, d * 0.5, 0.04, 1, 1), Look.cel_mat(0xd99b4a))
	toast.position.y = h - 0.04
	g.add_child(toast)
	MeshBuilder.contact_shadow(g, w, d)
	var p := { "g": g, "h": h + 0.1, "hit": { "box": [w * 0.5, d * 0.5] }, "fired": false, "launched": false }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		SoundSynth.play_sfx("toast")
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		if st["t"] > 1.05 and not p["fired"]:
			p["fired"] = true
			toast.position.y = h + 0.28
			SoundSynth.play_sfx("boing")
	return p

static func _make_sorpresa(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.12
	var h := 0.96
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, w, 0.06, 2, 1), Look.cel_mat(0xd94858)))
	var lid := Look.part(MeshBuilder.soft_box(w + 0.04, 0.08, w + 0.04, 0.02, 1, 1), Look.cel_mat(0xf2c14e))
	lid.position.y = h
	g.add_child(lid)
	MeshBuilder.contact_shadow(g, w, w)
	var p := { "g": g, "h": h + 0.08, "hit": { "box": [w * 0.5, w * 0.5] }, "fired": false, "launched": false }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		SoundSynth.play_sfx("crank")
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		if st["t"] > 1.25 and not p["fired"]:
			p["fired"] = true
			lid.position.y = h + 0.35
			SoundSynth.play_sfx("boing")
	return p

static func _make_hamaca(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var deck := Node3D.new()
	deck.position.y = 0.62
	g.add_child(deck)
	var bed := Look.part(MeshBuilder.soft_box(1.48, 0.14, 0.95, 0.06, 2, 1), Look.cel_mat(0xe8724a, { "surface": "fabric" }))
	deck.add_child(bed)
	MeshBuilder.contact_shadow(g, 1.8, 1.0)
	var st := { "t": 0.0 }
	var p := { "g": g, "h": 0.76, "hit": { "box": [0.74, 0.48] }, "deck": deck, "move": true, "space": [1.1, 0.65] }
	p["tick"] = func(dt: float) -> void:
		st["t"] += dt
		deck.position.z = sin(st["t"] * 1.9) * 0.42
	return p

static func _make_estambre(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var deck := Node3D.new()
	g.add_child(deck)
	var r := 0.58
	var sp := SphereMesh.new()
	sp.radius = r
	sp.height = r * 2.0
	var ball := Look.part(sp, Look.cel_mat(0xe04f7a, { "surface": "fabric" }))
	ball.position.y = r
	deck.add_child(ball)
	MeshBuilder.contact_shadow(g, 1.3, 1.3, true)
	var st := { "t": 0.0 }
	var p := { "g": g, "h": r * 2.0, "hit": { "r": r }, "deck": deck, "move": true, "space": [0.75, 1.05] }
	p["tick"] = func(dt: float) -> void:
		st["t"] += dt
		var z := sin(st["t"] * 1.8) * 0.45
		deck.position.z = z
		ball.rotation.x = z / r
	return p

static func _make_presion(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.62
	var h := 0.84
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.08, 24), Look.cel_mat(0xc8cfd8, { "surface": "glossy" })))
	var valve := Look.part(MeshBuilder.round_cyl(0.08, 0.14, 0.02, 12), Look.cel_mat(0x2a2e38))
	valve.position.y = h
	g.add_child(valve)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	var p := { "g": g, "h": h, "hit": { "r": r }, "blow": false, "puff": 0, "side": 1.0 }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		p["puff"] = 0
		p["blow"] = false
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		var tv: float = st["t"]
		var next_p := int(floorf(tv / 0.6))
		if next_p > int(p["puff"]) and next_p <= 3:
			p["puff"] = next_p
			SoundSynth.play_sfx("hiss")
			if next_p >= 3:
				p["blow"] = true
	return p

static func _make_despertador(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var r := 0.56
	var h := 0.72
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.08, 24), Look.cel_mat(0xe04848, { "surface": "glossy" })))
	for s in [-1.0, 1.0]:
		var bell := Look.part(MeshBuilder.round_cyl(0.18, 0.12, 0.04, 16), Look.cel_mat(0xf2c14e, { "surface": "glossy" }), { "cast": false })
		bell.position = Vector3(s * 0.34, h, 0.0)
		g.add_child(bell)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	var p := { "g": g, "h": h, "hit": { "r": r }, "kick": false, "side": 1.0 }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		SoundSynth.play_sfx("ring")
	p["tick"] = func(dt: float) -> void:
		if not st["active"]: return
		st["t"] += dt
		if st["t"] < 1.35:
			g.rotation.z = sin(st["t"] * 38.0) * 0.08
		else:
			g.rotation.z = 0.0
			p["kick"] = true
	return p

static func _make_tren(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	# Track rails
	for sz in [-0.36, 0.36]:
		var rm := BoxMesh.new()
		rm.size = Vector3(2.4, 0.04, 0.06)
		var rnode := Look.part(rm, Look.cel_mat(0x7a5234), { "line": false, "cast": false })
		rnode.position = Vector3(0.0, 0.02, sz)
		g.add_child(rnode)
	var deck := Node3D.new()
	g.add_child(deck)
	var car := Look.part(MeshBuilder.soft_box(1.18, 0.72, 0.88, 0.06, 2, 1), Look.cel_mat(0x3a88c9))
	car.position.y = 0.08
	deck.add_child(car)
	MeshBuilder.contact_shadow(g, 2.2, 0.95)
	var st := { "t": 0.0 }
	var p := { "g": g, "h": 0.8, "hit": { "box": [0.59, 0.44] }, "deck": deck, "move": true, "space": [1.25, 0.65] }
	p["tick"] = func(dt: float) -> void:
		st["t"] += dt
		deck.position.x = sin(st["t"] * 1.6) * 0.58
	return p

static func _make_aspiradora(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var deck := Node3D.new()
	g.add_child(deck)
	var r := 0.66
	var h := 0.24
	deck.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.06, 28), Look.cel_mat(0x2e3240, { "surface": "glossy" })))
	var led := Look.part(MeshBuilder.round_cyl(0.08, 0.03, 0.01, 12), Look.flat_mat(0xffaa2b), { "line": false, "cast": false })
	led.position = Vector3(0.0, h, 0.22)
	deck.add_child(led)
	MeshBuilder.contact_shadow(g, r * 2.2, r * 2.2, true)
	var p := { "g": g, "h": h, "hit": { "r": r }, "deck": deck, "move": true, "aim": true, "hold": false }
	p["tick"] = func(dt: float) -> void:
		if p["hold"]: return
		deck.rotation.y += dt * 1.4
	return p
