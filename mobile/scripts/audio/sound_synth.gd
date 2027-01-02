extends Node

# Native procedural PCM audio synthesizer — 100% port of js/sound.js (zero external audio files).
const MIX_RATE := 22050
const PENTA := [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]

var muted: bool = false
var _pool: Array[AudioStreamPlayer] = []
var _pool_idx: int = 0
var _charge_player: AudioStreamPlayer = null
var _charge_active: bool = false
var _charge_t: float = 0.0
var _charge_max: float = 1.5
var _cache: Dictionary = {}

func _ready() -> void:
	muted = bool(SaveData.get_val("jump-muted", false))
	for i in range(8):
		var p := AudioStreamPlayer.new()
		add_child(p)
		_pool.append(p)
	_charge_player = AudioStreamPlayer.new()
	_charge_player.stream = _make_purr_loop()
	add_child(_charge_player)
	_prewarm()

func _prewarm() -> void:
	_cache["land"] = _build_land()
	_cache["metal"] = _build_metal()
	_cache["madera"] = _build_madera()
	_cache["suave"] = _build_suave()
	_cache["plastico"] = _build_plastico()
	_cache["loza"] = _build_loza()
	_cache["pastel"] = _build_pastel()
	_cache["good"] = _build_good()
	_cache["wobble"] = _build_wobble()
	_cache["bonk"] = _build_bonk()
	_cache["fall"] = _build_fall()
	_cache["thud"] = _build_thud()
	_cache["poof"] = _build_poof()
	_cache["drop"] = _build_drop()
	_cache["tvOn"] = _build_tv_on()
	_cache["tvOff"] = _build_tv_off()
	_cache["ice"] = _build_ice()
	_cache["drip"] = _build_drip()
	_cache["rip"] = _build_rip()
	_cache["open"] = _build_open()
	_cache["boing"] = _build_boing()
	_cache["pop"] = _build_pop()
	_cache["tug"] = _build_tug()
	_cache["clap"] = _build_clap()
	_cache["spin"] = _build_spin()
	_cache["ring"] = _build_ring()
	_cache["hiss"] = _build_hiss()
	_cache["crank"] = _build_crank()
	_cache["scrape"] = _build_scrape()
	_cache["splat"] = _build_splat()
	_cache["toast"] = _build_toast()

func set_muted(m: bool) -> void:
	muted = m
	SaveData.set_val("jump-muted", m)
	if muted:
		charge_stop()

func _process(delta: float) -> void:
	if _charge_active and not muted:
		_charge_t = minf(_charge_t + delta, _charge_max)
		var u := _charge_t / maxf(0.1, _charge_max)
		_charge_player.volume_db = linear_to_db(lerpf(0.28, 0.72, u))
		_charge_player.pitch_scale = lerpf(0.95, 1.38, u)

func charge_start(max_hold: float = 1.5) -> void:
	if muted:
		return
	_charge_max = max_hold
	_charge_t = 0.0
	_charge_active = true
	_charge_player.volume_db = linear_to_db(0.28)
	_charge_player.pitch_scale = 0.95
	if not _charge_player.playing:
		_charge_player.play()

func charge_stop() -> void:
	_charge_active = false
	if _charge_player and _charge_player.playing:
		_charge_player.stop()

func _play(stream: AudioStreamWAV, vol: float = 0.8) -> void:
	if muted or stream == null:
		return
	var p := _pool[_pool_idx]
	_pool_idx = (_pool_idx + 1) % _pool.size()
	p.stream = stream
	p.volume_db = linear_to_db(vol)
	p.play()

func play_jump(power: float) -> void:
	var u := 1.0 + clampf(power, 0.0, 1.0) * 0.15
	var buf := _new_buf(0.22)
	_mix_tone(buf, "triangle", 380.0 * u, 620.0 * u, 0.09, 0.14, 0.0, 0.005, 40.0, 30.0)
	_mix_tone(buf, "triangle", 560.0 * u, 760.0 * u, 0.10, 0.11, 0.07, 0.005, 0.0, 6.0)
	_play(_to_wav(buf))

func play_perfect(combo: int) -> void:
	var idx := mini(maxi(combo - 1, 0), PENTA.size() - 1)
	var up: int = PENTA[idx]
	var notes := [0, 4, 7, 12] if combo >= 3 else [0, 4, 7]
	var buf := _new_buf(0.75)
	for i in range(notes.size()):
		var f := 523.0 * pow(2.0, float(notes[i] + up) / 12.0)
		_mix_pluck(buf, f, float(i) * 0.045, 0.13, 0.5)
	_play(_to_wav(buf))

func play_land_on(mat_name: String = "carton") -> void:
	var key := mat_name if _cache.has(mat_name) else "land"
	_play(_cache[key])

func play_good() -> void: _play(_cache["good"])
func play_wobble() -> void: _play(_cache["wobble"])
func play_bonk() -> void: _play(_cache["bonk"])
func play_fall() -> void: _play(_cache["fall"])
func play_thud() -> void: _play(_cache["thud"])
func play_poof() -> void: _play(_cache["poof"])
func play_drop() -> void: _play(_cache["drop"])
func play_tv_on() -> void: _play(_cache["tvOn"])
func play_tv_off() -> void: _play(_cache["tvOff"])
func play_ice() -> void: _play(_cache["ice"])
func play_drip() -> void: _play(_cache["drip"])
func play_sfx(name_key: String) -> void:
	if _cache.has(name_key):
		_play(_cache[name_key])

# --- Low-level DSP helpers ---

func _new_buf(dur: float) -> PackedFloat32Array:
	var arr := PackedFloat32Array()
	arr.resize(int(ceil(dur * float(MIX_RATE))))
	arr.fill(0.0)
	return arr

func _osc(wave: String, phase: float) -> float:
	match wave:
		"triangle":
			var p := fposmod(phase / TAU, 1.0)
			return 4.0 * absf(p - 0.5) - 1.0
		"square":
			return 1.0 if sin(phase) >= 0.0 else -1.0
		_:
			return sin(phase)

func _mix_tone(buf: PackedFloat32Array, wave: String, f0: float, f1: float, dur: float, gain: float, at: float = 0.0, attack: float = 0.005, vib: float = 0.0, vib_f: float = 6.0) -> void:
	var start := int(at * float(MIX_RATE))
	var count := int(dur * float(MIX_RATE))
	var end := mini(buf.size(), start + count)
	var phase := 0.0
	var dt := 1.0 / float(MIX_RATE)
	var safe_f1 := maxf(20.0, f1)
	for i in range(start, end):
		var t := float(i - start) * dt
		var u := t / maxf(0.0001, dur)
		var freq := f0 * pow(safe_f1 / maxf(20.0, f0), u)
		if vib > 0.0:
			freq += sin(TAU * vib_f * t) * vib
		phase += TAU * freq * dt
		var env: float
		if t < attack:
			env = gain * (t / maxf(0.0001, attack))
		else:
			var eu := (t - attack) / maxf(0.0001, dur - attack)
			env = gain * pow(0.0005, eu)
		buf[i] += _osc(wave, phase) * env

func _mix_noise(buf: PackedFloat32Array, dur: float, gain: float, f0: float, f1: float = -1.0, q: float = 0.8, at: float = 0.0) -> void:
	if f1 < 0.0:
		f1 = f0
	var start := int(at * float(MIX_RATE))
	var count := int(dur * float(MIX_RATE))
	var end := mini(buf.size(), start + count)
	var dt := 1.0 / float(MIX_RATE)
	var lp := 0.0
	var bp := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = int(f0 * 13.0 + dur * 997.0)
	for i in range(start, end):
		var t := float(i - start) * dt
		var u := t / maxf(0.0001, dur)
		var freq := clampf(f0 * pow(maxf(40.0, f1) / maxf(40.0, f0), u), 40.0, float(MIX_RATE) * 0.42)
		var f_coeff := minf(0.85, 2.0 * sin(PI * freq * dt))
		var damp := 1.0 / maxf(0.5, q)
		var white := rng.randf_range(-1.0, 1.0)
		var hp := white - lp - damp * bp
		bp += f_coeff * hp
		lp += f_coeff * bp
		var env := gain * pow(0.0008, u)
		buf[i] += bp * env

func _mix_pluck(buf: PackedFloat32Array, f: float, at: float = 0.0, gain: float = 0.12, dur: float = 0.5) -> void:
	_mix_tone(buf, "sine", f, f, dur, gain, at)
	_mix_tone(buf, "sine", f * 3.9, f * 3.9, dur * 0.18, gain * 0.35, at)

func _to_wav(buf: PackedFloat32Array, loop: bool = false) -> AudioStreamWAV:
	var n := buf.size()
	var bytes := PackedByteArray()
	bytes.resize(n * 2)
	for i in range(n):
		var s := clampi(int(round(clampf(buf[i], -1.0, 1.0) * 32767.0)), -32768, 32767)
		bytes[i * 2] = s & 0xFF
		bytes[i * 2 + 1] = (s >> 8) & 0xFF
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = MIX_RATE
	wav.stereo = false
	wav.data = bytes
	if loop:
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = n
	return wav

func _make_purr_loop() -> AudioStreamWAV:
	var dur := 0.5
	var buf := _new_buf(dur)
	var dt := 1.0 / float(MIX_RATE)
	var lp := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for i in range(buf.size()):
		var t := float(i) * dt
		var white := rng.randf_range(-1.0, 1.0)
		lp += (white - lp) * 0.08
		var am := 0.5 + 0.5 * sin(TAU * 24.0 * t)
		buf[i] = lp * am * 1.4
	return _to_wav(buf, true)

func _build_land() -> AudioStreamWAV:
	var b := _new_buf(0.18)
	_mix_noise(b, 0.12, 0.35, 220.0, 120.0, 1.2)
	_mix_tone(b, "sine", 120.0, 70.0, 0.14, 0.22)
	return _to_wav(b)

func _build_metal() -> AudioStreamWAV:
	var b := _new_buf(0.5)
	_mix_noise(b, 0.05, 0.2, 1800.0, 1800.0, 1.5)
	for item in [[523.0, 0.09, 0.45], [1307.0, 0.05, 0.3], [2143.0, 0.03, 0.2]]:
		_mix_tone(b, "sine", item[0], item[0] * 0.99, item[2], item[1])
	_mix_tone(b, "sine", 160.0, 90.0, 0.1, 0.12)
	return _to_wav(b)

func _build_madera() -> AudioStreamWAV:
	var b := _new_buf(0.15)
	_mix_noise(b, 0.05, 0.24, 950.0, 950.0, 3.0)
	_mix_tone(b, "sine", 210.0, 150.0, 0.09, 0.18)
	return _to_wav(b)

func _build_suave() -> AudioStreamWAV:
	var b := _new_buf(0.25)
	_mix_noise(b, 0.22, 0.28, 260.0, 140.0, 0.6)
	return _to_wav(b)

func _build_plastico() -> AudioStreamWAV:
	var b := _new_buf(0.15)
	_mix_noise(b, 0.06, 0.18, 700.0, 700.0, 1.5)
	_mix_tone(b, "triangle", 300.0, 190.0, 0.11, 0.13)
	return _to_wav(b)

func _build_loza() -> AudioStreamWAV:
	var b := _new_buf(0.2)
	_mix_noise(b, 0.03, 0.1, 3500.0, 3500.0, 2.0)
	_mix_tone(b, "sine", 2100.0, 2100.0, 0.14, 0.07)
	_mix_tone(b, "sine", 2950.0, 2950.0, 0.1, 0.04, 0.03)
	_mix_tone(b, "sine", 150.0, 90.0, 0.08, 0.1)
	return _to_wav(b)

func _build_pastel() -> AudioStreamWAV:
	var b := _new_buf(0.2)
	_mix_noise(b, 0.16, 0.2, 600.0, 220.0, 2.0)
	_mix_tone(b, "sine", 110.0, 60.0, 0.12, 0.12)
	return _to_wav(b)

func _build_good() -> AudioStreamWAV:
	var b := _new_buf(0.35)
	_mix_pluck(b, 523.0, 0.0, 0.13, 0.3)
	return _to_wav(b)

func _build_wobble() -> AudioStreamWAV:
	var b := _new_buf(0.3)
	_mix_tone(b, "triangle", 420.0, 300.0, 0.12, 0.09)
	_mix_tone(b, "triangle", 300.0, 420.0, 0.12, 0.08, 0.13)
	return _to_wav(b)

func _build_bonk() -> AudioStreamWAV:
	var b := _new_buf(0.2)
	_mix_tone(b, "square", 220.0, 90.0, 0.12, 0.08)
	_mix_tone(b, "sine", 120.0, 50.0, 0.16, 0.28)
	return _to_wav(b)

func _build_fall() -> AudioStreamWAV:
	var b := _new_buf(0.6)
	var freqs := [784.0, 659.0, 523.0]
	for i in range(freqs.size()):
		_mix_pluck(b, freqs[i], float(i) * 0.09, 0.1, 0.3)
	return _to_wav(b)

func _build_thud() -> AudioStreamWAV:
	var b := _new_buf(0.6)
	var times := [0.0, 0.17, 0.3, 0.4]
	for i in range(times.size()):
		_mix_noise(b, 0.1, 0.25 - float(i) * 0.04, 260.0 - float(i) * 30.0, 200.0, 1.0, times[i])
		_mix_tone(b, "sine", 130.0 - float(i) * 12.0, 70.0, 0.1, 0.15, times[i])
	return _to_wav(b)

func _build_poof() -> AudioStreamWAV:
	var b := _new_buf(0.4)
	_mix_noise(b, 0.32, 0.2, 2400.0, 500.0, 0.6)
	_mix_tone(b, "sine", 520.0, 1300.0, 0.18, 0.06, 0.04)
	return _to_wav(b)

func _build_drop() -> AudioStreamWAV:
	var b := _new_buf(0.4)
	_mix_tone(b, "sine", 1200.0, 400.0, 0.35, 0.08)
	return _to_wav(b)

func _build_tv_on() -> AudioStreamWAV:
	var b := _new_buf(0.75)
	_mix_noise(b, 0.03, 0.14, 2500.0, 2500.0, 2.0, 0.0)
	_mix_tone(b, "sine", 5200.0, 7400.0, 0.5, 0.015, 0.05)
	_mix_noise(b, 0.4, 0.06, 3000.0, 5000.0, 0.5, 0.28)
	return _to_wav(b)

func _build_tv_off() -> AudioStreamWAV:
	var b := _new_buf(0.32)
	_mix_noise(b, 0.03, 0.12, 2200.0, 2200.0, 2.0, 0.0)
	_mix_tone(b, "sine", 1400.0, 180.0, 0.25, 0.04, 0.02)
	return _to_wav(b)

func _build_ice() -> AudioStreamWAV:
	var b := _new_buf(0.22)
	var ats := [0.0, 0.04, 0.09]
	for i in range(ats.size()):
		_mix_noise(b, 0.03, 0.08 - float(i) * 0.015, 5200.0, 5200.0, 3.0, ats[i])
	_mix_tone(b, "sine", 2600.0, 2600.0, 0.12, 0.04, 0.02)
	_mix_tone(b, "sine", 3500.0, 3500.0, 0.09, 0.03, 0.07)
	return _to_wav(b)

func _build_drip() -> AudioStreamWAV:
	var b := _new_buf(0.1)
	_mix_tone(b, "sine", 900.0, 1700.0, 0.06, 0.035, 0.0)
	return _to_wav(b)

func _build_rip() -> AudioStreamWAV:
	var b := _new_buf(0.08)
	_mix_noise(b, 0.05, 0.05, 3200.0, 3200.0, 2.0)
	return _to_wav(b)

func _build_open() -> AudioStreamWAV:
	var b := _new_buf(0.22)
	_mix_noise(b, 0.18, 0.11, 900.0, 300.0, 0.7)
	_mix_tone(b, "sine", 300.0, 160.0, 0.15, 0.1)
	return _to_wav(b)

func _build_boing() -> AudioStreamWAV:
	var b := _new_buf(0.35)
	_mix_tone(b, "sine", 170.0, 430.0, 0.3, 0.15)
	_mix_tone(b, "triangle", 240.0, 520.0, 0.25, 0.06, 0.03)
	return _to_wav(b)

func _build_pop() -> AudioStreamWAV:
	var b := _new_buf(0.1)
	_mix_noise(b, 0.07, 0.22, 1800.0, 1800.0, 0.6)
	_mix_tone(b, "sine", 900.0, 300.0, 0.06, 0.07)
	return _to_wav(b)

func _build_tug() -> AudioStreamWAV:
	var b := _new_buf(0.12)
	_mix_tone(b, "triangle", 200.0, 150.0, 0.08, 0.08)
	_mix_noise(b, 0.05, 0.06, 1500.0, 1500.0, 1.0)
	return _to_wav(b)

func _build_clap() -> AudioStreamWAV:
	var b := _new_buf(0.28)
	_mix_noise(b, 0.22, 0.34, 700.0, 200.0, 0.6)
	_mix_tone(b, "sine", 140.0, 50.0, 0.2, 0.32)
	return _to_wav(b)

func _build_spin() -> AudioStreamWAV:
	var b := _new_buf(0.45)
	_mix_tone(b, "triangle", 300.0, 700.0, 0.4, 0.08)
	return _to_wav(b)

func _build_ring() -> AudioStreamWAV:
	var b := _new_buf(1.1)
	for i in range(14):
		_mix_tone(b, "triangle", 1480.0, 1480.0, 0.05, 0.06, float(i) * 0.07)
		_mix_tone(b, "sine", 2210.0, 2210.0, 0.04, 0.03, float(i) * 0.07 + 0.02)
	return _to_wav(b)

func _build_hiss() -> AudioStreamWAV:
	var b := _new_buf(0.5)
	_mix_noise(b, 0.42, 0.12, 4200.0, 2600.0, 0.7)
	_mix_tone(b, "sine", 1900.0, 2300.0, 0.35, 0.04, 0.0, 0.005, 30.0, 9.0)
	return _to_wav(b)

func _build_crank() -> AudioStreamWAV:
	var b := _new_buf(1.4)
	var ns := [0, 2, 4, 7, 4, 2]
	for i in range(ns.size()):
		_mix_pluck(b, 1046.0 * pow(2.0, float(ns[i]) / 12.0), float(i) * 0.2, 0.06, 0.25)
	return _to_wav(b)

func _build_scrape() -> AudioStreamWAV:
	var b := _new_buf(0.18)
	_mix_noise(b, 0.14, 0.1, 520.0, 320.0, 3.0)
	return _to_wav(b)

func _build_splat() -> AudioStreamWAV:
	var b := _new_buf(0.16)
	_mix_noise(b, 0.12, 0.16, 900.0, 300.0, 1.5)
	return _to_wav(b)

func _build_toast() -> AudioStreamWAV:
	var b := _new_buf(0.1)
	_mix_tone(b, "square", 300.0, 200.0, 0.05, 0.05)
	_mix_noise(b, 0.05, 0.13, 2500.0, 2500.0, 2.0, 0.02)
	return _to_wav(b)
