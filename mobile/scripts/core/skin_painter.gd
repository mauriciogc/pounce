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
	"Ñ": ["01110","00000","10001","11001","10101","10011","10001"],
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

static func stroke_ellipse(img: Image, cx: float, cy: float, rx: float, ry: float, thick: float, col: Color) -> void:
	var x0 := maxi(0, int(floorf(cx - rx - thick)))
	var y0 := maxi(0, int(floorf(cy - ry - thick)))
	var x1 := mini(img.get_width() - 1, int(ceilf(cx + rx + thick)))
	var y1 := mini(img.get_height() - 1, int(ceilf(cy + ry + thick)))
	for py in range(y0, y1 + 1):
		for px in range(x0, x1 + 1):
			var dx := (float(px) - cx) / maxf(0.5, rx)
			var dy := (float(py) - cy) / maxf(0.5, ry)
			var d := sqrt(dx * dx + dy * dy)
			if absf(d - 1.0) <= thick / maxf(1.0, minf(rx, ry)):
				_blend_px(img, px, py, col)

static func draw_text(img: Image, txt: String, cx: int, cy: int, scale: int, col: Color, bold: bool = false) -> void:
	var clean := txt.to_upper().replace("Á", "A").replace("É", "E").replace("Í", "I").replace("Ó", "O").replace("Ú", "U")
	var char_w := (6 * scale) + (scale if bold else 0)
	var total_w := clean.length() * char_w - scale
	var x0 := cx - int(total_w / 2.0)
	var y0 := cy - int(7 * scale / 2.0)
	var r := float(scale) * (0.78 if bold else 0.5)
	for ci in range(clean.length()):
		var ch := clean[ci]
		var rows: Array = GLYPHS.get(ch, GLYPHS[" "])
		for ry in range(7):
			var row_s: String = rows[ry]
			for rx in range(5):
				if row_s[rx] == "1":
					if bold:
						fill_ellipse(img, float(x0 + ci * char_w + rx * scale) + float(scale) * 0.5, float(y0 + ry * scale) + float(scale) * 0.5, r, r, col)
					else:
						fill_rect(img, x0 + ci * char_w + rx * scale, y0 + ry * scale, scale, scale, col)

# 6-face horizontal atlas (each face is 256x256 -> total 1536x256):
# Face index: 0:+X (front-right), 1:-X, 2:+Y(top), 3:-Y(bot), 4:+Z (front-left), 5:-Z(back)
static func cardboard_atlas(room: String, stamp_word: String, stamp_hex: int, count_str: String, seed_val: int) -> ImageTexture:
	var key := "card3_%s_%s_%d_%s" % [room, stamp_word, stamp_hex, count_str]
	if _cache.has(key):
		return _cache[key]
	var S := 256
	var img := Image.create(S * 6, S, false, Image.FORMAT_RGBA8)
	var base := Look.hex(0xe2ad72)
	var light_edge := Color(1.0, 0.94, 0.80, 0.34)
	var dark_edge := Color(0.45, 0.26, 0.11, 0.14)
	var fiber := Color(0.58, 0.37, 0.18, 0.09)
	var tape_col := Look.hex(0xf5e8c8)
	var tape_peel := Look.hex(0xfdf5df)
	var ink := Look.hex(0x2a2234)
	var green := Look.hex(0x3a9452)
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
		for _i in range(5):
			fill_ellipse(img, float(ox + rng.randi_range(24, S - 24)), float(rng.randi_range(185, S - 20)), rng.randf_range(6.0, 14.0), rng.randf_range(3.0, 6.0), dark_edge)

	# Face 2 (+Y TOP): center flap seam + neat cream masking tape + peeled corner + "ARRIBA"
	var tx := 2 * S
	fill_rect(img, tx + 125, 0, 6, S, Color(0.55, 0.34, 0.16, 0.38))
	fill_rect(img, tx + 104, 20, 48, S - 20, tape_col)
	fill_rect(img, tx + 104, 20, 22, 16, Color(0.32, 0.18, 0.08, 0.18))
	fill_rect(img, tx + 104, 6, 26, 16, tape_peel)
	draw_text(img, "ARRIBA", tx + 54, 198, 2, Color(ink.r, ink.g, ink.b, 0.65), true)

	# Face 4 (+Z FRONT-LEFT): top tape, crisp green arrows, crossed-out old word, BOLD rounded main label, circular count badge
	var fz := 4 * S
	fill_rect(img, fz + 104, 0, 48, 68, tape_col)
	for ax in [30, 50]:
		fill_rect(img, fz + ax - 2, 34, 5, 18, green)
		fill_rect(img, fz + ax - 7, 28, 15, 6, green)
		fill_rect(img, fz + ax - 4, 23, 9, 5, green)
	# Optional crossed-out old label above main room name
	if seed_val % 2 == 0:
		draw_text(img, "VARIOS", fz + 128, 96, 3, Color(ink.r, ink.g, ink.b, 0.72), true)
		fill_rect(img, fz + 52, 94, 152, 5, Color(ink.r, ink.g, ink.b, 0.85))
	var sc := 5 if room.length() <= 5 else 4
	draw_text(img, room, fz + 128, 152, sc, ink, true)
	fill_rect(img, fz + 50, 184, 156, 4, Color(ink.r, ink.g, ink.b, 0.42))
	# Circled count top-right (e.g. "5/8")
	stroke_ellipse(img, float(fz + 206), 44.0, 26.0, 19.0, 2.5, Color(ink.r, ink.g, ink.b, 0.65))
	draw_text(img, count_str, fz + 206, 44, 2, ink, true)

	# Face 0 (+X FRONT-RIGHT): rounded hand-hole slot + cleanly centered distressed rubber stamp
	var fx := 0 * S
	fill_rect(img, fx + 92, 32, 72, 16, Look.hex(0x3a2414))
	fill_rect(img, fx + 96, 49, 64, 3, Color(1.0, 0.93, 0.78, 0.5))
	stroke_rect(img, fx + 44, 102, 168, 70, 4, stamp_col)
	draw_text(img, stamp_word, fx + 128, 137, 4, stamp_col, true)
	for _i in range(18):
		fill_ellipse(img, float(fx + rng.randi_range(50, 206)), float(rng.randi_range(108, 166)), 3.0, 3.0, base)

	# Face 1 (-X LEFT): hand-hole slot
	var bx := 1 * S
	fill_rect(img, bx + 92, 32, 72, 16, Look.hex(0x3a2414))

	# Face 5 (-Z BACK): tape + count
	var bz := 5 * S
	fill_rect(img, bz + 104, 0, 48, 68, tape_col)
	draw_text(img, count_str, bz + 82, 132, 3, Color(ink.r, ink.g, ink.b, 0.7), true)

	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func fragile_atlas() -> ImageTexture:
	if _cache.has("fragile_atlas"):
		return _cache["fragile_atlas"]
	var S := 256
	var img := Image.create(S * 6, S, false, Image.FORMAT_RGBA8)
	var base := Look.hex(0xe2ad72)
	var red := Look.hex(0xd94538)
	var cream := Look.hex(0xf7ecd0)
	var ink := Look.hex(0x2a2234)
	img.fill(base)
	for fi in range(6):
		var ox := fi * S
		stroke_rect(img, ox + 4, 4, S - 8, S - 8, 5, Color(1.0, 0.94, 0.80, 0.32))
		stroke_rect(img, ox + 12, 12, S - 24, S - 24, 3, Color(0.45, 0.26, 0.11, 0.14))
	# Face 4 (+Z) & Face 0 (+X): red tape top + red FRAGIL stamp
	for fi in [4, 0, 5, 1]:
		var ox: int = int(fi) * S
		if fi == 4 or fi == 5:
			fill_rect(img, ox + 104, 0, 48, 72, red)
			fill_rect(img, ox + 104, 24, 48, 22, cream)
			draw_text(img, "FRAGIL", ox + 128, 35, 1, red, true)
		stroke_rect(img, ox + 44, 102, 168, 70, 5, red)
		draw_text(img, "FRAGIL", ox + 128, 137, 4, red, true)
		draw_text(img, "TRASTES", ox + 72, 206, 2, Color(ink.r, ink.g, ink.b, 0.72), true)
	# Face 2 (+Y TOP): center seam + red fragile tape
	var tx := 2 * S
	fill_rect(img, tx + 102, 0, 52, S, red)
	for y in [34, 114, 194]:
		fill_rect(img, tx + 106, y, 44, 26, cream)
		draw_text(img, "FRAGIL", tx + 128, y + 13, 1, red, true)
	var tex := ImageTexture.create_from_image(img)
	_cache["fragile_atlas"] = tex
	return tex

static func cushion_tex() -> ImageTexture:
	# Exact 1:1 port of js/vivas.js almohada: soft pink #f3a0b4 with tiny 5-petal white daisies & yellow centers!
	if _cache.has("cushion_daisy"):
		return _cache["cushion_daisy"]
	var W := 256
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xf3a0b4))
	var petal := Look.hex(0xfff4f6)
	var center := Look.hex(0xf2c14e)
	for gy in range(8):
		for gx in range(8):
			var cx := (float(gx) + (0.5 if gy % 2 == 1 else 0.0)) * 32.0 + 8.0
			var cy := float(gy) * 32.0 + 16.0
			for k in range(5):
				var a := float(k) * TAU / 5.0
				fill_ellipse(img, cx + cos(a) * 5.0, cy + sin(a) * 5.0, 3.3, 3.3, petal)
			fill_ellipse(img, cx, cy, 2.7, 2.7, center)
	var tex := ImageTexture.create_from_image(img)
	_cache["cushion_daisy"] = tex
	return tex

static func book_atlas(cover_hex: int, title: String) -> ImageTexture:
	# 6-face horizontal atlas for Libros: gold-ruled top, gold spine title + ribs (+X), lined cream pages (+Z & -Z)
	var key := "book_%d_%s" % [cover_hex, title]
	if _cache.has(key):
		return _cache[key]
	var S := 256
	var img := Image.create(S * 6, S, false, Image.FORMAT_RGBA8)
	var cov := Look.hex(cover_hex)
	var gold := Look.hex(0xf5d678)
	var page := Look.hex(0xfbf5e6)
	var page_line := Color(0.55, 0.50, 0.44, 0.32)
	img.fill(cov)
	# Face 2 (+Y TOP): gold double-ruled decorative cover frame
	var tx := 2 * S
	stroke_rect(img, tx + 18, 18, S - 36, S - 36, 4, gold)
	stroke_rect(img, tx + 30, 30, S - 60, S - 60, 2, Color(gold.r, gold.g, gold.b, 0.65))
	# Face 0 (+X FRONT-RIGHT SPINE): gold vertical end bands + bold gold title ("ATLAS", "COCINA", "GATOS")
	var fx := 0 * S
	fill_rect(img, fx + 20, 0, 8, S, gold)
	fill_rect(img, fx + 34, 0, 4, S, gold)
	fill_rect(img, fx + S - 28, 0, 8, S, gold)
	fill_rect(img, fx + S - 38, 0, 4, S, gold)
	draw_text(img, title, fx + 128, 128, 4, gold, true)
	# Face 4 (+Z FRONT-LEFT PAGES) & Face 5 (-Z BACK PAGES): cream page block with fine page lines & dark cover top/bot edge
	for fi in [4, 5, 1]:
		var px := int(fi) * S
		fill_rect(img, px + 8, 22, S - 16, S - 44, page)
		for py in range(36, S - 32, 14):
			fill_rect(img, px + 10, py, S - 20, 2, page_line)
		# Slight worn scuff on edge
		fill_rect(img, px + 8, 22, 48, 24, Color(0.22, 0.20, 0.28, 0.35))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func maleta_atlas(body_hex: int) -> ImageTexture:
	# 6-face horizontal atlas for Maleta: golden body, dark zipper seam, brown straps, MX & star stickers, scuffs!
	var key := "maleta_%d" % body_hex
	if _cache.has(key):
		return _cache[key]
	var S := 256
	var img := Image.create(S * 6, S, false, Image.FORMAT_RGBA8)
	var base := Look.hex(body_hex)
	var strap := Look.hex(0x6e4028)
	var brass := Look.hex(0xf5d678)
	var zip := Look.hex(0x3a2e38)
	img.fill(base)
	for fi in [0, 1, 4, 5]:
		var ox := int(fi) * S
		# Horizontal dark zipper seam around the middle
		fill_rect(img, ox, 120, S, 10, zip)
		stroke_rect(img, ox + 6, 6, S - 12, S - 12, 4, Color(1.0, 0.96, 0.82, 0.35))
	# Top (+Y) & Front-right (+X) & Back-left (-X): two bold brown straps
	for fi in [2, 0, 1]:
		var ox := int(fi) * S
		fill_rect(img, ox + 46, 0, 24, S, strap)
		fill_rect(img, ox + S - 70, 0, 24, S, strap)
		if fi == 0:
			# Brass buckles on front-right
			fill_rect(img, ox + 42, 138, 32, 22, brass)
			fill_rect(img, ox + S - 74, 138, 32, 22, brass)
			# Crisp round "MX" sticker (white circle with red ring + red MX)
			fill_ellipse(img, float(ox + 152), 92.0, 32.0, 32.0, Color.WHITE)
			stroke_ellipse(img, float(ox + 152), 92.0, 26.0, 26.0, 4.0, Look.hex(0xd9483b))
			draw_text(img, "MX", ox + 152, 92, 2, Look.hex(0xd9483b), true)
			# Crisp purple round sticker with gold star
			fill_ellipse(img, float(ox + 114), 178.0, 28.0, 28.0, Look.hex(0x885fd4))
			stroke_ellipse(img, float(ox + 114), 178.0, 28.0, 28.0, 3.0, Color.WHITE)
			fill_ellipse(img, float(ox + 114), 178.0, 11.0, 11.0, Look.hex(0xffd76a))
			fill_rect(img, ox + 98, 175, 32, 6, Look.hex(0xffd76a))
			fill_rect(img, ox + 111, 162, 6, 32, Look.hex(0xffd76a))
	# Front-left (+Z): distressed travel scuffs
	var fz := 4 * S
	for i in range(14):
		fill_rect(img, fz + 18 + (i * 17) % 110, 60 + (i * 23) % 120, 24, 6, Color(0.28, 0.20, 0.14, 0.42))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func icon_spark(fill_hex: int = 0xffd76a, outline_hex: int = 0x2a2150) -> ImageTexture:
	var key := "ic_spark_%d_%d" % [fill_hex, outline_hex]
	if _cache.has(key):
		return _cache[key]
	var S := 24
	var img := Image.create(S, S, false, Image.FORMAT_RGBA8)
	var fill := Look.hex(fill_hex)
	var ink := Look.hex(outline_hex)
	var c := float(S) * 0.5
	for y in range(S):
		for x in range(S):
			var dx := absf(float(x) + 0.5 - c) / (c - 1.5)
			var dy := absf(float(y) + 0.5 - c) / (c - 1.5)
			var d := pow(dx, 0.58) + pow(dy, 0.58)
			if d <= 0.72:
				img.set_pixel(x, y, fill)
			elif d <= 0.96:
				img.set_pixel(x, y, ink)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func icon_rings(fill_hex: int = 0xffd76a, outline_hex: int = 0x2a2150) -> ImageTexture:
	var key := "ic_rings_%d_%d" % [fill_hex, outline_hex]
	if _cache.has(key):
		return _cache[key]
	var S := 24
	var img := Image.create(S, S, false, Image.FORMAT_RGBA8)
	var fill := Look.hex(fill_hex)
	var ink := Look.hex(outline_hex)
	var c := float(S) * 0.5
	for y in range(S):
		for x in range(S):
			var d := sqrt(pow(float(x) + 0.5 - c, 2.0) + pow(float(y) + 0.5 - c, 2.0))
			if (d >= 7.2 and d <= 10.2) or d <= 4.0:
				img.set_pixel(x, y, fill)
			elif (d >= 6.0 and d < 7.2) or (d > 10.2 and d <= 11.4) or (d > 4.0 and d <= 5.2):
				img.set_pixel(x, y, ink)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func sarape_tex(seed_val: int) -> ImageTexture:
	var key := "sarape_%d" % (seed_val % 3)
	if _cache.has(key):
		return _cache[key]
	var W := 128
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xfaf3e0))
	var stripes := [
		[8, 12, 0xf26b9a], [24, 8, 0x58c47a], [36, 10, 0xf6c244],
		[52, 12, 0x9b6bd6], [68, 8, 0x4fb8c8], [82, 14, 0xf26b9a],
		[100, 8, 0x58c47a], [112, 10, 0xf6c244],
	]
	for st in stripes:
		fill_rect(img, 0, int(st[0]), W, int(st[1]), Look.hex(int(st[2])))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func wicker_tex() -> ImageTexture:
	if _cache.has("wicker"):
		return _cache["wicker"]
	var W := 128
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xd4a46a))
	var dark := Look.hex(0xb07f46)
	var light := Look.hex(0xe8be84)
	for y in range(0, W, 12):
		fill_rect(img, 0, y, W, 2, dark)
		for x in range(0, W, 16):
			var ox := 8 if (y / 12) % 2 == 1 else 0
			fill_rect(img, (x + ox) % W, y + 3, 10, 6, light)
	var tex := ImageTexture.create_from_image(img)
	_cache["wicker"] = tex
	return tex

static func floral_tex() -> ImageTexture:
	if _cache.has("floral_sillon"):
		return _cache["floral_sillon"]
	var W := 192
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xe9a38f))
	var petal_cols := [Look.hex(0xfff3d6), Look.hex(0xc9566a), Look.hex(0x7fb27a)]
	var center_col := Look.hex(0xf2c94c)
	for i in range(16):
		var fx := float((i * 53 + 18) % W)
		var fy := float((i * 89 + 22) % W)
		var pc: Color = petal_cols[i % 3]
		for k in range(5):
			var a := float(k) * TAU / 5.0
			fill_ellipse(img, fx + cos(a) * 8.0, fy + sin(a) * 8.0, 5.5, 5.5, pc)
		fill_ellipse(img, fx, fy, 4.0, 4.0, center_col)
	var tex := ImageTexture.create_from_image(img)
	_cache["floral_sillon"] = tex
	return tex

static func wood_tex(base_hex: int = 0xd6a26e) -> ImageTexture:
	var key := "wood_%d" % base_hex
	if _cache.has(key):
		return _cache[key]
	var W := 128
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(base_hex))
	var grain := Color(0.35, 0.20, 0.08, 0.20)
	for y in range(4, W, 11):
		fill_rect(img, 0, y, W, 2, grain)
	fill_ellipse(img, 42.0, 56.0, 12.0, 5.0, grain)
	fill_ellipse(img, 96.0, 92.0, 10.0, 4.0, grain)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func baul_tex() -> ImageTexture:
	if _cache.has("baul_stars"):
		return _cache["baul_stars"]
	var W := 192
	var H := 96
	var img := Image.create(W, H, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0x3d8fb5))
	var plank := Color(0.08, 0.20, 0.36, 0.25)
	for y in range(20, H, 22):
		fill_rect(img, 0, y, W, 2, plank)
	var gold := Look.hex(0xffd76a)
	for pt in [[34, 30, 11], [96, 56, 9], [156, 34, 12], [134, 74, 7]]:
		var cx := float(pt[0])
		var cy := float(pt[1])
		var r := float(pt[2])
		fill_ellipse(img, cx, cy, r * 0.65, r * 0.65, gold)
		fill_rect(img, int(cx - r), int(cy - 2), int(r * 2.0), 4, gold)
		fill_rect(img, int(cx - 2), int(cy - r), 4, int(r * 2.0), gold)
	var tex := ImageTexture.create_from_image(img)
	_cache["baul_stars"] = tex
	return tex

static func cookie_lid_tex() -> ImageTexture:
	if _cache.has("cookie_lid"):
		return _cache["cookie_lid"]
	var W := 192
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0x23427a))
	stroke_ellipse(img, 96.0, 96.0, 82.0, 82.0, 4.5, Look.hex(0xe8c66a))
	var cookie := Look.hex(0xf4e4c1)
	fill_ellipse(img, 96.0, 96.0, 20.0, 20.0, cookie)
	for i in range(7):
		var a := float(i) * TAU / 7.0
		fill_ellipse(img, 96.0 + cos(a) * 44.0, 96.0 + sin(a) * 44.0, 17.0, 17.0, cookie)
	var tex := ImageTexture.create_from_image(img)
	_cache["cookie_lid"] = tex
	return tex

static func suavecito_tex() -> ImageTexture:
	if _cache.has("suavecito"):
		return _cache["suavecito"]
	var img := Image.create(224, 56, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xe8457a))
	draw_text(img, "SUAVECITO", 112, 28, 3, Color.WHITE, true)
	var tex := ImageTexture.create_from_image(img)
	_cache["suavecito"] = tex
	return tex

static func recipe_page_tex(is_chile: bool) -> ImageTexture:
	var key := "recipe_" + ("c" if is_chile else "p")
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(128, 192, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xfffaf0))
	fill_rect(img, 14, 14, 68, 10, Look.hex(0xb8323f))
	if is_chile:
		fill_ellipse(img, 68.0, 66.0, 28.0, 14.0, Look.hex(0xd9483b))
		fill_ellipse(img, 38.0, 56.0, 9.0, 6.0, Look.hex(0x3c8a4f))
	else:
		fill_ellipse(img, 64.0, 74.0, 32.0, 20.0, Look.hex(0xc4643a))
		fill_ellipse(img, 64.0, 58.0, 30.0, 7.0, Look.hex(0xf6e2a8))
	var line_col := Color(0.60, 0.56, 0.50, 0.58)
	for y in range(106, 176, 12):
		fill_rect(img, 14, y, 96 if (y / 12) % 2 == 0 else 78, 4, line_col)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

static func mantel_tex() -> ImageTexture:
	if _cache.has("mantel"):
		return _cache["mantel"]
	var W := 192
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0xfffaf2))
	var cols := [Look.hex(0xe8445a), Look.hex(0xf2c14e), Look.hex(0x3d8fb5), Look.hex(0x58b968), Look.hex(0x9a6cc4)]
	for i in range(18):
		var a := float(i) * TAU / 18.0
		var fx := 96.0 + cos(a) * 78.0
		var fy := 96.0 + sin(a) * 78.0
		fill_ellipse(img, fx, fy, 7.0, 7.0, cols[i % 5])
		fill_ellipse(img, fx, fy, 2.5, 2.5, Color.WHITE)
	stroke_ellipse(img, 96.0, 96.0, 90.0, 90.0, 3.0, Look.hex(0x3d8fb5))
	var tex := ImageTexture.create_from_image(img)
	_cache["mantel"] = tex
	return tex

static func quilt_blue_tex() -> ImageTexture:
	if _cache.has("quilt_blue"):
		return _cache["quilt_blue"]
	var W := 128
	var img := Image.create(W, W, false, Image.FORMAT_RGBA8)
	img.fill(Look.hex(0x4b9ccc))
	var seam := Color(0.12, 0.16, 0.36, 0.28)
	fill_rect(img, 62, 10, 4, W - 20, seam)
	fill_rect(img, 10, 62, W - 20, 4, seam)
	stroke_rect(img, 8, 8, W - 16, W - 16, 3, Color(1, 1, 1, 0.72))
	stroke_rect(img, 2, 2, W - 4, W - 4, 4, Look.hex(0x2a6f96))
	var tex := ImageTexture.create_from_image(img)
	_cache["quilt_blue"] = tex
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
