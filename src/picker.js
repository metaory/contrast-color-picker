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
    this.state.value = this.getAttribute('value') || '#3498db'
    this.state.reference = this.getAttribute('reference')
    this.setupComponent()
    this.dom = new DOMCache(this)
    this.render()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return
    attributeHandlers[name]?.(this, newValue)
  }

  setupComponent() {
    this.innerHTML = `
      <button class="color-button" type="button" popovertarget="color-picker-${this.id || 'default'}">
        <span class="color-swatch"></span>
        <span class="color-value">#3498db</span>
      </button>
      <div class="color-popover" id="color-picker-${this.id || 'default'}" popover>
        <div class="color-picker">
          <canvas class="color-canvas"></canvas>
          <div class="color-info">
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
    const canvas = this.dom.query(SELECTORS.canvas)
    this.canvas = new ColorCanvas(canvas, {
      width: CANVAS.width,
      height: CANVAS.height,
      referenceColor: this.getReferenceColor()
    })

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
      this.updateDisplay({ color, contrast, rating })
    }
  }

  getReferenceColor() {
    if (this.state.reference) {
      return parseColor(this.state.reference)
    }
    
    return findClosestBackground(this)
  }

  updateReferenceColor() {
    if (this.canvas) {
      this.canvas.updateReferenceColor(this.getReferenceColor())
    }
  }

  updateDisplay({ color, contrast, rating } = {}) {
    if (!this.dom) return
    
    const data = {
      color: color?.hex || this.state.value,
      contrast: contrast || this.state.contrast,
      rating: rating || this.state.rating
    }

    this.dom.updateStyles({
      [SELECTORS.buttonSwatch]: { backgroundColor: data.color },
      [SELECTORS.popoverSwatch]: { backgroundColor: data.color }
    })

    this.dom.updateText({
      [SELECTORS.buttonValue]: data.color,
      [SELECTORS.popoverValue]: data.color,
      [SELECTORS.contrastRatio]: `${data.contrast.toFixed(2)}:1`,
      [SELECTORS.wcagRating]: data.rating
    })

    this.dom.updateElements({
      [SELECTORS.wcagRating]: { className: `wcag-rating ${data.rating.toLowerCase()}` }
    })
  }

  render() {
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

customElements.define('color-contrast-picker', ColorContrastPicker)