import '/src/demo.css'
import { ColorContrastPicker } from '/lib/index.js'

// Ensure the component is registered
if (!customElements.get('contrast-color-picker')) {
  customElements.define('contrast-color-picker', ColorContrastPicker)
}
