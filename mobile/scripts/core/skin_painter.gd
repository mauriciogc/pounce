class_name SkinPainter
extends RefCounted

# Procedural 2D-to-3D texture generator porting js/skin.js, js/props.js, and js/cat.js painted skins.
# Generates cached ImageTextures directly in GDScript (zero external image files!).

static var _cache: Dictionary = {}

# Compact 5x7 uppercase bitmap font for cardboard marker labels, stamps & digital clock!
const GLYPHS := {
	"A": ["01110","10001","10001","11111","10001","10001","10001"],
	"B": ["11110","10001","10001","11110","10001","10001","11110"],
	"C": ["01110","10001","10000","10000","10000","10001","01110"],
	"D": ["11100","10010","10001","10001","10001","10010","11100"],
	"E": ["11111","10000","10000","11110","10000","10000","11111"],
	"F": ["11111","10000","10000","11110","10000","10000","10000"],
	"G": ["01110","10001","10000","10111","10001","10001","01110"],
	"H": ["10001","10001","10001","11111","10001","10001","10001"],
	"I": ["01110","00100","00100","00100","00100","00100","01110"],
	"J": ["00111","00010","00010","00010","10010","10010","01100"],
	"L": ["10000","10000","10000","10000","10000","10000","11111"],
	"M": ["10001","11011","10101","10001","10001","10001","10001"],
	"N": ["10001","11001","10101","10011","10001","10001","10001"],
	"O": ["01110","10001","10001","10001","10001","10001","01110"],
	"P": ["11110","10001","10001","11110","10000","10000","10000"],
	"R": ["11110","10001","10001","11110","10100","10010","10001"],
	"S": ["01111","10000","10000","01110","00001","00001","11110"],
	"T": ["11111","00100","00100","00100","00100","00100","00100"],
	"U": ["10001","10001","10001","10001","10001","10001","01110"],
	"V": ["10001","10001","10001","10001","10001","01010","00100"],
	"0": ["01110","10011","10101","10101","11001","10001","01110"],
	"1": ["00100","01100","00100","00100","00100","00100","01110"],
	"2": ["01110","10001","00001","00110","01000","10000","11111"],
	"3": ["11110","00001","00001","01110","00001","00001","11110"],
	"4": ["00010","00110","01010","10010","11111","00010","00010"],
	"5": ["11111","10000","11110","00001","00001","10001","01110"],
	"6": ["01110","10000","11110","10001","10001","10001","01110"],
	"7": ["11111","00001","00010","00100","01000","01000","01000"],
	"8": ["01110","10001","10001","01110","10001","10001","01110"],
	"9": ["01110","10001","10001","01111","00001","00001","01110"],
	"/": ["00001","00010","00010","00100","01000","01000","10000"],
	":": ["00000","00100","00100","00000","00100","00100","00000"],
	" ": ["00000","00000","00000","00000","00000","00000","00000"],
}

static func _blend_px(img: Image, x: int, y: int, col: Color) -> void:
	if x < 0 or y < 0 or x >= img.get_width() or y >= img.get_height():
		return
	if col.a >= 0.999:
		img.set_pixel(x, y, col)
	else:
		var dst := img.get_pixel(x, y)
		img.set_pixel(x, y, dst.lerp(Color(col.r, col.g, col.b, 1.0), col.a))

static func fill_rect(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
	var x0 := maxi(0, x)
	var y0 := maxi(0, y)
	var x1 := mini(img.get_width(), x + w)
	var y1 := mini(img.get_height(), y + h)
	for py in range(y0, y1):
		for px in range(x0, x1):
			_blend_px(img, px, py, col)

static func stroke_rect(img: Image, x: int, y: int, w: int, h: int, thick: int, col: Color) -> void:
	fill_rect(img, x, y, w, thick, col)
	fill_rect(img, x, y + h - thick, w, thick, col)
	fill_rect(img, x, y, thick, h, col)
	fill_rect(img, x + w - thick, y, thick, h, col)

static func fill_ellipse(img: Image, cx: float, cy: float, rx: float, ry: float, col: Color) -> void:
	var x0 := maxi(0, int(floorf(cx - rx)))
	var y0 := maxi(0, int(floorf(cy - ry)))
	var x1 := mini(img.get_width() - 1, int(ceilf(cx + rx)))
	var y1 := mini(img.get_height() - 1, int(ceilf(cy + ry)))
	for py in range(y0, y1 + 1):
		for px in range(x0, x1 + 1):
			var dx := (float(px) - cx) / maxf(0.5, rx)
			var dy := (float(py) - cy) / maxf(0.5, ry)
			if dx * dx + dy * dy <= 1.0:
				_blend_px(img, px, py, col)

static func draw_text(img: Image, txt: String, cx: int, cy: int, scale: int, col: Color) -> void:
	var clean := txt.to_upper().replace("Á", "A").replace("É", "E").replace("Í", "I").replace("Ó", "O").replace("Ú", "U").replace("Ñ", "N")
	var char_w := 6 * scale
	var total_w := clean.length() * char_w - scale
	var x0 := cx - int(total_w / 2.0)
	var y0 := cy - int(7 * scale / 2.0)
	for ci in range(clean.length()):
		var ch := clean[ci]
		var rows: Array = GLYPHS.get(ch, GLYPHS[" "])
		for ry in range(7):
			var row_s: String = rows[ry]
			for rx in range(5):
				if row_s[rx] == "1":
					fill_rect(img, x0 + ci * char_w + rx * scale, y0 + ry * scale, scale, scale, col)

# 6-face horizontal atlas (each face is 256x256 -> total 1536x256):
# Face index: 0:+X (front-right), 1:-X, 2:+Y(top), 3:-Y(bot), 4:+Z (front-left), 5:-Z(back)
static func cardboard_atlas(room: String, stamp_word: String, stamp_hex: int, count_str: String, seed_val: int) -> ImageTexture:
	var key := "card2_%s_%s_%d_%s" % [room, stamp_word, stamp_hex, count_str]
	if _cache.has(key):
		return _cache[key]
	var S := 256
	var img := Image.create(S * 6, S, false, Image.FORMAT_RGBA8)
	var base := Look.hex(0xd9a066)
	var light_edge := Color(1.0, 0.93, 0.78, 0.32)
	var dark_edge := Color(0.43, 0.24, 0.1, 0.16)
	var fiber := Color(0.58, 0.37, 0.18, 0.11)
	var tape_col := Look.hex(0xf2e2bd)
	var tape_peel := Look.hex(0xfbf2d8)
	var ink := Look.hex(0x2b2430)
	var green := Look.hex(0x3c8a4f)
	var stamp_col := Look.hex(stamp_hex)

	img.fill(base)
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val

	# Worn edges, subtle cardboard fibers, and low scuffs on all 6 faces
	for fi in range(6):
		var ox := fi * S
		stroke_rect(img, ox + 4, 4, S - 8, S - 8, 5, light_edge)
		stroke_rect(img, ox + 12, 12, S - 24, S - 24, 3, dark_edge)
		for _i in range(10):
			var fx := ox + rng.randi_range(18, S - 18)
			fill_rect(img, fx, rng.randi_range(8, 60), 2, rng.randi_range(80, 170), fiber)
		for _i in range(6):
			fill_ellipse(img, float(ox + rng.randi_range(24, S - 24)), float(rng.randi_range(180, S - 20)), rng.randf_range(6.0, 14.0), rng.randf_range(3.0, 6.0), dark_edge)

	# Face 2 (+Y TOP): center flap seam + neat cream masking tape + peeled corner
	var tx := 2 * S
	fill_rect(img, tx + 125, 0, 6, S, Color(0.55, 0.34, 0.16, 0.42))
	fill_rect(img, tx + 106, 22, 44, S - 22, tape_col)
	fill_rect(img, tx + 106, 22, 20, 16, Color(0.32, 0.18, 0.08, 0.20))
	fill_rect(img, tx + 106, 8, 24, 15, tape_peel)
	fill_ellipse(img, float(tx + 196), 68.0, 14.0, 10.0, Color(0.45, 0.28, 0.14, 0.14))

	# Face 4 (+Z FRONT-LEFT): top tape running down, crisp green arrows, centered bold marker room name, oval count badge
	var fz := 4 * S
	fill_rect(img, fz + 106, 0, 44, 62, tape_col)
	for ax in [30, 50]:
		fill_rect(img, fz + ax - 2, 34, 5, 16, green)
		fill_rect(img, fz + ax - 7, 29, 15, 6, green)
		fill_rect(img, fz + ax - 4, 24, 9, 5, green)
	var sc := 4 if room.length() <= 5 else 3
	draw_text(img, room, fz + 128, 148, sc, ink)
	fill_rect(img, fz + 56, 174, 144, 4, Color(ink.r, ink.g, ink.b, 0.48))
	# Circled count top-right (e.g. "1/10")
	stroke_rect(img, fz + 186, 28, 48, 30, 2, Color(ink.r, ink.g, ink.b, 0.55))
	draw_text(img, count_str, fz + 210, 43, 2, ink)

	# Face 0 (+X FRONT-RIGHT): rounded hand-hole slot + cleanly centered distressed rubber stamp
	var fx := 0 * S
	fill_rect(img, fx + 92, 34, 72, 16, Look.hex(0x3a2414))
	fill_rect(img, fx + 96, 51, 64, 3, Color(1.0, 0.93, 0.78, 0.5))
	stroke_rect(img, fx + 48, 104, 160, 66, 4, stamp_col)
	draw_text(img, stamp_word, fx + 128, 137, 3, stamp_col)
	for _i in range(22):
		fill_ellipse(img, float(fx + rng.randi_range(54, 202)), float(rng.randi_range(110, 164)), 3.0, 3.0, base)

	# Face 1 (-X LEFT): hand-hole slot
	var bx := 1 * S
	fill_rect(img, bx + 92, 34, 72, 16, Look.hex(0x3a2414))

	# Face 5 (-Z BACK): tape + count
	var bz := 5 * S
	fill_rect(img, bz + 106, 0, 44, 62, tape_col)
	draw_text(img, count_str, bz + 82, 132, 3, Color(ink.r, ink.g, ink.b, 0.7))

	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func plaid_tex(base_hex: int, stripe_hex: int, accent_hex: int) -> ImageTexture:
	var key := "plaid_%d_%d_%d" % [base_hex, stripe_hex, accent_hex]
	if _cache.has(key):
		return _cache[key]
	var W := 128
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(base_hex))
	var s_col := Look.hex(stripe_hex, 0.65)
	var a_col := Look.hex(accent_hex, 0.85)
	for i in range(0, W, 32):
		fill_rect(img, i, 0, 16, W, s_col)
		fill_rect(img, 0, i, W, 16, s_col)
		fill_rect(img, i + 22, 0, 3, W, a_col)
		fill_rect(img, 0, i + 22, W, 3, a_col)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func microwave_front_tex(dark_body: bool) -> ImageTexture:
	var key := "mw_" + ("d" if dark_body else "w")
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(192, 128, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0x34374a if dark_body else 0xf2f0eb))
	# Glass door
	fill_rect(img, 10, 14, 118, 100, Look.hex(0x212433))
	stroke_rect(img, 10, 14, 118, 100, 3, Look.hex(0x161824))
	# Diagonal glass shine
	for i in range(28):
		fill_rect(img, 24 + i, 24 + i * 2, 10, 3, Color(1, 1, 1, 0.14))
	# Green digital clock "12:00"
	fill_rect(img, 138, 18, 44, 20, Look.hex(0x141b1e))
	draw_text(img, "12:00", 160, 28, 1, Look.hex(0x5ff09a))
	# Keypad grid
	for r in range(3):
		for c in range(3):
			fill_rect(img, 140 + c * 14, 46 + r * 12, 10, 8, Look.hex(0x525770 if dark_body else 0xc8ccd6))
	# Bottom dial
	fill_ellipse(img, 160.0, 102.0, 11.0, 11.0, Look.hex(0x636880 if dark_body else 0xd4d8e0))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func tv_bird_tex() -> ImageTexture:
	if _cache.has("tv_bird"):
		return _cache["tv_bird"]
	var img := Image.create(128, 96, false, Image.FORMAT_RGBA8)
	# Bright sky + green grass + yellow sun + little blue bird
	fill_rect(img, 0, 0, 128, 68, Look.hex(0x9ce2ff))
	fill_rect(img, 0, 68, 128, 28, Look.hex(0x74c97a))
	fill_ellipse(img, 26.0, 22.0, 12.0, 12.0, Look.hex(0xffe169))
	fill_ellipse(img, 68.0, 48.0, 16.0, 13.0, Look.hex(0x4b89dc)) # bird body
	fill_ellipse(img, 78.0, 40.0, 9.0, 9.0, Look.hex(0x4b89dc)) # head
	fill_rect(img, 86, 39, 7, 4, Look.hex(0xffa638)) # beak
	fill_ellipse(img, 80.0, 38.0, 2.0, 2.0, Look.hex(0x1e1a2e)) # eye
	var tex := ImageTexture.create_from_image(img)
	_cache["tv_bird"] = tex
	return tex

static func cat_coat_tex(coat_id: String, base_hex: int) -> ImageTexture:
	var key := "coat_" + coat_id
	if _cache.has(key):
		return _cache[key]
	if not ["atigrado", "cafe", "noche", "tigre", "vaquita", "calico", "carey", "galaxia", "arcoiris", "brasa", "atardecer", "dorado"].has(coat_id):
		return null
	var W := 128
	var H := 64
	var img := Image.create(W, H, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(base_hex))
	var rng := RandomNumberGenerator.new()
	rng.seed = coat_id.hash()
	match coat_id:
		"atigrado", "cafe", "noche", "tigre", "brasa":
			var st_hex := 0xe07a22 if coat_id == "atigrado" else (0x6a4529 if coat_id == "cafe" else (0xf2c14e if coat_id == "noche" else (0x2b1a14 if coat_id == "tigre" else 0xff7a22)))
			for v in [16, 26, 36, 46]:
				fill_ellipse(img, 32.0, float(v), 22.0, 3.5, Look.hex(st_hex))
		"vaquita":
			for _i in range(7):
				fill_ellipse(img, rng.randf_range(8.0, 120.0), rng.randf_range(10.0, 54.0), rng.randf_range(7.0, 14.0), rng.randf_range(6.0, 11.0), Look.hex(0x24222e))
		"calico":
			for i in range(9):
				var c := Look.hex(0x3a3240 if i % 3 == 2 else 0xef9435)
				fill_ellipse(img, rng.randf_range(8.0, 120.0), rng.randf_range(10.0, 54.0), rng.randf_range(7.0, 13.0), rng.randf_range(6.0, 11.0), c)
		"carey":
			for i in range(28):
				var c := Look.hex([0xd9822b, 0x7a4426, 0xe8a050][i % 3])
				fill_ellipse(img, rng.randf_range(0.0, 128.0), rng.randf_range(4.0, 60.0), rng.randf_range(3.0, 6.0), rng.randf_range(3.0, 6.0), c)
		"galaxia":
			for i in range(6):
				fill_ellipse(img, rng.randf_range(10.0, 118.0), rng.randf_range(10.0, 54.0), 12.0, 9.0, Look.hex(0xd06ac8 if i % 2 == 0 else 0x4fd0d6, 0.45))
			for i in range(42):
				fill_rect(img, rng.randi_range(0, W - 2), rng.randi_range(0, H - 2), 2, 2, Look.hex(0xffd24a if i % 8 == 0 else 0xffffff))
		"arcoiris":
			var cols := [0xff7a7a, 0xffa64d, 0xffd84d, 0x6ad08a, 0x5ab0ff, 0xb08aff]
			for i in range(cols.size()):
				fill_rect(img, 0, i * 10, W, 10, Look.hex(cols[i]))
		"atardecer":
			var cols := [0x7a5ad0, 0xe86a9a, 0xff9a5a, 0xffd06a]
			for y in range(H):
				var u := float(y) / float(H - 1) * 3.0
				var idx := mini(2, int(floorf(u)))
				var c := Look.hex(cols[idx]).lerp(Look.hex(cols[idx + 1]), u - float(idx))
				fill_rect(img, 0, y, W, 1, c)
		"dorado":
			for _i in range(24):
				fill_rect(img, rng.randi_range(0, W - 2), rng.randi_range(0, H - 2), 2, 2, Look.hex(0xfffbe6))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex
