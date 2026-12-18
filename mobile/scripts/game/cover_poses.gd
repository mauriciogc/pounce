class_name CoverPoses
extends RefCounted

# Port of js/cover.js: cover screen cat poses & unlock rules.

const SEAT := { "gH": 0.0, "crouch": 1.6, "hA": -1.6, "hK": 0.4, "pitch": -0.3, "arms": 0.2, "elbow": 0.4, "tailA": 1.1 }

const POSES := {
	"caja": { "name": "Sentado en la caja", "by": { "best": 0 }, "piece": "caja" },
	"siesta": { "name": "La siesta", "by": { "best": 0 }, "piece": "almohada", "zz": true },
	"lavar": { "name": "Lavándose la cara", "by": { "best": 150 }, "piece": "caja" },
	"estira": { "name": "Estirándose", "by": { "best": 450 }, "piece": "caja" },
	"mariposa": { "name": "La mariposa", "by": { "best": 1200 }, "piece": "caja" },
	"cola": { "name": "Su cola", "by": { "best": 2000 }, "piece": "caja" },
}

static func won_poses(P: Dictionary) -> Array[String]:
	var out: Array[String] = []
	for id in POSES.keys():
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
		"estira":
			var c := fmod(t, 3.4)
			var u := clampf(c / 1.1, 0.0, 1.0) if c < 1.1 else (1.0 if c < 2.2 else 1.0 - clampf((c - 2.2) / 1.0, 0.0, 1.0))
			u = u * u * (3.0 - 2.0 * u)
			r["ext"] = lerpf(0.0, 0.9, u)
			r["stretch"] = lerpf(1.0, 1.15, u)
			r["arms"] = lerpf(0.04, -2.7, u)
			r["elbow"] = lerpf(0.12, 0.1, u)
			r["splay"] = lerpf(0.0, 0.55, u)
			r["headPitch"] = lerpf(-0.06, -0.35, u)
			r["eyeOpen"] = lerpf(1.0, 0.15, u)
			r["tailA"] = lerpf(0.5, 1.3, u)
			r["earBack"] = lerpf(0.0, 0.4, u)
		"cola":
			var c := fmod(t, 3.0)
			var swat := sin((c - 2.2) / 0.8 * PI) if c >= 2.2 else 0.0
			r["crouch"] = 0.25
			r["headYaw"] = 0.95
			r["headPitch"] = 0.3
			r["tailA"] = -0.15
			r["tailWag"] = 0.16
			r["tailTwitch"] = 0.3
			r["arms"] = 0.2 - swat * 1.6
			r["splay"] = 0.3 * swat
			r["pupil"] = 1.5
		_: # "caja" and default seated
			r.merge(SEAT, true)
			r["tailBend"] = 0.25
			r["tailWag"] = 0.3
			r["headYaw"] = sin(t * 0.4) * 0.3
			r["headTilt"] = sin(t * 0.7) * 0.07
	return r
