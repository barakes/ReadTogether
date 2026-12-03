// The parent's settings, kept on this device.

export type TextSize = 'normal' | 'large' | 'larger'

export const TEXT_SIZES: { id: TextSize; label: string; scale: number }[] = [
  { id: 'normal', label: 'רגיל', scale: 1 },
  { id: 'large', label: 'גדול', scale: 1.15 },
  { id: 'larger', label: 'גדול מאוד', scale: 1.3 },
]

const KEY = 'readtogether.textSize'

export function savedTextSize(): TextSize {
  try {
    const v = localStorage.getItem(KEY)
    return TEXT_SIZES.some((s) => s.id === v) ? (v as TextSize) : 'normal'
  } catch {
    return 'normal'
  }
}

export function saveTextSize(size: TextSize): void {
  try {
    localStorage.setItem(KEY, size)
  } catch {
    // Not kept: the default size next time.
  }
}
