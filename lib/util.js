export function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null
}

export function rgbToHex(r, g, b) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}

const hueCalculators = {
  r: (g, b, d) => (g - b) / d + (g < b ? 6 : 0),
  g: (b, r, d) => (b - r) / d + 2,
  b: (r, g, d) => (r - g) / d + 4
}

export function rgbToHsl(r, g, b) {
  const [rNorm, gNorm, bNorm] = [r, g, b].map(c => c / 255)
  const max = Math.max(rNorm, gNorm, bNorm)
  const min = Math.min(rNorm, gNorm, bNorm)
  const l = (max + min) / 2

  if (max === min) {
    return { h: 0, s: 0, l: l * 100 }
  }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const maxColor = max === rNorm ? 'r' : max === gNorm ? 'g' : 'b'
  const h = hueCalculators[maxColor](gNorm, bNorm, d) / 6

  return { h: h * 360, s: s * 100, l: l * 100 }
}

export function hslToRgb(h, s, l) {
  const [hNorm, sNorm, lNorm] = [h / 360, s / 100, l / 100]

  const hue2rgb = (p, q, t) => {
    const tNorm = t < 0 ? t + 1 : t > 1 ? t - 1 : t
    if (tNorm < 1/6) return p + (q - p) * 6 * tNorm
    if (tNorm < 1/2) return q
    if (tNorm < 2/3) return p + (q - p) * (2/3 - tNorm) * 6
    return p
  }

  if (sNorm === 0) {
    const gray = Math.round(lNorm * 255)
    return { r: gray, g: gray, b: gray }
  }

  const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm
  const p = 2 * lNorm - q

  return {
    r: Math.round(hue2rgb(p, q, hNorm + 1/3) * 255),
    g: Math.round(hue2rgb(p, q, hNorm) * 255),
    b: Math.round(hue2rgb(p, q, hNorm - 1/3) * 255)
  }
}

export function getRelativeLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

export function getContrastRatio(color1, color2) {
  const lum1 = getRelativeLuminance(color1.r, color1.g, color1.b)
  const lum2 = getRelativeLuminance(color2.r, color2.g, color2.b)
  const brightest = Math.max(lum1, lum2)
  const darkest = Math.min(lum1, lum2)
  
  return (brightest + 0.05) / (darkest + 0.05)
}

export function parseColor(color) {
  if (typeof color === 'string') {
    if (color.startsWith('#')) {
      return hexToRgb(color)
    }
    if (color.startsWith('rgb')) {
      const matches = color.match(/\d+/g)
      return matches ? { r: +matches[0], g: +matches[1], b: +matches[2] } : null
    }
  }
  return color
}
