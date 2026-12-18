class_name CatRig
extends Node3D

# Port of js/cat.js: procedural articulated cat rig posed every frame from pose numbers.
# Faces +Z. Origin on the floor between the paws.

const LILA := {
	"fur": 0x9f9fe0, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
	"inner": 0xf7e4ec, "ink": 0x2a2150, "whisk": 0x3b3360, "iris": 0xf2b230,
	"tip": 0xffffff, "line": 0x2a2150, "mouth": 0x7a5a78, "marks": true, "shin": 0xf2c9d3,
}

const COATS := {
	"lila": LILA,
	"naranja": {
		"fur": 0xf6a13c, "cream": 0xfff0d6, "sock": 0xffffff, "pink": 0xf59a9a,
		"inner": 0xf7a8a0, "ink": 0x2b1a12, "whisk": 0x2b1a12, "iris": 0x2f8a5f,
		"tip": 0xe47a23, "line": 0x2b1a12, "mouth": 0x2b1a12, "marks": false, "shin": 0xf6a13c,
	},
	"negro": {
		"fur": 0x25273d, "cream": 0x2e3049, "sock": 0x25273d, "pink": 0x5e3a42,
		"inner": 0x9a6670, "ink": 0x0c0c12, "whisk": 0xc8ccd6, "iris": 0xf2b230,
		"tip": 0x25273d, "line": 0xc8ccd6, "mouth": 0x4a4e5e, "marks": false, "shin": 0x25273d,
	},
	"atigrado": {
		"fur": 0xf6a13c, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9a08a,
		"inner": 0xf9dccf, "ink": 0x3a2316, "whisk": 0x4a3020, "iris": 0x46a86e,
		"tip": 0xffffff, "line": 0x3a2316, "mouth": 0x8a5040, "marks": true, "shin": 0xf8cbb2,
	},
	"gris": {
		"fur": 0xbabdc4, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xf7e4ec, "ink": 0x2a2e45, "whisk": 0x3a3e55, "iris": 0x5fb3e6,
		"tip": 0xffffff, "line": 0x2a2e45, "mouth": 0x6a6280, "marks": true, "shin": 0xe9cdd6,
	},
	"menta": {
		"fur": 0x96d8bf, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xf7e4ec, "ink": 0x1f3b3a, "whisk": 0x2a4a46, "iris": 0xf2b230,
		"tip": 0xffffff, "line": 0x1f3b3a, "mouth": 0x4f7a70, "marks": true, "shin": 0xf2d3d3,
	},
	"rosa": {
		"fur": 0xf7a7b8, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xfde8ef, "ink": 0x4a2140, "whisk": 0x5a3050, "iris": 0x8a6ae0,
		"tip": 0xffffff, "line": 0x4a2140, "mouth": 0x8a4a6a, "marks": true, "shin": 0xfbd9e4,
	},
	"cafe": {
		"fur": 0xa67a55, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xd98f7c,
		"inner": 0xf7e4ec, "ink": 0x2b1a12, "whisk": 0x3a2618, "iris": 0xa6d24a,
		"tip": 0xffffff, "line": 0x2b1a12, "mouth": 0x6a4030, "marks": true, "shin": 0xe9c4b0,
	},
	"esmoquin": {
		"fur": 0x2c2f48, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xd9a8b8, "ink": 0x0c0c16, "whisk": 0xe8eaf2, "iris": 0xf2c94e,
		"tip": 0xffffff, "line": 0x0c0c16, "mouth": 0x9a8090, "marks": true, "shin": 0xe8c4cf,
	},
	"noche": {
		"fur": 0x3d4c94, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xcfc6f2, "ink": 0x141a3a, "whisk": 0xf2e3b0, "iris": 0xf2c14e,
		"tip": 0xffffff, "line": 0x141a3a, "mouth": 0x8a86b0, "marks": true, "shin": 0xd9d0f2,
	},
	"tigre": {
		"fur": 0xf28c2c, "cream": 0xfff3e0, "sock": 0xffffff, "pink": 0xd9826e,
		"inner": 0xf9d6c8, "ink": 0x2b160c, "whisk": 0x2b160c, "iris": 0x9ad04a,
		"tip": 0x2b1a14, "line": 0x2b160c, "mouth": 0x7a4030, "marks": true, "shin": 0xf7c9a6,
	},
	"vaquita": {
		"fur": 0xf7f6f2, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xf3a0b0,
		"inner": 0xf7e4ec, "ink": 0x22202c, "whisk": 0x22202c, "iris": 0x8a5a2a,
		"tip": 0x24222e, "line": 0x22202c, "mouth": 0x6a5a68, "marks": true, "shin": 0xf6c9d2,
	},
	"calico": {
		"fur": 0xfaf5ec, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xeea08e,
		"inner": 0xf7e4ec, "ink": 0x2e2230, "whisk": 0x2e2230, "iris": 0x4fae7a,
		"tip": 0xef9435, "line": 0x2e2230, "mouth": 0x7a5a62, "marks": true, "shin": 0xf6d0c8,
	},
	"puntas": {
		"fur": 0xf2e4cc, "cream": 0xfaf2e4, "sock": 0x4a3226, "pink": 0x6a4a40,
		"inner": 0xd9b8a8, "ink": 0x2a1a14, "whisk": 0x2a1a14, "iris": 0x4aa8f2,
		"tip": 0x3a261c, "line": 0x2a1a14, "mouth": 0x4a3226, "marks": true, "shin": 0x6a4a38,
	},
	"carey": {
		"fur": 0x2e2426, "cream": 0xe39a52, "sock": 0x2e2426, "pink": 0x7a5048,
		"inner": 0xc99480, "ink": 0x120c0c, "whisk": 0xe8d6c0, "iris": 0xf2b230,
		"tip": 0xd9822b, "line": 0x120c0c, "mouth": 0x6a4a3a, "marks": true, "shin": 0x5a3a2c,
	},
	"nevado": {
		"fur": 0xe4e6ee, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xf7e4ec, "ink": 0x262a3a, "whisk": 0x262a3a, "iris": 0x7fd6c8,
		"tip": 0x3a3e52, "line": 0x262a3a, "mouth": 0x5a5a70, "marks": true, "shin": 0xeed6de,
	},
	"atardecer": {
		"fur": 0xf6a06a, "cream": 0xfff0d8, "sock": 0xffffff, "pink": 0xe9808a,
		"inner": 0xffd8d0, "ink": 0x3a1c40, "whisk": 0x3a1c40, "iris": 0xf2d04e,
		"tip": 0xffd06a, "line": 0x3a1c40, "mouth": 0x8a4a6a, "marks": true, "shin": 0xffc8a8,
	},
	"galaxia": {
		"fur": 0x262c6a, "cream": 0xd8d4ff, "sock": 0xd8d4ff, "pink": 0xd06ac8,
		"inner": 0xd06ac8, "ink": 0x0c0e28, "whisk": 0xfff2c0, "iris": 0xf2c14e,
		"tip": 0xffd24a, "line": 0x0c0e28, "mouth": 0x8a86c0, "marks": true, "shin": 0x6a5ac0,
	},
	"arcoiris": {
		"fur": 0xfaf6ff, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xe9b48c,
		"inner": 0xf7e4ec, "ink": 0x2a2150, "whisk": 0x2a2150, "iris": 0xe85a9a,
		"tip": 0xffd24a, "line": 0x2a2150, "mouth": 0x7a5a78, "marks": true, "shin": 0xffd0e0,
	},
	"brasa": {
		"fur": 0x2a2226, "cream": 0xffffff, "sock": 0xffffff, "pink": 0xc0706a,
		"inner": 0xd98a6a, "ink": 0x120c0e, "whisk": 0xf2d8c0, "iris": 0xf2b230,
		"tip": 0xffffff, "line": 0x120c0e, "mouth": 0xa0706a, "marks": true, "shin": 0x6a4a4a,
	},
	"eclipse": {
		"fur": 0x15172e, "cream": 0x262a52, "sock": 0x262a52, "pink": 0x6a5a9a,
		"inner": 0x4a4a8a, "ink": 0x05060f, "whisk": 0xf2e3b0, "iris": 0xf2c14e,
		"tip": 0xf2c14e, "line": 0x05060f, "mouth": 0x8a86c0, "marks": true, "shin": 0x262a52,
	},
	"dorado": {
		"fur": 0xf2c24a, "cream": 0xfff6d6, "sock": 0xffffff, "pink": 0xe99a6a,
		"inner": 0xffe2b0, "ink": 0x3a2608, "whisk": 0x5a3a10, "iris": 0x2ec4b0,
		"tip": 0xfff6d6, "line": 0x3a2608, "mouth": 0x8a5a20, "marks": true, "shin": 0xffe6a0,
	},
}

const REST := {
	"crouch": 0.0, "ext": 0.0, "pitch": 0.0, "roll": 0.0, "wiggle": 0.0,
	"stretch": 1.0, "squash": 1.0, "arch": 0.0, "gH": 1.0, "footH": 0.0,
	"hA": 0.0, "hK": 0.0, "splay": 0.0, "paddle": 0.0, "paw": 0.0,
	"earBack": 0.0, "headYaw": 0.0, "headPitch": 0.0, "headTilt": 0.0,
	"arms": 0.0, "elbow": 0.25, "tailA": 0.5, "tailBend": 0.2,
	"tailWag": 0.04, "tailHz": 2.2, "tailTwitch": 0.0, "pupil": 1.0, "eyeOpen": 1.0,
}

var p: Dictionary = {}
var t: float = 0.0
var tail_ph: float = 0.0
var blink_at: float = 2.0
var mood: String = "n"
var mood_t: float = 0.0

var coat_id_name: String = "lila"
var coat: Dictionary = LILA
var rig: Node3D
var body: Node3D
var hips: Node3D
var chest: Node3D
var chest_ball: MeshInstance3D
var neck: Node3D
var head: Node3D
var legs: Array = []
var arms: Array = []
var ears: Array = []
var eyes: Array = []
var happy_eyes: Array = []
var dizzy_eyes: Array = []
var tail_mesh: MeshInstance3D
var tail_end_mesh: MeshInstance3D
var tail_tip: MeshInstance3D
var scarf: MeshInstance3D

const R_HEAD := Vector3(0.33, 0.25, 0.26)
const LEG_L := 0.18

static func _hash(i: float) -> float:
	var x := sin(i * 127.1 + 311.7) * 43758.5453
	return x - floor(x)

static func _ease(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)

static func idle_pose(time_val: float, seed_val: float = 0.0) -> Dictionary:
	var br := sin(time_val * 2.4)
	var sh := sin(time_val * 0.42 + seed_val)
	var L := 2.9
	var i := floorf(time_val / L)
	var u := _ease((time_val - i * L) / 0.7)
	var y0 := (_hash(i - 1.0 + seed_val) * 2.0 - 1.0) * 0.38
	var y1 := (_hash(i + seed_val) * 2.0 - 1.0) * 0.38
	var yaw := lerpf(y0, y1, u)
	var pi0 := (_hash(i - 1.0 + 57.0 + seed_val) * 2.0 - 1.0) * 0.07
	var pi1 := (_hash(i + 57.0 + seed_val) * 2.0 - 1.0) * 0.07
	var pitch := lerpf(pi0, pi1, u)
	var mv := sin(PI * minf(1.0, (time_val - i * L) / 0.7))
	var out := REST.duplicate()
	out.merge({
		"gH": 1.0,
		"crouch": 0.04 + 0.025 * (1.0 - absf(sh)),
		"roll": 0.035 * sh,
		"pitch": 0.02 + 0.012 * br,
		"arch": 0.06 + 0.035 * br,
		"arms": 0.14 + 0.03 * br,
		"elbow": 0.32,
		"splay": 0.03 + 0.015 * br,
		"headYaw": yaw,
		"headPitch": -0.05 + pitch,
		"headTilt": -yaw * 0.18 + 0.04 * sin(time_val * 0.7 + seed_val) + 0.05 * mv * (signf(yaw) if yaw != 0.0 else 1.0),
		"tailA": 0.42,
		"tailBend": 0.26 + 0.06 * sin(time_val * 0.6),
		"tailWag": 0.2,
		"tailHz": 1.1,
		"earBack": 0.08 * mv,
	}, true)
	return out

static func air_pose(u: float) -> Dictionary:
	var c := clampf(u, 0.0, 1.0)
	var mid := sin(c * PI)
	return {
		"gH": 0.0,
		"hA": lerpf(-0.35, 0.55, c) - 0.5 * mid,
		"hK": 0.25 + 1.15 * mid,
		"pitch": lerpf(-0.22, 0.28, c),
		"arch": 0.18 * mid,
		"arms": lerpf(-1.7, -0.45, c) - 0.35 * mid,
		"elbow": 0.3 + 0.55 * mid,
		"splay": 0.25 + 0.35 * mid,
		"stretch": 1.08 - 0.12 * mid,
		"headPitch": lerpf(-0.18, 0.18, c),
		"earBack": 0.35 * mid,
		"tailA": 0.8 + 0.4 * mid,
		"tailBend": 0.15,
		"tailWag": 0.25,
	}

static func settle_pose(st: float, k: float = 1.0) -> Dictionary:
	var d := exp(-st * 7.5)
	var w := cos(st * 19.0)
	var out := REST.duplicate()
	out.merge({
		"gH": 1.0,
		"squash": 1.0 - 0.2 * k * d * w,
		"crouch": 0.5 * k * d * maxf(0.0, w) + 0.04,
		"arch": 0.25 * k * d,
		"pitch": 0.22 * k * d,
		"arms": -1.1 * k * d * w + 0.1,
		"elbow": 0.3 + 0.5 * k * d,
		"earBack": 0.3 * k * d,
		"tailA": 0.45 - 0.35 * k * d * w,
	}, true)
	return out

func _init(coat_id: String = "lila") -> void:
	coat_id_name = coat_id
	coat = COATS.get(coat_id, LILA)
	p = REST.duplicate()
	_build()

func _fur_m(col_override: int = -1) -> ShaderMaterial:
	var col := col_override if col_override >= 0 else int(coat["fur"])
	return Look.cel_mat(col, { "surface": "fur" })

func _sphere(r: float = 1.0, seg: int = 20, rings: int = 14) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	s.radial_segments = seg
	s.rings = rings
	return s

func _capsule(r: float, mid_h: float) -> CapsuleMesh:
	var c := CapsuleMesh.new()
	c.radius = r
	c.height = mid_h + r * 2.0
	c.radial_segments = 14
	c.rings = 6
	return c

func _ear_mesh(s: float = 1.0, tall: float = 1.0) -> ArrayMesh:
	var raw := [
		Vector2(0.0, 0.0), Vector2(0.105, 0.0), Vector2(0.1, 0.05),
		Vector2(0.075, 0.12), Vector2(0.04, 0.18), Vector2(0.012, 0.205), Vector2(0.0, 0.21)
	]
	var pts: Array = []
	for v in raw:
		pts.append(Vector2(v.x * s, v.y * s * tall))
	return MeshBuilder.lathe(pts, 16, Vector3(1.0, 1.0, 0.62))

func _iris_tex(col_hex: int) -> ImageTexture:
	var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	var mid := Look.hex(col_hex)
	var deep := Color(mid.r * 0.45, mid.g * 0.45, mid.b * 0.45, 1.0)
	var edge := mid.lerp(Look.hex(0xfff2b0), 0.45)
	var rim := Look.hex(0x100c0a)
	for y in range(64):
		for x in range(64):
			var d := Vector2(float(x) - 31.5, float(y) - 31.5).length() / 32.0
			if d > 1.0:
				img.set_pixel(x, y, Color(0, 0, 0, 0))
			elif d > 0.89:
				img.set_pixel(x, y, rim)
			else:
				var u := d / 0.89
				var c := deep.lerp(mid, clampf(u / 0.55, 0.0, 1.0)) if u < 0.55 else mid.lerp(edge, clampf((u - 0.55) / 0.45, 0.0, 1.0))
				img.set_pixel(x, y, c)
	return ImageTexture.create_from_image(img)

func _circle_mesh(r: float) -> CylinderMesh:
	var c := CylinderMesh.new()
	c.top_radius = r
	c.bottom_radius = r
	c.height = 0.002
	c.radial_segments = 24
	return c

func _surf(x: float, y: float) -> Dictionary:
	var z := R_HEAD.z * sqrt(maxf(0.0, 1.0 - pow(x / R_HEAD.x, 2.0) - pow(y / R_HEAD.y, 2.0)))
	var pos := Vector3(x, y, z)
	var n := Vector3(x / (R_HEAD.x * R_HEAD.x), y / (R_HEAD.y * R_HEAD.y), z / (R_HEAD.z * R_HEAD.z)).normalized()
	return { "p": pos, "n": n }

func _basis_from_z(n: Vector3) -> Basis:
	var z := n.normalized()
	var up := Vector3.UP if absf(z.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	var x := up.cross(z).normalized()
	var y := z.cross(x).normalized()
	return Basis(x, y, z)

func _build() -> void:
	rig = Node3D.new()
	add_child(rig)
	body = Node3D.new()
	rig.add_child(body)

	hips = Node3D.new()
	body.add_child(hips)
	chest = Node3D.new()
	body.add_child(chest)

	var fur_mat := _fur_m()
	var coat_tex := SkinPainter.cat_coat_tex(coat_id_name, int(coat["fur"]))
	var painted_mat := Look.cel_mat(0xffffff, { "surface": "fur", "map": coat_tex }) if coat_tex != null else fur_mat
	if coat_tex != null:
		painted_mat.set_meta("base_color", Look.hex(int(coat["fur"])))
	var cream_mat := _fur_m(int(coat["cream"]))
	var sock_mat := _fur_m(int(coat["sock"]))
	var shin_mat := _fur_m(int(coat["shin"]))
	var ink_mat := Look.flat_mat(int(coat["line"]))
	var mouth_mat := Look.flat_mat(int(coat["mouth"]))

	# Torso
	var hip_ball := Look.part(_sphere(1.0, 24, 16), painted_mat)
	hip_ball.scale = Vector3(0.165, 0.15, 0.14)
	hips.add_child(hip_ball)

	chest_ball = Look.part(_sphere(1.0, 24, 16), painted_mat)
	chest_ball.scale = Vector3(0.15, 0.22, 0.13)
	chest_ball.position.y = 0.21
	chest.add_child(chest_ball)

	var waist := Look.part(_sphere(1.0, 18, 12), fur_mat, { "line": false })
	waist.scale = Vector3(0.14, 0.12, 0.12)
	waist.position.y = 0.08
	body.add_child(waist)

	var belly := Look.part(_sphere(1.0, 18, 12), cream_mat, { "line": false })
	if coat["marks"]:
		belly.scale = Vector3(0.085, 0.24, 0.075)
		belly.position = Vector3(0.0, 0.15, 0.07)
		var low := Look.part(_sphere(1.0, 16, 12), cream_mat, { "line": false })
		low.scale = Vector3(0.075, 0.1, 0.08)
		low.position = Vector3(0.0, -0.02, 0.085)
		hips.add_child(low)
	else:
		belly.scale = Vector3(0.1, 0.17, 0.07)
		belly.position = Vector3(0.0, 0.17, 0.075)
	chest.add_child(belly)

	# Legs
	var up_geo := _capsule(0.065, LEG_L - 0.05)
	var lo_geo := _capsule(0.054, LEG_L - 0.04)
	var foot_geo := _sphere(0.07, 16, 12)
	for lx in [-0.085, 0.085]:
		var hip := Node3D.new()
		hip.position = Vector3(lx, -0.04, 0.0)
		hips.add_child(hip)
		var up := Look.part(up_geo, fur_mat)
		up.position.y = -LEG_L * 0.5
		hip.add_child(up)
		var knee := Node3D.new()
		knee.position.y = -LEG_L
		hip.add_child(knee)
		var lo := Look.part(lo_geo, shin_mat)
		lo.position.y = -LEG_L * 0.5
		knee.add_child(lo)
		var foot := Look.part(foot_geo, sock_mat)
		foot.scale = Vector3(1.0, 0.55, 1.55)
		foot.position = Vector3(0.0, -LEG_L, 0.045)
		knee.add_child(foot)
		legs.append({ "hip": hip, "knee": knee, "side": signf(lx), "rest": Vector3(lx, 0.038, 0.015) })

	# Arms
	var up_a := _capsule(0.05, 0.12)
	var lo_a := _capsule(0.044, 0.10)
	var hand_geo := _sphere(0.058, 14, 10)
	for s in [-1.0, 1.0]:
		var sh := Node3D.new()
		sh.position = Vector3(s * 0.15, 0.31, 0.01)
		chest.add_child(sh)
		var arm := Look.part(up_a, fur_mat)
		arm.position.y = -0.085
		sh.add_child(arm)
		var elbow := Node3D.new()
		elbow.position.y = -0.17
		sh.add_child(elbow)
		var fore := Look.part(lo_a, fur_mat)
		fore.position.y = -0.07
		elbow.add_child(fore)
		var hand := Look.part(hand_geo, sock_mat)
		hand.scale = Vector3(1.0, 1.1, 0.95)
		hand.position.y = -0.15
		elbow.add_child(hand)
		arms.append({ "sh": sh, "elbow": elbow, "side": s })

	# Tail
	var init_pts := PackedVector3Array([Vector3(0, 0, 0), Vector3(0, 0.1, -0.1), Vector3(0, 0.2, -0.15)])
	tail_mesh = Look.part(MeshBuilder.tube(init_pts, 0.046), fur_mat)
	hips.add_child(tail_mesh)
	var tip_mat := _fur_m(int(coat["tip"]))
	tail_tip = Look.part(_sphere(0.05, 12, 10), tip_mat)
	hips.add_child(tail_tip)
	if coat["marks"]:
		tail_end_mesh = Look.part(MeshBuilder.tube(init_pts, 0.044), tip_mat)
		hips.add_child(tail_end_mesh)

	# Head
	neck = Node3D.new()
	neck.position = Vector3(0.0, 0.4, 0.0)
	chest.add_child(neck)
	head = Node3D.new()
	head.position = Vector3(0.0, 0.26, 0.02)
	head.scale = Vector3.ONE * 1.24
	neck.add_child(head)

	var skull := Look.part(_sphere(1.0, 28, 20), fur_mat)
	skull.scale = R_HEAD
	head.add_child(skull)

	# Cheeks & tufts
	for s in [-1.0, 1.0]:
		var ch := Look.part(_sphere(1.0, 16, 12), fur_mat, { "line": false })
		ch.scale = Vector3(0.13, 0.11, 0.12)
		ch.position = Vector3(s * 0.17, -0.1, 0.1)
		head.add_child(ch)
		for tup in [[-0.03, 0.15, 0.2, 0.085], [-0.11, 0.55, 0.15, 0.065]]:
			var cone := CylinderMesh.new()
			cone.top_radius = 0.002
			cone.bottom_radius = tup[3]
			cone.height = tup[2]
			cone.radial_segments = 10
			var tf := Look.part(cone, fur_mat)
			tf.scale.z = 0.5
			tf.position = Vector3(s * 0.29, tup[0], 0.03)
			tf.rotation = Vector3(0.0, 0.0, -s * (PI * 0.5 + tup[1] - 0.2))
			head.add_child(tf)

	var muzzle := Look.part(_sphere(1.0, 18, 12), cream_mat, { "line": false })
	if coat["marks"]:
		muzzle.scale = Vector3(0.17, 0.1, 0.1)
		muzzle.position = Vector3(0.0, -0.1, 0.19)
		var bs := _surf(0.0, 0.1)
		var blaze := Look.part(_sphere(1.0, 14, 10), cream_mat, { "line": false })
		blaze.position = bs["p"] - bs["n"] * 0.012
		blaze.basis = _basis_from_z(bs["n"])
		blaze.scale = Vector3(0.045, 0.085, 0.03)
		head.add_child(blaze)
	else:
		muzzle.scale = Vector3(0.14, 0.085, 0.09)
		muzzle.position = Vector3(0.0, -0.095, 0.205)
	head.add_child(muzzle)

	var nose := Look.part(_sphere(1.0, 12, 10), Look.cel_mat(int(coat["pink"]), { "surface": "soft" if coat["marks"] else "glossy" }), { "line": false, "cast": false })
	if coat["marks"]:
		nose.scale = Vector3(0.06, 0.03, 0.028)
		nose.position = Vector3(0.0, -0.05, 0.28)
	else:
		nose.scale = Vector3(0.034, 0.023, 0.02)
		nose.position = Vector3(0.0, -0.055, 0.292)
	head.add_child(nose)

	# Mouth
	var m_pts := PackedVector3Array()
	var m_xs := [-0.05, -0.025, 0.0, 0.025, 0.05]
	for i in range(m_xs.size()):
		var mx: float = m_xs[i]
		var my := -0.088 - (0.022 if i % 2 == 1 else 0.0) + (0.008 if i == 2 else 0.0)
		m_pts.append(Vector3(mx, my, 0.292 - mx * mx * 3.0))
	var mouth := Look.part(MeshBuilder.tube(m_pts, 0.0065, 6), mouth_mat, { "line": false, "cast": false })
	head.add_child(mouth)

	# Whiskers
	var wh_mat := Look.cel_mat(int(coat["whisk"]), { "surface": "glossy" })
	for s in [-1.0, 1.0]:
		for dy in [0.02, -0.01, -0.04]:
			var wpts := PackedVector3Array([
				Vector3(s * 0.12, -0.075 + dy, 0.25),
				Vector3(s * 0.31, -0.07 + dy * 1.6, 0.22),
				Vector3(s * 0.46, -0.055 + dy * 2.4, 0.16),
			])
			head.add_child(Look.part(MeshBuilder.tube(wpts, 0.0032, 5), wh_mat, { "line": false, "cast": false }))

	# Eyes
	var iris_mat := Look.flat_mat(0xffffff, { "map": _iris_tex(int(coat["iris"])), "transparent": true })
	var pup_mat := Look.flat_mat(0x07060a)
	var white_mat := Look.flat_mat(0xffffff)
	for s in [-1.0, 1.0]:
		var es := _surf(s * 0.135, -0.005)
		var g := Node3D.new()
		g.position = es["p"] + es["n"] * 0.006
		g.basis = _basis_from_z(es["n"])
		head.add_child(g)

		var open := Node3D.new()
		g.add_child(open)

		var iris := MeshInstance3D.new()
		iris.mesh = _circle_mesh(0.09)
		iris.material_override = iris_mat
		iris.rotation.x = PI * 0.5
		iris.scale = Vector3(1.0, 1.0, 1.06)
		iris.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		open.add_child(iris)

		var pup := Node3D.new()
		pup.position = Vector3(s * -0.006, -0.004, 0.003)
		open.add_child(pup)

		var dot := MeshInstance3D.new()
		dot.mesh = _circle_mesh(0.058)
		dot.material_override = pup_mat
		dot.rotation.x = PI * 0.5
		dot.scale = Vector3(1.0, 1.0, 1.06)
		dot.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		pup.add_child(dot)

		var hl := MeshInstance3D.new()
		hl.mesh = _circle_mesh(0.02)
		hl.material_override = white_mat
		hl.rotation.x = PI * 0.5
		hl.position = Vector3(0.026, 0.03, 0.003)
		hl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		pup.add_child(hl)

		var hl2 := MeshInstance3D.new()
		hl2.mesh = _circle_mesh(0.009)
		hl2.material_override = white_mat
		hl2.rotation.x = PI * 0.5
		hl2.position = Vector3(-0.024, -0.03, 0.003)
		hl2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		pup.add_child(hl2)

		var lid := Node3D.new()
		lid.position.y = 0.03
		lid.rotation.z = s * 0.22
		open.add_child(lid)
		var ridge := Look.part(_sphere(1.0, 16, 10), fur_mat, { "line": false, "cast": false })
		ridge.scale = Vector3(0.112, 0.06, 0.03)
		ridge.position.y = 0.03
		lid.add_child(ridge)

		eyes.append({ "open": open, "pup": pup })

		# Happy arc
		var arc_pts := PackedVector3Array()
		for i in range(9):
			var a := PI * float(i) / 8.0
			arc_pts.append(Vector3(cos(a) * 0.055, sin(a) * 0.04 - 0.01, 0.004))
		var hap := Look.part(MeshBuilder.tube(arc_pts, 0.011, 5), ink_mat, { "line": false, "cast": false })
		hap.visible = false
		g.add_child(hap)
		happy_eyes.append(hap)

		# Dizzy X
		var diz := Node3D.new()
		diz.visible = false
		g.add_child(diz)
		for rr in [1.0, -1.0]:
			var xpts := PackedVector3Array([Vector3(-0.04, -0.04 * rr, 0.004), Vector3(0.04, 0.04 * rr, 0.004)])
			diz.add_child(Look.part(MeshBuilder.tube(xpts, 0.011, 5), ink_mat, { "line": false, "cast": false }))
		dizzy_eyes.append(diz)

	# Ears
	var inner_mat := Look.cel_mat(int(coat["inner"]), { "surface": "soft" })
	for s in [-1.0, 1.0]:
		var base := Node3D.new()
		base.position = Vector3(s * 0.155, 0.18, -0.03)
		base.rotation = Vector3(-0.1, s * -0.12, -s * 0.2)
		head.add_child(base)
		var ear := Node3D.new()
		base.add_child(ear)
		ear.add_child(Look.part(_ear_mesh(1.15, 1.55), fur_mat))
		var inner := Look.part(_ear_mesh(0.736, 1.6275), inner_mat, { "line": false, "cast": false })
		inner.scale.z = 0.5
		inner.position = Vector3(0.0, 0.014, 0.046)
		ear.add_child(inner)
		ears.append(ear)

	# Cloth scarf around neck
	var sc_prof := [
		Vector2(0.14, 0.03), Vector2(0.15, -0.07), Vector2(0.19, -0.12),
		Vector2(0.232, -0.105), Vector2(0.245, -0.05), Vector2(0.225, 0.02),
		Vector2(0.18, 0.055), Vector2(0.14, 0.03),
	]
	scarf = Look.part(MeshBuilder.lathe(sc_prof, 32), Look.cel_mat(0xc8383a, { "surface": "fabric" }))
	scarf.position = Vector3(0.0, -0.16, -0.01)
	scarf.rotation.x = 0.18
	head.add_child(scarf)

func set_mood(m: String, time_val: float = 0.8) -> void:
	mood = m
	mood_t = time_val

func update_pose(dt: float, target: Dictionary) -> void:
	t += dt
	var k := 1.0 - exp(-dt * 18.0)
	var slow := 1.0 - exp(-dt * 7.0)
	var kg := 1.0 - exp(-dt * 10.0)
	for key in target.keys():
		var rate := kg if key == "gH" else (slow if (key.begins_with("head") or key.begins_with("tail") or key == "earBack") else k)
		p[key] = lerpf(float(p[key]), float(target[key]), rate)
	_apply(dt)

func _apply(dt: float) -> void:
	var crouch: float = p["crouch"]
	var ext: float = p["ext"]
	body.position.y = 0.43 - 0.2 * crouch + 0.09 * ext
	body.rotation = Vector3(p["pitch"], 0.0, p["roll"])
	chest.rotation = Vector3(float(p["arch"]) * 0.5, 0.0, 0.0)
	chest_ball.scale.y = 0.22 * float(p["stretch"])
	chest_ball.position.y = 0.21 * float(p["stretch"])
	hips.rotation = Vector3(0.0, sin(t * (6.0 + 5.0 * float(p["wiggle"]))) * 0.1 * float(p["wiggle"]), 0.0)

	for a in arms:
		var s: float = a["side"]
		var paddle: float = p["paddle"]
		var mill := sin(t * 13.0 + (PI if s > 0.0 else 0.0)) * 2.2 * paddle if paddle > 0.0 else 0.0
		var pw: float = float(p["paw"]) if s > 0.0 else 0.0
		a["sh"].rotation = Vector3(float(p["arms"]) + sin(t * 2.6 + s) * 0.04 * (1.0 - crouch) + mill - pw * 2.0, 0.0, s * (0.12 + float(p["splay"]) * 1.1 + pw * 0.5))
		a["elbow"].rotation.x = -float(p["elbow"]) - (0.4 * paddle if paddle > 0.0 else 0.0) + pw * 0.2

	var breathe := 1.0 + sin(t * 2.6) * 0.012 * (1.0 - crouch)
	var sq: float = maxf(0.3, float(p["squash"]))
	rig.scale = Vector3(1.0 / sqrt(sq), sq * breathe, 1.0 / sqrt(sq))

	# Two-bone IK for legs
	var g: float = p["gH"]
	for l in legs:
		var hip: Node3D = l["hip"]
		var knee: Node3D = l["knee"]
		var side: float = l["side"]
		var ik_a := 0.0
		var ik_k := 0.0
		if g > 0.001:
			var rest: Vector3 = l["rest"]
			var tgt := Vector3(rest.x, rest.y, rest.z + float(p["footH"]))
			# Transform rig-space target into hips-space
			var local_tgt := hips.transform.affine_inverse() * (body.transform.affine_inverse() * tgt)
			var dy := local_tgt.y - hip.position.y
			var dz := local_tgt.z - hip.position.z
			var d := clampf(sqrt(dy * dy + dz * dz), 0.06, LEG_L * 2.0 - 0.002)
			var aim := atan2(-dz, -dy)
			var ca := clampf((LEG_L * LEG_L + d * d - LEG_L * LEG_L) / (2.0 * LEG_L * d), -1.0, 1.0)
			var ck := clampf((LEG_L * LEG_L + LEG_L * LEG_L - d * d) / (2.0 * LEG_L * LEG_L), -1.0, 1.0)
			ik_a = aim - acos(ca)
			ik_k = PI - acos(ck)
		hip.rotation = Vector3(lerpf(float(p["hA"]), ik_a, g), 0.0, side * float(p["splay"]) * 0.15)
		knee.rotation.x = lerpf(float(p["hK"]), ik_k, g)

	neck.rotation = Vector3(p["headPitch"], p["headYaw"], p["headTilt"])
	for i in range(ears.size()):
		ears[i].rotation.x = -float(p["earBack"]) * 0.45
		ears[i].rotation.z = (-1.0 if i == 1 else 1.0) * float(p["earBack"]) * 0.95
	if fmod(t * 0.37, 4.0) < 0.12 and ears.size() > 1:
		ears[1].rotation.z += sin(t * 60.0) * 0.12

	# Procedural animated tail
	tail_ph += dt * float(p["tailHz"])
	var pts := PackedVector3Array()
	var pos := Vector3(0.0, -0.02, -0.12)
	var a_val: float = p["tailA"]
	pts.append(pos)
	for i in range(9):
		a_val += float(p["tailBend"]) * (0.6 + float(i) * 0.12)
		var tw := sin(t * 16.0) * float(p["tailTwitch"]) * float(i - 5) if i > 5 else 0.0
		var tyaw := sin(tail_ph - float(i) * 0.55) * float(p["tailWag"]) * float(i) + tw
		pos += Vector3(sin(tyaw) * 0.07, sin(a_val) * 0.07, -cos(a_val) * cos(tyaw) * 0.07)
		pts.append(pos)

	var fluffy := not bool(coat["marks"])
	if tail_end_mesh != null:
		var main_pts := pts.slice(0, 8)
		var end_pts := pts.slice(6, 10)
		Look.set_mesh(tail_mesh, MeshBuilder.tube(main_pts, 0.046, 6, func(u: float) -> float: return 0.046 * (1.1 - 0.2 * u)))
		Look.set_mesh(tail_end_mesh, MeshBuilder.tube(end_pts, 0.044, 6, func(u: float) -> float: return 0.044 * (0.95 - 0.15 * u)))
	else:
		Look.set_mesh(tail_mesh, MeshBuilder.tube(pts, 0.05, 6, func(u: float) -> float: return 0.05 * (0.8 + pow(u, 1.6)) if fluffy else 0.046 * (1.1 - 0.25 * u)))
	tail_tip.position = pts[pts.size() - 1]
	tail_tip.scale = Vector3.ONE * (1.62 if fluffy else 0.78)

	# Blink & mood
	blink_at -= dt
	var open_val: float = p["eyeOpen"]
	if blink_at < 0.0:
		open_val *= 0.1
		if blink_at < -0.11:
			blink_at = randf_range(1.8, 4.6)
	if mood_t > 0.0:
		mood_t -= dt
		if mood_t <= 0.0:
			mood = "n"

	for i in range(eyes.size()):
		var is_open := (mood == "n" or mood == "wow")
		eyes[i]["open"].visible = is_open
		var sc := 1.15 if mood == "wow" else 1.0
		eyes[i]["open"].scale = Vector3(sc, maxf(0.06, open_val) * sc, 1.0)
		eyes[i]["pup"].scale = Vector3.ONE * (0.7 if mood == "wow" else float(p["pupil"]))
		happy_eyes[i].visible = (mood == "happy")
		dizzy_eyes[i].visible = (mood == "dizzy")
		if mood == "dizzy":
			dizzy_eyes[i].rotation.z = t * 6.0 * (1.0 if i == 1 else -1.0)
