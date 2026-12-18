class_name Unlock
extends RefCounted

# Exact 1:1 port of js/unlock.js.
# P: { "best": int, "bestX": int, "centres": int, "pieces": Array, "all": bool }

static func got(_key: String, by: Dictionary, P: Dictionary) -> bool:
	if P.get("all", false):
		return true
	if by.has("best"):
		return int(P.get("best", 0)) >= int(by["best"])
	if by.has("xbest"):
		return int(P.get("bestX", 0)) >= int(by["xbest"])
	if by.has("centres"):
		return int(P.get("centres", 0)) >= int(by["centres"])
	if by.has("piece"):
		var pieces: Array = P.get("pieces", [])
		return pieces.has(by["piece"])
	return true

static func along(by: Dictionary, P: Dictionary) -> Dictionary:
	if by.has("best"):
		return { "have": int(P.get("best", 0)), "need": int(by["best"]) }
	if by.has("xbest"):
		return { "have": int(P.get("bestX", 0)), "need": int(by["xbest"]) }
	if by.has("centres"):
		return { "have": int(P.get("centres", 0)), "need": int(by["centres"]) }
	var pieces: Array = P.get("pieces", [])
	return { "have": 1 if pieces.has(by.get("piece", "")) else 0, "need": 1 }

static func how_line(by: Dictionary, P: Dictionary) -> String:
	if by.has("best"):
		return "Récord %s · llevas %s" % [SaveData.fmt_mx(int(by["best"])), SaveData.fmt_mx(int(P.get("best", 0)))]
	if by.has("xbest"):
		return "Récord Experto %s · llevas %s" % [SaveData.fmt_mx(int(by["xbest"])), SaveData.fmt_mx(int(P.get("bestX", 0)))]
	if by.has("centres"):
		return "%s centros · llevas %s" % [SaveData.fmt_mx(int(by["centres"])), SaveData.fmt_mx(int(P.get("centres", 0)))]
	return "%s: cae en su centro" % PropsCatalog.name_of(str(by.get("piece", "")))

static func card_line(by: Dictionary, P: Dictionary) -> String:
	if by.has("best"):
		return "Récord %s de %s" % [SaveData.fmt_mx(int(P.get("best", 0))), SaveData.fmt_mx(int(by["best"]))]
	if by.has("xbest"):
		return "Récord Experto %s de %s" % [SaveData.fmt_mx(int(P.get("bestX", 0))), SaveData.fmt_mx(int(by["xbest"]))]
	if by.has("centres"):
		return "%s de %s centros" % [SaveData.fmt_mx(int(P.get("centres", 0))), SaveData.fmt_mx(int(by["centres"]))]
	return "%s: cae en su centro" % PropsCatalog.name_of(str(by.get("piece", "")))
