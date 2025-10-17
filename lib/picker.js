import { ColorCanvas } from './canvas.js'
import { findClosestBackground, calculateContrast, getWCAGRating } from './contrast.js'
import { parseColor, rgbToHex } from './util.js'
import { DOMCache } from './dom.js'
import { CANVAS, EVENTS, SELECTORS } from './config.js'

const attributeHandlers = {
  value: (instance, value) => { instance.state.value = value },
  reference: (instance, value) => {
    instance.state.reference = value
    instance.updateReferenceColor()
  }
}

export class ColorContrastPicker extends HTMLElement {
  constructor() {
    super()
    this.state = new Proxy({
      value: '#3498db',
      reference: null,
      contrast: 0,
      rating: 'Fail'
    }, {
      set: (target, property, value) => {
        target[property] = value
        this.updateDisplay()
        return true
      }
    })
    
    this.canvas = null
    this.dom = null
  }

  static get observedAttributes() {
    return ['value', 'reference', 'name', 'disabled']
  }

  connectedCallback() {
    console.log('🔗 connectedCallback called')
    
    // Ensure unique ID for this instance
    if (!this.id) {
      this.id = `ccp-${Math.random().toString(36).substr(2, 9)}`
    }
    console.log('🆔 Instance ID:', this.id)
    
    this.state.value = this.getAttribute('value') || '#3498db'
    this.state.reference = this.getAttribute('reference')
    console.log('📊 Initial state:', { value: this.state.value, reference: this.state.reference })
    
    this.setupComponent()
    this.dom = new DOMCache(this)
    this.setupReferenceColorPicker()
    this.render()
    console.log('✅ Component setup complete')
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return
    attributeHandlers[name]?.(this, newValue)
  }

  setupComponent() {
    this.innerHTML = /*html*/ `
      <style>
        contrast-color-picker {
          --ccp-border: 4px solid #666;
          --ccp-bg: #2a2a2a;
          --ccp-bg-hover: #333;
          --ccp-radius: 10px;
          --ccp-space-sm: 0.5rem;
          --ccp-space-md: 0.75rem;
          --ccp-space-lg: 1rem;
          --ccp-popover-bg: #1a1a1a;
          --ccp-info-bg: #2a2a2a;
          --ccp-canvas-border: #444;
          --ccp-text: rgba(255, 255, 255, 0.87);
          --ccp-primary: #ff9988;
          --ccp-success: #4ade80;
          --ccp-error: #ef4444;
          display: inline-block;
        }
        
        .color-button {
          display: flex;
          align-items: center;
          gap: var(--ccp-space-sm);
          padding: var(--ccp-space-sm) var(--ccp-space-lg);
          border: var(--ccp-border);
          border-radius: var(--ccp-radius);
          background: var(--ccp-bg);
          color: var(--ccp-text);
          cursor: pointer;
          font-family: inherit;
          font-size: 0.9rem;
          transition: all 0.2s ease;
        }
        
        .color-button:hover {
          background: var(--ccp-bg-hover);
        }
        
        .color-button:focus {
          outline: 2px solid var(--ccp-primary);
          outline-offset: 2px;
        }
        
        .color-swatch {
          width: 1.25rem;
          height: 1.25rem;
          border: var(--ccp-border);
          border-radius: 8px;
          flex-shrink: 0;
        }
        
        .color-value {
          font-family: monospace;
          font-size: 0.85rem;
          min-width: 3.5rem;
        }
        
        .color-popover {
          background: var(--ccp-popover-bg);
          border: 1px solid var(--ccp-bg);
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
          width: 320px;
          overflow: hidden;
        }
        
        .color-picker {
          display: grid;
          gap: var(--ccp-space-md);
          padding: var(--ccp-space-md);
        }
        
        .color-canvas {
          border: 1px solid var(--ccp-canvas-border);
          border-radius: var(--ccp-radius);
          cursor: crosshair;
          width: 300px;
          height: 200px;
          display: block;
        }
        
        .color-info {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--ccp-space-md);
          padding: var(--ccp-space-md);
          background: var(--ccp-info-bg);
          border-radius: var(--ccp-radius);
          position: relative;
          cursor: pointer;
          transition: opacity 0.2s ease;
        }
        
        .reference-color {
          display: flex;
          align-items: center;
          gap: var(--ccp-space-sm);
          grid-column: 1 / -1;
          margin-bottom: var(--ccp-space-sm);
        }
        
        .reference-color-label {
          font-size: 0.75rem;
          color: var(--ccp-text);
          opacity: 0.7;
        }
        
        .color-info:hover {
          opacity: 0.9;
        }
        
        .reference-picker-button {
          position: absolute;
          top: var(--ccp-space-sm);
          right: var(--ccp-space-sm);
          width: 1.5rem;
          height: 1.5rem;
          border: 2px solid var(--ccp-primary);
          border-radius: 6px;
          background: var(--ccp-bg);
          color: var(--ccp-primary);
          cursor: pointer;
          font-size: 0.75rem;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
          z-index: 1;
        }
        
        .reference-picker-button:hover {
          background: var(--ccp-bg-hover);
          transform: scale(1.1);
        }
        
        .selected-color {
          display: flex;
          align-items: center;
          gap: var(--ccp-space-sm);
        }
        
        .contrast-info {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        
        .contrast-ratio {
          font-family: monospace;
          font-size: 0.85rem;
        }
        
        .wcag-rating {
          font-weight: 600;
          text-transform: uppercase;
          font-size: 0.75rem;
        }
        
        .wcag-rating.aa {
          color: var(--ccp-primary);
        }
        
        .wcag-rating.aaa {
          color: var(--ccp-success);
        }
        
        .wcag-rating.fail {
          color: var(--ccp-error);
        }
      </style>
      <button class="color-button" type="button" popovertarget="color-picker-${this.id || 'default'}">
        <span class="color-swatch"></span>
        <span class="color-value">#3498db</span>
      </button>
      <div class="color-popover" id="color-picker-${this.id || 'default'}" popover>
        <div class="color-picker">
          <canvas class="color-canvas"></canvas>
          <div class="color-info">
            <button class="reference-picker-button" type="button" title="Pick reference color">⊕</button>
            <div class="reference-color">
              <span class="color-swatch reference-swatch"></span>
              <span class="color-value reference-value"></span>
            </div>
            <div class="selected-color">
              <span class="color-swatch"></span>
              <span class="color-value"></span>
            </div>
            <div class="contrast-info">
              <span class="contrast-ratio"></span>
              <span class="wcag-rating"></span>
            </div>
          </div>
        </div>
      </div>
    `
    
    this.setupEventListeners()
  }
  
  setupEventListeners() {
    const button = this.querySelector('.color-button')
    const popover = this.querySelector('.color-popover')
    
    if (button && popover) {
      button.addEventListener('click', () => {
        if (!this.canvas) {
          this.setupCanvas()
          this.updateReferenceColor()
        }
      })
      
      popover.addEventListener('toggle', (e) => {
        if (e.newState === 'open') {
          this.state.isOpen = true
        } else {
          this.state.isOpen = false
        }
      })
    }
  }

  setupCanvas() {
    console.log('🎨 setupCanvas called')
    const canvas = this.dom.query(SELECTORS.canvas)
    if (!canvas) {
      console.log('❌ Canvas element not found')
      return
    }
    
    const referenceColor = this.getReferenceColor()
    console.log('🎯 Setting up canvas with reference color:', referenceColor)
    
    this.canvas = new ColorCanvas(canvas, {
      width: CANVAS.width,
      height: CANVAS.height,
      referenceColor: referenceColor
    })

    this.canvas.render()
    console.log('✅ Canvas rendered')

    this.canvas.onColorSelect = (color) => {
      const referenceColor = this.getReferenceColor()
      this.state.value = color.hex
      this.state.contrast = calculateContrast(color.rgb, referenceColor)
      this.state.rating = getWCAGRating(this.state.contrast)
      
      const eventConfigs = [
        { type: EVENTS.colorchange, detail: { color: color.hex, contrast: this.state.contrast, rating: this.state.rating } },
        { type: EVENTS.input, bubbles: true, detail: { value: color.hex } },
        { type: EVENTS.change, bubbles: true, detail: { value: color.hex } }
      ]
      
      eventConfigs.forEach(config => this.dispatchEvent(new CustomEvent(config.type, config)))
      this.dom.query(SELECTORS.popover)?.hidePopover()
    }

    this.canvas.onColorHover = (color) => {
      const contrast = calculateContrast(color.rgb, this.getReferenceColor())
      const rating = getWCAGRating(contrast)
      this.updateHoverDisplay({ color, contrast, rating })
    }

    this.canvas.onMouseLeave = () => {
      this.updateDisplay()
    }
  }

  getReferenceColor() {
    console.log(`🎯 [${this.id}] getReferenceColor called, state.reference:`, this.state.reference)
    if (this.state.reference) {
      const parsed = parseColor(this.state.reference)
      console.log(`📝 [${this.id}] Parsed reference color:`, parsed)
      return parsed
    }
    
    // Default to dark background for better contrast testing
    const defaultReference = parseColor('#331144')
    console.log(`🔄 [${this.id}] Using default reference color:`, defaultReference)
    return defaultReference
  }

  setupReferenceColorPicker() {
    const colorInfo = this.dom?.query(SELECTORS.colorInfo)
    const referenceButton = this.dom?.query(SELECTORS.referencePickerButton)
    
    if (!colorInfo) return
    
    const handleReferenceColorPick = async () => {
      if ('EyeDropper' in window) {
        try {
          const eyeDropper = new EyeDropper()
          const result = await eyeDropper.open()
          
          this.state.reference = result.sRGBHex
          this.setAttribute('reference', result.sRGBHex)
          this.updateReferenceColor()
          this.updateDisplay()
          
          this.dispatchEvent(new CustomEvent('referencechange', {
            detail: { reference: result.sRGBHex }
          }))
        } catch (error) {
          if (error.name !== 'AbortError') {
            console.error('Failed to pick reference color:', error)
          }
        }
      } else {
        // Fallback to screen capture for browsers without EyeDropper API
        await this._screenCaptureSample()
      }
    }
    
    colorInfo.addEventListener('click', handleReferenceColorPick)
    
    if (referenceButton) {
      referenceButton.addEventListener('click', (e) => {
        e.stopPropagation()
        handleReferenceColorPick()
      })
    }
  }

  async _screenCaptureSample() {
    try {
      // Request screen capture
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { mediaSource: 'screen' } 
      })
      
      // Create video element
      const video = document.createElement('video')
      video.style.display = 'none'
      video.autoplay = true
      video.playsInline = true
      video.srcObject = stream
      
      // Create canvas for pixel sampling
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      // Create fullscreen overlay
      const overlay = document.createElement('div')
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.3);
        cursor: crosshair;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: system-ui;
        font-size: 18px;
        text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
      `
      overlay.innerHTML = 'Click anywhere to sample color • Press ESC to cancel'
      
      document.body.appendChild(overlay)
      document.body.appendChild(video)
      
      // Wait for video to be ready
      await new Promise((resolve) => {
        video.onloadedmetadata = resolve
      })
      
      // Set canvas size to match video
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      
      const handleClick = (e) => {
        e.preventDefault()
        
        // Draw current video frame to canvas
        ctx.drawImage(video, 0, 0)
        
        // Calculate click position relative to video
        const rect = video.getBoundingClientRect()
        const scaleX = canvas.width / rect.width
        const scaleY = canvas.height / rect.height
        
        const x = Math.floor((e.clientX - rect.left) * scaleX)
        const y = Math.floor((e.clientY - rect.top) * scaleY)
        
        // Sample pixel color
        const imageData = ctx.getImageData(x, y, 1, 1)
        const [r, g, b] = imageData.data
        
        // Convert to hex
        const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
        
        // Update reference color
        this.state.reference = hex
        this.setAttribute('reference', hex)
        this.updateReferenceColor()
        this.updateDisplay()
        
        this.dispatchEvent(new CustomEvent('referencechange', {
          detail: { reference: hex }
        }))
        
        cleanup()
      }
      
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          cleanup()
        }
      }
      
      const cleanup = () => {
        overlay.removeEventListener('click', handleClick)
        document.removeEventListener('keydown', handleKeyDown)
        
        if (document.body.contains(overlay)) {
          document.body.removeChild(overlay)
        }
        if (document.body.contains(video)) {
          document.body.removeChild(video)
        }
        
        stream.getTracks().forEach(track => track.stop())
      }
      
      overlay.addEventListener('click', handleClick)
      document.addEventListener('keydown', handleKeyDown)
      
    } catch (error) {
      console.error('Screen capture failed:', error)
    }
  }


  updateReferenceColor() {
    if (this.canvas) {
      this.canvas.updateReferenceColor(this.getReferenceColor())
    } else if (this.dom) {
      // Canvas not initialized yet, but we have DOM - initialize it now
      this.setupCanvas()
    }
  }

  updateDisplay({ color, contrast, rating } = {}) {
    console.log(`🎨 [${this.id}] updateDisplay called with:`, { color, contrast, rating })
    if (!this.dom) {
      console.log(`❌ [${this.id}] No DOM cache available`)
      return
    }
    
    const data = {
      color: color?.hex || this.state.value,
      contrast: contrast || this.state.contrast,
      rating: rating || this.state.rating
    }
    console.log('📊 Display data:', data)

    const referenceColor = this.getReferenceColor()
    const referenceColorString = typeof referenceColor === 'string' 
      ? referenceColor 
      : `rgb(${referenceColor.r}, ${referenceColor.g}, ${referenceColor.b})`
    console.log('🎯 Reference color string:', referenceColorString)

    this.dom.updateStyles({
      [SELECTORS.buttonSwatch]: { backgroundColor: data.color },
      [SELECTORS.popoverSwatch]: { backgroundColor: data.color },
      [SELECTORS.referenceSwatch]: { backgroundColor: referenceColorString },
      [SELECTORS.colorInfo]: { backgroundColor: referenceColorString },
      [SELECTORS.button]: { backgroundColor: referenceColorString }
    })

    const referenceColorHex = typeof referenceColor === 'string' 
      ? referenceColor 
      : rgbToHex(referenceColor.r, referenceColor.g, referenceColor.b)
    console.log('🎨 Reference color hex:', referenceColorHex)

    this.dom.updateText({
      [SELECTORS.buttonValue]: data.color,
      [SELECTORS.popoverValue]: data.color,
      [SELECTORS.referenceValue]: referenceColorHex,
      [SELECTORS.contrastRatio]: `${data.contrast.toFixed(2)}:1`,
      [SELECTORS.wcagRating]: data.rating
    })

    this.dom.updateElements({
      [SELECTORS.wcagRating]: { className: `wcag-rating ${data.rating.toLowerCase()}` }
    })
    console.log('✅ updateDisplay complete')
  }

  updateHoverDisplay({ color, contrast, rating }) {
    if (!this.dom) return
    
    this.dom.updateStyles({
      [SELECTORS.popoverSwatch]: { backgroundColor: color.hex }
    })

    this.dom.updateText({
      [SELECTORS.popoverValue]: color.hex,
      [SELECTORS.contrastRatio]: `${contrast.toFixed(2)}:1`,
      [SELECTORS.wcagRating]: rating
    })

    this.dom.updateElements({
      [SELECTORS.wcagRating]: { className: `wcag-rating ${rating.toLowerCase()}` }
    })
  }


  render() {
    console.log('🎨 render called')
    // Calculate initial contrast
    const referenceColor = this.getReferenceColor()
    const currentColor = parseColor(this.state.value)
    this.state.contrast = calculateContrast(currentColor, referenceColor)
    this.state.rating = getWCAGRating(this.state.contrast)
    console.log('📊 Initial contrast calculated:', { contrast: this.state.contrast, rating: this.state.rating })
    
    this.updateDisplay()
  }

  get value() {
    return this.state.value
  }

  set value(newValue) {
    this.state.value = newValue
    this.setAttribute('value', newValue)
  }

  get name() {
    return this.getAttribute('name')
  }

  set name(newName) {
    this.setAttribute('name', newName)
  }

  get disabled() {
    return this.hasAttribute('disabled')
  }

  set disabled(isDisabled) {
    isDisabled ? this.setAttribute('disabled', '') : this.removeAttribute('disabled')
  }
}
