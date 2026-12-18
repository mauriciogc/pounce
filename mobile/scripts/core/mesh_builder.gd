class_name MeshBuilder
extends RefCounted

# Port of js/skin.js + js/props.js procedural geometry builders (softBox, deform, lathe, tube, contact shadow).

static var _contact_mat: StandardMaterial3D = null

static func _axis_cuts(half: float, b: float, bevel_seg: int, inner: int) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	for i in range(bevel_seg + 1):
		out.append(-half + b * (1.0 - cos(float(i) / float(bevel_seg) * PI * 0.5)))
	for i in range(1, inner):
		out.append(-half + b + (2.0 * (half - b)) * float(i) / float(inner))
	for i in range(bevel_seg, -1, -1):
		out.append(half - b * (1.0 - cos(float(i) / float(bevel_seg) * PI * 0.5)))
	return out

# Rounded subdivided box with origin at bottom center (y in [0, h]).
# Optional deform_fn: Callable(Vector3) -> Vector3 delta.
static func soft_box(w: float, h: float, d: float, b: float = 0.06, inner: int = 3, bevel_seg: int = 2, deform_fn: Callable = Callable(), atlas_uv: bool = false) -> ArrayMesh:
	b = minf(b, minf(w * 0.5 - 0.002, minf(h * 0.5 - 0.002, d * 0.5 - 0.002)))
	var hx := w * 0.5
	var hy := h * 0.5
	var hz := d * 0.5
	var cx := _axis_cuts(hx, b, bevel_seg, inner)
	var cy := _axis_cuts(hy, b, bevel_seg, inner)
	var cz := _axis_cuts(hz, b, bevel_seg, inner)
	var ix := hx - b
	var iy := hy - b
	var iz := hz - b

	var cuts := [cx, cy, cz]
	var halfs := [hx, hy, hz]
	# [axis, sign, u_axis, v_axis]
	var faces := [
		[0, 1.0, 2, 1],
		[0, -1.0, 2, 1],
		[1, 1.0, 0, 2],
		[1, -1.0, 0, 2],
		[2, 1.0, 0, 1],
		[2, -1.0, 0, 1],
	]

	var positions := PackedVector3Array()
	var normals := PackedVector3Array()
	var uvs := PackedVector2Array()
	var indices := PackedInt32Array()

	for fi in range(6):
		var f: Array = faces[fi]
		var ax: int = f[0]
		var s: float = f[1]
		var ua: int = f[2]
		var va: int = f[3]
		var U: PackedFloat32Array = cuts[ua]
		var Vv: PackedFloat32Array = cuts[va]
		var nu := U.size()
		var nv := Vv.size()
		var start := positions.size()

		for j in range(nv):
			for i in range(nu):
				var q := [0.0, 0.0, 0.0]
				q[ax] = s * halfs[ax]
				q[ua] = U[i]
				q[va] = Vv[j]
				var p := Vector3(q[0], q[1], q[2])
				var c := Vector3(clampf(p.x, -ix, ix), clampf(p.y, -iy, iy), clampf(p.z, -iz, iz))
				var n := p - c
				if n.length_squared() < 1e-12:
					n = Vector3.ZERO
					n[ax] = s
				else:
					n = n.normalized()
				var out_p := c + n * b
				out_p.y += hy
				if deform_fn.is_valid():
					out_p += deform_fn.call(out_p)
				positions.append(out_p)
				normals.append(n)
				# Physical-space UVs (matching js/skin.js boxUV) so bevel vertices never stretch text!
				var u_phys := clampf((out_p[ua] + halfs[ua]) / maxf(0.001, 2.0 * halfs[ua]), 0.0, 1.0)
				var v_phys := clampf(((out_p.y) / maxf(0.001, h)) if va == 1 else ((out_p[va] + halfs[va]) / maxf(0.001, 2.0 * halfs[va])), 0.0, 1.0)
				var v_f := 1.0 - v_phys
				var u_f := 1.0 - u_phys if fi == 0 else u_phys
				if atlas_uv:
					uvs.append(Vector2((float(fi) + clampf(u_f, 0.015, 0.985)) / 6.0, clampf(v_f, 0.015, 0.985)))
				else:
					uvs.append(Vector2(u_f, v_f))

		for j in range(nv - 1):
			for i in range(nu - 1):
				var a := start + j * nu + i
				var b1 := a + 1
				var c1 := a + nu
				var d1 := c1 + 1
				# Fix winding against vertex normal (Godot front face is CW when viewed from outside)
				var v0 := positions[a]
				var v1 := positions[b1]
				var v2 := positions[d1]
				var cr := (v1 - v0).cross(v2 - v0)
				var avg_n := normals[a] + normals[b1] + normals[d1]
				if cr.dot(avg_n) < 0.0:
					indices.append_array([a, b1, d1, a, d1, c1])
				else:
					indices.append_array([a, d1, b1, a, c1, d1])

	if deform_fn.is_valid():
		normals = _recompute_smooth_normals(positions, indices)

	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = positions
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh

static func _recompute_smooth_normals(positions: PackedVector3Array, indices: PackedInt32Array) -> PackedVector3Array:
	var n_count := positions.size()
	var raw_n := PackedVector3Array()
	raw_n.resize(n_count)
	for i in range(n_count):
		raw_n[i] = Vector3.ZERO
	for t in range(0, indices.size(), 3):
		var i0 := indices[t]
		var i1 := indices[t + 1]
		var i2 := indices[t + 2]
		# Godot CW winding: (v2 - v0).cross(v1 - v0) points outward
		var fn := (positions[i2] - positions[i0]).cross(positions[i1] - positions[i0])
		raw_n[i0] += fn
		raw_n[i1] += fn
		raw_n[i2] += fn
	# Weld seam normals across identical positions
	var buckets := {}
	for i in range(n_count):
		var p := positions[i]
		var k := Vector3i(roundi(p.x * 1000.0), roundi(p.y * 1000.0), roundi(p.z * 1000.0))
		if buckets.has(k):
			buckets[k] = buckets[k] + raw_n[i]
		else:
			buckets[k] = raw_n[i]
	for i in range(n_count):
		var p := positions[i]
		var k := Vector3i(roundi(p.x * 1000.0), roundi(p.y * 1000.0), roundi(p.z * 1000.0))
		var v: Vector3 = buckets[k]
		raw_n[i] = v.normalized() if v.length_squared() > 1e-10 else Vector3.UP
	return raw_n

static func bump(p: Vector3, c: Vector3, r: float) -> float:
	var q := p.distance_squared_to(c) / (r * r)
	if q >= 1.0:
		return 0.0
	var t := 1.0 - q
	return t * t

# Lathe mesh around Y axis from 2D profile points [(radius, y), ...].
static func lathe(profile: Array, seg: int = 24, scale_vec: Vector3 = Vector3.ONE) -> ArrayMesh:
	var positions := PackedVector3Array()
	var uvs := PackedVector2Array()
	var indices := PackedInt32Array()
	var rows := profile.size()

	for j in range(rows):
		var pt: Vector2 = profile[j]
		var r := pt.x
		var y := pt.y
		var v := float(j) / float(max(1, rows - 1))
		for i in range(seg + 1):
			var u := float(i) / float(seg)
			var ang := u * TAU
			var pos := Vector3(sin(ang) * r * scale_vec.x, y * scale_vec.y, cos(ang) * r * scale_vec.z)
			positions.append(pos)
			uvs.append(Vector2(u, v))

	var stride := seg + 1
	for j in range(rows - 1):
		for i in range(seg):
			var a := j * stride + i
			var b := a + 1
			var c := a + stride
			var d := c + 1
			indices.append_array([a, c, d, a, d, b])

	var normals := _recompute_smooth_normals(positions, indices)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = positions
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh

static func round_cyl(r: float, h: float, b: float = 0.08, seg: int = 32, top_r: float = -1.0) -> ArrayMesh:
	if top_r < 0.0:
		top_r = r
	var pts: Array = [Vector2(0.0, 0.0)]
	for i in range(7):
		var a := -PI * 0.5 + float(i) / 6.0 * PI * 0.5
		pts.append(Vector2(r - b + cos(a) * b, b + sin(a) * b))
	for i in range(7):
		var a := float(i) / 6.0 * PI * 0.5
		pts.append(Vector2(top_r - b + cos(a) * b, h - b + sin(a) * b))
	pts.append(Vector2(0.0, h))
	return lathe(pts, seg)

# Smooth tube along a sequence of 3D points with optional radius profile callable(u) -> r.
static func tube(points: PackedVector3Array, radius: float = 0.04, radial_seg: int = 7, radius_fn: Callable = Callable()) -> ArrayMesh:
	var n := points.size()
	if n < 2:
		return ArrayMesh.new()
	var positions := PackedVector3Array()
	var uvs := PackedVector2Array()
	var indices := PackedInt32Array()

	var prev_n := Vector3.UP
	for i in range(n):
		var u := float(i) / float(n - 1)
		var tangent: Vector3
		if i == 0:
			tangent = (points[1] - points[0]).normalized()
		elif i == n - 1:
			tangent = (points[n - 1] - points[n - 2]).normalized()
		else:
			tangent = (points[i + 1] - points[i - 1]).normalized()
		if tangent.length_squared() < 1e-8:
			tangent = Vector3.FORWARD

		var ref := prev_n
		if absf(tangent.dot(ref)) > 0.95:
			ref = Vector3.RIGHT if absf(tangent.x) < 0.9 else Vector3.FORWARD
		var binormal := tangent.cross(ref).normalized()
		var normal := binormal.cross(tangent).normalized()
		prev_n = normal

		var r := float(radius_fn.call(u)) if radius_fn.is_valid() else radius
		for k in range(radial_seg + 1):
			var ang := float(k) / float(radial_seg) * TAU
			var off := (normal * cos(ang) + binormal * sin(ang)) * r
			positions.append(points[i] + off)
			uvs.append(Vector2(float(k) / float(radial_seg), u))

	var stride := radial_seg + 1
	for i in range(n - 1):
		for k in range(radial_seg):
			var a := i * stride + k
			var b := a + 1
			var c := a + stride
			var d := c + 1
			indices.append_array([a, b, d, a, d, c])

	var normals := _recompute_smooth_normals(positions, indices)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = positions
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh

static func contact_shadow(parent: Node3D, w: float, d: float, is_round: bool = false, k: float = 1.08) -> MeshInstance3D:
	if _contact_mat == null:
		_contact_mat = Look.flat_mat(0x2a2160, { "transparent": true, "opacity": 0.34, "no_depth_write": true })
	var m := MeshInstance3D.new()
	if is_round:
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.5
		cyl.bottom_radius = 0.5
		cyl.height = 0.002
		cyl.radial_segments = 32
		m.mesh = cyl
		m.scale = Vector3(w * k, 1.0, d * k)
	else:
		var q := PlaneMesh.new()
		q.size = Vector2(w * k, d * k)
		m.mesh = q
	m.material_override = _contact_mat
	m.position.y = 0.004
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(m)
	return m
