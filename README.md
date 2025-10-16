# color-picker-2d

> Drop-in `<input type="color">` replacement with visual contrast guides

Modern, framework-agnostic web component color picker with visual contrast guides on canvas 2D. A drop-in replacement for native color inputs that provides real-time WCAG compliance feedback through an intuitive 2D canvas interface.

## Features

- ✅ **Drop-in replacement** for `<input type="color">`
- ✅ **Framework-agnostic** web component
- ✅ **2D canvas-based** color selection
- ✅ **Visual contrast guides** and WCAG compliance
- ✅ **Native popover API** for perfect positioning
- ✅ **Zero dependencies**
- ✅ **Accessibility compliant**

## Installation

```bash
npm install color-picker-2d
```

## Usage

### Basic Usage

```html
<color-contrast-picker value="#3498db"></color-contrast-picker>
```

### With Reference Color

```html
<color-contrast-picker value="#ff5733" reference="#000000"></color-contrast-picker>
```

### Form Integration

```html
<form>
  <label>
    Theme Color: 
    <color-contrast-picker 
      id="form-color"
      name="themeColor"
      value="#00ff00" 
      reference="#ffffff">
    </color-contrast-picker>
  </label>
  <button type="submit">Submit</button>
</form>
```

## API

### Attributes

- `value` - Initial color value (hex format)
- `reference` - Background color for contrast calculation
- `name` - Form field name
- `disabled` - Disable the picker

### Events

- `colorchange` - Fired when color changes
- `input` - Standard input event (bubbles)
- `change` - Standard change event (bubbles)

### Properties

- `value` - Get/set the current color value
- `name` - Get/set the form field name
- `disabled` - Get/set disabled state

## WCAG Compliance

The picker provides visual feedback for WCAG compliance:

- **Blue markers** = AA compliant (4.5:1 contrast ratio)
- **Green markers** = AAA compliant (7:1 contrast ratio)
- **No markers** = Fails WCAG guidelines

## Browser Support

- Chrome 114+ (popover API support)
- Firefox 114+ (popover API support)
- Safari 17+ (popover API support)

## License

MIT
