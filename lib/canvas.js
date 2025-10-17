import { hslToRgb, rgbToHex } from './util.js'
import { generateCompliantRegions } from './contrast.js'
import { CANVAS, WCAG } from './config.js'

const getHSLFromPosition = (x, y, width, height) => ({
  h: (x / width) * 360,
  s: 100 - (y / height) * 100,
  l: 50
})

const getColorFromPosition = (x, y, width, height) => {
  const hsl = getHSLFromPosition(x, y, width, height)
  const rgb = hslToRgb(hsl.h, hsl.s, hsl.l)
  return { hsl, rgb, hex: rgbToHex(rgb.r, rgb.g, rgb.b) }
}

export class ColorCanvas {
  constructor(canvas, options = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.width = options.width || CANVAS.width
    this.height = options.height || CANVAS.height
    this.gridSize = options.gridSize || CANVAS.gridSize
    this.referenceColor = options.referenceColor || { r: 255, g: 255, b: 255 }
    
    this.setupCanvas()
    this.setupEventListeners()
  }

  setupCanvas() {
    this.canvas.width = this.width
    this.canvas.height = this.height
    this.canvas.style.width = `${this.width}px`
    this.canvas.style.height = `${this.height}px`
  }

  setupEventListeners() {
    this.canvas.addEventListener('click', (e) => {
      const { x, y } = this.getPositionFromEvent(e)
      const color = getColorFromPosition(x, y, this.width, this.height)
      this._onColorSelect?.(color, { x, y })
    })
    
    this.canvas.addEventListener('mousemove', (e) => {
      const { x, y } = this.getPositionFromEvent(e)
      const color = getColorFromPosition(x, y, this.width, this.height)
      this._onColorHover?.(color, { x, y })
    })
    
    this.canvas.addEventListener('mouseleave', () => {
      this._onMouseLeave?.()
    })
  }

  getPositionFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  render() {
    this.clear()
    this.renderHSLGradient()
    this.renderBlueprintOverlay()
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height)
  }

  renderHSLGradient() {
    const imageData = this.ctx.createImageData(this.width, this.height)
    const data = imageData.data

    Array.from({ length: this.height }, (_, y) =>
      Array.from({ length: this.width }, (_, x) => {
        const { rgb } = getColorFromPosition(x, y, this.width, this.height)
        const index = (y * this.width + x) * 4
        
        data[index] = rgb.r
        data[index + 1] = rgb.g
        data[index + 2] = rgb.b
        data[index + 3] = 255
      })
    )

    this.ctx.putImageData(imageData, 0, 0)
  }

  renderBlueprintOverlay() {
    const regions = generateCompliantRegions(this.width, this.height, this.referenceColor, this.gridSize)
    
    this.ctx.save()
    
    regions.forEach(region => {
      this.renderBlueprintRegion(region)
    })
    
    this.ctx.restore()
  }

  renderBlueprintRegion(region) {
    const { x, y, width, height, rating } = region
    const color = WCAG.colors[rating]
    const centerX = x + width / 2
    const centerY = y + height / 2
    const plusSize = 4
    
    this.ctx.strokeStyle = color
    this.ctx.lineWidth = 1
    this.ctx.setLineDash([2, 2])
    this.ctx.strokeRect(x, y, width, height)
    
    this.ctx.setLineDash([])
    this.ctx.lineWidth = 2
    this.ctx.beginPath()
    this.ctx.moveTo(centerX - plusSize, centerY)
    this.ctx.lineTo(centerX + plusSize, centerY)
    this.ctx.moveTo(centerX, centerY - plusSize)
    this.ctx.lineTo(centerX, centerY + plusSize)
    this.ctx.stroke()
  }

  updateReferenceColor(referenceColor) {
    this.referenceColor = referenceColor
    this.render()
  }

  getColorFromPosition(x, y) {
    return getColorFromPosition(x, y, this.width, this.height)
  }

  get onColorSelect() { return this._onColorSelect }
  set onColorSelect(callback) { this._onColorSelect = callback }

  get onColorHover() { return this._onColorHover }
  set onColorHover(callback) { this._onColorHover = callback }

  get onMouseLeave() { return this._onMouseLeave }
  set onMouseLeave(callback) { this._onMouseLeave = callback }
}
