/**
 * Stills rendered from the live 3D model (PCCanvas) at its resting pose, with a transparent background.
 * They cover exactly the canvas box, so the swap from still to live render is seamless.
 * Re-render them whenever model.tsx changes; a still that drifts from the model shows as a flash on load.
 */
export const HERO_POSTER = "/assets/hero-build-poster.png";
/** the same rest pose, rendered with the light theme's lighting (cobalt glow, gold rim, navy glass) */
export const HERO_POSTER_LIGHT = "/assets/hero-build-poster-light.png";
