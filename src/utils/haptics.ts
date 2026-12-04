export type HapticStyle = 'light' | 'medium' | 'success' | 'warning';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 10,
  medium: 18,
  success: [12, 28, 16],
  warning: [22, 30, 22],
};

/**
 * Triggers tactile vibration on supported browsers/devices with a safe silent fallback.
 */
export function triggerHaptic(style: HapticStyle = 'light'): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return;
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(HAPTIC_PATTERNS[style]);
    }
  } catch {
    // Graceful no-op when browser blocks vibration without user gesture
  }
}
