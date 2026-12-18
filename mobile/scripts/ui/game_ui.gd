extends CanvasLayer

# 1:1 Native Port of css/game.css, js/album.js, js/cover.js & js/game.js UI:
# - True Baloo 2 ExtraBold (wght=800) & Bold (wght=700) variable font weights
# - Exact tilts: Logo -4 deg, Récord card -3 deg, Screen titles -2 deg, Corner info cards +2 deg
# - Exact Cover: Récord prize card with straddling top tab & 4-point gold stars, Jugar, Álbum [N/45], Tu gato
# - Exact Full-Screen Álbum: "Volver", "Piezas" / "Poses" tabs, 4-col sticker grid, separate Detail view with oval ring + cat on piece + Anterior/Siguiente
# - Exact Full-Screen Tu gato: "Volver", 3D cat on oval ring + corner info sticker, "Color" / "Accesorio" tabs, 4-col grid with swatches & slot sections + locked try-on
# - Exact Game Over: staggered reveal, score count-up, peeking 3D cat, Next-Prize sub-card, Inicio & Jugar otra vez
# - Zero emojis anywhere in player-facing text.

@export var game_path: NodePath

const INK := Color(0.165, 0.129, 0.314, 1.0)       # #2a2150
const INK_MUTED := Color(0.353, 0.314, 0.502, 1.0) # #5a5080
const GOLD := Color(1.0, 0.843, 0.416, 1.0)        # #ffd76a
const LILAC := Color(0.663, 0.651, 0.933, 1.0)     # #a9a6ee
const MINT := Color(0.624, 0.839, 0.839, 1.0)      # #9fd6d6
const XP_RED := Color(0.886, 0.341, 0.298, 1.0)    # #e2574c
const CHIP_GREEN := Color(0.498, 0.863, 0.612, 1.0)# #7fdc9c

var game: GameController
var thumbs: ThumbBaker
var font: FontVariation
var font_bold: FontVariation

var hud_root: Control
var score_lbl: Label
var best_lbl: Label
var xp_pill: PanelContainer
var combo_box: HBoxContainer
var combo_chip: PanelContainer
var combo_chip_lbl: Label
var note_box: PanelContainer
var note_tag_panel: PanelContainer
var note_tag_lbl: Label
var note_name_lbl: Label
var hint_panel: PanelContainer
var mute_btn: Button
var mute_icon: Control
var pop_layer: Control

# Cover screen
var cover_panel: Control
var logo_lbl: Label
var cbest_wrap: Control
var cbest_card: PanelContainer
var cbest_tab_panel: PanelContainer
var cbest_tab_lbl: Label
var cbest_num: Label
var mode_panel: PanelContainer
var normal_btn: Button
var experto_btn: Button
var play_btn: Button
var cover_sub_btns: HBoxContainer
var album_btn_ref: Button
var album_count_badge: Label

# Game Over
var over_panel: ColorRect
var over_card: PanelContainer
var over_peek_holder: Node3D
var over_peek_cat: CatRig
var over_score: Label
var over_best_panel: PanelContainer
var over_best_lbl: Label
var over_stat_panel: PanelContainer
var over_stat_lbl: Label
var over_next_panel: PanelContainer
var over_next_title: Label
var over_next_sub: Label
var over_next_fill: ColorRect
var xp_open_box: VBoxContainer
var home_btn: Button
var again_btn: Button
var _score_count_val: float = 0.0

# Experto explanation modal
var xp_sheet: ColorRect
var _xp_after_ok: Callable

# Full-screen Sticker Álbum (Grid + Separate Detail View)
var album_screen: ColorRect
var album_back_btn: Button
var album_grid_view: VBoxContainer
var album_detail_view: VBoxContainer
var album_tab := "pieces"
var album_tab_pieces: Button
var album_tab_poses: Button
var album_lead_lbl: Label
var album_grid: GridContainer
var album_stage: Node3D
var album_spin_node: Node3D
var album_detail_name: Label
var album_detail_desc: Label
var album_detail_counter: Label
var album_detail_idx: int = 0
var album_all_ids: Array[String] = []

# Full-screen Sticker Tu Gato
var ward_screen: ColorRect
var ward_scroll_vbox: VBoxContainer
var ward_cat_holder: Node3D
var ward_info_tag: Label
var ward_info_name: Label
var ward_info_desc: Label
var ward_lead_lbl: Label
var ward_tab := "color"
var ward_tab_color: Button
var ward_tab_acc: Button

var _combo_tween: Tween
var _note_tween: Tween

func _ready() -> void:
	game = get_node(game_path) as GameController
	thumbs = ThumbBaker.new()
	add_child(thumbs)
	album_all_ids = PropsCatalog.all_album_ids()
	if ResourceLoader.exists("res://assets/fonts/baloo2.woff2"):
		var base_f: Font = load("res://assets/fonts/baloo2.woff2")
		var wght_tag: int = TextServerManager.get_primary_interface().name_to_tag("wght")
		font = FontVariation.new()
		font.base_font = base_f
		font.variation_opentype = { wght_tag: 800 }
		font_bold = FontVariation.new()
		font_bold.base_font = base_f
		font_bold.variation_opentype = { wght_tag: 700 }
	_build_ui()
	_apply_safe_area()
	get_viewport().size_changed.connect(_apply_safe_area)

	game.score_changed.connect(_on_score_changed)
	game.combo_flashed.connect(_on_combo_flashed)
	game.combo_dropped.connect(_on_combo_dropped)
	game.piece_discovered.connect(_on_piece_discovered)
	game.pop_text_requested.connect(_on_pop_text)
	game.hint_hidden.connect(_on_hint_hidden)
	game.game_over_shown.connect(_on_game_over)
	game.game_restarted.connect(_on_game_restarted)
	game.cover_entered.connect(_on_cover_entered)
	game.cover_exited.connect(_on_cover_exited)

# --- Cel-Sticker Style Helpers ---

func _sticker_box(bg: Color, radius: int = 18, border: int = 3, shadow_y: int = 5, pad_x: int = 16, pad_y: int = 10, border_col: Color = INK) -> StyleBoxFlat:
	var st := StyleBoxFlat.new()
	st.bg_color = bg
	st.corner_radius_top_left = radius
	st.corner_radius_top_right = radius
	st.corner_radius_bottom_left = radius
	st.corner_radius_bottom_right = radius
	st.border_width_left = border
	st.border_width_right = border
	st.border_width_top = border
	st.border_width_bottom = border
	st.border_color = border_col
	if shadow_y > 0:
		st.shadow_color = border_col
		st.shadow_size = 1
		st.shadow_offset = Vector2(0, shadow_y)
	st.content_margin_left = pad_x
	st.content_margin_right = pad_x
	st.content_margin_top = pad_y
	st.content_margin_bottom = pad_y
	return st

func _style_label(lbl: Label, sz: int, col: Color, outline_sz: int = 0, shadow_y: int = 0, use_bold: bool = false) -> void:
	var f: Font = font_bold if (use_bold and font_bold != null) else font
	if f != null:
		lbl.add_theme_font_override("font", f)
	lbl.add_theme_font_size_override("font_size", sz)
	lbl.add_theme_color_override("font_color", col)
	if outline_sz > 0:
		lbl.add_theme_constant_override("outline_size", outline_sz)
		lbl.add_theme_color_override("font_outline_color", INK)
	if shadow_y > 0:
		lbl.add_theme_constant_override("shadow_offset_x", 0)
		lbl.add_theme_constant_override("shadow_offset_y", shadow_y)
		lbl.add_theme_constant_override("shadow_outline_size", outline_sz)
		lbl.add_theme_color_override("font_shadow_color", INK)

func _make_sticker_btn(text: String, bg: Color, fg: Color = INK, sz: int = 21, min_h: int = 54, radius: int = 18, shadow_y: int = 5, border_col: Color = INK) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, min_h)
	if font != null:
		b.add_theme_font_override("font", font)
	b.add_theme_font_size_override("font_size", sz)
	b.add_theme_color_override("font_color", fg)
	b.add_theme_color_override("font_hover_color", fg)
	b.add_theme_color_override("font_pressed_color", fg)
	b.add_theme_color_override("font_focus_color", fg)
	var border_w := 3 if shadow_y > 0 or border_col == INK else 2
	var norm := _sticker_box(bg, radius, border_w, shadow_y, 14, 6, border_col)
	var hov := _sticker_box(bg.lightened(0.05), radius, border_w, shadow_y, 14, 6, border_col)
	var prs := _sticker_box(bg, radius, border_w, mini(1, shadow_y), 14, 6, border_col)
	b.add_theme_stylebox_override("normal", norm)
	b.add_theme_stylebox_override("hover", hov)
	b.add_theme_stylebox_override("pressed", prs)
	b.add_theme_stylebox_override("focus", norm)
	return b

func _make_tilted_title(text: String, sz: int, deg: float, min_h: int) -> Control:
	var wrap := Control.new()
	wrap.custom_minimum_size = Vector2(0, min_h)
	wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lbl := Label.new()
	lbl.text = text
	lbl.set_anchors_preset(Control.PRESET_FULL_RECT)
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl.resized.connect(func() -> void:
		lbl.pivot_offset = lbl.size * 0.5
		lbl.rotation = deg_to_rad(deg)
	)
	_style_label(lbl, sz, Color.WHITE, int(sz * 0.19), int(maxf(4.0, sz * 0.08)))
	wrap.add_child(lbl)
	return wrap

func _build_ui() -> void:
	var touch_zone := Control.new()
	touch_zone.set_anchors_preset(Control.PRESET_FULL_RECT)
	touch_zone.mouse_filter = Control.MOUSE_FILTER_PASS
	touch_zone.gui_input.connect(_on_stage_input)
	add_child(touch_zone)

	pop_layer = Control.new()
	pop_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	pop_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(pop_layer)

	# --- HUD ---
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hud_root)

	var top_box := VBoxContainer.new()
	top_box.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_box.offset_top = 18
	top_box.alignment = BoxContainer.ALIGNMENT_CENTER
	top_box.add_theme_constant_override("separation", 4)
	top_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.add_child(top_box)

	score_lbl = Label.new()
	score_lbl.text = "0"
	score_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(score_lbl, 74, Color.WHITE, 14, 5)
	top_box.add_child(score_lbl)

	best_lbl = Label.new()
	best_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(best_lbl, 17, Color(INK.r, INK.g, INK.b, 0.82), 0, 0, true)
	top_box.add_child(best_lbl)

	var xp_c := CenterContainer.new()
	xp_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	xp_pill = PanelContainer.new()
	xp_pill.visible = false
	xp_pill.add_theme_stylebox_override("panel", _sticker_box(XP_RED, 9, 2, 2, 10, 2))
	var xpl := Label.new()
	xpl.text = "Experto"
	_style_label(xpl, 14, Color.WHITE)
	xp_pill.add_child(xpl)
	xp_c.add_child(xp_pill)
	top_box.add_child(xp_c)

	# Centro sticker tag with geometric 4-point gold stars
	var combo_wrap := CenterContainer.new()
	combo_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	combo_box = HBoxContainer.new()
	combo_box.alignment = BoxContainer.ALIGNMENT_CENTER
	combo_box.add_theme_constant_override("separation", 10)
	combo_box.modulate.a = 0.0
	var star_l := _SparkIcon.new()
	star_l.custom_minimum_size = Vector2(16, 16)
	var tag_card := PanelContainer.new()
	tag_card.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 4, 14, 4))
	var tag_row := HBoxContainer.new()
	tag_row.add_theme_constant_override("separation", 8)
	var centro_lbl := Label.new()
	centro_lbl.text = "Centro"
	_style_label(centro_lbl, 20, INK)
	tag_row.add_child(centro_lbl)
	combo_chip = PanelContainer.new()
	combo_chip.add_theme_stylebox_override("panel", _sticker_box(CHIP_GREEN, 8, 2, 0, 8, 1))
	combo_chip_lbl = Label.new()
	combo_chip_lbl.text = "x2"
	_style_label(combo_chip_lbl, 17, INK)
	combo_chip.add_child(combo_chip_lbl)
	tag_row.add_child(combo_chip)
	tag_card.add_child(tag_row)
	var star_r := _SparkIcon.new()
	star_r.custom_minimum_size = Vector2(16, 16)
	combo_box.add_child(star_l)
	combo_box.add_child(tag_card)
	combo_box.add_child(star_r)
	combo_wrap.add_child(combo_box)
	top_box.add_child(combo_wrap)

	# Nuevo / Al álbum sticker note
	var note_wrap := CenterContainer.new()
	note_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	note_box = PanelContainer.new()
	note_box.modulate.a = 0.0
	note_box.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 4, 12, 4))
	var note_row := HBoxContainer.new()
	note_row.add_theme_constant_override("separation", 8)
	note_tag_panel = PanelContainer.new()
	note_tag_panel.add_theme_stylebox_override("panel", _sticker_box(GOLD, 9, 2, 0, 8, 1))
	note_tag_lbl = Label.new()
	note_tag_lbl.text = "Nuevo"
	_style_label(note_tag_lbl, 15, INK)
	note_tag_panel.add_child(note_tag_lbl)
	note_name_lbl = Label.new()
	_style_label(note_name_lbl, 19, INK)
	note_row.add_child(note_tag_panel)
	note_row.add_child(note_name_lbl)
	note_box.add_child(note_row)
	note_wrap.add_child(note_box)
	top_box.add_child(note_wrap)

	# Bottom dark hint pill
	var hint_wrap := CenterContainer.new()
	hint_wrap.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	hint_wrap.offset_top = -86
	hint_wrap.offset_bottom = -30
	hint_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hint_panel = PanelContainer.new()
	hint_panel.add_theme_stylebox_override("panel", _sticker_box(Color(INK.r, INK.g, INK.b, 0.82), 99, 0, 0, 20, 9))
	var h_lbl := Label.new()
	h_lbl.text = "Mantén presionado y suelta"
	_style_label(h_lbl, 17, Color.WHITE, 0, 0, true)
	hint_panel.add_child(h_lbl)
	hint_wrap.add_child(hint_panel)
	hud_root.add_child(hint_wrap)

	# --- COVER SCREEN ---
	cover_panel = Control.new()
	cover_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	cover_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(cover_panel)

	var c_top := VBoxContainer.new()
	c_top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	c_top.offset_top = 42
	c_top.alignment = BoxContainer.ALIGNMENT_CENTER
	c_top.add_theme_constant_override("separation", 2)
	c_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cover_panel.add_child(c_top)

	# Properly tilted -4 deg logo inside non-layout Control wrapper
	var logo_wrap := _make_tilted_title("Pounce!", 86, -4.0, 106)
	c_top.add_child(logo_wrap)

	var sub := Label.new()
	sub.text = "salta de mueble en mueble"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(sub, 19, Color(INK.r, INK.g, INK.b, 0.88), 0, 0, true)
	c_top.add_child(sub)

	# Tilted -3 deg Récord prize card with straddling top gold tab & corner stars!
	cbest_wrap = Control.new()
	cbest_wrap.custom_minimum_size = Vector2(180, 92)
	cbest_wrap.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	cbest_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cbest_wrap.visible = false
	var cbest_rot := Control.new()
	cbest_rot.set_anchors_preset(Control.PRESET_FULL_RECT)
	cbest_rot.pivot_offset = Vector2(90, 46)
	cbest_rot.rotation = deg_to_rad(-3.0)
	cbest_rot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cbest_wrap.add_child(cbest_rot)

	cbest_card = PanelContainer.new()
	cbest_card.position = Vector2(26, 22)
	cbest_card.custom_minimum_size = Vector2(128, 56)
	cbest_card.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 16, 3, 4, 18, 8))
	cbest_num = Label.new()
	cbest_num.text = "0"
	cbest_num.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(cbest_num, 36, GOLD, 10, 0)
	cbest_card.add_child(cbest_num)
	cbest_rot.add_child(cbest_card)

	cbest_tab_panel = PanelContainer.new()
	cbest_tab_panel.position = Vector2(52, 8)
	cbest_tab_panel.custom_minimum_size = Vector2(76, 22)
	cbest_tab_panel.add_theme_stylebox_override("panel", _sticker_box(GOLD, 9, 2, 0, 10, 1))
	cbest_tab_lbl = Label.new()
	cbest_tab_lbl.text = "Récord"
	cbest_tab_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(cbest_tab_lbl, 13, INK)
	cbest_tab_panel.add_child(cbest_tab_lbl)
	cbest_rot.add_child(cbest_tab_panel)

	var cb_sl := _SparkIcon.new()
	cb_sl.position = Vector2(14, 12)
	cb_sl.custom_minimum_size = Vector2(16, 16)
	cbest_rot.add_child(cb_sl)
	var cb_sr := _SparkIcon.new()
	cb_sr.position = Vector2(148, 12)
	cb_sr.custom_minimum_size = Vector2(16, 16)
	cbest_rot.add_child(cb_sr)
	c_top.add_child(cbest_wrap)

	# Bottom Cover Controls
	var c_bot := VBoxContainer.new()
	c_bot.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	c_bot.offset_left = 48
	c_bot.offset_right = -48
	c_bot.offset_top = -236
	c_bot.offset_bottom = -42
	c_bot.alignment = BoxContainer.ALIGNMENT_END
	c_bot.add_theme_constant_override("separation", 14)
	cover_panel.add_child(c_bot)

	var mode_wrap := CenterContainer.new()
	mode_panel = PanelContainer.new()
	mode_panel.visible = false
	mode_panel.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 16, 3, 4, 5, 5))
	var m_row := HBoxContainer.new()
	m_row.add_theme_constant_override("separation", 4)
	normal_btn = _make_sticker_btn("Normal", GOLD, INK, 17, 40, 11, 0)
	normal_btn.custom_minimum_size = Vector2(104, 40)
	normal_btn.pressed.connect(func() -> void: game.set_mode("normal"))
	experto_btn = _make_sticker_btn("Experto", Color.TRANSPARENT, INK, 17, 40, 11, 0)
	experto_btn.custom_minimum_size = Vector2(104, 40)
	experto_btn.pressed.connect(_on_select_experto)
	m_row.add_child(normal_btn)
	m_row.add_child(experto_btn)
	mode_panel.add_child(m_row)
	mode_wrap.add_child(mode_panel)
	c_bot.add_child(mode_wrap)

	var play_wrap := CenterContainer.new()
	play_btn = _make_sticker_btn("Jugar", LILAC, INK, 28, 62, 20, 6)
	play_btn.custom_minimum_size = Vector2(260, 62)
	play_btn.pressed.connect(func() -> void: game.play_from_cover())
	play_wrap.add_child(play_btn)
	c_bot.add_child(play_wrap)

	cover_sub_btns = HBoxContainer.new()
	cover_sub_btns.alignment = BoxContainer.ALIGNMENT_CENTER
	cover_sub_btns.add_theme_constant_override("separation", 12)
	album_btn_ref = _make_sticker_btn("", Color.WHITE, INK, 19, 46, 15, 4)
	album_btn_ref.custom_minimum_size = Vector2(146, 46)
	album_btn_ref.pressed.connect(_open_album)
	var alb_row := HBoxContainer.new()
	alb_row.set_anchors_preset(Control.PRESET_FULL_RECT)
	alb_row.alignment = BoxContainer.ALIGNMENT_CENTER
	alb_row.add_theme_constant_override("separation", 6)
	alb_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var alb_txt := Label.new()
	alb_txt.text = "Álbum"
	_style_label(alb_txt, 19, INK)
	var badge_p := PanelContainer.new()
	badge_p.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	badge_p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	badge_p.add_theme_stylebox_override("panel", _sticker_box(INK, 8, 0, 0, 7, 2))
	album_count_badge = Label.new()
	album_count_badge.text = "0/45"
	_style_label(album_count_badge, 13, Color.WHITE)
	badge_p.add_child(album_count_badge)
	alb_row.add_child(alb_txt)
	alb_row.add_child(badge_p)
	album_btn_ref.add_child(alb_row)
	var cat_btn := _make_sticker_btn("Tu gato", Color.WHITE, INK, 19, 46, 15, 4)
	cat_btn.custom_minimum_size = Vector2(118, 46)
	cat_btn.pressed.connect(_open_wardrobe)
	cover_sub_btns.add_child(album_btn_ref)
	cover_sub_btns.add_child(cat_btn)
	c_bot.add_child(cover_sub_btns)

	_build_game_over()
	_build_xp_sheet()

	# Mute button sits below full-screen Álbum / Tu gato (matching PWA z-index: 5 vs 7)
	mute_btn = Button.new()
	mute_btn.text = ""
	mute_btn.custom_minimum_size = Vector2(46, 46)
	mute_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	mute_btn.offset_left = -62
	mute_btn.offset_right = -16
	mute_btn.offset_top = 18
	mute_btn.offset_bottom = 64
	var m_st := _sticker_box(Color(1, 1, 1, 0.88), 23, 0, 3, 0, 0, Color(INK.r, INK.g, INK.b, 0.18))
	mute_btn.add_theme_stylebox_override("normal", m_st)
	mute_btn.add_theme_stylebox_override("hover", m_st)
	mute_btn.add_theme_stylebox_override("pressed", m_st)
	mute_btn.add_theme_stylebox_override("focus", m_st)
	mute_btn.pressed.connect(_on_mute_pressed)
	mute_icon = _SpeakerIcon.new()
	mute_icon.set_anchors_preset(Control.PRESET_FULL_RECT)
	mute_icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mute_btn.add_child(mute_icon)
	add_child(mute_btn)

	_build_album_screen()
	_build_wardrobe_screen()

func _build_game_over() -> void:
	over_panel = ColorRect.new()
	over_panel.color = Color(INK.r, INK.g, INK.b, 0.22)
	over_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	over_panel.visible = false
	add_child(over_panel)

	var o_center := CenterContainer.new()
	o_center.set_anchors_preset(Control.PRESET_FULL_RECT)
	over_panel.add_child(o_center)

	var sheet := VBoxContainer.new()
	sheet.alignment = BoxContainer.ALIGNMENT_CENTER
	sheet.add_theme_constant_override("separation", -44)
	o_center.add_child(sheet)

	var peek_wrap := CenterContainer.new()
	var peek_prev := _build_3d_preview(148, true, false)
	var peek_svc: SubViewportContainer = peek_prev["container"]
	peek_svc.custom_minimum_size = Vector2(164, 148)
	over_peek_holder = peek_prev["holder"]
	(peek_prev["cam"] as Camera3D).look_at_from_position(Vector3(0.0, 0.96, 1.32), Vector3(0.0, 0.82, 0.0), Vector3.UP)
	peek_wrap.add_child(peek_svc)
	sheet.add_child(peek_wrap)

	over_card = PanelContainer.new()
	over_card.custom_minimum_size = Vector2(310, 0)
	over_card.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 28, 3, 8, 22, 20))
	sheet.add_child(over_card)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	over_card.add_child(vbox)

	over_score = Label.new()
	over_score.text = "0"
	over_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(over_score, 86, MINT, 16, 5)
	vbox.add_child(over_score)

	var unit_lbl := Label.new()
	unit_lbl.text = "puntos"
	unit_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(unit_lbl, 18, INK_MUTED, 0, 0, true)
	vbox.add_child(unit_lbl)

	var ob_c := CenterContainer.new()
	over_best_panel = PanelContainer.new()
	over_best_panel.visible = false
	over_best_panel.add_theme_stylebox_override("panel", _sticker_box(GOLD, 11, 2, 3, 14, 3))
	over_best_lbl = Label.new()
	_style_label(over_best_lbl, 17, INK)
	over_best_panel.add_child(over_best_lbl)
	ob_c.add_child(over_best_panel)
	vbox.add_child(ob_c)

	var os_c := CenterContainer.new()
	over_stat_panel = PanelContainer.new()
	over_stat_panel.visible = false
	over_stat_panel.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 3, 14, 4))
	over_stat_lbl = Label.new()
	_style_label(over_stat_lbl, 18, INK)
	over_stat_panel.add_child(over_stat_lbl)
	os_c.add_child(over_stat_panel)
	vbox.add_child(os_c)

	over_next_panel = PanelContainer.new()
	over_next_panel.visible = false
	over_next_panel.add_theme_stylebox_override("panel", _sticker_box(Color(0.957, 0.953, 1.0, 1.0), 16, 2, 0, 14, 10))
	var np_vb := VBoxContainer.new()
	np_vb.add_theme_constant_override("separation", 5)
	over_next_title = Label.new()
	over_next_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_style_label(over_next_title, 16, INK)
	np_vb.add_child(over_next_title)
	var bar_bg := PanelContainer.new()
	bar_bg.custom_minimum_size = Vector2(0, 12)
	bar_bg.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 6, 2, 0, 0, 0))
	over_next_fill = ColorRect.new()
	over_next_fill.color = LILAC
	over_next_fill.custom_minimum_size = Vector2(0, 8)
	bar_bg.add_child(over_next_fill)
	np_vb.add_child(bar_bg)
	over_next_sub = Label.new()
	_style_label(over_next_sub, 14, INK_MUTED, 0, 0, true)
	np_vb.add_child(over_next_sub)
	over_next_panel.add_child(np_vb)
	vbox.add_child(over_next_panel)

	xp_open_box = VBoxContainer.new()
	xp_open_box.visible = false
	xp_open_box.add_theme_constant_override("separation", 6)
	var xpl := Label.new()
	xpl.text = "Experto abierto"
	xpl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(xpl, 18, XP_RED)
	xp_open_box.add_child(xpl)
	var try_xp := _make_sticker_btn("Probar Experto", XP_RED, Color.WHITE, 19, 48, 18, 5)
	try_xp.pressed.connect(_on_try_experto_from_over)
	xp_open_box.add_child(try_xp)
	vbox.add_child(xp_open_box)

	var btn_row := HBoxContainer.new()
	btn_row.add_theme_constant_override("separation", 10)
	home_btn = _make_sticker_btn("Inicio", Color.WHITE, INK, 19, 54, 18, 5)
	home_btn.pressed.connect(func() -> void: game.go_home())
	again_btn = _make_sticker_btn("Jugar otra vez", LILAC, INK, 20, 54, 18, 5)
	again_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	again_btn.pressed.connect(func() -> void:
		if game.can_restart_from_over(): game.restart()
	)
	btn_row.add_child(home_btn)
	btn_row.add_child(again_btn)
	vbox.add_child(btn_row)

func _build_xp_sheet() -> void:
	xp_sheet = ColorRect.new()
	xp_sheet.color = Color(INK.r, INK.g, INK.b, 0.35)
	xp_sheet.set_anchors_preset(Control.PRESET_FULL_RECT)
	xp_sheet.visible = false
	add_child(xp_sheet)

	var cc := CenterContainer.new()
	cc.set_anchors_preset(Control.PRESET_FULL_RECT)
	xp_sheet.add_child(cc)
	var card := PanelContainer.new()
	card.custom_minimum_size = Vector2(340, 0)
	card.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 26, 3, 8, 22, 20))
	cc.add_child(card)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	card.add_child(vb)

	var title := Label.new()
	title.text = "Experto"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(title, 30, XP_RED)
	vb.add_child(title)

	for line in [
		"• Piezas más chicas y más lejos",
		"• Más piezas con vida, y más rápidas",
		"• El centro es más chico y vale el doble",
		"Tu récord de Experto va aparte. Lo que ya ganaste no cambia.",
	]:
		var l := Label.new()
		l.text = line
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_style_label(l, 17, INK, 0, 0, true)
		vb.add_child(l)

	var ok := _make_sticker_btn("Va", XP_RED, Color.WHITE, 21, 52, 18, 5)
	ok.pressed.connect(func() -> void:
		SaveData.set_val("jump-xp-seen", true)
		xp_sheet.visible = false
		if _xp_after_ok.is_valid(): _xp_after_ok.call()
	)
	vb.add_child(ok)

func _build_3d_preview(h_px: int, transparent: bool = false, with_ring: bool = true, ring_r: float = 1.05) -> Dictionary:
	var svc := SubViewportContainer.new()
	svc.custom_minimum_size = Vector2(0, h_px)
	svc.stretch = true
	var sv := SubViewport.new()
	sv.own_world_3d = true
	sv.transparent_bg = transparent
	sv.msaa_3d = Viewport.MSAA_2X
	svc.add_child(sv)

	var root := Node3D.new()
	sv.add_child(root)
	var env := Environment.new()
	env.background_mode = Environment.BG_CLEAR_COLOR if transparent else Environment.BG_COLOR
	env.background_color = Color(0, 0, 0, 0) if transparent else MINT
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_energy = 0.0
	var we := WorldEnvironment.new()
	we.environment = env
	root.add_child(we)

	var sun := DirectionalLight3D.new()
	sun.light_color = Look.hex(0xfff7ec)
	sun.light_energy = 1.0
	sun.rotation_degrees = Vector3(-45.0, 35.0, 0.0)
	root.add_child(sun)

	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 3.2
	cam.look_at_from_position(Vector3(4.0, 3.6, 4.0), Vector3(0.0, 0.65, 0.0), Vector3.UP)
	root.add_child(cam)

	if with_ring:
		var rm := TorusMesh.new()
		rm.inner_radius = ring_r - 0.032
		rm.outer_radius = ring_r
		rm.rings = 40
		rm.ring_segments = 6
		var ring_node := MeshInstance3D.new()
		ring_node.mesh = rm
		ring_node.material_override = Look.flat_mat(0x2a2150)
		ring_node.scale = Vector3(1.0, 0.2, 1.0)
		root.add_child(ring_node)

	var holder := Node3D.new()
	root.add_child(holder)
	return { "container": svc, "holder": holder, "cam": cam }

# ==============================================================================
# FULL-SCREEN STICKER ÁLBUM (Exact PWA Grid + Separate Detail Turntable View)
# ==============================================================================

func _build_album_screen() -> void:
	album_screen = ColorRect.new()
	album_screen.color = MINT
	album_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	album_screen.visible = false
	add_child(album_screen)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 46)
	margin.add_theme_constant_override("margin_bottom", 20)
	album_screen.add_child(margin)

	var root_vb := VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 10)
	margin.add_child(root_vb)

	# Header: "Volver" / "Piezas" on left + tilted "Álbum" centered
	var hdr := HBoxContainer.new()
	album_back_btn = _make_sticker_btn("Volver", Color.WHITE, INK, 17, 44, 14, 4)
	album_back_btn.pressed.connect(_on_album_back)
	var title_w := _make_tilted_title("Álbum", 40, -2.0, 48)
	var sp_r := Control.new()
	sp_r.custom_minimum_size = Vector2(86, 0)
	hdr.add_child(album_back_btn)
	hdr.add_child(title_w)
	hdr.add_child(sp_r)
	root_vb.add_child(hdr)

	# --- GRID VIEW ---
	album_grid_view = VBoxContainer.new()
	album_grid_view.size_flags_vertical = Control.SIZE_EXPAND_FILL
	album_grid_view.add_theme_constant_override("separation", 10)
	root_vb.add_child(album_grid_view)

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 8)
	album_tab_pieces = _make_sticker_btn("Piezas", INK, Color.WHITE, 18, 44, 15, 4)
	album_tab_pieces.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	album_tab_pieces.pressed.connect(func() -> void: album_tab = "pieces"; _refresh_album_grid())
	album_tab_poses = _make_sticker_btn("Poses", Color.WHITE, INK, 18, 44, 15, 4)
	album_tab_poses.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	album_tab_poses.pressed.connect(func() -> void: album_tab = "poses"; _refresh_album_grid())
	tabs.add_child(album_tab_pieces)
	tabs.add_child(album_tab_poses)
	album_grid_view.add_child(tabs)

	album_lead_lbl = Label.new()
	album_lead_lbl.text = "Cae en el centro de una pieza para pegarla en tu álbum."
	album_lead_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_style_label(album_lead_lbl, 15, INK, 0, 0, true)
	album_grid_view.add_child(album_lead_lbl)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	album_grid_view.add_child(scroll)

	album_grid = GridContainer.new()
	album_grid.columns = 4
	album_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	album_grid.add_theme_constant_override("h_separation", 8)
	album_grid.add_theme_constant_override("v_separation", 10)
	scroll.add_child(album_grid)

	# --- DETAIL VIEW (Separate full-stage 3D turntable matching PWA!) ---
	album_detail_view = VBoxContainer.new()
	album_detail_view.size_flags_vertical = Control.SIZE_EXPAND_FILL
	album_detail_view.add_theme_constant_override("separation", 10)
	album_detail_view.visible = false
	root_vb.add_child(album_detail_view)

	var stage_layer := Control.new()
	stage_layer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	album_detail_view.add_child(stage_layer)

	var prev := _build_3d_preview(340, false, true, 1.15)
	album_stage = prev["holder"]
	var svc: SubViewportContainer = prev["container"]
	svc.set_anchors_preset(Control.PRESET_FULL_RECT)
	svc.gui_input.connect(func(ev: InputEvent) -> void:
		if ev is InputEventScreenDrag or (ev is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)):
			if album_spin_node != null: album_spin_node.rotation.y += ev.relative.x * 0.015
	)
	stage_layer.add_child(svc)

	# Clockwise-tilted (+2 deg) top-right corner info sticker card!
	var info_c := PanelContainer.new()
	info_c.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	info_c.offset_left = -228
	info_c.offset_right = -6
	info_c.offset_top = 8
	info_c.pivot_offset = Vector2(110, 36)
	info_c.rotation = deg_to_rad(2.0)
	info_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	info_c.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 3, 12, 8))
	var ivb := VBoxContainer.new()
	ivb.add_theme_constant_override("separation", 2)
	album_detail_name = Label.new()
	_style_label(album_detail_name, 19, INK)
	album_detail_desc = Label.new()
	album_detail_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_style_label(album_detail_desc, 13, INK_MUTED, 0, 0, true)
	ivb.add_child(album_detail_name)
	ivb.add_child(album_detail_desc)
	info_c.add_child(ivb)
	stage_layer.add_child(info_c)

	# Bottom hint pill over stage
	var dh_c := CenterContainer.new()
	dh_c.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	dh_c.offset_top = -38
	dh_c.offset_bottom = -8
	dh_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var dh_p := PanelContainer.new()
	dh_p.add_theme_stylebox_override("panel", _sticker_box(Color(INK.r, INK.g, INK.b, 0.78), 99, 0, 0, 12, 5))
	var dh_l := Label.new()
	dh_l.text = "Arrastra para girar"
	_style_label(dh_l, 13, Color.WHITE, 0, 0, true)
	dh_p.add_child(dh_l)
	dh_c.add_child(dh_p)
	stage_layer.add_child(dh_c)

	# Bottom Anterior / N de 45 / Siguiente bar
	var nav := HBoxContainer.new()
	nav.add_theme_constant_override("separation", 10)
	var prev_b := _make_sticker_btn("Anterior", Color.WHITE, INK, 17, 46, 15, 4)
	prev_b.pressed.connect(func() -> void: _show_album_detail((album_detail_idx - 1 + album_all_ids.size()) % album_all_ids.size()))
	album_detail_counter = Label.new()
	album_detail_counter.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	album_detail_counter.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_style_label(album_detail_counter, 15, INK)
	var next_b := _make_sticker_btn("Siguiente", Color.WHITE, INK, 17, 46, 15, 4)
	next_b.pressed.connect(func() -> void: _show_album_detail((album_detail_idx + 1) % album_all_ids.size()))
	nav.add_child(prev_b)
	nav.add_child(album_detail_counter)
	nav.add_child(next_b)
	album_detail_view.add_child(nav)

func _on_album_back() -> void:
	if album_detail_view.visible:
		album_detail_view.visible = false
		album_grid_view.visible = true
		album_back_btn.text = "Volver"
	else:
		album_screen.visible = false

func _open_album() -> void:
	album_detail_view.visible = false
	album_grid_view.visible = true
	album_back_btn.text = "Volver"
	_refresh_album_grid()
	album_screen.visible = true

func _refresh_album_grid() -> void:
	var prog := game.get_progress()
	var won: Array = game.won_pieces
	var won_p := CoverPoses.won_poses(prog)
	album_tab_pieces.text = "Piezas %d/%d" % [won.size(), album_all_ids.size()]
	album_tab_poses.text = "Poses %d/%d" % [won_p.size(), CoverPoses.POSES.size()]
	album_tab_pieces.add_theme_stylebox_override("normal", _sticker_box(INK if album_tab == "pieces" else Color.WHITE, 15, 3, 4, 12, 6))
	album_tab_pieces.add_theme_color_override("font_color", Color.WHITE if album_tab == "pieces" else INK)
	album_tab_poses.add_theme_stylebox_override("normal", _sticker_box(INK if album_tab == "poses" else Color.WHITE, 15, 3, 4, 12, 6))
	album_tab_poses.add_theme_color_override("font_color", Color.WHITE if album_tab == "poses" else INK)

	for c in album_grid.get_children():
		c.queue_free()

	if album_tab == "pieces":
		album_lead_lbl.text = "Cae en el centro de una pieza para pegarla en tu álbum."
		thumbs.clear_queue()
		for i in range(album_all_ids.size()):
			var id: String = album_all_ids[i]
			var has_it := won.has(id)
			var seen_it: bool = game.seen_before.has(id)
			var bg := Color.WHITE if has_it else (Color(1, 1, 1, 0.78) if seen_it else Color(1, 1, 1, 0.22))
			var fg := INK if has_it else (INK_MUTED if seen_it else Color(INK.r, INK.g, INK.b, 0.55))
			var bcol := INK if has_it else (Color(0.72, 0.7, 0.84, 1.0) if seen_it else Color(INK.r, INK.g, INK.b, 0.3))
			var b := _make_sticker_btn("", bg, fg, 12, 108, 14, 4 if has_it else (2 if seen_it else 0), bcol)
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var cvb := VBoxContainer.new()
			cvb.set_anchors_preset(Control.PRESET_FULL_RECT)
			cvb.alignment = BoxContainer.ALIGNMENT_CENTER
			cvb.add_theme_constant_override("separation", 2)
			cvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			if has_it or seen_it:
				var tr := TextureRect.new()
				tr.custom_minimum_size = Vector2(68, 68)
				tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
				if not has_it:
					tr.modulate = Color(0.72, 0.72, 0.78, 0.78)
				cvb.add_child(tr)
				thumbs.request_piece(id, func(tex: Texture2D) -> void:
					if is_instance_valid(tr): tr.texture = tex
				)
				var nl := Label.new()
				nl.text = PropsCatalog.name_of(id)
				nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				nl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
				_style_label(nl, 11, fg)
				cvb.add_child(nl)
			else:
				var num_l := Label.new()
				num_l.text = str(i + 1)
				num_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				_style_label(num_l, 24, Color(INK.r, INK.g, INK.b, 0.38))
				var pv_l := Label.new()
				pv_l.text = "Por ver"
				pv_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				_style_label(pv_l, 11, fg)
				cvb.add_child(num_l)
				cvb.add_child(pv_l)
			b.add_child(cvb)
			var idx_cap := i
			b.pressed.connect(func() -> void: _show_album_detail(idx_cap))
			album_grid.add_child(b)
	else:
		album_lead_lbl.text = "Poses que el gato hace en la portada y cuando lo dejas quieto."
		for pid in CoverPoses.POSES.keys():
			var ps: Dictionary = CoverPoses.POSES[pid]
			var unlocked := Unlock.got("pose:" + pid, ps["by"], prog)
			var txt := str(ps["name"]) if unlocked else Unlock.card_line(ps["by"], prog)
			var bg := Color.WHITE if unlocked else Color(1, 1, 1, 0.22)
			var fg := INK if unlocked else Color(INK.r, INK.g, INK.b, 0.6)
			var b := _make_sticker_btn(txt, bg, fg, 12, 76, 14, 4 if unlocked else 0, INK if unlocked else Color(INK.r, INK.g, INK.b, 0.3))
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			album_grid.add_child(b)

func _show_album_detail(idx: int) -> void:
	album_detail_idx = idx
	var kind: String = album_all_ids[idx]
	var has_it := game.won_pieces.has(kind)
	for c in album_stage.get_children():
		c.queue_free()
	var prev_brush := Look.brush_strength
	Look.brush_strength = 0.12
	var p := PropsCatalog.make(kind, 42)
	var mini_cat := CatRig.new(str(SaveData.get_val("jump-coat", "lila")))
	var out_dict = SaveData.get_val("jump-acc", {})
	if typeof(out_dict) == TYPE_DICTIONARY:
		Wardrobe.wear(mini_cat, out_dict)
	mini_cat.position.y = float(p["h"])
	mini_cat.rotation.y = -0.35
	Look.brush_strength = prev_brush

	album_spin_node = Node3D.new()
	album_spin_node.add_child(p["g"])
	album_spin_node.add_child(mini_cat)
	album_stage.add_child(album_spin_node)

	album_detail_name.text = PropsCatalog.name_of(kind)
	album_detail_desc.text = "Ya es tuya." if has_it else "Cae en su centro para ganarla."
	album_detail_counter.text = "%d de %d" % [idx + 1, album_all_ids.size()]
	album_grid_view.visible = false
	album_detail_view.visible = true
	album_back_btn.text = "Piezas"

# ==============================================================================
# FULL-SCREEN STICKER TU GATO (Exact PWA Color / Accesorio + Corner Info Card)
# ==============================================================================

func _build_wardrobe_screen() -> void:
	ward_screen = ColorRect.new()
	ward_screen.color = MINT
	ward_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	ward_screen.visible = false
	add_child(ward_screen)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 46)
	margin.add_theme_constant_override("margin_bottom", 18)
	ward_screen.add_child(margin)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	margin.add_child(vb)

	var hdr := HBoxContainer.new()
	var back_b := _make_sticker_btn("Volver", Color.WHITE, INK, 17, 44, 14, 4)
	back_b.pressed.connect(func() -> void: ward_screen.visible = false)
	var title_w := _make_tilted_title("Tu gato", 34, -2.0, 44)
	var sp_r := Control.new()
	sp_r.custom_minimum_size = Vector2(86, 0)
	hdr.add_child(back_b)
	hdr.add_child(title_w)
	hdr.add_child(sp_r)
	vb.add_child(hdr)

	# 3D Cat Stage with oval floor ring + clockwise-tilted (+2 deg) top-right corner info card!
	var stage_layer := Control.new()
	stage_layer.custom_minimum_size = Vector2(0, 270)
	vb.add_child(stage_layer)

	var prev := _build_3d_preview(270, false, true, 0.72)
	ward_cat_holder = prev["holder"]
	var wcam: Camera3D = prev["cam"]
	wcam.size = 2.0
	wcam.look_at_from_position(Vector3(3.0, 2.3, 3.0), Vector3(0.0, 0.58, 0.0), Vector3.UP)
	var svc: SubViewportContainer = prev["container"]
	svc.set_anchors_preset(Control.PRESET_FULL_RECT)
	svc.gui_input.connect(func(ev: InputEvent) -> void:
		if ev is InputEventScreenDrag or (ev is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)):
			ward_cat_holder.rotation.y += ev.relative.x * 0.015
	)
	stage_layer.add_child(svc)

	var info_c := PanelContainer.new()
	info_c.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	info_c.offset_left = -215
	info_c.offset_right = -4
	info_c.offset_top = 4
	info_c.pivot_offset = Vector2(105, 34)
	info_c.rotation = deg_to_rad(2.0)
	info_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	info_c.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 3, 11, 7))
	var ivb := VBoxContainer.new()
	ivb.add_theme_constant_override("separation", 1)
	ward_info_tag = Label.new()
	ward_info_tag.text = "Puesto"
	_style_label(ward_info_tag, 12, INK_MUTED)
	ward_info_name = Label.new()
	ward_info_name.text = "Lila"
	_style_label(ward_info_name, 18, INK)
	ward_info_desc = Label.new()
	ward_info_desc.text = "El de siempre."
	ward_info_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_style_label(ward_info_desc, 13, INK_MUTED, 0, 0, true)
	ivb.add_child(ward_info_tag)
	ivb.add_child(ward_info_name)
	ivb.add_child(ward_info_desc)
	info_c.add_child(ivb)
	stage_layer.add_child(info_c)

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 8)
	ward_tab_color = _make_sticker_btn("Color", INK, Color.WHITE, 18, 44, 15, 4)
	ward_tab_color.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ward_tab_color.pressed.connect(func() -> void: ward_tab = "color"; _refresh_wardrobe())
	ward_tab_acc = _make_sticker_btn("Accesorio", Color.WHITE, INK, 18, 44, 15, 4)
	ward_tab_acc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ward_tab_acc.pressed.connect(func() -> void: ward_tab = "acc"; _refresh_wardrobe())
	tabs.add_child(ward_tab_color)
	tabs.add_child(ward_tab_acc)
	vb.add_child(tabs)

	ward_lead_lbl = Label.new()
	ward_lead_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_style_label(ward_lead_lbl, 14, INK, 0, 0, true)
	vb.add_child(ward_lead_lbl)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)

	ward_scroll_vbox = VBoxContainer.new()
	ward_scroll_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ward_scroll_vbox.add_theme_constant_override("separation", 12)
	scroll.add_child(ward_scroll_vbox)

func _open_wardrobe() -> void:
	ward_screen.visible = true
	_refresh_wardrobe()

func _spawn_ward_cat(coat_id: String, outfit_d: Dictionary) -> void:
	for c in ward_cat_holder.get_children():
		c.queue_free()
	var prev_brush := Look.brush_strength
	Look.brush_strength = 0.12
	var preview_cat := CatRig.new(coat_id)
	Wardrobe.wear(preview_cat, outfit_d)
	preview_cat.rotation.y = -0.3
	Look.brush_strength = prev_brush
	ward_cat_holder.add_child(preview_cat)

func _refresh_wardrobe() -> void:
	ward_tab_color.add_theme_stylebox_override("normal", _sticker_box(INK if ward_tab == "color" else Color.WHITE, 15, 3, 4, 14, 6))
	ward_tab_color.add_theme_color_override("font_color", Color.WHITE if ward_tab == "color" else INK)
	ward_tab_acc.add_theme_stylebox_override("normal", _sticker_box(INK if ward_tab == "acc" else Color.WHITE, 15, 3, 4, 14, 6))
	ward_tab_acc.add_theme_color_override("font_color", Color.WHITE if ward_tab == "acc" else INK)

	var prog := game.get_progress()
	var cur_coat := str(SaveData.get_val("jump-coat", "lila"))
	var out_dict = SaveData.get_val("jump-acc", {})
	var cur_acc: Dictionary = out_dict.duplicate() if typeof(out_dict) == TYPE_DICTIONARY else {}
	_spawn_ward_cat(cur_coat, cur_acc)

	for c in ward_scroll_vbox.get_children():
		c.queue_free()

	if ward_tab == "color":
		ward_lead_lbl.text = "Gana pelajes con tu récord, juntando centros o cayendo en el centro de piezas."
		var c_info := Wardrobe.color_by_id(cur_coat)
		ward_info_tag.text = "Puesto"
		ward_info_name.text = str(c_info["name"])
		ward_info_desc.text = "El de siempre." if cur_coat == "lila" else "Pelaje desbloqueado."
		thumbs.clear_queue()
		var grid := GridContainer.new()
		grid.columns = 4
		grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_theme_constant_override("h_separation", 8)
		grid.add_theme_constant_override("v_separation", 10)
		ward_scroll_vbox.add_child(grid)
		for col_info in Wardrobe.COLORS:
			var cid: String = col_info["id"]
			var unlocked := Unlock.got("coat:" + cid, col_info["by"], prog)
			var selected := (cid == cur_coat)
			var bg := GOLD if selected else (Color.WHITE if unlocked else Color(1, 1, 1, 0.24))
			var fg := INK if unlocked else Color(INK.r, INK.g, INK.b, 0.6)
			var b := _make_sticker_btn("", bg, fg, 11, 102, 13, 3 if unlocked else 0, INK if unlocked else Color(INK.r, INK.g, INK.b, 0.3))
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var inner := VBoxContainer.new()
			inner.set_anchors_preset(Control.PRESET_FULL_RECT)
			inner.alignment = BoxContainer.ALIGNMENT_CENTER
			inner.add_theme_constant_override("separation", 2)
			inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var tr := TextureRect.new()
			tr.custom_minimum_size = Vector2(64, 64)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
			if not unlocked:
				tr.modulate = Color(0.68, 0.68, 0.76, 0.65)
			inner.add_child(tr)
			thumbs.request_coat(cid, func(tex: Texture2D) -> void:
				if is_instance_valid(tr): tr.texture = tex
			)
			var nl := Label.new()
			nl.text = str(col_info["name"])
			nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			nl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			_style_label(nl, 11, fg)
			inner.add_child(nl)
			b.add_child(inner)
			b.pressed.connect(func() -> void:
				if unlocked:
					SaveData.set_val("jump-coat", cid)
					game.redress()
					_refresh_wardrobe()
				else:
					_spawn_ward_cat(cid, cur_acc) # PWA "Así te verías" try-on!
					ward_info_tag.text = "Así te verías"
					ward_info_name.text = str(col_info["name"])
					ward_info_desc.text = Unlock.how_line(col_info["by"], prog)
			)
			grid.add_child(b)
	else:
		ward_lead_lbl.text = "Uno por lugar; la bufanda se queda siempre. Llevas %s centros." % SaveData.fmt_mx(int(prog["centres"]))
		ward_info_tag.text = "Puesto"
		ward_info_name.text = "Nada encima" if cur_acc.is_empty() else ("1 puesto" if cur_acc.size() == 1 else "%d puestos" % cur_acc.size())
		ward_info_desc.text = "Uno por lugar; la bufanda se queda siempre."
		thumbs.clear_queue()
		for slot_info in Wardrobe.SLOTS:
			var sid: String = slot_info["id"]
			var sh := Label.new()
			sh.text = str(slot_info["name"])
			_style_label(sh, 15, Color(0.24, 0.21, 0.4, 1.0))
			ward_scroll_vbox.add_child(sh)
			var grid := GridContainer.new()
			grid.columns = 4
			grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			grid.add_theme_constant_override("h_separation", 8)
			grid.add_theme_constant_override("v_separation", 8)
			ward_scroll_vbox.add_child(grid)
			for acc in Wardrobe.ACCS:
				if str(acc["slot"]) != sid: continue
				var aid: String = acc["id"]
				var unlocked := Unlock.got("acc:" + aid, acc["by"], prog)
				var selected := (str(cur_acc.get(sid, "")) == aid)
				var bg := GOLD if selected else (Color.WHITE if unlocked else Color(1, 1, 1, 0.24))
				var fg := INK if unlocked else Color(INK.r, INK.g, INK.b, 0.6)
				var b := _make_sticker_btn("", bg, fg, 11, 102, 13, 3 if unlocked else 0, INK if unlocked else Color(INK.r, INK.g, INK.b, 0.3))
				b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				var inner := VBoxContainer.new()
				inner.set_anchors_preset(Control.PRESET_FULL_RECT)
				inner.alignment = BoxContainer.ALIGNMENT_CENTER
				inner.add_theme_constant_override("separation", 2)
				inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
				var tr := TextureRect.new()
				tr.custom_minimum_size = Vector2(60, 60)
				tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
				if not unlocked:
					tr.modulate = Color(0.68, 0.68, 0.76, 0.65)
				inner.add_child(tr)
				thumbs.request_acc(cur_coat, aid, func(tex: Texture2D) -> void:
					if is_instance_valid(tr): tr.texture = tex
				)
				var nl := Label.new()
				nl.text = str(acc["name"])
				nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				nl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
				_style_label(nl, 10, fg)
				inner.add_child(nl)
				b.add_child(inner)
				b.pressed.connect(func() -> void:
					if unlocked:
						if selected: cur_acc.erase(sid)
						else: cur_acc[sid] = aid
						SaveData.set_val("jump-acc", cur_acc)
						game.redress()
						ward_info_tag.text = "Puesto"
						ward_info_name.text = str(acc["name"])
						ward_info_desc.text = str(acc["about"])
						_refresh_wardrobe()
					else:
						var try_acc := cur_acc.duplicate()
						try_acc[sid] = aid
						_spawn_ward_cat(cur_coat, try_acc) # PWA "Así te verías" try-on!
						ward_info_tag.text = "Así te verías"
						ward_info_name.text = str(acc["name"])
						ward_info_desc.text = Unlock.how_line(acc["by"], prog)
				)
				grid.add_child(b)

func _closest_prize(prog: Dictionary) -> Dictionary:
	var best_cand := {}
	var best_ratio := -1.0
	for cid in CoverPoses.POSES.keys():
		var ps: Dictionary = CoverPoses.POSES[cid]
		if not Unlock.got("pose:" + cid, ps["by"], prog):
			var al := Unlock.along(ps["by"], prog)
			var ratio := float(al["have"]) / float(max(1, int(al["need"])))
			if ratio > best_ratio:
				best_ratio = ratio
				best_cand = { "title": "La pose " + str(ps["name"]), "by": ps["by"], "ratio": ratio }
	for col in Wardrobe.COLORS:
		if not Unlock.got("coat:" + str(col["id"]), col["by"], prog):
			var al := Unlock.along(col["by"], prog)
			var ratio := float(al["have"]) / float(max(1, int(al["need"])))
			if ratio > best_ratio:
				best_ratio = ratio
				best_cand = { "title": "Pelaje " + str(col["name"]), "by": col["by"], "ratio": ratio }
	return best_cand

func _on_select_experto() -> void:
	if not bool(SaveData.get_val("jump-xp-seen", false)):
		_xp_after_ok = func() -> void: game.set_mode("experto")
		xp_sheet.visible = true
	else:
		game.set_mode("experto")

func _on_try_experto_from_over() -> void:
	if not game.can_restart_from_over(): return
	if not bool(SaveData.get_val("jump-xp-seen", false)):
		_xp_after_ok = func() -> void:
			game.set_mode("experto")
			game.restart()
		xp_sheet.visible = true
	else:
		game.set_mode("experto")
		game.restart()

func _apply_safe_area() -> void:
	var safe := DisplayServer.get_display_safe_area()
	var win := DisplayServer.window_get_size()
	if win.y <= 0 or safe.size.y <= 0: return
	var top_inset := float(safe.position.y) / float(win.y) * get_viewport().get_visible_rect().size.y
	var bot_inset := float(win.y - (safe.position.y + safe.size.y)) / float(win.y) * get_viewport().get_visible_rect().size.y
	hud_root.offset_top = maxf(0.0, top_inset)
	hud_root.offset_bottom = -maxf(0.0, bot_inset)
	cover_panel.offset_top = maxf(0.0, top_inset)
	cover_panel.offset_bottom = -maxf(0.0, bot_inset)
	mute_btn.offset_top = maxf(18.0, top_inset + 14.0)
	mute_btn.offset_bottom = mute_btn.offset_top + 46.0

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE or event.keycode == KEY_BACKSPACE:
			if xp_sheet.visible: xp_sheet.visible = false
			elif album_screen.visible: _on_album_back()
			elif ward_screen.visible: ward_screen.visible = false
			return
		if event.keycode == KEY_A and cover_panel.visible:
			_open_album(); return
		if event.keycode == KEY_D and album_screen.visible and album_grid_view.visible:
			_show_album_detail(0); return
		if event.keycode == KEY_T and cover_panel.visible:
			_open_wardrobe(); return
		if event.keycode == KEY_C and ward_screen.visible:
			ward_tab = "acc" if ward_tab == "color" else "color"; _refresh_wardrobe(); return
	if album_screen.visible or ward_screen.visible or xp_sheet.visible: return
	if event is InputEventKey and event.keycode == KEY_SPACE and not event.echo:
		if event.pressed:
			if cover_panel.visible: game.play_from_cover()
			elif over_panel.visible and game.can_restart_from_over(): game.restart()
			else: game.press()
		else:
			game.release()

func _on_stage_input(event: InputEvent) -> void:
	if cover_panel.visible or over_panel.visible or album_screen.visible or ward_screen.visible or xp_sheet.visible: return
	if event is InputEventScreenTouch:
		if event.pressed: game.press()
		else: game.release()
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed: game.press()
		else: game.release()

func _on_mute_pressed() -> void:
	SoundSynth.set_muted(not SoundSynth.muted)
	mute_icon.queue_redraw()

func _on_cover_entered(prog: Dictionary, is_xp_mode: bool, xp_avail: bool) -> void:
	cover_panel.visible = true
	hud_root.visible = false
	over_panel.visible = false
	var rec := int(prog["bestX"]) if is_xp_mode else int(prog["best"])
	cbest_wrap.visible = rec > 0
	if rec > 0:
		cbest_num.text = SaveData.fmt_mx(rec)
		cbest_tab_panel.add_theme_stylebox_override("panel", _sticker_box(XP_RED if is_xp_mode else GOLD, 9, 2, 0, 10, 1))
		cbest_tab_lbl.add_theme_color_override("font_color", Color.WHITE if is_xp_mode else INK)
	mode_panel.visible = xp_avail
	if xp_avail:
		normal_btn.add_theme_stylebox_override("normal", _sticker_box(Color.TRANSPARENT if is_xp_mode else GOLD, 11, 0, 0, 12, 4))
		experto_btn.add_theme_stylebox_override("normal", _sticker_box(XP_RED if is_xp_mode else Color.TRANSPARENT, 11, 0, 0, 12, 4))
		experto_btn.add_theme_color_override("font_color", Color.WHITE if is_xp_mode else INK)
	cover_sub_btns.visible = bool(prog.get("played", false)) or rec > 0
	if album_count_badge != null:
		album_count_badge.text = "%d/%d" % [game.won_pieces.size(), album_all_ids.size()]

func _on_cover_exited() -> void:
	cover_panel.visible = false
	hud_root.visible = true

func _on_score_changed(sc: int, s_best: int, is_new_rec: bool, is_gold: bool) -> void:
	score_lbl.text = SaveData.fmt_mx(sc)
	score_lbl.add_theme_color_override("font_color", Color(1.0, 0.945, 0.761, 1.0) if is_gold else Color.WHITE)
	if is_new_rec:
		best_lbl.text = "Nuevo récord"
		best_lbl.add_theme_color_override("font_color", GOLD)
	elif s_best > 0:
		best_lbl.text = "Mejor " + SaveData.fmt_mx(s_best)
		best_lbl.add_theme_color_override("font_color", Color(INK.r, INK.g, INK.b, 0.82))
	else:
		best_lbl.text = ""

func _on_combo_flashed(mult: int) -> void:
	combo_chip.visible = mult > 1
	combo_chip_lbl.text = "x" + str(mult)
	if _combo_tween: _combo_tween.kill()
	combo_box.modulate.a = 0.0
	_combo_tween = create_tween()
	_combo_tween.tween_property(combo_box, "modulate:a", 1.0, 0.14)
	_combo_tween.tween_interval(0.75)
	_combo_tween.tween_property(combo_box, "modulate:a", 0.0, 0.25)

func _on_combo_dropped() -> void:
	if _combo_tween: _combo_tween.kill()
	_combo_tween = create_tween()
	_combo_tween.tween_property(combo_box, "modulate:a", 0.0, 0.12)

func _on_piece_discovered(piece_name: String, tag: String) -> void:
	note_tag_lbl.text = tag
	note_name_lbl.text = piece_name
	note_tag_panel.add_theme_stylebox_override("panel", _sticker_box(Color(0.796, 0.741, 1.0, 1.0) if tag == "Al álbum" else GOLD, 9, 2, 0, 8, 1))
	if _note_tween: _note_tween.kill()
	note_box.modulate.a = 0.0
	_note_tween = create_tween()
	_note_tween.tween_property(note_box, "modulate:a", 1.0, 0.18)
	_note_tween.tween_interval(1.2)
	_note_tween.tween_property(note_box, "modulate:a", 0.0, 0.28)

func _on_pop_text(text: String, screen_pos: Vector2, kind: String) -> void:
	var lbl := Label.new()
	lbl.text = text
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sz := 44 if kind == "big" else (22 if kind == "small" else 30)
	var col := GOLD if kind == "big" else Color.WHITE
	_style_label(lbl, sz, col, 10, 3)
	lbl.position = screen_pos - Vector2(36, 20)
	pop_layer.add_child(lbl)
	var rise := 56.0 if kind == "big" else (28.0 if kind == "small" else 40.0)
	var dur := 0.9 if kind == "big" else 0.72
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(lbl, "position:y", lbl.position.y - rise, dur).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(lbl, "modulate:a", 0.0, dur * 0.45).set_delay(dur * 0.55)
	tw.chain().tween_callback(lbl.queue_free)

func _on_hint_hidden() -> void:
	var tw := create_tween()
	tw.tween_property(hint_panel, "modulate:a", 0.0, 0.25)

func _on_game_over(sc: int, s_best: int, m_combo: int, cts: int, newly_xp: bool) -> void:
	hud_root.visible = false
	var is_first := s_best == 0 and sc > 0
	var is_rec := s_best > 0 and sc > s_best
	var is_tie := s_best > 0 and sc == s_best
	over_score.add_theme_color_override("font_color", GOLD if is_rec else MINT)

	# Peeking 3D cat above card
	for c in over_peek_holder.get_children():
		c.queue_free()
	var prev_brush := Look.brush_strength
	Look.brush_strength = 0.12
	over_peek_cat = CatRig.new(str(SaveData.get_val("jump-coat", "lila")))
	var out_dict = SaveData.get_val("jump-acc", {})
	if typeof(out_dict) == TYPE_DICTIONARY:
		Wardrobe.wear(over_peek_cat, out_dict)
	Look.brush_strength = prev_brush
	over_peek_cat.set_mood("happy" if is_rec else "dizzy", 99.0)
	var pose := CatRig.REST.duplicate()
	pose["headTilt"] = 0.12
	if is_rec:
		pose["arms"] = -2.6
		pose["splay"] = 0.5
	over_peek_cat.update_pose(0.5, pose)
	over_peek_holder.add_child(over_peek_cat)

	over_best_panel.visible = is_first or is_rec or is_tie
	if is_first: over_best_lbl.text = "Tu primer récord"
	elif is_rec: over_best_lbl.text = "Nuevo récord · antes " + SaveData.fmt_mx(s_best)
	elif is_tie: over_best_lbl.text = "¡Empataste tu récord!"

	over_stat_panel.visible = m_combo > 1 or cts > 0
	if m_combo > 1:
		over_stat_panel.add_theme_stylebox_override("panel", _sticker_box(GOLD, 14, 3, 3, 14, 4))
		over_stat_lbl.text = "Combo x" + str(m_combo)
	elif cts > 0:
		over_stat_panel.add_theme_stylebox_override("panel", _sticker_box(Color.WHITE, 14, 3, 3, 14, 4))
		over_stat_lbl.text = str(cts) + (" centro" if cts == 1 else " centros") + " en esta partida"

	var prog := game.get_progress()
	var next_p := _closest_prize(prog)
	over_next_panel.visible = not next_p.is_empty()
	if not next_p.is_empty():
		over_next_title.text = str(next_p["title"])
		over_next_sub.text = Unlock.card_line(next_p["by"], prog)
		over_next_fill.custom_minimum_size.x = 240.0 * clampf(float(next_p["ratio"]), 0.0, 1.0)

	xp_open_box.visible = newly_xp
	over_panel.modulate.a = 0.0
	over_panel.visible = true
	over_score.text = "0"
	var tw := create_tween()
	tw.tween_property(over_panel, "modulate:a", 1.0, 0.22)
	if sc > 0:
		tw.tween_method(func(v: float) -> void: over_score.text = SaveData.fmt_mx(int(round(v))), 0.0, float(sc), 0.45).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	else:
		over_score.text = "0"

func _on_game_restarted(s_best: int, is_xp_mode: bool) -> void:
	over_panel.visible = false
	hud_root.visible = not cover_panel.visible
	xp_pill.visible = is_xp_mode
	best_lbl.text = "Mejor " + SaveData.fmt_mx(s_best) if s_best > 0 else ""

# Custom vector speaker icon (no emoji)
class _SpeakerIcon extends Control:
	func _draw() -> void:
		var c := Color(0.165, 0.129, 0.314, 1.0)
		var ox := size.x * 0.5 - 12.0
		var oy := size.y * 0.5 - 12.0
		var poly := PackedVector2Array([
			Vector2(ox + 4, oy + 9.5), Vector2(ox + 7.5, oy + 9.5),
			Vector2(ox + 12.5, oy + 5.5), Vector2(ox + 12.5, oy + 18.5),
			Vector2(ox + 7.5, oy + 14.5), Vector2(ox + 4, oy + 14.5),
		])
		draw_colored_polygon(poly, c)
		if SoundSynth.muted:
			draw_line(Vector2(ox + 15.5, oy + 9.5), Vector2(ox + 20.5, oy + 14.5), c, 2.2, true)
			draw_line(Vector2(ox + 20.5, oy + 9.5), Vector2(ox + 15.5, oy + 14.5), c, 2.2, true)
		else:
			draw_arc(Vector2(ox + 13.0, oy + 12.0), 4.0, -0.75, 0.75, 10, c, 2.0, true)
			draw_arc(Vector2(ox + 13.0, oy + 12.0), 7.2, -0.78, 0.78, 12, c, 2.0, true)

# Custom 4-point gold sparkle polygon matching css/game.css clip-path (no emoji!)
class _SparkIcon extends Control:
	func _draw() -> void:
		var w := size.x
		var h := size.y
		var pts := PackedVector2Array([
			Vector2(w * 0.5, 0.0), Vector2(w * 0.62, h * 0.38),
			Vector2(w, h * 0.5), Vector2(w * 0.62, h * 0.62),
			Vector2(w * 0.5, h), Vector2(w * 0.38, h * 0.62),
			Vector2(0.0, h * 0.5), Vector2(w * 0.38, h * 0.38),
		])
		draw_colored_polygon(pts, Color(1.0, 0.843, 0.416, 1.0))
