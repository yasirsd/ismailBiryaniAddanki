/**
 * Scroll pacing of the two pinned desktop timelines (story cinema and The
 * Ceremony). Used only by StoryDesktop and DumRevealDesktop, which load
 * only under the desktop cinema query; phones and tablets never see it.
 *
 * A pace of 1 gives each unit of visual progress the scroll distance it
 * moves: one chapter per viewport width, one Ceremony stage per viewport
 * height. A larger pace spends more scroll on the same animation, so the
 * same wheel or touchpad movement advances it more gently. Animation,
 * easing, layout, Lenis and every other section are unchanged.
 *
 * Chosen December 2026 from the owner's recorded precision-touchpad swipe
 * (3,177px over 3.5s): at pace 1 it crossed 1.65 chapters and the whole
 * Ceremony; at these values it crosses about one chapter and one stage.
 * Guarded by tests/browser/scrollPacing.mjs.
 */
export const STORY_PACE = 1.5
export const CEREMONY_PACE = 3
