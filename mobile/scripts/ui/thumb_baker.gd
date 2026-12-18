class_name ThumbBaker
extends Node

# Native Godot 4 equivalent of js/thumbs.js:
# Renders cel-shaded 3D thumbnails of furniture pieces, poses, and cat coats/accessories
# using a single lightweight off-screen SubViewport with calmBrush (u_brush = 0.12).
# Supports:
# - ink = true: normal-buffer edge detection producing crisp lilac-ink (#8a82bd) line-art sketches
# - lock_acc = true: full-color cat with only the locked accessory rendered in lilac shadow (#b9b3d6)

const NORMAL_INK_SHADER: Shader = preload("res://shaders/normal_ink.gdshader")

var _vp: SubViewport
var _holder: Node3D
var _cam: Camera3D
var _cache: Dictionary = {}
var _queue: Array[Dictionary] = []
var _busy: bool = false
var _normal_mat: ShaderMaterial
var _shadow_mat: StandardMaterial3D

func _ready() -> void:
	_normal_mat = ShaderMaterial.new()
	_normal_mat.shader = NORMAL_INK_SHADER
	_shadow_mat = Look.flat_mat(0xb9b3d6)

	_vp = SubViewport.new()
	_vp.size = Vector2i(144, 144)
	_vp.own_world_3d = true
	_vp.transparent_bg = true
	_vp.msaa_3d = Viewport.MSAA_2X
	_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(_vp)

	var root := Node3D.new()
	_vp.add_child(root)

	var env := Environment.new()
	env.background_mode = Environment.BG_CLEAR_COLOR
	env.background_color = Color(0, 0, 0, 0)
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_energy = 0.0
	var we := WorldEnvironment.new()
	we.environment = env
	root.add_child(we)

	var sun := DirectionalLight3D.new()
	sun.light_color = Look.hex(0xfff7ec)
	sun.light_energy = 1.0
	sun.rotation_degrees = Vector3(-48.0, 36.0, 0.0)
	root.add_child(sun)

	_cam = Camera3D.new()
	_cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	_cam.size = 2.4
	_cam.look_at_from_position(Vector3(3.5, 3.1, 3.5), Vector3(0.0, 0.55, 0.0), Vector3.UP)
	root.add_child(_cam)

	_holder = Node3D.new()
	root.add_child(_holder)

func request_piece(kind: String, cb: Callable, ink: bool = false) -> void:
	var key := "piece:%s%s" % [kind, "#ink" if ink else ""]
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "piece", "id": kind, "ink": ink, "cb": cb })
	if not _busy:
		_process_next()

func request_coat(coat_id: String, cb: Callable, ink: bool = false) -> void:
	var key := "coat:%s%s" % [coat_id, "#ink" if ink else ""]
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "coat", "id": coat_id, "ink": ink, "cb": cb })
	if not _busy:
		_process_next()

func request_acc(coat_id: String, acc_id: String, cb: Callable, lock_acc: bool = false, ink: bool = false) -> void:
	var key := "acc:%s:%s%s%s" % [coat_id, acc_id, "#lock" if lock_acc else "", "#ink" if ink else ""]
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "acc", "id": acc_id, "coat": coat_id, "lock_acc": lock_acc, "ink": ink, "cb": cb })
	if not _busy:
		_process_next()

func request_pose(pose_id: String, coat_id: String, outfit_d: Dictionary, cb: Callable, ink: bool = false) -> void:
	var key := "pose:%s:%s%s" % [pose_id, coat_id, "#ink" if ink else ""]
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "pose", "id": pose_id, "coat": coat_id, "outfit": outfit_d.duplicate(), "ink": ink, "cb": cb })
	if not _busy:
		_process_next()

func clear_queue() -> void:
	_queue.clear()

static func _override_tree_mat(node: Node, mat: Material, hide_ink: bool = false) -> void:
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if hide_ink and mi.name == "Ink":
			mi.visible = false
		else:
			mi.material_override = mat
	for ch in node.get_children():
		_override_tree_mat(ch, mat, hide_ink)

static func _extract_ink_edges(src: Image) -> Image:
	var S := src.get_width()
	var H := src.get_height()
	var out := Image.create(S, H, false, Image.FORMAT_RGBA8)
	var ink_col := Look.hex(0x8a82bd)
	var data := src.get_data()
	for y in range(2, H - 2):
		for x in range(2, S - 2):
			var idx := (y * S + x) * 4
			var in_a := data[idx + 3] > 128
			var is_edge := false
			for off in [[1, 0], [0, 1], [-1, 0], [0, -1], [2, 0], [0, 2]]:
				var j := ((y + int(off[1])) * S + x + int(off[0])) * 4
				var in_b := data[j + 3] > 128
				if in_a != in_b:
					if in_a:
						is_edge = true
						break
					continue
				if in_a:
					var diff := absi(int(data[idx]) - int(data[j])) + absi(int(data[idx + 1]) - int(data[j + 1])) + absi(int(data[idx + 2]) - int(data[j + 2]))
					if diff > 72:
						is_edge = true
						break
			if is_edge:
				out.set_pixel(x, y, ink_col)
	return out

func _process_next() -> void:
	if _queue.is_empty():
		_busy = false
		return
	_busy = true
	var job: Dictionary = _queue.pop_front()
	var key: String = job["key"]
	if _cache.has(key):
		if job["cb"].is_valid():
			job["cb"].call(_cache[key])
		_process_next()
		return

	for c in _holder.get_children():
		c.queue_free()

	var is_ink: bool = bool(job.get("ink", false))
	var prev_brush := Look.brush_strength
	Look.brush_strength = 0.12 # calmBrush from js/look.js
	if job["type"] == "piece":
		var p := PropsCatalog.make(str(job["id"]), 42)
		_holder.add_child(p["g"])
		var h: float = float(p["h"])
		_cam.size = maxf(1.85, h * 1.65 + 0.72)
		_cam.look_at_from_position(Vector3(3.6, 3.2, 3.6), Vector3(0.0, h * 0.48, 0.0), Vector3.UP)
	elif job["type"] == "pose":
		var pid: String = str(job["id"])
		var pinfo: Dictionary = CoverPoses.POSES.get(pid, {})
		var piece_id: String = str(pinfo.get("piece", "caja"))
		var p := PropsCatalog.make(piece_id, 42)
		_holder.add_child(p["g"])
		var h: float = float(p["h"])
		var cat := CatRig.new(str(job["coat"]))
		if job.has("outfit") and typeof(job["outfit"]) == TYPE_DICTIONARY:
			Wardrobe.wear(cat, job["outfit"])
		cat.position.y = h
		cat.rotation.y = -0.35 if pid != "vista" and pid != "cola" else 2.2
		_holder.add_child(cat)
		var sample_t := 1.4 if pid == "estira" or pid == "bostezo" or pid == "reverencia" else 0.8
		cat.update_pose(0.016, CoverPoses.eval_pose(pid, sample_t))
		_cam.size = maxf(2.45, h * 1.7 + 1.35)
		_cam.look_at_from_position(Vector3(3.8, 3.3, 3.8), Vector3(0.0, h * 0.55 + 0.35, 0.0), Vector3.UP)
	else:
		var cid: String = str(job["id"]) if job["type"] == "coat" else str(job["coat"])
		var cat := CatRig.new(cid)
		var slot := ""
		if job["type"] == "acc":
			var a := Wardrobe.acc_by_id(str(job["id"]))
			if not a.is_empty():
				slot = str(a["slot"])
				Wardrobe.wear(cat, { slot: str(job["id"]) })
				if bool(job.get("lock_acc", false)) and not is_ink:
					for acc_n in cat.find_children("Acc_*", "", true, false):
						_override_tree_mat(acc_n, _shadow_mat, true)
		var is_back := slot == "espalda"
		cat.rotation.y = 2.45 if is_back else -0.35
		_holder.add_child(cat)
		cat.update_pose(0.016, CatRig.REST.duplicate())
		_cam.size = 1.55 if is_back else 1.42
		_cam.look_at_from_position(Vector3(2.4, 1.95, 2.6), Vector3(0.0, 0.68, 0.0), Vector3.UP)

	if is_ink:
		_override_tree_mat(_holder, _normal_mat, true)
	Look.brush_strength = prev_brush

	_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	await RenderingServer.frame_post_draw
	var img := _vp.get_texture().get_image()
	if is_ink:
		img = _extract_ink_edges(img)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	if job["cb"].is_valid():
		job["cb"].call(tex)
	_process_next()
