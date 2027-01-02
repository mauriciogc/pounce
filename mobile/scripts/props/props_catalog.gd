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
	return intro_order()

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
	var pal := [0x8e60c4, 0xf2b848, 0xfaf3e0]
	var n := 3
	var y := 0.0
	var tw := 1.48
	var td := 1.06
	for i in range(n):
		var w := 1.48 - float(i) * 0.04
		var d := 1.06 - float(i) * 0.03
		var t := 0.17
		var bk := Node3D.new()
		bk.position.y = y
		bk.rotation.y = rng.randf_range(-0.07, 0.07)
		g.add_child(bk)
		if i == n - 1:
			var smat := Look.cel_mat(0xffffff, { "surface": "fabric", "map": SkinPainter.sarape_tex(rng.randi()) })
			smat.set_meta("base_color", Look.hex(0xfaf3e0))
			bk.add_child(Look.part(MeshBuilder.soft_box(w, t, d, t * 0.42, 3, 2), smat))
		else:
			bk.add_child(Look.part(MeshBuilder.soft_box(w, t, d, t * 0.42, 2, 2), Look.cel_mat(pal[i % pal.size()], { "surface": "fabric" })))
		y += t - 0.01
		tw = w
		td = d
	MeshBuilder.contact_shadow(g, 1.5, 1.05)
	return { "g": g, "h": y, "hit": { "box": [tw * 0.5, td * 0.5] } }

static func _make_estufa(rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := rng.randf_range(1.28, 1.42)
	var d := rng.randf_range(1.18, 1.32)
	var h := rng.randf_range(1.20, 1.32)
	# Warm cream-peach enamel stove body matching PWA
	g.add_child(Look.part(MeshBuilder.soft_box(w, h - 0.06, d, 0.06, 3, 2), Look.cel_mat(0xf2be78, { "surface": "enamel" })))
	# Dark charcoal stove top plate
	var top_p := Look.part(MeshBuilder.soft_box(w + 0.02, 0.07, d + 0.02, 0.02, 2, 1), Look.cel_mat(0x282a36, { "surface": "glossy" }))
	top_p.position.y = h - 0.06
	g.add_child(top_p)
	# 4 Burners + grates on dark top
	var b_mat := Look.cel_mat(0x1a1c24, { "surface": "glossy" })
	var b_cyl := CylinderMesh.new()
	b_cyl.top_radius = 0.16
	b_cyl.bottom_radius = 0.17
	b_cyl.height = 0.04
	for sx in [-0.30, 0.30]:
		for sz in [-0.26, 0.26]:
			var br := Look.part(b_cyl, b_mat, { "cast": false })
			br.position = Vector3(sx, h + 0.02, sz)
			g.add_child(br)
	# 4 Front control knobs
	var k_cyl := CylinderMesh.new()
	k_cyl.top_radius = 0.042
	k_cyl.bottom_radius = 0.042
	k_cyl.height = 0.04
	for kx in [-0.36, -0.12, 0.12, 0.36]:
		var kn := Look.part(k_cyl, b_mat, { "line": false, "cast": false })
		kn.rotation.x = PI * 0.5
		kn.position = Vector3(kx, h - 0.18, d * 0.5 + 0.02)
		g.add_child(kn)
	# Oven door hinged at bottom that pops open on landing
	var dh := h * 0.58
	var hinge := Node3D.new()
	hinge.position = Vector3(0.0, 0.08, d * 0.5 + 0.02)
	g.add_child(hinge)
	var door := Look.part(MeshBuilder.soft_box(w * 0.84, dh, 0.05, 0.02, 2, 1), Look.cel_mat(0xe8b26a, { "surface": "soft" }))
	door.position = Vector3(0.0, 0.0, 0.02)
	hinge.add_child(door)
	var win_m := BoxMesh.new()
	win_m.size = Vector3(w * 0.58, dh * 0.52, 0.03)
	var win := Look.part(win_m, Look.cel_mat(0x6da2d4, { "surface": "soft" }), { "cast": false })
	win.position = Vector3(0.0, dh * 0.46, 0.055)
	hinge.add_child(win)
	var bar_m := CylinderMesh.new()
	bar_m.top_radius = 0.024
	bar_m.bottom_radius = 0.024
	bar_m.height = w * 0.62
	var bar := Look.part(bar_m, Look.cel_mat(0xdce2ea, { "surface": "glossy" }), { "cast": false })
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
	# Round woven wicker laundry basket with folded pink/yellow towels & side handles (matching PWA!)
	var g := Node3D.new()
	var r := rng.randf_range(0.64, 0.74)
	var h := rng.randf_range(0.56, 0.66)
	var wmat := Look.cel_mat(0xffffff, { "surface": "fabric", "map": SkinPainter.wicker_tex() })
	wmat.set_meta("base_color", Look.hex(0xd4a46a))
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.09, 28, r * 0.86), wmat))
	# Side rope handles
	var hmat := Look.cel_mat(0x7ca2c4, { "surface": "fabric" })
	for sx in [-1.0, 1.0]:
		var tm := TorusMesh.new()
		tm.inner_radius = 0.07
		tm.outer_radius = 0.11
		var hm := Look.part(tm, hmat, { "cast": false })
		hm.position = Vector3(sx * (r * 0.94), h * 0.72, 0.0)
		hm.rotation.y = PI * 0.5
		g.add_child(hm)
	# Folded colorful towels on top
	var cols := [0xf6d58e, 0xf492ae, 0xfaf5eb]
	var top_y := h - 0.03
	for i in range(3):
		var tw := r * (1.25 - float(i) * 0.12)
		var td := r * (0.95 - float(i) * 0.10)
		var th := 0.10
		var tow := Look.part(MeshBuilder.soft_box(tw, th, td, 0.04, 2, 1), Look.cel_mat(cols[i % cols.size()], { "surface": "fabric" }))
		tow.position = Vector3(0.0, top_y, 0.0)
		tow.rotation.y = 0.15 * float(i - 1)
		g.add_child(tow)
		top_y += th - 0.015
	MeshBuilder.contact_shadow(g, r * 2.1, r * 2.1, true)
	return { "g": g, "h": top_y, "hit": { "r": r * 0.96 } }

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
	# Bright retro red CRT TV with bird channel that turns ON when landed on (matching PWA!)
	var g := Node3D.new()
	var w := rng.randf_range(1.22, 1.38)
	var d := rng.randf_range(1.02, 1.15)
	var h := rng.randf_range(0.92, 1.05)
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.09, 3, 2), Look.cel_mat(0xe0463c, { "surface": "glossy" })))
	var scr_mat := Look.flat_mat(0x28303b)
	var scr_m := BoxMesh.new()
	scr_m.size = Vector3(w * 0.66, h * 0.66, 0.04)
	var scr := MeshInstance3D.new()
	scr.mesh = scr_m
	scr.material_override = scr_mat
	scr.position = Vector3(-w * 0.08, h * 0.52, d * 0.5 + 0.01)
	g.add_child(scr)
	# Two little cream knobs on right side of front
	var kn_m := CylinderMesh.new()
	kn_m.top_radius = 0.042
	kn_m.bottom_radius = 0.042
	kn_m.height = 0.04
	for ky in [h * 0.68, h * 0.48]:
		var kn := Look.part(kn_m, Look.cel_mat(0xfaf4e4, { "surface": "glossy" }), { "line": false, "cast": false })
		kn.rotation.x = PI * 0.5
		kn.position = Vector3(w * 0.36, ky, d * 0.5 + 0.015)
		g.add_child(kn)
	# Silver rabbit-ear antennas
	var ant_mat := Look.cel_mat(0xd5dce6, { "surface": "glossy" })
	for s in [-1.0, 1.0]:
		var ac := CylinderMesh.new()
		ac.top_radius = 0.016
		ac.bottom_radius = 0.016
		ac.height = 0.56
		var an := Look.part(ac, ant_mat, { "line": false, "cast": false })
		an.position = Vector3(s * 0.16, h + 0.22, -d * 0.15)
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

static func _make_baul(_rng: RandomNumberGenerator) -> Dictionary:
	var g := Node3D.new()
	var w := 1.45
	var d := 0.90
	var h := 0.72
	var bmat := Look.cel_mat(0xffffff, { "map": SkinPainter.baul_tex() })
	bmat.set_meta("base_color", Look.hex(0x3d8fb5))
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.06, 2, 2), bmat))
	var lid := Look.part(MeshBuilder.soft_box(w + 0.06, 0.16, d + 0.06, 0.06, 2, 1), Look.cel_mat(0x2f6f9f))
	lid.position.y = h - 0.02
	g.add_child(lid)
	var gold := Look.cel_mat(0xe8c66a, { "surface": "glossy" })
	for sx in [-0.45, 0.45]:
		var strap := Look.part(MeshBuilder.soft_box(0.08, h + 0.16, d + 0.08, 0.02, 1, 1), gold, { "line": false, "cast": false })
		strap.position.x = sx
		g.add_child(strap)
	var latch := Look.part(MeshBuilder.soft_box(0.16, 0.20, 0.04, 0.02, 1, 1), gold, { "cast": false })
	latch.position = Vector3(0.0, h - 0.22, d * 0.5 + 0.02)
	g.add_child(latch)
	# Red bouncy ball sitting beside the toy chest
	var ball_m := SphereMesh.new()
	ball_m.radius = 0.15
	ball_m.height = 0.30
	var bm := Look.part(ball_m, Look.cel_mat(0xd9483b, { "surface": "glossy" }), { "cast": false })
	bm.position = Vector3(0.52, 0.15, 0.62)
	g.add_child(bm)
	MeshBuilder.contact_shadow(g, w, d)
	return { "g": g, "h": h + 0.14, "hit": { "box": [0.62, 0.38] } }

static func _make_sillon(_rng: RandomNumberGenerator) -> Dictionary:
	# Grandma's flowered armchair with wooden legs, puffy seat cushion, armrests, lace & TV remote!
	var g := Node3D.new()
	var cloth := Look.cel_mat(0xffffff, { "surface": "fabric", "map": SkinPainter.floral_tex() })
	cloth.set_meta("base_color", Look.hex(0xe9a38f))
	var wood := Look.cel_mat(0x7a4a2a)
	var leg_m := CylinderMesh.new()
	leg_m.top_radius = 0.055
	leg_m.bottom_radius = 0.042
	leg_m.height = 0.28
	for pt in [Vector2(-0.62, 0.5), Vector2(0.62, 0.5), Vector2(-0.62, -0.62), Vector2(0.62, -0.62)]:
		var lg := Look.part(leg_m, wood, { "cast": false })
		lg.position = Vector3(pt.x, 0.14, pt.y)
		g.add_child(lg)
	var base := Look.part(MeshBuilder.soft_box(1.5, 0.40, 1.35, 0.14, 2, 2), cloth)
	base.position = Vector3(0.0, 0.26, -0.06)
	g.add_child(base)
	var cushion := Look.part(MeshBuilder.soft_box(1.2, 0.22, 1.05, 0.10, 2, 2), cloth)
	cushion.position = Vector3(0.0, 0.62, 0.06)
	g.add_child(cushion)
	var back := Look.part(MeshBuilder.soft_box(1.5, 0.90, 0.32, 0.14, 2, 1), cloth)
	back.position = Vector3(0.0, 0.62, -0.60)
	g.add_child(back)
	for sx in [-0.66, 0.66]:
		var arm := Look.part(MeshBuilder.soft_box(0.26, 0.50, 1.30, 0.12, 2, 1), cloth)
		arm.position = Vector3(sx, 0.62, -0.04)
		g.add_child(arm)
	var lace := Look.part(MeshBuilder.soft_box(0.70, 0.025, 0.30, 0.01, 1, 1), Look.cel_mat(0xfffbf0, { "surface": "fabric" }), { "cast": false })
	lace.position = Vector3(0.0, 1.50, -0.58)
	lace.rotation.x = -0.3
	g.add_child(lace)
	var rem := Look.part(MeshBuilder.soft_box(0.09, 0.035, 0.28, 0.015, 1, 1), Look.cel_mat(0x3a3540, { "surface": "glossy" }), { "cast": false })
	rem.position = Vector3(0.42, 0.83, 0.30)
	rem.rotation = Vector3(-0.1, 0.3, 0.35)
	g.add_child(rem)
	MeshBuilder.contact_shadow(g, 1.5, 1.35)
	return { "g": g, "h": 0.84, "hit": { "box": [0.52, 0.46] } }

static func _make_papel(_rng: RandomNumberGenerator) -> Dictionary:
	# 12-pack of toilet paper rolls in translucent blue wrap + pink SUAVECITO band!
	var g := Node3D.new()
	var R := 0.22
	var H := 0.48
	var roll_m := Look.cel_mat(0xfdfcf8, { "surface": "fabric" })
	var core_m := Look.cel_mat(0xc9a27a)
	for L in range(2):
		for i in range(3):
			for j in range(2):
				var x := (float(i) - 1.0) * R * 2.0
				var z := (float(j) - 0.5) * R * 2.0
				var y := float(L) * H
				var rl := Look.part(MeshBuilder.round_cyl(R, H, 0.05, 16), roll_m, { "cast": false })
				rl.position = Vector3(x, y, z)
				g.add_child(rl)
				if L == 1:
					var cr := Look.part(MeshBuilder.round_cyl(0.065, 0.012, 0.004, 12), core_m, { "line": false, "cast": false })
					cr.position = Vector3(x, y + H, z)
					g.add_child(cr)
	var wrap := Look.part(MeshBuilder.soft_box(R * 6.0 + 0.05, H * 2.0 + 0.03, R * 4.0 + 0.05, 0.09, 2, 1), Look.cel_mat(0xd9ecff, { "surface": "glossy", "transparent": true, "opacity": 0.30 }), { "cast": false })
	g.add_child(wrap)
	var band_m := PlaneMesh.new()
	band_m.size = Vector2(1.10, 0.26)
	var band := MeshInstance3D.new()
	band.mesh = band_m
	band.material_override = Look.flat_mat(0xffffff, { "map": SkinPainter.suavecito_tex() })
	band.rotation.x = PI * 0.5
	band.position = Vector3(0.0, 0.58, R * 2.0 + 0.04)
	g.add_child(band)
	MeshBuilder.contact_shadow(g, R * 6.0, R * 4.0)
	return { "g": g, "h": H * 2.0 + 0.02, "hit": { "box": [0.60, 0.40] } }

static func _make_galletas(_rng: RandomNumberGenerator) -> Dictionary:
	# Royal-blue Danish cookie tin with painted cookie lid, gold band & sewing measuring tape peeking out!
	var g := Node3D.new()
	var r := 0.72
	var h := 0.42
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.03, 32), Look.cel_mat(0x23427a, { "surface": "soft" })))
	var lid := Look.part(MeshBuilder.round_cyl(r + 0.03, 0.09, 0.03, 32), Look.cel_mat(0x23427a, { "surface": "soft" }))
	lid.position.y = h - 0.02
	g.add_child(lid)
	var top_d := CylinderMesh.new()
	top_d.top_radius = r - 0.01
	top_d.bottom_radius = r - 0.01
	top_d.height = 0.01
	var top_m := MeshInstance3D.new()
	top_m.mesh = top_d
	top_m.material_override = Look.flat_mat(0xffffff, { "map": SkinPainter.cookie_lid_tex() })
	top_m.position.y = h + 0.072
	g.add_child(top_m)
	var band_t := TorusMesh.new()
	band_t.inner_radius = r - 0.005
	band_t.outer_radius = r + 0.015
	var bm := Look.part(band_t, Look.cel_mat(0xe8c66a, { "surface": "glossy" }), { "line": false, "cast": false })
	bm.position.y = 0.14
	g.add_child(bm)
	# Yellow sewing measuring tape hanging out from under lid
	var tape_m := BoxMesh.new()
	tape_m.size = Vector3(0.055, 0.34, 0.012)
	var tp := Look.part(tape_m, Look.cel_mat(0xf2c14e), { "cast": false })
	tp.position = Vector3(r * 0.78, h - 0.16, r * 0.64)
	tp.rotation.y = 0.9
	g.add_child(tp)
	MeshBuilder.contact_shadow(g, r * 2.0, r * 2.0, true)
	return { "g": g, "h": h + 0.07, "hit": { "r": 0.62 } }

static func _make_buro(_rng: RandomNumberGenerator) -> Dictionary:
	# Honey-wood bedside table with sliding drawer, white doily & wobbling table lamp!
	var g := Node3D.new()
	var w := 0.98
	var d := 0.88
	var h := 0.90
	var wood_m := Look.cel_mat(0xffffff, { "map": SkinPainter.wood_tex(0xd6a26e) })
	wood_m.set_meta("base_color", Look.hex(0xd6a26e))
	var leg_m := CylinderMesh.new()
	leg_m.top_radius = 0.05
	leg_m.bottom_radius = 0.045
	leg_m.height = 0.16
	for sx in [-0.38, 0.38]:
		for sz in [-0.33, 0.33]:
			var lg := Look.part(leg_m, Look.cel_mat(0x6d4122), { "cast": false })
			lg.position = Vector3(sx, 0.08, sz)
			g.add_child(lg)
	var body := Look.part(MeshBuilder.soft_box(w, h - 0.14, d, 0.06, 2, 2), wood_m)
	body.position.y = 0.14
	g.add_child(body)
	# Sliding drawer with gold knob
	var drw := Node3D.new()
	drw.position = Vector3(0.0, 0.52, d * 0.5)
	g.add_child(drw)
	drw.add_child(Look.part(MeshBuilder.soft_box(w - 0.16, 0.28, 0.06, 0.02, 2, 1), wood_m))
	var knob_m := SphereMesh.new()
	knob_m.radius = 0.045
	knob_m.height = 0.09
	var kn := Look.part(knob_m, Look.cel_mat(0xe8c66a, { "surface": "glossy" }), { "cast": false })
	kn.position = Vector3(0.0, 0.14, 0.05)
	drw.add_child(kn)
	# Cute corner table lamp that wobbles on landing
	var lamp := Node3D.new()
	lamp.position = Vector3(-0.24, h, -0.20)
	g.add_child(lamp)
	lamp.add_child(Look.part(MeshBuilder.round_cyl(0.12, 0.06, 0.02, 16), Look.cel_mat(0x3e6e8e, { "surface": "glossy" }), { "cast": false }))
	var neck := Look.part(MeshBuilder.round_cyl(0.024, 0.30, 0.01, 10), Look.cel_mat(0xe8c66a, { "surface": "glossy" }), { "cast": false })
	neck.position.y = 0.04
	lamp.add_child(neck)
	var shade := Look.part(MeshBuilder.round_cyl(0.20, 0.20, 0.02, 20, 0.11), Look.cel_mat(0xfff1c9, { "surface": "fabric" }), { "cast": false })
	shade.position.y = 0.28
	lamp.add_child(shade)
	MeshBuilder.contact_shadow(g, w, d)
	var st := { "t": 9.0 }
	var on_land := func() -> void: st["t"] = 0.0
	var tick := func(dt: float) -> void:
		if st["t"] > 2.5: return
		st["t"] += dt
		var tv: float = st["t"]
		var v := sin(tv / 0.2 * PI * 0.5) if tv < 0.2 else (1.0 if tv < 0.7 else maxf(0.0, 1.0 - (tv - 0.7) / 0.35))
		drw.position.z = d * 0.5 + 0.24 * v
		lamp.rotation.z = 0.16 * exp(-3.5 * tv) * sin(13.0 * tv)
	return { "g": g, "h": h, "hit": { "box": [w * 0.48, d * 0.48] }, "on_land": on_land, "tick": tick }

static func _make_cubeta(_rng: RandomNumberGenerator) -> Dictionary:
	# Bright RED upturned bucket with ribs, silver wire handle & yellow-stick mop!
	var g := Node3D.new()
	var r := 0.60
	var h := 0.76
	g.add_child(Look.part(MeshBuilder.round_cyl(r, h, 0.05, 28, r * 0.80), Look.cel_mat(0xd9483b, { "surface": "glossy" })))
	for ry in [0.18, 0.48]:
		var rt := TorusMesh.new()
		rt.inner_radius = lerpf(r, r * 0.80, ry / h) - 0.01
		rt.outer_radius = lerpf(r, r * 0.80, ry / h) + 0.018
		var rm := Look.part(rt, Look.cel_mat(0xb8352b), { "line": false, "cast": false })
		rm.position.y = ry
		g.add_child(rm)
	var hdl := TorusMesh.new()
	hdl.inner_radius = 0.64
	hdl.outer_radius = 0.68
	var hm := Look.part(hdl, Look.cel_mat(0x9aa3ad, { "surface": "glossy" }), { "cast": false })
	hm.position = Vector3(0.0, 0.08, 0.05)
	hm.rotation.x = 0.18
	g.add_child(hm)
	MeshBuilder.contact_shadow(g, r * 2.1, r * 2.1, true)
	return { "g": g, "h": h, "hit": { "r": 0.48 } }

static func _make_pastel(_rng: RandomNumberGenerator) -> Dictionary:
	# Three-tier pink/cream/pink birthday cake with white icing drips & 6 lit candles!
	var g := Node3D.new()
	g.add_child(Look.part(MeshBuilder.round_cyl(1.02, 0.06, 0.02, 32), Look.cel_mat(0xf4f1ea, { "surface": "enamel" })))
	var wob := Node3D.new()
	wob.position.y = 0.06
	g.add_child(wob)
	var tiers := [[0.92, 0.34, 0xf7b7c8], [0.70, 0.30, 0xfff4e2], [0.48, 0.28, 0xf7b7c8]]
	var y := 0.0
	var drip_m := SphereMesh.new()
	drip_m.radius = 0.055
	drip_m.height = 0.14
	var drip_mat := Look.cel_mat(0xfffdf7, { "surface": "soft" })
	for t in tiers:
		var rr: float = float(t[0])
		var hh: float = float(t[1])
		var m := Look.part(MeshBuilder.round_cyl(rr, hh, 0.05, 28), Look.cel_mat(int(t[2]), { "surface": "soft" }))
		m.position.y = y
		wob.add_child(m)
		for i in range(10):
			var a := float(i) * TAU / 10.0
			var dr := Look.part(drip_m, drip_mat, { "line": false, "cast": false })
			dr.position = Vector3(cos(a) * rr, y + hh - 0.05, sin(a) * rr)
			wob.add_child(dr)
		y += hh
	var ccols := [0x58b968, 0x3d8fb5, 0xf2a516]
	var fl_m := SphereMesh.new()
	fl_m.radius = 0.032
	fl_m.height = 0.085
	var fl_mat := Look.cel_mat(0xffd76a)
	for i in range(6):
		var a := float(i) * TAU / 6.0 + 0.3
		var cd := Look.part(MeshBuilder.round_cyl(0.028, 0.19, 0.008, 8), Look.cel_mat(ccols[i % 3]), { "cast": false })
		cd.position = Vector3(cos(a) * 0.38, y, sin(a) * 0.38)
		wob.add_child(cd)
		var fl := Look.part(fl_m, fl_mat, { "line": false, "cast": false })
		fl.position = Vector3(cos(a) * 0.38, y + 0.23, sin(a) * 0.38)
		wob.add_child(fl)
	MeshBuilder.contact_shadow(g, 2.0, 2.0, true)
	var st := { "t": 9.0 }
	var on_land := func() -> void: st["t"] = 0.0
	var tick := func(dt: float) -> void:
		if st["t"] > 2.2: return
		st["t"] += dt
		var tv: float = st["t"]
		var s := 0.14 * exp(-tv * 3.2) * sin(tv * 10.0)
		wob.scale = Vector3(1.0 + s * 0.5, maxf(0.75, 1.0 - s), 1.0 + s * 0.5)
	return { "g": g, "h": y + 0.06, "hit": { "r": 0.48 }, "on_land": on_land, "tick": tick }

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
	# Exact 1:1 port of js/vivas.js almohada: pinched-corner puffy pink daisy floor cushion + white edge piping + dashed target ring!
	var g := Node3D.new()
	var w := 1.85
	var d := 1.52
	var h := 0.58
	var ex := w * 0.5
	var ez := d * 0.5
	var deform_fn := func(v: Vector3) -> Vector3:
		var ux := clampf(v.x / ex, -1.0, 1.0)
		var uz := clampf(v.z / ez, -1.0, 1.0)
		var px := v.x * (1.0 - 0.10 * (1.0 - uz * uz))
		var pz := v.z * (1.0 - 0.10 * (1.0 - ux * ux))
		var f := sqrt(maxf(0.0, 1.0 - ux * ux)) * sqrt(maxf(0.0, 1.0 - uz * uz))
		var vy := v.y - h * 0.5
		var ny := h * 0.5 + vy * (0.20 + 0.80 * f)
		return Vector3(px - v.x, ny - v.y, pz - v.z)
	var cmat := Look.cel_mat(0xffffff, { "surface": "fabric", "map": SkinPainter.cushion_tex() })
	cmat.set_meta("base_color", Look.hex(0xf3a0b4))
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.05, 6, 3, deform_fn), cmat))
	# White piped middle seam wrapping all 4 pinched edges
	var seam_pts := PackedVector3Array()
	var N := 64
	for i in range(N + 1):
		var t := float(i % N) / float(N) * 4.0
		var k := int(floorf(t)) % 4
		var u := t - floorf(t)
		var sx := 0.0
		var sz := 0.0
		if k == 0: sx = -ex + u * w; sz = ez
		elif k == 1: sx = ex; sz = ez - u * d
		elif k == 2: sx = ex - u * w; sz = -ez
		else: sx = -ex; sz = -ez + u * d
		var ux := clampf(sx / ex, -1.0, 1.0)
		var uz := clampf(sz / ez, -1.0, 1.0)
		seam_pts.append(Vector3(sx * (1.0 - 0.10 * (1.0 - uz * uz)), h * 0.5, sz * (1.0 - 0.10 * (1.0 - ux * ux))))
	g.add_child(Look.part(MeshBuilder.tube(seam_pts, 0.030, 6), Look.cel_mat(0xfff8f0, { "surface": "fabric" }), { "cast": false }))
	# 18 crisp white dashed target stitches on top around center
	var dash_m := BoxMesh.new()
	dash_m.size = Vector3(0.075, 0.012, 0.022)
	var dash_mat := Look.flat_mat(0xffffff)
	for i in range(18):
		var a := float(i) * TAU / 18.0
		var rx := cos(a) * 0.36
		var rz := sin(a) * 0.36
		var f := sqrt(maxf(0.0, 1.0 - (rx / ex) * (rx / ex))) * sqrt(maxf(0.0, 1.0 - (rz / ez) * (rz / ez)))
		var ty := h * 0.5 + h * 0.5 * (0.20 + 0.80 * f) + 0.008
		var dm := Look.part(dash_m, dash_mat, { "line": false, "cast": false })
		dm.position = Vector3(rx, ty, rz)
		dm.rotation.y = -a + PI * 0.5
		g.add_child(dm)
	# Pink glossy center button
	var btn := Look.part(MeshBuilder.round_cyl(0.085, 0.045, 0.018, 20), Look.cel_mat(0xd8698f, { "surface": "glossy" }), { "cast": false })
	btn.position.y = h - 0.035
	g.add_child(btn)
	MeshBuilder.contact_shadow(g, w, d, true)
	return { "g": g, "h": h - 0.04, "hit": { "box": [ex, ez] }, "magnet": 0.46, "soft": 0.24 }

static func _make_gelatina(_rng: RandomNumberGenerator) -> Dictionary:
	# Mexican tricolor fluted gelatin: strawberry red bottom, vanilla cream middle, lime green top + whipped cream & cherries + blue-rimmed plate!
	var g := Node3D.new()
	var r := 0.72
	var h := 0.64

	# White ceramic plate with royal-blue painted outer rim
	var plate := Look.part(MeshBuilder.round_cyl(r * 1.26, 0.055, 0.02, 32), Look.cel_mat(0xffffff, { "surface": "soft" }))
	g.add_child(plate)
	var rim_tor := TorusMesh.new()
	rim_tor.inner_radius = r * 1.14
	rim_tor.outer_radius = r * 1.22
	rim_tor.rings = 32
	rim_tor.ring_segments = 8
	var rim_m := Look.part(rim_tor, Look.cel_mat(0x3a6fd9, { "surface": "soft" }), { "line": false, "cast": false })
	rim_m.scale = Vector3(1.0, 0.28, 1.0)
	rim_m.position.y = 0.056
	g.add_child(rim_m)

	# Wobbling 3-layer tricolor gelatin body
	var body := Node3D.new()
	body.position.y = 0.045
	g.add_child(body)

	var l_red := Look.part(MeshBuilder.round_cyl(r * 0.96, 0.22, 0.05, 28, r * 0.89), Look.cel_mat(0xea485a, { "surface": "soft" }))
	body.add_child(l_red)
	var l_cream := Look.part(MeshBuilder.round_cyl(r * 0.88, 0.19, 0.04, 28, r * 0.80), Look.cel_mat(0xf8e2a4, { "surface": "soft" }))
	l_cream.position.y = 0.18
	body.add_child(l_cream)
	var l_green := Look.part(MeshBuilder.round_cyl(r * 0.80, 0.27, 0.09, 28, r * 0.66), Look.cel_mat(0x52b868, { "surface": "glossy" }))
	l_green.position.y = 0.34
	body.add_child(l_green)

	# 8 whipped cream dollops + glossy red cherries around the top rim!
	var cream_m := SphereMesh.new()
	cream_m.radius = 0.082
	cream_m.height = 0.095
	var cherry_m := SphereMesh.new()
	cherry_m.radius = 0.048
	cherry_m.height = 0.092
	var cream_mat := Look.cel_mat(0xffffff, { "surface": "soft" })
	var cherry_mat := Look.cel_mat(0xd92638, { "surface": "glossy" })
	for i in range(8):
		var a := float(i) * TAU / 8.0
		var rr := r * 0.50
		var cx := cos(a) * rr
		var cz := sin(a) * rr
		var cr := Look.part(cream_m, cream_mat, { "line": false, "cast": false })
		cr.position = Vector3(cx, 0.59, cz)
		body.add_child(cr)
		if i % 2 == 0:
			var ch := Look.part(cherry_m, cherry_mat, { "cast": false })
			ch.position = Vector3(cx, 0.65, cz)
			body.add_child(ch)

	MeshBuilder.contact_shadow(g, r * 2.4, r * 2.4, true)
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
	var fmat := Look.cel_mat(0xffffff, { "surface": "cardboard", "map": SkinPainter.fragile_atlas() })
	fmat.set_meta("base_color", Look.hex(0xe2ad72))
	var closed_box := Look.part(MeshBuilder.soft_box(w, h, d, 0.05, 3, 2, Callable(), true), fmat)
	g.add_child(closed_box)

	# Interior & flaps stay hidden until opened so thumbnail & idle box look cleanly sealed!
	var open_grp := Node3D.new()
	open_grp.visible = false
	g.add_child(open_grp)
	var inner_m := BoxMesh.new()
	inner_m.size = Vector3(w * 0.92, 0.04, d * 0.92)
	var inner := Look.part(inner_m, Look.cel_mat(0x5a3820), { "line": false, "cast": false })
	inner.position.y = h - 0.015
	open_grp.add_child(inner)
	var flap_l := Node3D.new()
	flap_l.position = Vector3(-w * 0.48, h, 0.0)
	open_grp.add_child(flap_l)
	var fl_m := Look.part(MeshBuilder.soft_box(w * 0.48, 0.035, d * 0.96, 0.01, 1, 1), Look.cel_mat(0xe2ad72))
	fl_m.position.x = w * 0.24
	flap_l.add_child(fl_m)
	var flap_r := Node3D.new()
	flap_r.position = Vector3(w * 0.48, h, 0.0)
	open_grp.add_child(flap_r)
	var fr_m := Look.part(MeshBuilder.soft_box(w * 0.48, 0.035, d * 0.96, 0.01, 1, 1), Look.cel_mat(0xe2ad72))
	fr_m.position.x = -w * 0.24
	flap_r.add_child(fr_m)

	var tape_m := BoxMesh.new()
	tape_m.size = Vector3(0.24, 0.016, d * 0.98)
	var tape_node := Look.part(tape_m, Look.cel_mat(0xd94538), { "line": false, "cast": false })
	tape_node.position = Vector3(0.0, h + 0.008, 0.0)
	g.add_child(tape_node)
	MeshBuilder.contact_shadow(g, w, d)

	var p := { "g": g, "h": h + 0.01, "hit": { "box": [w * 0.5, d * 0.5] }, "opened": false, "sunk": false }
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
			open_grp.visible = true
			SoundSynth.play_sfx("open")
		else:
			var ou := minf(1.0, (tv - 1.35) / 0.22)
			flap_l.rotation.z = ou * 1.9
			flap_r.rotation.z = -ou * 1.9
	return p

static func _make_libro(_rng: RandomNumberGenerator) -> Dictionary:
	# Giant open Mexican cookbook with chile & pozole recipe pages + green ribbon bookmark!
	var g := Node3D.new()
	var w := 1.72
	var d := 1.32
	var h := 0.24
	g.add_child(Look.part(MeshBuilder.soft_box(w, 0.06, d, 0.02, 2, 1), Look.cel_mat(0xb8323f, { "surface": "fabric" })))
	var pages := Look.part(MeshBuilder.soft_box(w * 0.92, 0.17, d * 0.90, 0.02, 2, 1), Look.cel_mat(0xfbf3df, { "surface": "soft" }))
	pages.position.y = 0.05
	g.add_child(pages)
	# Illustrated left & right recipe pages on top
	for side_i in [0, 1]:
		var pm := PlaneMesh.new()
		pm.size = Vector2(w * 0.42, d * 0.82)
		var page_n := MeshInstance3D.new()
		page_n.mesh = pm
		page_n.material_override = Look.flat_mat(0xffffff, { "map": SkinPainter.recipe_page_tex(side_i == 0) })
		page_n.position = Vector3((-w * 0.23) if side_i == 0 else (w * 0.23), h - 0.015, 0.0)
		g.add_child(page_n)
	# Green ribbon bookmark
	var rib := Look.part(MeshBuilder.soft_box(0.07, 0.012, 0.56, 0.004, 1, 1), Look.cel_mat(0x58b968, { "surface": "fabric" }), { "cast": false })
	rib.position = Vector3(0.02, h, d * 0.42)
	rib.rotation.x = 0.35
	g.add_child(rib)
	# Hinged left cover that slams shut after countdown
	var cover_hinge := Node3D.new()
	cover_hinge.position = Vector3(0.0, h, 0.0)
	g.add_child(cover_hinge)
	var cov := Look.part(MeshBuilder.soft_box(w * 0.5, 0.04, d, 0.015, 1, 1), Look.cel_mat(0xb8323f, { "surface": "fabric" }))
	cov.position.x = -w * 0.25
	cov.visible = false
	cover_hinge.add_child(cov)
	MeshBuilder.contact_shadow(g, w, d)

	var p := { "g": g, "h": h + 0.01, "hit": { "box": [w * 0.5, d * 0.5] }, "closed": false, "thrown": false }
	var st := { "active": false, "t": 0.0 }
	p["start"] = func() -> void:
		st["active"] = true
		st["t"] = 0.0
		cov.visible = true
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
	# Translucent icy-blue block with bright orange fish clearly visible inside (matching PWA!)
	var g := Node3D.new()
	var w := 1.48
	var d := 1.35
	var h := 0.72
	# Orange fish frozen inside (rendered before transparent ice)
	var fish := Node3D.new()
	fish.position = Vector3(0.02, h * 0.48, 0.04)
	fish.rotation.y = 0.35
	g.add_child(fish)
	var f_body := SphereMesh.new()
	f_body.radius = 0.16
	f_body.height = 0.24
	var fbm := Look.part(f_body, Look.cel_mat(0xf58832, { "surface": "glossy" }), { "line": false, "cast": false })
	fbm.scale = Vector3(1.5, 0.85, 0.65)
	fish.add_child(fbm)
	var f_tail := BoxMesh.new()
	f_tail.size = Vector3(0.16, 0.18, 0.04)
	var ftm := Look.part(f_tail, Look.cel_mat(0xf58832, { "surface": "glossy" }), { "line": false, "cast": false })
	ftm.position = Vector3(-0.24, 0.0, 0.0)
	fish.add_child(ftm)
	# Translucent glossy icy-blue block
	g.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.12, 3, 2), Look.cel_mat(0x82ccf4, { "surface": "glossy", "transparent": true, "opacity": 0.56 })))
	MeshBuilder.contact_shadow(g, w, d)
	var on_land := func() -> void: SoundSynth.play_ice()
	return { "g": g, "h": h, "hit": { "box": [w * 0.5, d * 0.5] }, "slide": 0.85, "on_land": on_land }

static func _make_charola(_rng: RandomNumberGenerator, env: Dictionary) -> Dictionary:
	# Round wooden table with 4 legs, embroidered floral tablecloth, lazy susan & molcajete!
	var g := Node3D.new()
	var wood := Look.cel_mat(0xb9773d)
	var top := Look.part(MeshBuilder.round_cyl(1.08, 0.08, 0.03, 32), wood)
	top.position.y = 0.72
	g.add_child(top)
	for k in range(4):
		var a := float(k) * PI * 0.5 + PI * 0.25
		var lg := Look.part(MeshBuilder.soft_box(0.10, 0.74, 0.10, 0.03, 1, 1), wood, { "cast": false })
		lg.position = Vector3(sin(a) * 0.70, 0.0, cos(a) * 0.70)
		g.add_child(lg)
	var cloth_m := CylinderMesh.new()
	cloth_m.top_radius = 1.04
	cloth_m.bottom_radius = 1.04
	cloth_m.height = 0.01
	var cloth := MeshInstance3D.new()
	cloth.mesh = cloth_m
	cloth.material_override = Look.flat_mat(0xffffff, { "map": SkinPainter.mantel_tex() })
	cloth.position.y = 0.805
	g.add_child(cloth)
	var spin := Node3D.new()
	spin.position.y = 0.81
	g.add_child(spin)
	var tray := Look.part(MeshBuilder.round_cyl(0.88, 0.07, 0.025, 32), Look.cel_mat(0xe0ad72))
	spin.add_child(tray)
	# Molcajete + clay jarrito on the edge so rotation is unmistakably clear
	var mol := Look.part(MeshBuilder.round_cyl(0.16, 0.15, 0.04, 16, 0.18), Look.cel_mat(0x5c5862), { "cast": false })
	mol.position = Vector3(0.0, 0.07, 0.64)
	spin.add_child(mol)
	var jar := Look.part(MeshBuilder.round_cyl(0.09, 0.18, 0.03, 14), Look.cel_mat(0xc4643a, { "surface": "enamel" }), { "cast": false })
	jar.position = Vector3(0.62, 0.07, -0.15)
	spin.add_child(jar)
	MeshBuilder.contact_shadow(g, 1.8, 1.8, true)

	var p := { "g": g, "h": 0.88, "hit": { "r": 0.90 }, "aim": true, "hold": false }
	p["tick"] = func(dt: float) -> void:
		if p["hold"]: return
		var da := 1.5 * dt
		spin.rotation.y += da
		if env.has("carry"): env["carry"].call(p, da)
	return p

static func _make_silla_oficina(_rng: RandomNumberGenerator, env: Dictionary) -> Dictionary:
	# 5-star rolling office chair with chrome gas lift & sky-blue quilted seat + backrest!
	var g := Node3D.new()
	var metal := Look.cel_mat(0x2f2d38, { "surface": "glossy" })
	var chrome := Look.cel_mat(0xc9cfd2, { "surface": "glossy" })
	for k in range(5):
		var arm := Node3D.new()
		arm.rotation.y = float(k) * TAU / 5.0 + 0.3
		g.add_child(arm)
		var bar := Look.part(MeshBuilder.soft_box(0.09, 0.06, 0.56, 0.02, 1, 1), metal, { "cast": false })
		bar.position = Vector3(0.0, 0.07, 0.28)
		arm.add_child(bar)
	var gas := Look.part(MeshBuilder.round_cyl(0.055, 0.54, 0.015, 14), chrome, { "cast": false })
	gas.position.y = 0.08
	g.add_child(gas)
	var spin := Node3D.new()
	spin.position.y = 0.62
	g.add_child(spin)
	var qmat := Look.cel_mat(0xffffff, { "surface": "fabric", "map": SkinPainter.quilt_blue_tex() })
	qmat.set_meta("base_color", Look.hex(0x4b9ccc))
	var seat := Look.part(MeshBuilder.soft_box(1.02, 0.20, 0.96, 0.08, 3, 2), qmat)
	spin.add_child(seat)
	var back := Look.part(MeshBuilder.soft_box(0.92, 0.58, 0.15, 0.07, 2, 1), qmat)
	back.position = Vector3(0.0, 0.24, -0.52)
	back.rotation.x = -0.08
	spin.add_child(back)
	MeshBuilder.contact_shadow(g, 1.3, 1.3, true)

	var p := { "g": g, "h": 0.82, "hit": { "r": 0.56 }, "aim": true, "hold": false }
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
	# Wooden crate with 4 colorful glossy balloons tied to corners with taut white strings!
	var g := Node3D.new()
	var w := 1.24
	var d := 1.24
	var h := 0.56
	var crate := Node3D.new()
	g.add_child(crate)
	var wood_m := Look.cel_mat(0xffffff, { "map": SkinPainter.wood_tex(0xffd9a6) })
	wood_m.set_meta("base_color", Look.hex(0xffd9a6))
	crate.add_child(Look.part(MeshBuilder.soft_box(w, h, d, 0.04, 2, 1), wood_m))
	var balloons: Array[Node3D] = []
	var bcols := [0xe8445a, 0xf2c14e, 0x3d8fb5, 0x58b968]
	var corners := [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]
	var str_m := CylinderMesh.new()
	str_m.top_radius = 0.012
	str_m.bottom_radius = 0.012
	str_m.height = 1.25
	var str_mat := Look.cel_mat(0xfdf6ea)
	for i in range(4):
		var c: Vector2 = corners[i]
		var grp := Node3D.new()
		crate.add_child(grp)
		var sp := SphereMesh.new()
		sp.radius = 0.30
		sp.height = 0.70
		var bm := Look.part(sp, Look.cel_mat(bcols[i], { "surface": "glossy" }), { "cast": false })
		var top_p := Vector3(c.x * 0.76, h + 1.55 + float(i % 2) * 0.16, c.y * 0.76)
		bm.position = top_p
		grp.add_child(bm)
		var sm := Look.part(str_m, str_mat, { "line": false, "cast": false })
		sm.position = Vector3(c.x * 0.62, h + 0.62, c.y * 0.62)
		sm.rotation = Vector3(c.y * 0.16, 0.0, -c.x * 0.16)
		grp.add_child(sm)
		balloons.append(grp)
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
