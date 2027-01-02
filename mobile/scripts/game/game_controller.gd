class_name GameController
extends Node3D

# Complete native port of js/game.js:
# - All 28 plain furniture + 17 living pieces (PropsCatalog)
# - Cover screen & unlocked cat poses (CoverPoses)
# - Expert Mode (XPSET, afternoon floor, separate record, garrafon)
# - Album piece collection & Wardrobe redress (Unlock, Wardrobe)
# - Native mobile haptics & lifecycle safety

signal score_changed(score: int, best: int, is_new_record: bool, is_gold: bool)
signal combo_flashed(mult: int)
signal combo_dropped()
signal piece_discovered(piece_name: String, tag: String)
signal pop_text_requested(text: String, screen_pos: Vector2, kind: String)
signal hint_hidden()
signal game_over_shown(score: int, start_best: int, max_combo: int, centres: int, newly_unlocked_xp: bool)
signal game_restarted(start_best: int, is_xp: bool)
signal cover_entered(prog: Dictionary, is_xp: bool, xp_unlocked: bool)
signal cover_exited()

const FLOOR_NORMAL := 0x9fd6d6
const FLOOR_XP := 0x7aa9be
const SPEED := 3.1
const MAX_HOLD := 1.5
const BODY_R := 0.13
const OVER_READY := 0.45
const INTRO_EVERY := 3 # synced with upstream 12f8fe1
const XP_OPEN := 500
const COVER_HALF := 2.65
const COVER_OUT := 0.95

const XPSET := {
	"size": 0.78, "gap": 1.3, "grow": 35.0, "liveFrom": 10,
	"liveGap": 2, "centre": 0.13, "pts": 10, "rim": 0.3, "pace": 1.3,
}

const CAM_OFF := Vector3(8.0, 9.5, 8.0)

const AIR_STAND := [
	[0.0, { "ext": 0.9, "pitch": -0.05, "arch": -0.1, "stretch": 1.12, "hA": 0.35, "hK": 0.1, "arms": -2.5, "elbow": 0.15, "splay": 0.4, "tailA": -0.4, "tailBend": 0.04 }],
	[0.3, { "ext": 0.0, "pitch": 0.05, "arch": 0.15, "stretch": 1.02, "hA": -1.15, "hK": 1.9, "arms": -2.1, "elbow": 1.4, "splay": 0.25, "tailA": -0.2, "tailBend": 0.05 }],
	[0.6, { "ext": 0.0, "pitch": 0.1, "arch": 0.1, "stretch": 1.0, "hA": -1.2, "hK": 2.0, "arms": -1.2, "elbow": 0.3, "splay": 1.25, "tailA": 0.2, "tailBend": 0.08 }],
	[0.85, { "ext": 0.0, "pitch": 0.12, "arch": 0.0, "stretch": 1.0, "hA": -0.45, "hK": 0.55, "arms": -0.7, "elbow": 0.2, "splay": 1.05, "tailA": 0.5, "tailBend": 0.1 }],
	[1.0, { "ext": 0.0, "pitch": 0.15, "arch": 0.05, "stretch": 1.0, "hA": -0.15, "hK": 0.3, "arms": -0.4, "elbow": 0.4, "splay": 0.6, "tailA": 0.7, "tailBend": 0.12 }],
]

var world: Node3D
var env_node: Environment
var cam: Camera3D
var sun: DirectionalLight3D
const FLOOR_SHADOW_SHADER: Shader = preload("res://shaders/floor_shadow.gdshader")
var floor_mesh: MeshInstance3D
var floor_mat: ShaderMaterial
var cat: CatRig

var cam_at: Vector3 = Vector3.ZERO
var cam_goal: Vector3 = Vector3.ZERO
var half_h: float = 3.2
var kick: float = 0.0
var cover_k: float = 1.0
var cover_pose_id: String = "caja"
var first_kind: String = ""
var first_dir: Vector3 = Vector3.ZERO

var plats: Array[Dictionary] = []
var kinds: Array[Dictionary] = []
var intro_list: Array[String] = []
var cur: int = 0
var piece_n: int = 0
var seen_before: Array = []
var won_pieces: Array = []
var got_now: Array = []
var since_live: int = 0
var live_gap: int = 3
var last_live: String = ""

var score: int = 0
var best: int = 0
var best_x: int = 0
var start_best: int = 0
var start_normal: int = 0
var is_xp: bool = false
var combo: int = 0
var landed: int = 0
var max_combo: int = 0
var centres: int = 0

var state: String = "cover"
var st: float = 0.0
var hold: float = 0.0
var first_jump: bool = true
var yaw: float = 0.0
var yaw_goal: float = 0.0
var stand_y: float = 0.0
var jump: Dictionary = { "vy": 0.0 }

# Living piece transient states
var slide: Dictionary = {}
var glide: Dictionary = {}
var bounce: Dictionary = {}

var puffs: Array[Dictionary] = []
var rings: Array[Dictionary] = []
var _puff_mesh: SphereMesh
var _ring_mesh: TorusMesh
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	intro_list = PropsCatalog.intro_order()
	best = int(SaveData.get_val("jump-best", 0))
	best_x = int(SaveData.get_val("jump-best-x", 0))
	seen_before = Array(SaveData.get_val("jump-seen", ["caja"])).duplicate()
	won_pieces = Array(SaveData.get_val("jump-pieces", [])).duplicate()

	_setup_scene()
	_setup_effect_meshes()
	_apply_mode()
	_build_cat()
	enter_cover()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if state == "charge":
			SoundSynth.charge_stop()
			state = "idle"
			st = 0.0

func get_progress() -> Dictionary:
	return {
		"best": best,
		"bestX": best_x,
		"centres": int(SaveData.get_val("jump-centres", 0)),
		"pieces": won_pieces,
		"played": bool(SaveData.get_val("jump-played", false)),
		"all": false,
	}

func xp_unlocked() -> bool:
	return best >= XP_OPEN

func set_mode(mode_str: String) -> void:
	SaveData.set_val("jump-mode", mode_str)
	_apply_mode()
	if state == "cover":
		emit_signal("cover_entered", get_progress(), is_xp, xp_unlocked())

func _apply_mode() -> void:
	is_xp = (str(SaveData.get_val("jump-mode", "normal")) == "experto") and xp_unlocked()
	var col := Look.hex(FLOOR_XP if is_xp else FLOOR_NORMAL)
	if env_node != null:
		env_node.background_color = col
	if floor_mat != null:
		floor_mat.set_shader_parameter("floor_color", col)

func _setup_scene() -> void:
	world = Node3D.new()
	world.name = "World"
	add_child(world)

	env_node = Environment.new()
	env_node.background_mode = Environment.BG_COLOR
	env_node.background_color = Look.hex(FLOOR_NORMAL)
	env_node.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env_node.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env_node.ambient_light_color = Look.hex(0xb9aef5)
	env_node.ambient_light_energy = 0.0
	var we := WorldEnvironment.new()
	we.environment = env_node
	add_child(we)

	sun = DirectionalLight3D.new()
	sun.light_color = Look.hex(0xfff7ec)
	sun.light_energy = 1.0
	sun.shadow_enabled = true
	sun.shadow_bias = 0.01
	sun.shadow_normal_bias = 0.04
	sun.shadow_blur = 1.5
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 24.0
	sun.look_at_from_position(Vector3(3.0, 10.0, 5.0), Vector3.ZERO, Vector3.UP)
	world.add_child(sun)

	cam = Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.near = 0.1
	cam.far = 100.0
	cam.size = 6.4
	add_child(cam)
	cam.current = true

	var fplane := PlaneMesh.new()
	fplane.size = Vector2(240.0, 240.0)
	floor_mesh = MeshInstance3D.new()
	floor_mesh.mesh = fplane
	floor_mat = ShaderMaterial.new()
	floor_mat.shader = FLOOR_SHADOW_SHADER
	floor_mat.set_shader_parameter("floor_color", Look.hex(FLOOR_NORMAL))
	floor_mesh.material_override = floor_mat
	floor_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	world.add_child(floor_mesh)

func _setup_effect_meshes() -> void:
	_puff_mesh = SphereMesh.new()
	_puff_mesh.radius = 1.0
	_puff_mesh.height = 2.0
	_puff_mesh.radial_segments = 10
	_puff_mesh.rings = 6

	_ring_mesh = TorusMesh.new()
	_ring_mesh.inner_radius = 0.84
	_ring_mesh.outer_radius = 1.0
	_ring_mesh.rings = 28
	_ring_mesh.ring_segments = 6

func _equipped_coat() -> String:
	var cid := str(SaveData.get_val("jump-coat", "lila"))
	var c := Wardrobe.color_by_id(cid)
	if Unlock.got("coat:" + cid, c["by"], get_progress()):
		return cid
	return "lila"

func _equipped_outfit() -> Dictionary:
	var raw = SaveData.get_val("jump-acc", {})
	var out := {}
	if typeof(raw) == TYPE_DICTIONARY:
		var prog := get_progress()
		for slot in raw.keys():
			var aid := str(raw[slot])
			var acc := Wardrobe.acc_by_id(aid)
			if not acc.is_empty() and Unlock.got("acc:" + aid, acc["by"], prog):
				out[slot] = aid
	return out

func _build_cat() -> void:
	cat = CatRig.new(_equipped_coat())
	Wardrobe.wear(cat, _equipped_outfit())
	world.add_child(cat)

func redress() -> void:
	if cat == null:
		return
	var pos := cat.position
	var rot := cat.rotation
	var sc := cat.scale
	var rrot := cat.rig.rotation
	cat.queue_free()
	_build_cat()
	cat.position = pos
	cat.rotation = rot
	cat.scale = sc
	cat.rig.rotation = rrot

func _update_frustum() -> void:
	var vp := get_viewport().get_visible_rect().size
	if vp.y <= 0.0:
		return
	var aspect := vp.x / vp.y
	half_h = clampf(1.95 / maxf(0.2, aspect), 2.9, 4.3)
	var h := (half_h + (COVER_HALF - half_h) * cover_k) * (1.0 - kick * 0.045)
	cam.size = h * 2.0

func _live_env() -> Dictionary:
	return {
		"carry": func(p: Dictionary, da: float) -> void:
			if plats.is_empty() or cur >= plats.size() or p != plats[cur]:
				return
			if not ["idle", "land", "teeter", "charge"].has(state):
				return
			var c: Vector3 = _ctr(p)
			var dx := cat.position.x - c.x
			var dz := cat.position.z - c.z
			var co := cos(da)
			var si := sin(da)
			cat.position.x = c.x + dx * co + dz * si
			cat.position.z = c.z - dx * si + dz * co
			if state != "charge":
				yaw += da
	}

func enter_cover() -> void:
	var won := CoverPoses.won_poses(get_progress())
	cover_pose_id = won[_rng.randi() % won.size()]
	first_kind = str(CoverPoses.POSES[cover_pose_id]["piece"])
	first_dir = Vector3(-1.0, 0.0, 0.0)
	restart(true)
	state = "cover"
	st = 0.0
	cover_k = 1.0
	# Hide upcoming boxes on the cover screen so only the hero box is visible (matches PWA coverWait!)
	for i in range(1, plats.size()):
		plats[i]["g"].scale = Vector3.ONE * 0.001
		plats[i]["coverWait"] = true
	cat.position = Vector3(plats[0]["g"].position.x, float(plats[0]["h"]), plats[0]["g"].position.z)
	cam_goal = plats[0]["g"].position + Vector3(0.0, 0.94, 0.0)
	cam_at = cam_goal
	yaw = -0.22 # 3/4 down-left profile matching PWA cover (legs down-left, face visible, never staring at camera)
	cat.rotation.y = yaw
	emit_signal("cover_entered", get_progress(), is_xp, xp_unlocked())

func play_from_cover() -> void:
	if state != "cover":
		return
	state = "coverOut"
	st = 0.0
	yaw_goal = _yaw_of(_dir_to())
	_aim()
	emit_signal("cover_exited")

func go_home() -> void:
	if not can_restart_from_over():
		return
	enter_cover()

func restart(quiet: bool = false) -> void:
	SoundSynth.charge_stop()
	for p in plats:
		if is_instance_valid(p["g"]):
			p["g"].queue_free()
	plats.clear()
	kinds.clear()
	cur = 0
	combo = 0
	landed = 0
	max_combo = 0
	centres = 0
	score = 0
	piece_n = 0
	since_live = 0
	live_gap = 3
	last_live = ""
	got_now.clear()
	slide.clear()
	glide.clear()
	bounce.clear()
	_apply_mode()
	start_best = best_x if is_xp else best
	start_normal = best
	_rng.randomize()

	for i in range(3):
		_push_plat(false)

	_place_cat(plats[0]["g"].position)
	cam_at = cam_goal
	cover_k = 0.0
	cat.rig.rotation = Vector3.ZERO
	cat.rig.position = Vector3.ZERO
	cat.scale = Vector3.ONE
	cat.set_mood("n", 0.0)
	state = "drop"
	st = 0.0
	jump = { "vy": 0.0 }
	cat.position.y = stand_y + 5.0
	if not quiet:
		SoundSynth.play_drop()
	emit_signal("game_restarted", start_best, is_xp)
	emit_signal("score_changed", 0, start_best, false, false)

func _add_kind(is_first: bool) -> Dictionary:
	var n := piece_n
	piece_n += 1
	var step_idx := int(floorf(float(n) / float(INTRO_EVERY)))
	var have: Array[String] = []
	if is_xp:
		for k in intro_list:
			if (not PropsCatalog.is_live(k)) or n >= int(XPSET["liveFrom"]):
				have.append(k)
		have.append("garrafon")
	else:
		for i in range(mini(step_idx + 1, intro_list.size())):
			if not have.has(intro_list[i]):
				have.append(intro_list[i])
		if n >= 2:
			for k in intro_list:
				if seen_before.has(k) and not have.has(k):
					have.append(k)

	var fresh: String = ""
	if not is_xp and n > 0 and n % INTRO_EVERY == 0 and step_idx < intro_list.size():
		fresh = intro_list[step_idx]

	var plain_pool: Array[String] = []
	var live_pool: Array[String] = []
	for k in have:
		if PropsCatalog.is_live(k):
			live_pool.append(k)
		else:
			plain_pool.append(k)
	if plain_pool.is_empty():
		plain_pool.append("caja")

	var prev_kind: String = kinds[kinds.size() - 1]["kind"] if kinds.size() > 0 else ""
	var chosen: String
	var is_new := false
	var is_cover_piece := false

	if is_first and first_kind != "":
		chosen = first_kind
		first_kind = ""
		is_cover_piece = true
	elif fresh != "" and not is_first:
		chosen = fresh
		is_new = true
		if PropsCatalog.is_live(chosen):
			last_live = chosen
			since_live = 0
			live_gap = int(XPSET["liveGap"]) if is_xp else (3 + (1 if _rng.randf() < 0.5 else 0))
		else:
			since_live += 1
	elif not is_first and not live_pool.is_empty() and since_live >= live_gap:
		chosen = live_pool[_rng.randi() % live_pool.size()]
		if chosen == last_live and live_pool.size() > 1:
			chosen = live_pool[(_rng.randi() + 1) % live_pool.size()]
		last_live = chosen
		since_live = 0
		live_gap = int(XPSET["liveGap"]) if is_xp else (3 + (1 if _rng.randf() < 0.5 else 0))
	else:
		chosen = plain_pool[_rng.randi() % plain_pool.size()]
		var guard := 0
		while chosen == prev_kind and plain_pool.size() > 1 and guard < 8:
			chosen = plain_pool[_rng.randi() % plain_pool.size()]
			guard += 1
		since_live += 1

	var k_data := {
		"kind": chosen, "is_new": is_new, "cover": is_cover_piece,
		"seed": _rng.randi(), "pos": Vector3.ZERO,
	}
	var p := PropsCatalog.make(chosen, k_data["seed"], _live_env())
	if is_xp and not is_cover_piece:
		PropsCatalog.shrink(p, float(XPSET["size"]))
	k_data["p"] = p

	if not is_first:
		var prev_k: Dictionary = kinds[kinds.size() - 1]
		var prev_p: Dictionary = prev_k["p"]
		var dir: Vector3
		if first_dir != Vector3.ZERO:
			dir = first_dir
			first_dir = Vector3.ZERO
		elif PropsCatalog.ALIGN.has(prev_k["kind"]) and prev_k.has("dir"):
			dir = prev_k["dir"]
		else:
			dir = Vector3(-1.0, 0.0, 0.0) if _rng.randf() < 0.5 else Vector3(0.0, 0.0, -1.0)
		k_data["dir"] = dir
		# Align moving tracks along travel direction
		if PropsCatalog.ALIGN.has(chosen):
			var a := atan2(-dir.z, dir.x) if PropsCatalog.ALIGN[chosen] == "x" else atan2(dir.x, dir.z)
			p["g"].rotation.y = a
			if absf(sin(a)) > 0.5:
				if p.has("space"): p["space"] = [p["space"][1], p["space"][0]]
				if p["hit"].has("box"): p["hit"]["box"] = [p["hit"]["box"][1], p["hit"]["box"][0]]
		var grow_div := float(XPSET["grow"]) if is_xp else 50.0
		var more := minf(float(landed) / grow_div, 1.0) * 0.6
		var gap_mul := float(XPSET["gap"]) if is_xp else 1.0
		var gap := PropsCatalog.reach(prev_p, dir) + PropsCatalog.reach(p, dir) + (0.55 + _rng.randf() * (1.2 + more)) * gap_mul
		k_data["pos"] = prev_k["pos"] + dir * gap

	kinds.append(k_data)
	return k_data

func _push_plat(grow: bool = true) -> void:
	var k := _add_kind(kinds.is_empty())
	var p: Dictionary = k["p"]
	var g: Node3D = p["g"]
	g.position = k["pos"]
	if grow:
		g.scale = Vector3.ONE * 0.01
		p["grow"] = 0.0
	else:
		p["grow"] = 1.0
	if k["is_new"] and not seen_before.has(k["kind"]):
		emit_signal("piece_discovered", PropsCatalog.name_of(k["kind"]), "Nuevo")
	if not k["cover"] and not seen_before.has(k["kind"]):
		seen_before.append(k["kind"])
		SaveData.set_val("jump-seen", seen_before)
	world.add_child(g)
	plats.append(p)
	if plats.size() > 6:
		var old: Dictionary = plats.pop_front()
		if is_instance_valid(old["g"]):
			old["g"].queue_free()
		kinds.pop_front()
		cur -= 1

func _ctr(p: Dictionary) -> Vector3:
	if p.get("move", false) and p.has("deck") and is_instance_valid(p["deck"]):
		return (p["deck"] as Node3D).global_position
	return (p["g"] as Node3D).position

func _dir_to() -> Vector3:
	var d: Vector3 = plats[cur + 1]["g"].position - plats[cur]["g"].position
	d.y = 0.0
	return d.normalized() if d.length_squared() > 1e-6 else Vector3(-1.0, 0.0, 0.0)

func _yaw_of(d: Vector3) -> float:
	return atan2(d.x, d.z)

func _aim() -> void:
	cam_goal = plats[cur]["g"].position.lerp(plats[cur + 1]["g"].position, 0.5)

func _place_cat(pos: Vector3) -> void:
	stand_y = float(plats[cur]["h"])
	cat.position = Vector3(pos.x, stand_y, pos.z)
	yaw_goal = _yaw_of(_dir_to())
	yaw = yaw_goal
	cat.rotation.y = yaw
	_aim()

func _centre_r() -> float:
	return float(XPSET["centre"]) if is_xp else 0.2

func _inside(p: Dictionary, x: float, z: float) -> Dictionary:
	var c := _ctr(p)
	var dx := x - c.x
	var dz := z - c.z
	var hit: Dictionary = p["hit"]
	if hit.has("r"):
		var r: float = hit["r"]
		var d := sqrt(dx * dx + dz * dz)
		if d <= r:
			return { "d": d, "edge": r - d, "dx": dx, "dz": dz }
		return {}
	var b: Array = hit["box"]
	var hx: float = b[0]
	var hz: float = b[1]
	if absf(dx) <= hx and absf(dz) <= hz:
		return { "d": sqrt(dx * dx + dz * dz), "edge": minf(hx - absf(dx), hz - absf(dz)), "dx": dx, "dz": dz }
	return {}

func _overlap(p: Dictionary, x: float, z: float, m: float) -> Dictionary:
	var c := _ctr(p)
	var dx := x - c.x
	var dz := z - c.z
	var f_hit: Dictionary = { "box": p["foot"] } if (p.has("foot") and p["foot"] != null) else p["hit"]
	if f_hit.has("r"):
		var r: float = f_hit["r"]
		var d := sqrt(dx * dx + dz * dz)
		if d >= r + m:
			return {}
		return { "nx": dx / d if d > 1e-4 else 1.0, "nz": dz / d if d > 1e-4 else 0.0, "depth": r + m - d }
	var b: Array = f_hit["box"]
	var ox: float = float(b[0]) + m - absf(dx)
	var oz: float = float(b[1]) + m - absf(dz)
	if ox <= 0.0 or oz <= 0.0:
		return {}
	if ox < oz:
		return { "nx": signf(dx) if dx != 0.0 else 1.0, "nz": 0.0, "depth": ox }
	return { "nx": 0.0, "nz": signf(dz) if dz != 0.0 else 1.0, "depth": oz }

# --- Input API ---

func press() -> void:
	if state != "idle" or not glide.is_empty() or not bounce.is_empty():
		return
	state = "charge"
	st = 0.0
	hold = 0.0
	SoundSynth.charge_start(MAX_HOLD)
	SaveData.buzz(10)
	if first_jump:
		emit_signal("hint_hidden")

func release() -> void:
	if state != "charge":
		return
	SoundSynth.charge_stop()
	first_jump = false
	var pc := plats[cur]
	if pc.has("on_leave") and pc["on_leave"] is Callable:
		pc["on_leave"].call()
	var boost_val := float(pc["boost"].call()) if (pc.has("boost") and pc["boost"] is Callable) else 1.0
	var dist := SPEED * hold * boost_val
	var dir := Vector3(sin(yaw), 0.0, cos(yaw)) if pc.get("aim", false) else _dir_to()
	_launch_to(cat.position + dir * dist, dir)
	SoundSynth.play_jump(hold / MAX_HOLD)

func _launch_to(end_pos: Vector3, dir: Vector3, opts: Dictionary = {}) -> void:
	slide.clear()
	var p0 := cat.position
	var dist := Vector2(end_pos.x - p0.x, end_pos.z - p0.z).length()
	var on_next := _inside(plats[cur + 1], end_pos.x, end_pos.z)
	var on_cur := _inside(plats[cur], end_pos.x, end_pos.z) if on_next.is_empty() else {}
	var target: Dictionary = plats[cur + 1] if not on_next.is_empty() else (plats[cur] if not on_cur.is_empty() else plats[cur + 1])
	end_pos.y = float(target["h"])
	jump = {
		"p0": p0, "end": end_pos,
		"T": float(opts.get("T", 0.42 + dist * 0.045)),
		"peak": float(opts.get("peak", 0.75 + dist * 0.24)),
		"onNext": on_next, "onCur": on_cur, "dir": dir, "cheer": false,
	}
	if (not on_next.is_empty() or not on_cur.is_empty()) and target.get("move", false) and target.has("deck"):
		jump["deckPl"] = target
		jump["deckFrom"] = _ctr(target)
	state = "air"
	st = 0.0

func _air_pose(k: float) -> Dictionary:
	var i := 0
	while i < AIR_STAND.size() - 2 and k > float(AIR_STAND[i + 1][0]):
		i += 1
	var k0: float = AIR_STAND[i][0]
	var a: Dictionary = AIR_STAND[i][1]
	var k1: float = AIR_STAND[i + 1][0]
	var b: Dictionary = AIR_STAND[i + 1][1]
	var u := clampf((k - k0) / maxf(0.0001, k1 - k0), 0.0, 1.0)
	var e := u * u * (3.0 - 2.0 * u)
	var out := {}
	for key in a.keys():
		out[key] = lerpf(float(a[key]), float(b[key]), e)
	return out

func _lean_of(nx: float, nz: float) -> float:
	var d: Vector3 = jump.get("dir", Vector3(-1, 0, 0))
	var s := signf(nx * d.x + nz * d.z)
	return s if s != 0.0 else 1.0

func _slip(o: Dictionary, pos: Vector3, top_y: float) -> void:
	cat.position = Vector3(pos.x, top_y, pos.z)
	jump["out"] = Vector3(o["nx"], 0.0, o["nz"])
	jump["lean"] = _lean_of(o["nx"], o["nz"])
	jump["edgeY"] = top_y
	state = "slip"
	st = 0.0
	cat.set_mood("wow", 2.0)
	SoundSynth.play_wobble()
	cat.p["gH"] = 1.0
	cat.p["squash"] = 0.85
	cat.p["crouch"] = 0.45

func _bonk(o: Dictionary, pos: Vector3) -> void:
	cat.position = Vector3(pos.x + float(o["nx"]) * float(o["depth"]), pos.y, pos.z + float(o["nz"]) * float(o["depth"]))
	jump["vh"] = Vector3(o["nx"], 0.0, o["nz"]) * 0.9
	jump["vy"] = 0.5
	jump["spin"] = _lean_of(o["nx"], o["nz"])
	state = "fall"
	st = 0.0
	cat.set_mood("dizzy", 2.2)
	cat.p["squash"] = 0.7
	SoundSynth.play_bonk()
	SaveData.buzz(25)

func _to_floor(y_val: float = 0.0) -> void:
	cat.position.y = y_val
	state = "floor"
	st = 0.0
	cat.set_mood("dizzy", 1.6)
	cat.p["squash"] = 0.6
	cat.p["crouch"] = 0.9
	cat.p["gH"] = 1.0
	if not jump.has("spin"):
		jump["spin"] = 1.0
	SoundSynth.play_thud()
	_dust(cat.position, 9)
	SaveData.buzz(30)

func _land_pose() -> void:
	cat.p["squash"] = 0.78
	cat.p["crouch"] = 0.55
	cat.p["arch"] = 0.3
	cat.p["ext"] = 0.0
	cat.p["stretch"] = 1.0
	cat.p["gH"] = 1.0
	cat.p["arms"] = -1.2
	cat.p["elbow"] = 0.9
	cat.p["pitch"] = 0.3

func _living_trigger(pl: Dictionary, dir: Vector3) -> void:
	if pl.has("start") and pl["start"] is Callable:
		if not pl.get("started", false) or pl.get("aim", false):
			pl["started"] = true
			pl["launched"] = false
			pl["start"].call()
	if pl.get("bounce", false):
		var off: Vector3 = cat.position - (pl["g"] as Node3D).position
		off.y = 0.0
		bounce = { "t": 0.16, "off": off }
	if float(pl.get("slide", 0.0)) > 0.0:
		var sv := Vector3(dir.x, 0.0, dir.z).normalized() * (float(pl["slide"]) * 3.2)
		slide = { "v": sv }
		cat.set_mood("wow", 1.2)

func _land() -> void:
	var on_cur: Dictionary = jump["onCur"]
	var pl: Dictionary = plats[cur] if not on_cur.is_empty() else plats[cur + 1]
	_land_pose()
	stand_y = float(jump["end"].y)
	if float(pl["soft"]) > 0.0:
		pl["sq"] = 0.0
	if pl.has("on_land") and pl["on_land"] is Callable:
		pl["on_land"].call()
	pl["_deck_prev"] = null
	SoundSynth.play_land_on(str(pl["mat"]))
	_dust(cat.position, 5)
	SaveData.buzz(8)

	if not on_cur.is_empty():
		state = "land"
		st = 0.0
		combo = 0
		_living_trigger(pl, jump["dir"])
		return

	cur += 1
	landed += 1
	var hit: Dictionary = jump["onNext"].duplicate()
	var mag := float(pl.get("magnet", 0.0))
	if mag > 0.0 and float(hit["d"]) >= _centre_r() and float(hit["d"]) < mag:
		glide = { "from": cat.position, "t": 0.0 }
		hit["d"] = 0.0
		hit["edge"] = 1.0

	var d_val: float = hit["d"]
	var edge_val: float = hit["edge"]
	var u := d_val / maxf(0.0001, d_val + edge_val)
	var at := Vector3(pl["g"].position.x, stand_y, pl["g"].position.z) if not glide.is_empty() else Vector3(cat.position.x, stand_y, cat.position.z)
	var over_screen := cam.unproject_position(cat.position + Vector3(0.0, 1.1, 0.0))

	if d_val < _centre_r():
		combo += 1
		centres += 1
		max_combo = maxi(max_combo, combo)
		var pts := (int(XPSET["pts"]) if is_xp else 5) * combo
		SaveData.set_val("jump-centres", int(SaveData.get_val("jump-centres", 0)) + 1)
		if not won_pieces.has(pl["kind"]) and got_now.size() < 2:
			won_pieces.append(pl["kind"])
			got_now.append(pl["kind"])
			SaveData.set_val("jump-pieces", won_pieces)
			emit_signal("piece_discovered", PropsCatalog.name_of(pl["kind"]), "Al álbum")
		cat.set_mood("happy", 1.0)
		SoundSynth.play_perfect(combo)
		SaveData.buzz(18)
		_bullseye(at, combo)
		jump["cheer"] = true
		emit_signal("pop_text_requested", "+" + SaveData.fmt_mx(pts), over_screen, "big")
		emit_signal("combo_flashed", combo)
		_set_score(score + pts, true)
	elif u < 0.5:
		combo = 0
		emit_signal("combo_dropped")
		_ring(at, 0.55)
		emit_signal("pop_text_requested", "+2", over_screen, "")
		SoundSynth.play_good()
		_set_score(score + 2, false)
	else:
		combo = 0
		emit_signal("combo_dropped")
		emit_signal("pop_text_requested", "+1", over_screen, "small")
		_set_score(score + 1, false)

	_push_plat(true)
	yaw_goal = _yaw_of(_dir_to())
	_aim()
	yaw = yaw_goal + atan2(sin(yaw - yaw_goal), cos(yaw - yaw_goal))
	if edge_val < 0.16 and float(pl.get("slide", 0.0)) <= 0.0:
		state = "teeter"
		st = 0.0
		cat.set_mood("wow", 1.1)
		var l_sign := signf(float(hit["dx"]) * float(jump["dir"].x) + float(hit["dz"]) * float(jump["dir"].z))
		jump["lean"] = l_sign if l_sign != 0.0 else 1.0
		SoundSynth.play_wobble()
	else:
		state = "land"
		st = 0.0
	_living_trigger(pl, jump["dir"])

func _set_score(v: int, is_gold: bool) -> void:
	score = v
	if is_xp:
		if score > best_x:
			best_x = score
			SaveData.set_val("jump-best-x", best_x)
	else:
		if score > best:
			best = score
			SaveData.set_val("jump-best", best)
	var is_new_rec := start_best > 0 and score > start_best
	emit_signal("score_changed", score, start_best, is_new_rec, is_gold)

func _live_step(dt: float, T: Dictionary) -> void:
	var pace := float(XPSET["pace"]) if is_xp else 1.0
	var is_riding := ["idle", "land", "teeter", "charge"].has(state)
	for pl in plats:
		if pl.has("hold"):
			pl["hold"] = (pl == plats[cur] and state == "charge")
		if pl.get("lifts", false):
			pl["riding"] = (pl == plats[cur] and is_riding)
		if pl.has("tick") and pl["tick"] is Callable:
			pl["tick"].call(dt * pace)

	var pc := plats[cur]
	# Moving deck tracking (train, yarn, hammock, robot vacuum)
	if pc.has("deck") and is_instance_valid(pc["deck"]) and is_riding:
		var dnode: Node3D = pc["deck"]
		var cur_pos := dnode.global_position
		var cur_rot := dnode.global_rotation.y
		if pc.get("_deck_prev", null) != null:
			var prev_pos: Vector3 = pc["_deck_prev"]
			var prev_rot: float = pc["_deck_rot"]
			cat.position += (cur_pos - prev_pos)
			var da := atan2(sin(cur_rot - prev_rot), cos(cur_rot - prev_rot))
			if absf(da) > 1e-5 and state != "charge":
				yaw += da
		pc["_deck_prev"] = cur_pos
		pc["_deck_rot"] = cur_rot
	elif pc.has("deck"):
		pc["_deck_prev"] = null

	# Balloon vertical lift tracking
	if pc["kind"] == "globo" and is_riding:
		stand_y = float(pc["h"])
		cat.position.y = stand_y

	# Cushion magnet glide
	if not glide.is_empty():
		glide["t"] += dt
		var gt: float = glide["t"]
		var u := 0.0 if gt < 0.05 else minf(1.0, (gt - 0.05) / 0.35)
		var e := u * u * (3.0 - 2.0 * u)
		var from_p: Vector3 = glide["from"]
		cat.position.x = lerpf(from_p.x, pc["g"].position.x, e)
		cat.position.z = lerpf(from_p.z, pc["g"].position.z, e)
		if u >= 1.0:
			glide.clear()

	# Ice slide
	if not slide.is_empty() and is_riding:
		var sv: Vector3 = slide["v"]
		cat.position += sv * dt
		slide["v"] = sv * exp(-dt * 3.2)
		if state != "charge":
			T.merge({ "crouch": 0.3, "pitch": -0.18, "arch": -0.1, "arms": -1.1, "splay": 1.1, "elbow": 0.2, "tailA": 0.9, "earBack": 0.5, "pupil": 1.5 }, true)
		var h := _inside(pc, cat.position.x, cat.position.z)
		if h.is_empty() or float(h["edge"]) < 0.03:
			var n := sv.normalized()
			slide.clear()
			_slip({ "nx": n.x, "nz": n.z }, cat.position, float(pc["h"]))
		elif (slide["v"] as Vector3).length() < 0.06:
			slide.clear()

	# Gelatin auto-bounce
	if not bounce.is_empty() and is_riding:
		bounce["t"] -= dt
		if float(bounce["t"]) <= 0.0:
			var nx: Vector3 = plats[cur + 1]["g"].position
			var off: Vector3 = bounce["off"]
			var end_p := Vector3(nx.x, 0.0, nx.z) + off * 1.2
			var dir := (end_p - cat.position)
			dir.y = 0.0
			dir = dir.normalized()
			bounce.clear()
			SoundSynth.charge_stop()
			cat.set_mood("happy", 1.2)
			SoundSynth.play_jump(0.8)
			_launch_to(end_p, dir, { "T": 0.85, "peak": 1.7 })
			return

	if not is_riding:
		return

	# Toaster & jack-in-the-box launch
	if pc.get("fired", false) and not pc.get("launched", false):
		pc["launched"] = true
		SoundSynth.charge_stop()
		slide.clear()
		glide.clear()
		bounce.clear()
		var nx := _ctr(plats[cur + 1])
		var off := cat.position - _ctr(pc)
		off.y = 0.0
		var end_p := Vector3(nx.x, 0.0, nx.z) + off
		var dir := (end_p - cat.position)
		dir.y = 0.0
		dir = dir.normalized()
		cat.set_mood("wow", 1.4)
		SoundSynth.play_jump(1.0)
		_launch_to(end_p, dir, { "T": 1.15, "peak": 3.4 } if pc["kind"] == "sorpresa" else { "T": 0.95, "peak": 2.2 })
		return

	# Alarm clock & pressure cooker fling
	if pc.get("kick", false) or (pc["kind"] == "presion" and pc.get("blow", false) and int(pc.get("puff", 0)) >= 3):
		SoundSynth.charge_stop()
		slide.clear()
		jump["vh"] = Vector3(float(pc.get("side", 1.0)) * 2.6, 0.0, randf_range(-0.3, 0.3))
		jump["vy"] = 6.0 if pc.get("kick", false) else 7.0
		jump["spin"] = 1.0
		state = "fall"
		st = 0.0
		cat.set_mood("dizzy", 2.4)
		SoundSynth.play_bonk()
		SaveData.buzz(25)
		return

	# Fragile box opened
	if pc.get("opened", false) and not pc.get("sunk", false):
		pc["sunk"] = true
		SoundSynth.charge_stop()
		state = "sink"
		st = 0.0
		jump["vy"] = 0.0
		cat.set_mood("wow", 1.5)
		SoundSynth.play_fall()
		return

	# Giant cookbook slammed
	if pc.get("closed", false) and not pc.get("thrown", false):
		pc["thrown"] = true
		SoundSynth.charge_stop()
		jump["vh"] = Vector3(1.1, 0.0, randf_range(-0.4, 0.4))
		jump["vy"] = 8.0
		jump["spin"] = 1.0
		state = "fall"
		st = 0.0
		cat.set_mood("dizzy", 2.4)
		SoundSynth.play_bonk()
		SaveData.buzz(25)
		return

	# Balloon crate popped
	if pc.get("state", "") == "pop" or pc.get("state", "") == "falling":
		SoundSynth.charge_stop()
		state = "doomed"
		st = 0.0
		cat.set_mood("wow", 3.0)
		SoundSynth.play_fall()

# --- 3D Effects ---

func _cloud(at: Vector3, n: int, sz: float, speed: float, up: float, life: float, cols: Array) -> void:
	for i in range(n):
		var a := float(i) / float(n) * TAU + randf() * 0.5
		var mat := Look.flat_mat(cols[i % cols.size()], { "transparent": true, "opacity": 1.0, "no_depth_write": true })
		var m := MeshInstance3D.new()
		m.mesh = _puff_mesh
		m.material_override = mat
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.position = at + Vector3(cos(a) * 0.08, randf() * 0.1, sin(a) * 0.08)
		m.scale = Vector3.ONE * 0.01
		world.add_child(m)
		puffs.append({
			"m": m, "mat": mat, "t": 0.0,
			"life": life * randf_range(0.8, 1.2),
			"s": sz * randf_range(0.7, 1.3),
			"v": Vector3(cos(a) * speed, up * randf_range(0.5, 1.5), sin(a) * speed),
		})

func _poof(at: Vector3) -> void:
	_cloud(at, 9, 0.2, 2.2, 1.2, 0.6, [0xffffff, 0xffffff, 0xd9d2ff])
	_cloud(at, 4, 0.26, 0.6, 0.8, 0.55, [0xffffff])

func _dust(at: Vector3, n: int = 7) -> void:
	_cloud(at + Vector3(0.0, 0.05, 0.0), n, 0.09, 1.6, 0.2, 0.4, [0xffffff, 0xf3ecff])

func _ring(at: Vector3, sz: float, col: int = 0xffffff, delay: float = 0.0, life: float = 0.55) -> void:
	var mat := Look.flat_mat(col, { "transparent": true, "opacity": 0.0, "no_depth_write": true })
	var m := MeshInstance3D.new()
	m.mesh = _ring_mesh
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m.position = at + Vector3(0.0, 0.025, 0.0)
	m.scale = Vector3.ONE * 0.01
	world.add_child(m)
	rings.append({ "m": m, "mat": mat, "t": -delay, "life": life, "s": sz })

func _bullseye(at: Vector3, mult: int) -> void:
	var k := float(mini(mult, 6))
	_ring(at, 0.6 + k * 0.06, 0xffd76a, 0.0, 0.55)
	_ring(at, 0.9 + k * 0.08, 0xffffff, 0.08, 0.55)
	_ring(at, 1.2 + k * 0.1, 0xffd76a, 0.16, 0.6)
	_cloud(at + Vector3(0.0, 0.3, 0.0), 10 + int(k) * 2, 0.055, 2.6, 3.2, 0.55, [0xffd76a, 0xfff3b0, 0xffffff])
	kick = 1.0

func _step_effects(dt: float) -> void:
	for i in range(puffs.size() - 1, -1, -1):
		var f := puffs[i]
		f["t"] += dt
		var u: float = f["t"] / f["life"]
		var m: MeshInstance3D = f["m"]
		m.position += f["v"] * dt
		f["v"] *= exp(-dt * 5.0)
		var sc: float = f["s"] * (0.4 + u / 0.25 * 0.6 if u < 0.25 else 1.0 - (u - 0.25) / 0.75 * 0.7)
		m.scale = Vector3.ONE * maxf(0.001, sc)
		f["mat"].albedo_color.a = 1.0 if u < 0.5 else maxf(0.0, 1.0 - (u - 0.5) / 0.5)
		if u >= 1.0:
			m.queue_free()
			puffs.remove_at(i)

	for i in range(rings.size() - 1, -1, -1):
		var r := rings[i]
		r["t"] += dt
		if r["t"] < 0.0:
			continue
		var u: float = r["t"] / r["life"]
		var sc: float = r["s"] * (0.35 + (1.0 - pow(1.0 - u, 3.0)) * 0.9)
		r["m"].scale = Vector3(sc, 0.35, sc)
		r["mat"].albedo_color.a = 0.9 * maxf(0.0, 1.0 - u)
		if u >= 1.0:
			r["m"].queue_free()
			rings.remove_at(i)

func _process(delta: float) -> void:
	var dt := minf(delta, 0.05)
	st += dt

	for p in plats:
		var g: Node3D = p["g"]
		if float(p["grow"]) < 1.0:
			p["grow"] = minf(1.0, float(p["grow"]) + dt * 4.2)
			var u: float = p["grow"]
			var s := 1.0 + 0.14 * sin(u * PI) if u > 0.5 else u * 2.0
			g.scale = Vector3.ONE * maxf(0.01, s if u < 1.0 else 1.0)
		if float(p["soft"]) > 0.0 and float(p["sq"]) < 1.2:
			p["sq"] += dt
			var t_sq: float = p["sq"]
			var dip := float(p["soft"]) * exp(-t_sq * 5.5) * sin(t_sq * 14.0)
			g.scale.y = maxf(0.7, 1.0 - maxf(0.0, dip))

	var T := CatRig.REST.duplicate()
	if state == "cover":
		T = CoverPoses.eval_pose(cover_pose_id, st)
	elif state == "coverOut":
		var u := minf(1.0, st / COVER_OUT)
		T = CoverPoses.eval_pose(cover_pose_id, st) if u < 0.2 else CatRig.idle_pose(cat.t)
		yaw = lerpf(yaw, yaw_goal, 1.0 - exp(-dt * 5.0))
		cover_k = 1.0 - (4.0 * u * u * u if u < 0.5 else 1.0 - pow(-2.0 * u + 2.0, 3.0) * 0.5)
		if u > 0.4:
			for pl in plats:
				if pl.get("coverWait", false):
					pl.erase("coverWait")
					pl["grow"] = 0.0
		if u >= 1.0:
			state = "idle"
			st = 0.0
			cover_k = 0.0
	elif state == "idle":
		T.merge(CatRig.idle_pose(cat.t), true)
	elif state == "charge":
		hold = minf(hold + dt, MAX_HOLD)
		var k := hold / MAX_HOLD
		var e := 1.0 - pow(1.0 - minf(hold / 0.45, 1.0), 2.0)
		T.merge({
			"crouch": 0.7 * e + 0.12 * k, "pitch": 0.28 * e, "arch": 0.2 * e,
			"arms": 1.55 * e, "elbow": 0.25 + 0.35 * e, "splay": 0.2 * e,
			"wiggle": maxf(0.0, k * 1.2 - 0.1), "earBack": 0.8 * e,
			"headPitch": -0.15 * e, "tailA": 0.02, "tailBend": 0.03,
			"tailWag": 0.0, "tailTwitch": 0.12 * e, "pupil": 1.0 + 0.45 * e,
			"squash": 1.0 - 0.04 * k,
		}, true)
	elif state == "air":
		var hit_ok: bool = (not jump["onNext"].is_empty()) or (not jump["onCur"].is_empty())
		var k := minf(st / float(jump["T"]), 1.0) if hit_ok else st / float(jump["T"])
		var p0: Vector3 = jump["p0"]
		var end_p: Vector3 = jump["end"]
		var pos := p0.lerp(end_p, k)
		pos.y = lerpf(p0.y, end_p.y, k) + float(jump["peak"]) * 4.0 * k * (1.0 - k)
		if hit_ok and jump.has("deckPl"):
			var d_shift := _ctr(jump["deckPl"]) - Vector3(jump["deckFrom"])
			d_shift.y = 0.0
			pos += d_shift * minf(k, 1.0)
		var kk := minf(k, 1.0)
		var v := 1.0 - 2.0 * kk
		var ap := _air_pose(kk)
		T.merge(ap, true)
		T["gH"] = 0.0
		T["squash"] = 1.0 + 0.1 * pow(maxf(0.0, v), 1.5) + 0.05 * pow(maxf(0.0, -v), 2.0) - 0.05 * (1.0 - v * v)
		T["pitch"] = float(ap["pitch"]) - 0.16 * v
		T["earBack"] = 0.2 + 0.55 * maxf(0.0, v) - 0.15 * maxf(0.0, -v)
		T["tailA"] = float(ap["tailA"]) - 0.35 * v
		T["tailWag"] = 0.1
		T["pupil"] = 1.25
		if hit_ok:
			cat.position = pos
			if k >= 1.0:
				_land()
		else:
			var prev_y := cat.position.y
			var done := false
			var rim_m := float(XPSET["rim"]) if is_xp else 0.2
			for pl in plats:
				var top_y: float = pl["h"]
				var rim := _overlap(pl, pos.x, pos.z, rim_m)
				if not rim.is_empty() and pos.y <= top_y and prev_y >= top_y - 0.02:
					_slip(rim, pos, top_y)
					done = true
					break
				var side := _overlap(pl, pos.x, pos.z, BODY_R)
				if not side.is_empty() and pos.y < top_y - 0.02:
					_bonk(side, pos)
					done = true
					break
			if not done:
				cat.position = pos
				if pos.y <= 0.0:
					_to_floor(0.0)
	elif state == "slip":
		var u := minf(st / 0.75, 1.0)
		var w := sin(st * 16.0)
		var ln: float = jump["lean"]
		T.merge({
			"pitch": ln * (0.25 + u * 0.55), "crouch": 0.2, "arch": -0.15, "paddle": 1.0,
			"arms": -1.6 + w * 1.2, "elbow": 0.3, "splay": 1.1, "tailA": 0.3 + w * 0.6,
			"tailWag": 0.5, "earBack": 0.8, "headPitch": ln * -0.3, "pupil": 1.5,
		}, true)
		cat.position.y = float(jump["edgeY"])
		if st > 0.75:
			state = "fall"
			st = 0.0
			jump["vy"] = 1.2
			jump["vh"] = jump["out"] * 1.3
			jump["spin"] = ln
			SoundSynth.play_fall()
	elif state == "land":
		T.merge(CatRig.settle_pose(st), true)
		if jump.get("cheer", false) and st > 0.08:
			var c := sin(minf(1.0, (st - 0.08) / 0.5) * PI)
			T.merge({ "arms": -2.7 * c, "elbow": 0.2, "splay": 0.5 * c, "earBack": 0.0, "headPitch": -0.2 * c, "tailA": 0.5 + 0.4 * c, "tailWag": 0.3 * c }, true)
		if st > (0.62 if jump.get("cheer", false) else 0.4):
			state = "idle"
			st = 0.0
			jump["cheer"] = false
	elif state == "teeter":
		var ln: float = jump["lean"]
		var f := maxf(0.0, 1.0 - st / 1.25)
		var w := sin(st * 6.5)
		T.merge({
			"pitch": ln * (0.3 * f + w * 0.1 * f), "roll": sin(st * 4.0) * 0.05 * f,
			"arch": -0.1 * f, "crouch": 0.25 * f, "paddle": f if f > 0.15 else 0.0,
			"tailA": 0.25 + w * 0.5 * f, "tailBend": 0.12, "tailWag": 0.25 * f,
			"earBack": 0.35 * f, "headPitch": ln * -0.15 * f,
		}, true)
		if st > 1.25:
			state = "idle"
			st = 0.0
	elif state == "sink":
		var floor_y := float(plats[cur]["g"].position.y) + 0.06
		if cat.position.y > floor_y:
			jump["vy"] = float(jump["vy"]) - 18.0 * dt
			cat.position.y = maxf(floor_y, cat.position.y + float(jump["vy"]) * dt)
			T.merge({ "arms": -2.7, "splay": 0.6, "elbow": 0.2, "earBack": 0.8, "gH": 0.0, "hA": 0.2, "pupil": 1.5 }, true)
			st = 0.0
		else:
			if st < dt * 1.5:
				cat.set_mood("dizzy", 2.0)
				SoundSynth.play_thud()
			T.merge({ "crouch": 0.2, "arms": -0.4, "headTilt": sin(st * 4.0) * 0.3, "earBack": 0.7 }, true)
			if st > 0.8:
				state = "poof"
				st = 0.0
				combo = 0
				_poof(cat.position + Vector3(0.0, 0.35, 0.0))
				SoundSynth.play_poof()
	elif state == "doomed":
		var pc := plats[cur]
		cat.position.y = float(pc["h"])
		T.merge({ "arms": -2.6, "splay": 0.9, "elbow": 0.2, "earBack": 0.9, "tailA": 1.0, "pupil": 1.6, "crouch": 0.2 }, true)
		if pc.get("state", "") == "down":
			jump["vh"] = Vector3(randf_range(-0.5, 0.5), 0.0, randf_range(-0.5, 0.5)).normalized() * 0.9
			jump["vy"] = 4.0
			jump["spin"] = 1.0
			state = "fall"
			st = 0.0
			cat.set_mood("dizzy", 2.2)
			SoundSynth.play_bonk()
			SaveData.buzz(25)
	elif state == "fall":
		jump["vy"] = float(jump["vy"]) - 20.0 * dt
		cat.position.y += float(jump["vy"]) * dt
		cat.position += jump["vh"] * dt
		for pl in plats:
			var o := _overlap(pl, cat.position.x, cat.position.z, BODY_R)
			if not o.is_empty() and cat.position.y < float(pl["h"]) - 0.02:
				cat.position.x += float(o["nx"]) * float(o["depth"])
				cat.position.z += float(o["nz"]) * float(o["depth"])
		cat.rig.rotation.x = lerpf(cat.rig.rotation.x, float(jump["spin"]) * 1.35, 1.0 - exp(-dt * 6.0))
		T.merge({
			"arms": -1.8 + sin(st * 20.0) * 1.4, "elbow": 0.4 + cos(st * 20.0) * 0.4,
			"gH": 0.0, "hA": 1.0 + cos(st * 22.0) * 0.6, "hK": 0.3,
			"arch": -0.2, "tailWag": 0.4, "earBack": 0.6, "splay": 0.6, "pupil": 1.5,
		}, true)
		if cat.position.y <= 0.0:
			_to_floor(0.0)
	elif state == "floor":
		cat.rig.rotation.x = lerpf(cat.rig.rotation.x, float(jump["spin"]) * 1.4, 1.0 - exp(-dt * 12.0))
		T.merge({
			"crouch": 0.7, "arch": 0.2, "roll": sin(st * 5.0) * 0.15, "earBack": 0.6,
			"headTilt": sin(st * 4.0) * 0.3, "tailA": 0.0, "tailBend": 0.0,
			"arms": -0.6, "splay": 0.8, "gH": 0.0, "hA": 0.6, "hK": 0.4,
		}, true)
		if st > 0.15:
			state = "poof"
			st = 0.0
			combo = 0
			_poof(cat.position + Vector3(0.0, 0.35, 0.0))
			SoundSynth.play_poof()
	elif state == "poof":
		T.merge({ "crouch": 0.7, "arch": 0.2, "earBack": 0.6, "arms": -0.6, "splay": 0.8, "gH": 0.0, "hA": 0.6, "hK": 0.4 }, true)
		cat.scale = Vector3.ONE * maxf(0.001, 1.0 - st / 0.14)
		if st > 0.55:
			state = "over"
			st = 0.0
			cat.scale = Vector3.ONE * 0.001
			SaveData.set_val("jump-played", true)
			var newly_xp := (not is_xp) and start_normal < XP_OPEN and best >= XP_OPEN
			emit_signal("game_over_shown", score, start_best, max_combo, centres, newly_xp)
	elif state == "over":
		cat.scale = Vector3.ONE * 0.001
	elif state == "drop":
		jump["vy"] = float(jump["vy"]) - 30.0 * dt
		cat.position.y += float(jump["vy"]) * dt
		T.merge(_air_pose(0.85), true)
		T.merge({ "gH": 0.0, "arms": -2.4, "elbow": 0.2, "splay": 0.9, "earBack": 0.5, "pupil": 1.3 }, true)
		if cat.position.y <= stand_y:
			cat.position.y = stand_y
			_land_pose()
			SoundSynth.play_land_on(str(plats[cur]["mat"]))
			_dust(cat.position, 6)
			state = "land"
			st = 0.0

	if state != "cover" and state != "coverOut" and not plats.is_empty():
		_live_step(dt, T)

	if (state == "idle" or state == "land" or state == "teeter") and not plats[cur].get("aim", false):
		yaw = lerpf(yaw, yaw_goal, 1.0 - exp(-dt * 9.0))
	cat.rotation.y = yaw
	cat.update_pose(dt, T)

	cam_at = cam_at.lerp(cam_goal, 1.0 - exp(-dt * 4.5))
	kick = maxf(0.0, kick - dt * 3.8)
	_update_frustum()
	cam.position = cam_at + CAM_OFF
	cam.look_at(cam_at, Vector3.UP)
	floor_mesh.position = Vector3(cam_at.x, 0.0, cam_at.z)

	_step_effects(dt)

func can_restart_from_over() -> bool:
	return state == "over" and st > OVER_READY
