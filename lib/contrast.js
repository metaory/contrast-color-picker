import { getContrastRatio, parseColor, hslToRgb } from './util.js'

export const WCAG_THRESHOLDS = {
  AA: 4.5,
  AAA: 7.0
}

export function calculateContrast(color, reference) {
  const colorRgb = parseColor(color)
  const referenceRgb = parseColor(reference)
  
  if (!colorRgb || !referenceRgb) return 0
  
  return getContrastRatio(colorRgb, referenceRgb)
}

export function getWCAGRating(contrast) {
  if (contrast >= WCAG_THRESHOLDS.AAA) return 'AAA'
  if (contrast >= WCAG_THRESHOLDS.AA) return 'AA'
  return 'Fail'
}

export function generateCompliantRegions(canvasWidth, canvasHeight, referenceColor, gridSize = 20) {
  const cols = Math.floor(canvasWidth / gridSize)
  const rows = Math.floor(canvasHeight / gridSize)
  
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => {
      const x = col * gridSize
      const y = row * gridSize
      const hue = (x / canvasWidth) * 360
      const saturation = 100 - (y / canvasHeight) * 100
      const colorRgb = hslToRgb(hue, saturation, 50)
      const contrast = calculateContrast(colorRgb, referenceColor)
      const rating = getWCAGRating(contrast)
      
      return rating !== 'Fail' ? {
        x, y,
        width: gridSize,
        height: gridSize,
        contrast,
        rating
      } : null
    })
  ).flat().filter(Boolean)
}

export function findClosestBackground(element) {
  const traverse = (current) => {
    if (!current || current === document.body) {
      return { r: 255, g: 255, b: 255 }
    }
    
    const style = getComputedStyle(current)
    const bgColor = style.backgroundColor
    
    if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
      return bgColor
    }
    
    return traverse(current.parentElement)
  }
  
  return traverse(element)
}
