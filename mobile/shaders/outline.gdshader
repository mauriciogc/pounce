shader_type spatial;
render_mode cull_front, unshaded, depth_draw_opaque;

// Port of js/look.js OUT inverted-hull ink outline shader.
uniform vec3 outline_color : source_color = vec3(0.231, 0.141, 0.086);
uniform float outline_width = 0.011;

void vertex() {
	vec3 n = normalize(NORMAL);
	VERTEX += n * outline_width;
}

void fragment() {
	ALBEDO = outline_color;
}
