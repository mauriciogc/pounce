class_name Look
extends RefCounted

# Port of js/look.js: cel shading, flat materials, and inverted-hull ink outlines.

const CEL_SHADER: Shader = preload("res://shaders/cel.gdshader")
const CEL_TRANS_SHADER: Shader = preload("res://shaders/cel_trans.gdshader")
const OUTLINE_SHADER: Shader = preload("res://shaders/outline.gdshader")

static var fur: String = "lila"
static var brush_strength: float = 0.22

static func hex(val: int, alpha: float = 1.0) -> Color:
	var r := float((val >> 16) & 0xFF) / 255.0
	var g := float((val >> 8) & 0xFF) / 255.0
	var b := float(val & 0xFF) / 255.0
	return Color(r, g, b, alpha)

static func ink_color(base: Color) -> Color:
	var dark := Color(base.r * 0.3, base.g * 0.3, base.b * 0.3, 1.0)
	var plum := hex(0x1d1238)
	return dark.lerp(plum, 0.4)

static func cel_mat(color_val, opts: Dictionary = {}) -> ShaderMaterial:
	var col: Color = color_val if color_val is Color else hex(int(color_val))
	var is_trans: bool = opts.get("transparent", false)
	if is_trans:
		col.a = float(opts.get("opacity", 0.62))
	var surface: String = opts.get("surface", "soft")
	var spec := 1.0 if (surface == "glossy" or surface == "enamel" or surface == "leather") else 0.0
	var mat := ShaderMaterial.new()
	mat.shader = CEL_TRANS_SHADER if is_trans else CEL_SHADER
	mat.set_shader_parameter("albedo_color", col)
	mat.set_shader_parameter("u_spec", spec)
	mat.set_shader_parameter("u_brush", brush_strength)
	if not is_trans and opts.has("map") and opts["map"] != null:
		mat.set_shader_parameter("albedo_tex", opts["map"])
		mat.set_shader_parameter("use_tex", true)
	mat.set_meta("base_color", col)
	mat.set_meta("spec", spec)
	return mat

static func flat_mat(color_val, opts: Dictionary = {}) -> StandardMaterial3D:
	var col: Color = color_val if color_val is Color else hex(int(color_val))
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = col
	if opts.get("transparent", false):
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.albedo_color.a = opts.get("opacity", 1.0)
	if opts.get("double_sided", false):
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	if opts.get("no_depth_write", false):
		mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	if opts.has("map") and opts["map"] != null:
		mat.albedo_texture = opts["map"]
	mat.set_meta("base_color", col)
	return mat

static func outline_mat(base_col: Color, width: float = 0.011) -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = OUTLINE_SHADER
	mat.set_shader_parameter("outline_color", ink_color(base_col))
	mat.set_shader_parameter("outline_width", width)
	return mat

static func part(mesh: Mesh, mat: Material, opts: Dictionary = {}) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	m.mesh = mesh
	m.material_override = mat
	var cast_shadow: bool = opts.get("cast", true)
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var has_line: bool = opts.get("line", true)
	if has_line:
		var base_col: Color = mat.get_meta("base_color", Color.WHITE) if mat.has_meta("base_color") else Color(0.5, 0.4, 0.4)
		var w: float = opts.get("w", 0.011)
		var o := MeshInstance3D.new()
		o.name = "Ink"
		o.mesh = mesh
		o.material_override = outline_mat(base_col, w)
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.add_child(o)
		m.set_meta("ink", o)
	return m

static func set_mesh(m: MeshInstance3D, mesh: Mesh) -> void:
	m.mesh = mesh
	if m.has_meta("ink"):
		var ink: MeshInstance3D = m.get_meta("ink")
		if is_instance_valid(ink):
			ink.mesh = mesh
