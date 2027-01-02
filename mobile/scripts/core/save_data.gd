extends Node

# Mirrors PWA localStorage keys (`jump-*`) in native user://save.json.
const SAVE_PATH := "user://save.json"

var data: Dictionary = {
	"jump-best": 0,
	"jump-best-x": 0,
	"jump-centres": 0,
	"jump-pieces": [],
	"jump-seen": ["caja"],
	"jump-muted": false,
	"jump-coat": "lila",
	"jump-acc": {},
	"jump-mode": "normal",
	"jump-played": false,
}

func _ready() -> void:
	load_data()

func load_data() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return
	var text := f.get_as_text()
	f.close()
	var parsed = JSON.parse_string(text)
	if typeof(parsed) == TYPE_DICTIONARY:
		for k in parsed.keys():
			data[k] = parsed[k]

func save_data() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify(data))
	f.close()

func get_val(key: String, default_val = null):
	if data.has(key):
		return data[key]
	return default_val

func set_val(key: String, val) -> void:
	data[key] = val
	save_data()

static func fmt_mx(n: int) -> String:
	var neg := n < 0
	var s := str(abs(n))
	var out := ""
	var count := 0
	for i in range(s.length() - 1, -1, -1):
		if count > 0 and count % 3 == 0:
			out = "," + out
		out = s[i] + out
		count += 1
	return ("-" + out) if neg else out

static func buzz(ms: int) -> void:
	if OS.has_feature("mobile") or OS.has_feature("android") or OS.has_feature("ios"):
		Input.vibrate_handheld(ms)
