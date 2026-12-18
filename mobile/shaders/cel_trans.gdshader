shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, ambient_light_disabled;

uniform vec4 albedo_color : source_color = vec4(0.65, 0.89, 0.98, 0.62);
uniform float u_thr = 0.02;
uniform float u_soft = 0.018;
uniform float u_brush = 0.18;
uniform float u_rim_t = 0.70;
uniform float u_rim = 0.45;
uniform vec3 u_rim_color : source_color = vec3(0.85, 0.94, 1.0);
uniform float u_spec = 1.0;

varying vec3 v_world_normal;

void vertex() {
	v_world_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	ALBEDO = albedo_color.rgb;
	ALPHA = albedo_color.a;
	float hemi = v_world_normal.y * 0.5 + 0.5;
	vec3 amb = mix(vec3(0.58, 0.56, 0.84), vec3(0.76, 0.74, 0.98), hemi);
	float rim_ndotv = max(dot(NORMAL, VIEW), 0.0);
	float band = smoothstep(u_rim_t - 0.03, u_rim_t + 0.03, 1.0 - rim_ndotv);
	EMISSION = (ALBEDO * amb) + u_rim_color * u_rim * band * 0.55;
}

void light() {
	float ndl = dot(NORMAL, LIGHT);
	float lit = smoothstep(u_thr - u_soft, u_thr + u_soft, ndl);
	DIFFUSE_LIGHT += ALBEDO * vec3(0.50, 0.50, 0.36) * lit;
	if (u_spec > 0.5) {
		vec3 h = normalize(LIGHT + VIEW);
		float sp = step(0.955, dot(NORMAL, h)) * lit;
		SPECULAR_LIGHT += vec3(sp) * 0.85;
	}
}
