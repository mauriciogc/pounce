shader_type spatial;
render_mode depth_draw_opaque, cull_back, ambient_light_disabled;

// Exact 1:1 port of js/look.js + js/game.js cel shading (MeshToonMaterial linear math).
uniform vec4 albedo_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform bool use_tex = false;

uniform float u_thr = 0.02;
uniform float u_soft = 0.018;
uniform float u_brush = 0.22;
uniform float u_rim_t = 0.70;
uniform float u_rim = 0.45;
uniform vec3 u_rim_color : source_color = vec3(0.663, 0.722, 1.0); // 0xa9b8ff
uniform float u_spec = 0.0;

// Exact Three.js lights from js/game.js:
// HemisphereLight(0xb9aef5, 0x8f82cf, 1.2) + DirectionalLight(0xfff7ec, 2.7)
uniform vec3 u_amb_sky : source_color = vec3(0.7255, 0.6824, 0.9608);    // 0xb9aef5
uniform vec3 u_amb_ground : source_color = vec3(0.5608, 0.5098, 0.8118); // 0x8f82cf
uniform vec3 u_sun_color : source_color = vec3(1.0, 0.9686, 0.9255);     // 0xfff7ec
uniform float u_amb_intensity = 1.2;
uniform float u_sun_intensity = 2.7;

const float RECIPROCAL_PI = 0.31830988618;

varying vec3 v_world_pos;
varying vec3 v_world_normal;

float h2(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vn(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x),
		mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

float cel_noise(vec3 p) {
	vec2 q = vec2(p.x * 0.7 + p.z * 0.7 + p.y * 0.25, p.y);
	return vn(q * vec2(7.0, 26.0)) * 0.5
		+ vn(q * vec2(19.0, 64.0)) * 0.3
		+ vn(q * vec2(45.0, 150.0)) * 0.2;
}

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_world_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec4 base = albedo_color;
	if (use_tex) {
		base *= texture(albedo_tex, UV);
	}
	// Paint grain (js/look.js CEL_RIM: 1 + (celNoise(vCelPos * 1.6 + 3.1) - 0.5) * 0.12)
	float grain = 1.0 + (cel_noise(v_world_pos * 1.6 + 3.1) - 0.5) * 0.10;
	ALBEDO = base.rgb * grain;

	// Exact Three.js HemisphereLight(0xb9aef5, 0x8f82cf, 1.2) * RECIPROCAL_PI
	float hemi = v_world_normal.y * 0.5 + 0.5;
	vec3 amb_irradiance = mix(u_amb_ground, u_amb_sky, hemi) * u_amb_intensity;
	vec3 indirect_diffuse = ALBEDO * amb_irradiance * RECIPROCAL_PI;

	// Exact Three.js silhouette rim band (js/look.js CEL_RIM)
	float rim_ndotv = max(dot(NORMAL, VIEW), 0.0);
	float band = smoothstep(u_rim_t - 0.025, u_rim_t + 0.025, 1.0 - rim_ndotv);
	vec3 rim_add = mix(base.rgb, u_rim_color, 0.55) * u_rim * band * grain;

	EMISSION = indirect_diffuse + rim_add;
}

void light() {
	// Exact Three.js celIrradiance (js/look.js)
	float br = (cel_noise(v_world_pos) - 0.5) * u_brush;
	float ndl = dot(NORMAL, LIGHT);
	float lit = smoothstep(u_thr - u_soft, u_thr + u_soft, ndl + br)
		* smoothstep(0.35, 0.65, ATTENUATION + br * 0.15);

	// Exact Three.js DirectionalLight(0xfff7ec, 2.7) * RECIPROCAL_PI
	DIFFUSE_LIGHT += ALBEDO * u_sun_color * (u_sun_intensity * RECIPROCAL_PI) * lit;

	if (u_spec > 0.5) {
		vec3 h = normalize(LIGHT + VIEW);
		float sp = step(0.962 - br * 0.04, dot(NORMAL, h)) * lit;
		SPECULAR_LIGHT += vec3(sp) * 0.85;
	}
}
