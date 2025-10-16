import './style.css'
import './picker.js'

document.querySelector('#app').innerHTML = `
  <div>
    <h1>color-picker-2d</h1>
    <p>Modern, framework-agnostic web component color picker with visual contrast guides on canvas 2D. Drop-in replacement for <code>&lt;input type="color"&gt;</code> with WCAG compliance. Uses native popover API for perfect positioning. Plus signs mark colors with ACCEPTABLE contrast. Blue = AA (4.5:1), Green = AAA (7:1).</p>
    
    <h2>Basic Usage</h2>
    <p>Just like a native color input with smart positioning:</p>
    <color-contrast-picker value="#3498db"></color-contrast-picker>
    
    <h2>With Reference Color</h2>
    <p>Specify background color for contrast calculation:</p>
    <color-contrast-picker value="#ff5733" reference="#000000"></color-contrast-picker>
    
    <h2>Form Integration</h2>
    <p>Works seamlessly in forms:</p>
    <form onsubmit="event.preventDefault(); alert('Form submitted with color: ' + document.getElementById('form-color').value)">
      <label>
        Theme Color: <color-contrast-picker 
          id="form-color"
          name="themeColor"
          value="#00ff00" 
          reference="#ffffff">
        </color-contrast-picker>
      </label>
      <button type="submit">Submit</button>
    </form>
    
    <h2>Smart Positioning</h2>
    <p>Native popover API handles positioning automatically:</p>
    <div style="display: flex; gap: 1rem; flex-wrap: wrap; justify-content: space-between;">
      <color-contrast-picker value="#ff0000" reference="#ffffff"></color-contrast-picker>
      <color-contrast-picker value="#00ff00" reference="#000000"></color-contrast-picker>
      <color-contrast-picker value="#0000ff" reference="#f0f0f0"></color-contrast-picker>
    </div>
  </div>
`
