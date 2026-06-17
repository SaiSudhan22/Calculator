# Quantum Calc 🌌

Quantum Calc is a premium, glassmorphic, and highly responsive web-based Calculator application built with clean, semantic HTML5, modern vanilla CSS, and modular vanilla JavaScript. It combines a state-of-the-art UI with robust math execution, rich haptic/audio feedback, and calculation history persistence.

![Calculator Preview Mockup](https://raw.githubusercontent.com/google/material-design-icons/master/png/action/calculate/xxhdpi.png)

## Key Features

- **🎨 Modern Glassmorphic UI**: High-end translucent glass panels, floating ambient blur orbs, and gradient accents that create depth.
- **🌓 Dual Theme Toggle**: Seamless transition between dark and light themes using a curated HSL color palette.
- **🔊 Synthesized Tap Audio**: Features custom synthesized click feedback using the browser's Web Audio API (no external asset downloads required; fully toggleable).
- **📝 Real-time Live Preview**: Displays computed results instantly underneath the expression as you type.
- **⚡ Algebraic Operator Precedence**: Safely evaluates expressions obeying standard mathematical order of operations (multiplication & division before addition & subtraction).
- **🎛️ Keyboard Mapping & Visualizer**: Complete keyboard support for digits, decimals, operators, and actions. Physical key presses animate the matching on-screen buttons to mimic tactile clicks.
- **📐 Floating-Point Precision Protection**: Eliminates common JavaScript floating-point errors (e.g., `0.1 + 0.2 = 0.30000000000000004`) through smart decimal correction.
- **🕰️ Calculation History Panel**: Slide-out history drawer that stores up to 50 previous expressions. Clicking on any card re-imports that result back into the display. Persists across browser refreshes via `localStorage`.
- **📱 Responsive & Viewport Safe**: Fits desktop grids, iPad sizes, and switches to full-height native mobile app behavior on smaller viewports.

---

## Technical Specifications

### Project Structure
```
calculator/
│
├── index.html   # Markup structure and SVG icons
├── style.css    # Responsive grids, glassmorphism UI, themes, and keyframe animations
├── script.js    # Calculator state machine, Audio synth, layout scaling, and math engine
└── README.md    # Documentation and feature guide
```

### Keyboard Mapping Table

| Keyboard Key | On-screen Button | Action |
|:---|:---:|:---|
| `0` - `9` | `0` - `9` | Appends digits |
| `.` | `.` | Appends decimal place (validated) |
| `+` | `+` | Addition operator |
| `-` | `−` | Subtraction operator |
| `*` or `x` | `×` | Multiplication operator |
| `/` | `÷` | Division operator |
| `%` | `%` | Percentage (divides active term by 100) |
| `s` or `S` | `±` | Toggles positive/negative sign |
| `Backspace` | `⌫` | Deletes the last input character |
| `Escape` or `c` | `AC` | Clears all input and current formula |
| `Enter` or `=` | `=` | Performs evaluation |

---

## How to Run the Project

Since this is a client-side web application built on pure HTML, CSS, and JS, there are **no build steps or package installations required**.

### Option A: Double-Click (Zero Setup)
1. Navigate to the project directory: `c:\Users\sai sanjay\OneDrive\Desktop\calculator`
2. Double-click `index.html` to launch it directly in your default web browser (Chrome, Edge, Firefox, Safari).

### Option B: Local Web Server (Recommended)
Running through a local web server enables Web Audio API contexts and localStorage to operate cleanly under strict browser security flags:

- **Using Python (built-in)**:
  Open a command line terminal in the project directory and run:
  ```bash
  python -m http.server 8000
  ```
  Then open `http://localhost:8000` in your web browser.

- **Using Node.js (`http-server` / `live-server`)**:
  Run:
  ```bash
  npx http-server
  ```
  Then open the URL displayed in the command output.

---

## Architectural Highlights

1. **Safe Parsing Engine**: The expression builder in `script.js` avoids using the unsafe JS `eval()` function to protect against arbitrary execution vulnerabilities and syntax crashes. Instead, calculations are broken down into token streams and processed programmatically.
2. **Auto-scaling Text Display**: The calculator automatically monitors output text lengths and shrinks font sizes in steps (from `2.85rem` down to `1.45rem`) to keep large digits and scientific exponents from breaking the visual bounding boxes.
3. **Audio Synthesis**: The sound clicker uses a synthesized exponential frequency sweep (`triangle` oscillator from `600Hz` down to `150Hz` in `0.05` seconds) to deliver lightweight audio clicks with zero network requests or image/sound assets.
