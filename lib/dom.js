import { SELECTORS } from './config.js'

export class DOMCache {
  constructor(element) {
    this.element = element
    this.cache = new Map()
  }

  query(selector) {
    if (!this.cache.has(selector)) {
      const element = this.element.querySelector(selector)
      console.log(`🔍 DOM query: ${selector} ->`, element ? 'found' : 'not found', 'in element:', this.element)
      this.cache.set(selector, element)
    }
    return this.cache.get(selector)
  }

  updateElements(updates) {
    Object.entries(updates).forEach(([selector, update]) => {
      const element = this.query(selector)
      if (element) {
        Object.assign(element, update)
      }
    })
  }

  updateStyles(updates) {
    Object.entries(updates).forEach(([selector, styles]) => {
      const element = this.query(selector)
      if (element) {
        Object.assign(element.style, styles)
      }
    })
  }

  updateText(updates) {
    Object.entries(updates).forEach(([selector, text]) => {
      const element = this.query(selector)
      if (element) {
        element.textContent = text
      }
    })
  }
}

export function createElement(tag, attributes = {}, children = []) {
  const element = document.createElement(tag)
  Object.assign(element, attributes)
  children.forEach(child => {
    if (typeof child === 'string') {
      element.appendChild(document.createTextNode(child))
    } else {
      element.appendChild(child)
    }
  })
  return element
}
