class_name CoverPoses
extends RefCounted

# Exact 1:1 port of js/cover.js: all 16 cat poses, unlock rules, and procedural animation math.

const SEAT := { "gH": 0.0, "crouch": 1.6, "hA": -1.6, "hK": 0.4, "pitch": -0.3, "arms": 0.2, "elbow": 0.4, "tailA": 1.1 }

# Ordered identically to js/cover.js rank(): best -> centres -> piece -> xbest
const POSE_ORDER: Array[String] = [
	"caja", "siesta", "lavar", "estira", "mariposa", "cola",
	"bostezo", "digno", "estambre",
	"pan", "amasar", "luz", "vista", "sacude",
	"reverencia", "trofeo",
]

const POSES := {
	"caja": { "name": "Sentado en la caja", "by": { "best": 0 }, "piece": "caja" },
	"siesta": { "name": "La siesta", "by": { "best": 0 }, "piece": "almohada", "zz": true },
	"lavar": { "name": "Lavándose la cara", "by": { "best": 150 }, "piece": "caja" },
	"estira": { "name": "Estirándose", "by": { "best": 450 }, "piece": "caja" },
	"mariposa": { "name": "La mariposa", "by": { "best": 1200 }, "piece": "caja" },
	"cola": { "name": "Su cola", "by": { "best": 2000 }, "piece": "caja" },
	"bostezo": { "name": "El bostezo", "by": { "centres": 100 }, "piece": "caja" },
	"digno": { "name": "Muy digno", "by": { "centres": 250 }, "piece": "caja" },
	"estambre": { "name": "La bola de estambre", "by": { "centres": 500 }, "piece": "caja", "floor": true },
	"pan": { "name": "El pan", "by": { "piece": "canasta" }, "piece": "caja" },
	"amasar": { "name": "Amasando", "by": { "piece": "almohada" }, "piece": "caja" },
	"luz": { "name": "El puntito de luz", "by": { "piece": "tele" }, "piece": "caja", "floor": true },
	"vista": { "name": "Viendo lejos", "by": { "piece": "torre" }, "piece": "caja" },
	"sacude": { "name": "Sacudiéndose", "by": { "piece": "hielo" }, "piece": "caja" },
	"reverencia": { "name": "La reverencia", "by": { "xbest": 400 }, "piece": "caja" },
	"trofeo": { "name": "En el garrafón", "by": { "xbest": 800 }, "piece": "garrafon" },
}

static func _smooth(u: float) -> float:
	var c := clampf(u, 0.0, 1.0)
	return c * c * (3.0 - 2.0 * c)

static func _idle(t: float) -> Dictionary:
	var r := CatRig.REST.duplicate()
	r["arms"] = 0.04
	r["elbow"] = 0.12
	r["headYaw"] = sin(t * 0.45) * 0.22
	r["headTilt"] = sin(t * 0.8) * 0.06
	r["headPitch"] = -0.06
	return r

static func won_poses(P: Dictionary) -> Array[String]:
	var out: Array[String] = []
	for id in POSE_ORDER:
		if Unlock.got("pose:" + id, POSES[id]["by"], P):
			out.append(id)
	if out.is_empty():
		out.append("caja")
	return out

static func eval_pose(id: String, t: float) -> Dictionary:
	var r := CatRig.REST.duplicate()
	match id:
		"siesta":
			r.merge(SEAT, true)
			r["tailWag"] = 0.05
			r["headPitch"] = 0.5 + sin(t * 1.3) * 0.08
			r["headTilt"] = 0.35
			r["eyeOpen"] = 0.04
			r["earBack"] = 0.2
			r["squash"] = 1.0 + sin(t * 1.6) * 0.02
		"lavar":
			r.merge(SEAT, true)
			var w := sin(t * 4.2)
			var c := fmod(t, 6.0)
			var rest := sin((c - 4.6) / 1.4 * PI) if c > 4.6 else 0.0
			var k := 1.0 - rest
			r["paw"] = (1.2 + w * 0.12) * k
			r["elbow"] = 1.4 - w * 0.2
			r["headYaw"] = 0.3 * k
			r["headPitch"] = -0.02 + w * 0.08
			r["headTilt"] = (0.5 + w * 0.12) * k
			r["eyeOpen"] = 0.05 + rest * 0.4
			r["earBack"] = (0.5 + w * 0.2) * k
			r["tailWag"] = 0.1
			r["tailBend"] = 0.25
		"estira":
			var c := fmod(t, 3.4)
			var u := _smooth(c / 1.1) if c < 1.1 else (1.0 if c < 2.2 else 1.0 - _smooth((c - 2.2) / 1.0))
			r = _idle(t)
			r["ext"] = lerpf(0.0, 0.9, u)
			r["stretch"] = lerpf(1.0, 1.15, u)
			r["arms"] = lerpf(0.04, -2.7, u)
			r["elbow"] = lerpf(0.12, 0.1, u)
			r["splay"] = lerpf(0.0, 0.55, u)
			r["headPitch"] = lerpf(-0.06, -0.35, u)
			r["eyeOpen"] = lerpf(1.0, 0.15, u)
			r["tailA"] = lerpf(0.5, 1.3, u)
			r["earBack"] = lerpf(0.0, 0.4, u)
		"mariposa":
			r.merge(SEAT, true)
			r["pupil"] = 1.3
			r["tailWag"] = 0.2
			r["headYaw"] = sin(t * 0.9) * 0.65
			r["headPitch"] = -0.25 - sin(t * 1.8) * 0.12
			r["earBack"] = 0.15
		"cola":
			var c := fmod(t, 3.0)
			var swat := sin((c - 2.2) / 0.8 * PI) if c >= 2.2 else 0.0
			r["crouch"] = 0.25
			r["headYaw"] = 0.95
			r["headPitch"] = 0.3
			r["tailA"] = -0.15
			r["tailBend"] = 0.06
			r["tailWag"] = 0.16
			r["tailTwitch"] = 0.3
			r["arms"] = 0.2 - swat * 1.6
			r["elbow"] = 0.3
			r["splay"] = 0.3 * swat
			r["pupil"] = 1.5
			r["earBack"] = 0.2
		"bostezo":
			r.merge(SEAT, true)
			var c := fmod(t, 5.5)
			var u := 0.0 if c < 1.0 else (_smooth((c - 1.0) / 0.8) if c < 1.8 else (1.0 if c < 3.0 else 1.0 - _smooth((c - 3.0) / 0.7)))
			r["headPitch"] = -0.06 - u * 0.5
			r["headYaw"] = sin(t * 0.4) * 0.2 * (1.0 - u)
			r["eyeOpen"] = 1.0 - u * 0.97
			r["earBack"] = u * 0.7
			r["stretch"] = 1.0 + u * 0.07
			r["arms"] = 0.2 - u * 0.15
			r["tailA"] = 1.1 + u * 0.2
			r["tailBend"] = 0.25
		"digno":
			r.merge(SEAT, true)
			var c := fmod(t, 4.0)
			var blink := sin((c - 2.4) / 1.2 * PI) if (c > 2.4 and c < 3.6) else 0.0
			r["pitch"] = -0.3
			r["stretch"] = 1.1
			r["arms"] = 0.05
			r["elbow"] = 0.05
			r["splay"] = -0.04
			r["headPitch"] = -0.28
			r["headYaw"] = 0.55
			r["headTilt"] = -0.04
			r["eyeOpen"] = 0.55 - blink * 0.52
			r["tailA"] = -0.2
			r["tailBend"] = 0.3
			r["tailWag"] = 0.02
		"estambre":
			var ph := t * 1.5
			var x := sin(ph) * 0.28
			var v := cos(ph)
			var hit_r := sin(clampf((0.28 - x) / 0.12, 0.0, 1.0) * PI) if (x > 0.16 and v < 0.0) else 0.0
			var hit_l := sin(clampf((x + 0.28) / 0.12, 0.0, 1.0) * PI) if (x < -0.16 and v > 0.0) else 0.0
			r["crouch"] = 0.95
			r["pitch"] = 0.45
			r["arch"] = -0.05
			r["arms"] = 0.2 - hit_l * 1.4
			r["paw"] = hit_r * 0.9 - hit_l * 0.7
			r["elbow"] = 0.5
			r["splay"] = 0.15 + hit_l * 0.3
			r["headPitch"] = -0.3
			r["headYaw"] = atan2(x, 0.42) * 0.75
			r["headTilt"] = -x * 0.3
			r["pupil"] = 1.15
			r["earBack"] = -0.05
			r["tailA"] = 1.0
			r["tailBend"] = 0.2
			r["tailWag"] = 0.3
			r["wiggle"] = 0.25
		"pan":
			r["gH"] = 0.0
			r["crouch"] = 1.35
			r["hA"] = -1.5
			r["hK"] = 2.6
			r["pitch"] = 0.12
			r["arch"] = 0.1
			r["arms"] = 0.9
			r["elbow"] = 2.4
			r["splay"] = -0.1
			r["squash"] = 0.74 + sin(t * 1.3) * 0.012
			r["headPitch"] = -0.1 + sin(t * 0.5) * 0.03
			r["headTilt"] = 0.08 + sin(t * 0.35) * 0.04
			r["headYaw"] = 0.25
			r["eyeOpen"] = 0.32
			r["earBack"] = 0.15
			r["tailA"] = -0.5
			r["tailBend"] = 0.12
			r["tailWag"] = 0.5
		"amasar":
			var s := sin(t * 5.5)
			r["crouch"] = 0.55
			r["pitch"] = 0.3
			r["arms"] = 1.05 + s * 0.32
			r["paw"] = s * 0.32
			r["elbow"] = 0.55 - absf(s) * 0.2
			r["headPitch"] = -0.15
			r["headTilt"] = s * 0.08
			r["tailA"] = 1.0
			r["tailBend"] = 0.1
			r["tailWag"] = 0.25
		"luz":
			var f := fmod(t, 1.6) / 1.6
			var swat := sin((f - 0.45) / 0.3 * PI) if (f > 0.45 and f < 0.75) else 0.0
			r["crouch"] = 0.45
			r["pitch"] = 0.2
			r["arms"] = 0.6
			r["elbow"] = 0.4
			r["paw"] = swat * 0.9
			r["headYaw"] = sin(t * 1.9) * 0.45
			r["headPitch"] = 0.45
			r["pupil"] = 1.3
			r["earBack"] = -0.1
			r["tailA"] = 0.6
			r["tailTwitch"] = 0.5
			r["wiggle"] = 0.4
		"vista":
			r.merge(SEAT, true)
			var c := fmod(t, 7.0)
			var look := sin((c - 4.0) / 2.2 * PI) if (c > 4.0 and c < 6.2) else 0.0
			r["headYaw"] = sin(t * 0.3) * 0.2 + look * 0.8
			r["headPitch"] = -0.12
			r["headTilt"] = look * 0.12
			r["tailA"] = -0.25
			r["tailBend"] = 0.35
			r["tailWag"] = 0.3
			r["earBack"] = 0.35 if sin(t * 1.7) > 0.9 else 0.0
		"sacude":
			r = _idle(t)
			var c := fmod(t, 3.6)
			var env := sin((c - 2.4) / 0.7 * PI) if (c > 2.4 and c < 3.1) else 0.0
			var w := sin(t * 42.0)
			r["crouch"] = 0.15 * env
			r["roll"] = w * 0.2 * env
			r["headYaw"] = w * 0.7 * env + (1.0 - env) * sin(t * 0.45) * 0.2
			r["headTilt"] = -w * 0.3 * env
			r["earBack"] = env * (0.6 + w * 0.4)
			r["eyeOpen"] = 1.0 - env * 0.95
			r["arms"] = 0.1 + env * 0.3
			r["splay"] = env * 0.4
			r["tailA"] = 0.5 + env * 0.6
			r["tailWag"] = 0.04 + env * 1.2
			r["squash"] = 1.0 - env * 0.05
		"reverencia":
			r = _idle(t)
			var c := fmod(t, 5.2)
			var bow := _smooth(c / 0.9) if c < 0.9 else (1.0 if c < 2.0 else 1.0 - _smooth((c - 2.0) / 0.8))
			var proud := 0.0 if c < 2.4 else (_smooth((c - 2.4) / 0.5) if c < 2.9 else (1.0 if c < 4.3 else 1.0 - _smooth((c - 4.3) / 0.9)))
			r["crouch"] = 0.1 * bow
			r["pitch"] = 0.62 * bow - 0.08 * proud
			r["arch"] = 0.45 * bow
			r["arms"] = 0.1 + 0.75 * bow
			r["paw"] = 0.55 * bow
			r["elbow"] = 0.2 + 0.25 * bow
			r["splay"] = 0.05
			r["headPitch"] = lerpf(lerpf(float(r["headPitch"]), 0.5, bow), -0.25, proud)
			r["headYaw"] = float(r["headYaw"]) * (1.0 - bow) * (1.0 - proud) + 0.35 * proud
			r["headTilt"] = lerpf(float(r["headTilt"]), 0.06, maxf(bow, proud))
			r["eyeOpen"] = 1.0 - 0.9 * bow - 0.35 * proud
			r["earBack"] = 0.25 * bow
			r["stretch"] = 1.0 + 0.06 * proud
			r["tailA"] = lerpf(0.42, 1.35, proud) - 0.3 * bow
			r["tailBend"] = lerpf(0.26, 0.05, proud)
			r["tailWag"] = 0.05 + 0.1 * proud
		"trofeo":
			r.merge(SEAT, true)
			var c := fmod(t, 6.0)
			var chin := sin((c - 3.5) / 1.8 * PI) if (c > 3.5 and c < 5.3) else 0.0
			r["pitch"] = -0.38
			r["stretch"] = 1.12
			r["arms"] = 0.02
			r["elbow"] = 0.04
			r["splay"] = -0.06
			r["headPitch"] = -0.16 - 0.12 * chin
			r["headYaw"] = 0.62 + sin(t * 0.25) * 0.06
			r["headTilt"] = -0.03
			r["eyeOpen"] = 0.7 - 0.15 * chin
			r["earBack"] = -0.05
			r["tailA"] = -0.75
			r["tailBend"] = 0.42
			r["tailWag"] = 0.015
		_: # "caja"
			r.merge(SEAT, true)
			r["tailBend"] = 0.25
			r["tailWag"] = 0.3
			r["headYaw"] = sin(t * 0.4) * 0.3
			r["headTilt"] = sin(t * 0.7) * 0.07
	return r
