shader_type canvas_item;

uniform float fade : hint_range(0.0, 1.0) = 0.76;

void fragment() {
	vec4 c = texture(TEXTURE, UV) * COLOR;
	float g = dot(c.rgb, vec3(0.299, 0.587, 0.114));
	// Soft monochrome matching CSS filter: grayscale(1); opacity: 0.72
	COLOR = vec4(vec3(g * 0.92 + 0.05), c.a * fade);
}
