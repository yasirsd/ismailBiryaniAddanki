// Glass material switch (Liquid Glass LG3).
//
//   'optical' - Apple-inspired CSS optical glass: short blur and saturation,
//               a pre-rendered curved bevel and specular rim, tactile press,
//               a gliding selection capsule (src/styles/optical-glass.css).
//   'classic' - the previous smoked glass, exactly as before LG3.
//
// This one value is the rollback: set it to 'classic' and rebuild. It drives
// <html data-glass> (every optical CSS rule is scoped to it) and the few
// class names that differ in JSX, so nothing else needs to change.
export const GLASS_MATERIAL = 'optical'
export const OPTICAL_GLASS = GLASS_MATERIAL === 'optical'
