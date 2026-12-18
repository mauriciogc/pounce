class_name ThumbBaker
extends Node

# Native Godot 4 equivalent of js/thumbs.js:
# Renders cel-shaded 3D thumbnails of furniture pieces and cat coats/accessories
# using a single lightweight off-screen SubViewport with calmBrush (u_brush = 0.12).

var _vp: SubViewport
var _holder: Node3D
var _cam: Camera3D
var _cache: Dictionary = {}
var _queue: Array[Dictionary] = []
var _busy: bool = false

func _ready() -> void:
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

func request_piece(kind: String, cb: Callable) -> void:
	var key := "piece:" + kind
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "piece", "id": kind, "cb": cb })
	if not _busy:
		_process_next()

func request_coat(coat_id: String, cb: Callable) -> void:
	var key := "coat:" + coat_id
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "coat", "id": coat_id, "cb": cb })
	if not _busy:
		_process_next()

func request_acc(coat_id: String, acc_id: String, cb: Callable) -> void:
	var key := "acc:%s:%s" % [coat_id, acc_id]
	if _cache.has(key):
		cb.call(_cache[key])
		return
	_queue.append({ "key": key, "type": "acc", "id": acc_id, "coat": coat_id, "cb": cb })
	if not _busy:
		_process_next()

func clear_queue() -> void:
	_queue.clear()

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

	var prev_brush := Look.brush_strength
	Look.brush_strength = 0.12 # calmBrush from js/look.js
	if job["type"] == "piece":
		var p := PropsCatalog.make(str(job["id"]), 42)
		_holder.add_child(p["g"])
		var h: float = float(p["h"])
		_cam.size = maxf(2.15, h * 1.9 + 0.9)
		_cam.look_at_from_position(Vector3(3.6, 3.2, 3.6), Vector3(0.0, h * 0.48, 0.0), Vector3.UP)
	else:
		var cid: String = str(job["id"]) if job["type"] == "coat" else str(job["coat"])
		var cat := CatRig.new(cid)
		if job["type"] == "acc":
			var a := Wardrobe.acc_by_id(str(job["id"]))
			if not a.is_empty():
				Wardrobe.wear(cat, { str(a["slot"]): str(job["id"]) })
		cat.rotation.y = -0.25
		_holder.add_child(cat)
		_cam.size = 1.45
		_cam.look_at_from_position(Vector3(2.4, 1.95, 2.6), Vector3(0.0, 0.68, 0.0), Vector3.UP)
	Look.brush_strength = prev_brush

	_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	await RenderingServer.frame_post_draw
	var img := _vp.get_texture().get_image()
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	if job["cb"].is_valid():
		job["cb"].call(tex)
	_process_next()
