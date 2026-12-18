class_name Wardrobe
extends RefCounted

# Port of js/wardrobe.js: all 20 cat coats, 5 accessory slots, and 18 procedural 3D accessories.

const COLORS := [
	{ "id": "lila", "name": "Lila", "by": { "best": 0 }, "sw": 0x9f9fe0 },
	{ "id": "atigrado", "name": "Naranja atigrado", "by": { "best": 300 }, "sw": 0xf6a13c },
	{ "id": "gris", "name": "Gris perla", "by": { "centres": 100 }, "sw": 0xbabdc4 },
	{ "id": "menta", "name": "Menta", "by": { "piece": "frigobar" }, "sw": 0x96d8bf },
	{ "id": "rosa", "name": "Rosa algodón", "by": { "best": 1500 }, "sw": 0xf7a7b8 },
	{ "id": "cafe", "name": "Atigrado café", "by": { "centres": 300 }, "sw": 0xa67a55 },
	{ "id": "esmoquin", "name": "Esmoquin", "by": { "best": 4000 }, "sw": 0x2c2f48 },
	{ "id": "noche", "name": "Noche", "by": { "piece": "cobijas" }, "sw": 0x3d4c94 },
	{ "id": "tigre", "name": "Tigre", "by": { "best": 5000 }, "sw": 0xf28c2c },
	{ "id": "vaquita", "name": "Vaquita", "by": { "centres": 500 }, "sw": 0xf7f6f2 },
	{ "id": "calico", "name": "Calicó", "by": { "piece": "sillon" }, "sw": 0xef9435 },
	{ "id": "puntas", "name": "Puntas chocolate", "by": { "best": 7500 }, "sw": 0xf2e4cc },
	{ "id": "carey", "name": "Carey", "by": { "piece": "rascador" }, "sw": 0x2e2426 },
	{ "id": "nevado", "name": "Nevado", "by": { "centres": 1000 }, "sw": 0xe4e6ee },
	{ "id": "atardecer", "name": "Atardecer", "by": { "piece": "hamaca" }, "sw": 0xe86a9a },
	{ "id": "galaxia", "name": "Galaxia", "by": { "best": 10000 }, "sw": 0x262c6a },
	{ "id": "arcoiris", "name": "Arcoíris", "by": { "centres": 1500 }, "sw": 0xb08aff },
	{ "id": "dorado", "name": "Dorado", "by": { "best": 15000 }, "sw": 0xf2c24a },
	{ "id": "brasa", "name": "Brasa", "by": { "xbest": 200 }, "sw": 0x2a2226 },
	{ "id": "eclipse", "name": "Eclipse", "by": { "xbest": 600 }, "sw": 0x15172e },
]

const SLOTS := [
	{ "id": "cabeza", "name": "Cabeza" },
	{ "id": "ojos", "name": "Ojos" },
	{ "id": "hocico", "name": "Hocico" },
	{ "id": "pecho", "name": "Pecho" },
	{ "id": "espalda", "name": "Espalda" },
]

const ACCS := [
	{ "id": "gorrito", "slot": "cabeza", "name": "Gorrito tejido", "the": "El gorrito tejido", "by": { "centres": 25 }, "about": "Tejido, con pompón." },
	{ "id": "palma", "slot": "cabeza", "name": "Sombrero de palma", "the": "El sombrero de palma", "by": { "centres": 50 }, "about": "De palma tejida, con cordón rojo." },
	{ "id": "corazon", "slot": "ojos", "name": "Lentes de corazón", "the": "Los lentes de corazón", "by": { "centres": 80 }, "about": "Rosas: se te ven los ojos." },
	{ "id": "lentes", "slot": "ojos", "name": "Lentes redondos", "the": "Los lentes redondos", "by": { "centres": 120 }, "about": "Redondos, de armazón de tinta." },
	{ "id": "gorra", "slot": "cabeza", "name": "Gorra", "the": "La gorra", "by": { "best": 800 }, "about": "Verde, con visera y botón." },
	{ "id": "bigote", "slot": "hocico", "name": "Bigote", "the": "El bigote", "by": { "centres": 200 }, "about": "Con las puntas enroscadas." },
	{ "id": "delantal", "slot": "pecho", "name": "Delantal", "the": "El delantal", "by": { "piece": "estufa" }, "about": "Con bolsillo rojo y moño atrás." },
	{ "id": "chef", "slot": "cabeza", "name": "Gorro de chef", "the": "El gorro de chef", "by": { "piece": "libro" }, "about": "Inflado como pan." },
	{ "id": "oscuros", "slot": "ojos", "name": "Lentes oscuros", "the": "Los lentes oscuros", "by": { "best": 1500 }, "about": "Misterioso." },
	{ "id": "mochila", "slot": "espalda", "name": "Mochilita del mandado", "the": "La mochilita del mandado", "by": { "piece": "bolsa" }, "about": "En la espalda, para el mandado." },
	{ "id": "fiesta", "slot": "cabeza", "name": "Gorrito de fiesta", "the": "El gorrito de fiesta", "by": { "piece": "gelatina" }, "about": "Morado de puntos, chueco." },
	{ "id": "tortuga", "slot": "espalda", "name": "Mochila de tortuga", "the": "La mochila de tortuga", "by": { "centres": 350 }, "about": "Caparazón verde con placas." },
	{ "id": "corona", "slot": "cabeza", "name": "Corona de papel", "the": "La corona de papel", "by": { "best": 4000 }, "about": "De papel dorado." },
	{ "id": "medalla", "slot": "pecho", "name": "Medalla de oro", "the": "La medalla de oro", "by": { "best": 2500 }, "about": "Para los que llegan lejos." },
	{ "id": "capa", "slot": "espalda", "name": "Capa", "the": "La capa", "by": { "piece": "silla" }, "about": "Roja, con broche dorado." },
	{ "id": "ninja", "slot": "cabeza", "name": "Banda ninja", "the": "La banda ninja", "by": { "xbest": 100 }, "about": "Roja; las colitas ondean al saltar." },
	{ "id": "piloto", "slot": "ojos", "name": "Visor de piloto", "the": "El visor de piloto", "by": { "xbest": 300 }, "about": "Sube a la frente; baja al cargar el salto." },
	{ "id": "alas", "slot": "espalda", "name": "Alitas", "the": "Las alitas", "by": { "piece": "globo" }, "about": "Aletean despacio." },
]

static func acc_by_id(id: String) -> Dictionary:
	for a in ACCS:
		if a["id"] == id:
			return a
	return {}

static func color_by_id(id: String) -> Dictionary:
	for c in COLORS:
		if c["id"] == id:
			return c
	return COLORS[0]

static func wear(cat: CatRig, outfit_dict: Dictionary) -> void:
	for slot in outfit_dict.keys():
		var id := str(outfit_dict[slot])
		var built := _make_acc(id)
		if built.is_empty():
			continue
		var parent: Node3D = cat.chest if built["at"] == "chest" else cat.head
		parent.add_child(built["g"])

static func _make_acc(id: String) -> Dictionary:
	var g := Node3D.new()
	g.name = "Acc_" + id
	match id:
		"gorrito":
			var cap := SphereMesh.new()
			cap.radius = 0.15
			cap.height = 0.24
			var cm := Look.part(cap, Look.cel_mat(0x4fa3d9, { "surface": "fabric" }))
			cm.position.y = 0.04
			g.add_child(cm)
			var band := TorusMesh.new()
			band.inner_radius = 0.12
			band.outer_radius = 0.165
			g.add_child(Look.part(band, Look.cel_mat(0xf2f2f6, { "surface": "fabric" })))
			var pom := SphereMesh.new()
			pom.radius = 0.055
			pom.height = 0.11
			var pm := Look.part(pom, Look.cel_mat(0xf2f2f6, { "surface": "fabric" }))
			pm.position.y = 0.17
			g.add_child(pm)
			g.position = Vector3(0.0, 0.2, -0.01)
			g.rotation.x = -0.15
			return { "at": "head", "g": g }
		"palma":
			var brim := CylinderMesh.new()
			brim.top_radius = 0.36
			brim.bottom_radius = 0.38
			brim.height = 0.03
			g.add_child(Look.part(brim, Look.cel_mat(0xf0c868, { "surface": "fabric" })))
			var cr := CylinderMesh.new()
			cr.top_radius = 0.12
			cr.bottom_radius = 0.16
			cr.height = 0.22
			var cm := Look.part(cr, Look.cel_mat(0xf0c868, { "surface": "fabric" }))
			cm.position.y = 0.12
			g.add_child(cm)
			var band := TorusMesh.new()
			band.inner_radius = 0.14
			band.outer_radius = 0.175
			var bm := Look.part(band, Look.cel_mat(0xd6453d), { "line": false })
			bm.position.y = 0.03
			g.add_child(bm)
			g.position = Vector3(0.0, 0.24, -0.01)
			return { "at": "head", "g": g }
		"gorra":
			var dome := SphereMesh.new()
			dome.radius = 0.16
			dome.height = 0.22
			g.add_child(Look.part(dome, Look.cel_mat(0x3f9c62, { "surface": "fabric" })))
			var visor := Look.part(MeshBuilder.soft_box(0.24, 0.025, 0.22, 0.01, 1, 1), Look.cel_mat(0x2f7d4c, { "surface": "fabric" }))
			visor.position = Vector3(0.0, -0.01, 0.14)
			g.add_child(visor)
			g.position = Vector3(0.0, 0.22, 0.02)
			return { "at": "head", "g": g }
		"chef":
			var band := CylinderMesh.new()
			band.top_radius = 0.15
			band.bottom_radius = 0.14
			band.height = 0.12
			g.add_child(Look.part(band, Look.cel_mat(0xfafaf8, { "surface": "fabric" })))
			for off in [Vector3(0, 0.14, 0), Vector3(-0.08, 0.12, 0.04), Vector3(0.08, 0.12, 0.04), Vector3(0, 0.12, -0.07)]:
				var puff := SphereMesh.new()
				puff.radius = 0.1
				puff.height = 0.2
				var pm := Look.part(puff, Look.cel_mat(0xfafaf8, { "surface": "fabric" }))
				pm.position = off
				g.add_child(pm)
			g.position = Vector3(0.0, 0.25, -0.01)
			return { "at": "head", "g": g }
		"fiesta":
			var cone := CylinderMesh.new()
			cone.top_radius = 0.005
			cone.bottom_radius = 0.11
			cone.height = 0.28
			g.add_child(Look.part(cone, Look.cel_mat(0x9a5cd6)))
			var pom := SphereMesh.new()
			pom.radius = 0.035
			pom.height = 0.07
			var pm := Look.part(pom, Look.cel_mat(0xffd24a))
			pm.position.y = 0.15
			g.add_child(pm)
			g.position = Vector3(0.05, 0.34, 0.0)
			g.rotation.z = -0.22
			return { "at": "head", "g": g }
		"corona":
			var cr := CylinderMesh.new()
			cr.top_radius = 0.14
			cr.bottom_radius = 0.11
			cr.height = 0.13
			cr.radial_segments = 10
			g.add_child(Look.part(cr, Look.cel_mat(0xffd24a, { "surface": "glossy" })))
			g.position = Vector3(0.0, 0.28, -0.01)
			g.rotation.x = -0.12
			return { "at": "head", "g": g }
		"ninja":
			var band := TorusMesh.new()
			band.inner_radius = 0.23
			band.outer_radius = 0.29
			var bm := Look.part(band, Look.cel_mat(0xd93838, { "surface": "fabric" }))
			bm.scale = Vector3(1.12, 0.7, 0.94)
			g.add_child(bm)
			g.position = Vector3(0.0, 0.12, 0.0)
			return { "at": "head", "g": g }
		"lentes", "corazon", "oscuros", "piloto":
			var frame_col := 0xe85a9a if id == "corazon" else (0x1b1d28 if id == "oscuros" else (0xc97b34 if id == "piloto" else 0x2a2150))
			var lens_col := 0xff9ec7 if id == "corazon" else (0x151822 if id == "oscuros" else (0x8ad8f8 if id == "piloto" else 0xbfe6ff))
			var lens_alpha := 0.88 if id == "oscuros" else 0.35
			for s in [-1.0, 1.0]:
				var ring := TorusMesh.new()
				ring.inner_radius = 0.068
				ring.outer_radius = 0.088
				var rm := Look.part(ring, Look.cel_mat(frame_col, { "surface": "glossy" }), { "line": false })
				rm.rotation.x = PI * 0.5
				rm.position = Vector3(s * 0.13, 0.0, 0.27)
				g.add_child(rm)
				var lens := CylinderMesh.new()
				lens.top_radius = 0.07
				lens.bottom_radius = 0.07
				lens.height = 0.005
				var lm := MeshInstance3D.new()
				lm.mesh = lens
				lm.material_override = Look.flat_mat(lens_col, { "transparent": true, "opacity": lens_alpha })
				lm.rotation.x = PI * 0.5
				lm.position = Vector3(s * 0.13, 0.0, 0.27)
				g.add_child(lm)
			var br := BoxMesh.new()
			br.size = Vector3(0.08, 0.018, 0.018)
			var brm := Look.part(br, Look.cel_mat(frame_col), { "line": false })
			brm.position = Vector3(0.0, 0.005, 0.28)
			g.add_child(brm)
			if id == "piloto":
				g.position.y = 0.1
			return { "at": "head", "g": g }
		"bigote":
			for s in [-1.0, 1.0]:
				var pts := PackedVector3Array([Vector3(0.0, 0.0, 0.0), Vector3(s * 0.07, -0.015, 0.01), Vector3(s * 0.13, 0.01, -0.01)])
				g.add_child(Look.part(MeshBuilder.tube(pts, 0.022, 6), Look.cel_mat(0x3a241a), { "line": false }))
			g.position = Vector3(0.0, -0.075, 0.295)
			return { "at": "head", "g": g }
		"delantal":
			var ap := Look.part(MeshBuilder.soft_box(0.24, 0.3, 0.04, 0.015, 1, 1), Look.cel_mat(0xfaf8f2, { "surface": "fabric" }))
			var pkt := Look.part(MeshBuilder.soft_box(0.14, 0.1, 0.03, 0.01, 1, 1), Look.cel_mat(0xd9483b, { "surface": "fabric" }), { "line": false })
			pkt.position = Vector3(0.0, 0.06, 0.025)
			ap.add_child(pkt)
			g.add_child(ap)
			g.position = Vector3(0.0, -0.02, 0.13)
			return { "at": "chest", "g": g }
		"medalla":
			var coin := CylinderMesh.new()
			coin.top_radius = 0.065
			coin.bottom_radius = 0.065
			coin.height = 0.02
			var cm := Look.part(coin, Look.cel_mat(0xffd24a, { "surface": "glossy" }))
			cm.rotation.x = PI * 0.5
			g.add_child(cm)
			g.position = Vector3(0.0, 0.18, 0.15)
			return { "at": "chest", "g": g }
		"mochila":
			g.add_child(Look.part(MeshBuilder.soft_box(0.26, 0.28, 0.13, 0.03, 1, 1), Look.cel_mat(0xe0a43a, { "surface": "fabric" })))
			var pkt := Look.part(MeshBuilder.soft_box(0.17, 0.1, 0.05, 0.02, 1, 1), Look.cel_mat(0xc9862a, { "surface": "fabric" }))
			pkt.position = Vector3(0.0, 0.04, -0.07)
			g.add_child(pkt)
			g.position = Vector3(0.0, 0.04, -0.18)
			return { "at": "chest", "g": g }
		"tortuga":
			var sh := SphereMesh.new()
			sh.radius = 0.18
			sh.height = 0.34
			var sm := Look.part(sh, Look.cel_mat(0x4b9454, { "surface": "glossy" }))
			sm.scale = Vector3(0.95, 1.05, 0.65)
			g.add_child(sm)
			g.position = Vector3(0.0, 0.18, -0.17)
			return { "at": "chest", "g": g }
		"capa":
			var cp := Look.part(MeshBuilder.soft_box(0.32, 0.38, 0.03, 0.012, 1, 1), Look.cel_mat(0xd6363c, { "surface": "fabric" }))
			cp.position = Vector3(0.0, -0.06, -0.16)
			cp.rotation.x = 0.22
			g.add_child(cp)
			return { "at": "chest", "g": g }
		"alas":
			for s in [-1.0, 1.0]:
				var w := Look.part(MeshBuilder.soft_box(0.24, 0.16, 0.04, 0.02, 1, 1), Look.cel_mat(0xfffaf2, { "surface": "fabric" }))
				w.position = Vector3(s * 0.18, 0.2, -0.16)
				w.rotation = Vector3(0.1, s * -0.4, s * 0.25)
				g.add_child(w)
			return { "at": "chest", "g": g }
	return {}
