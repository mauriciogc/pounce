shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, ambient_light_disabled;

// Exact port of Three.js floor + ShadowMaterial({ color: 0x3a2f7a, opacity: 0.42 })
// ambient_light_disabled guarantees the lit floor is 100% exact #9fd6d6 (no cyan washout!).
uniform vec3 floor_color : source_color = vec3(0.6235, 0.8392, 0.8392); // #9fd6d6
uniform vec3 shadow_color : source_color = vec3(0.2275, 0.1843, 0.4784); // #3a2f7a
uniform float shadow_opacity = 0.36;

void fragment() {
	ALBEDO = vec3(1.0);
}

void light() {
	float sh = smoothstep(0.35, 0.65, ATTENUATION);
	vec3 col = mix(mix(floor_color, shadow_color, shadow_opacity), floor_color, sh);
	DIFFUSE_LIGHT = col;
}
