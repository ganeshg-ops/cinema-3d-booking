# CineVerse 3D • Next-Gen Cinema Seat Booking Web Application

A responsive, high-performance single-page 3D Cinema Seat Booking application built with **HTML5**, **modern vanilla JavaScript**, **Tailwind CSS**, **Three.js (r128)**, and **@tweenjs/tween.js**.

---

## 🎬 Key Highlights & Features

### 1. Visual & Architectural Styling (Auditorium Environment)
- **Dark Cinema Atmosphere**: Realistic dark slate/charcoal aesthetics with subtle atmospheric fog (`THREE.FogExp2`) and moody theatrical lighting.
- **Curved IMAX Screen**: Mathematically generated concave curved cylinder geometry facing the audience, complete with a dark curved bezel frame.
- **Dynamic 2D Screen Animation & Real-Time Reactive Lighting**:
  - The movie screen texture runs a real-time HTML5 Canvas 2D engine featuring rising fire embers, turbulent smoke tendrils, dynamic fire gradients, and a hero silhouette.
  - **Reactive 3D Lighting**: A high-intensity `THREE.SpotLight` and `THREE.PointLight` dynamically pulse and modulate their luminance and color based on the screen's real-time action, casting authentic flickering shadows and specular highlights across the front rows, stage, and side curtains.
  - **Screen Trailer Switcher**: Toggle between 3 cinematic themes (*Dune: Part II*, *Interstellar 10th Anniversary*, and *Neo Tokyo 2099 Cyberpunk*) with reactive theater color adaptation!
- **Stepped Stadium Risers & Flooring**: Stepped stadium-style riser platforms with sightline elevation curves, dark weave cinema carpet textures, central aisle runner, and glowing floor guide tracks.
- **Illuminated Step Noses & Signs**: Glowing LED guide strips under the nose of every riser platform, illuminated green 'EXIT' signs mounted on side acoustic baffles, and a volumetric blue projection beam originating from the rear booth window.
- **Red Velvet Curtains**: Fluted crimson red velvet drapes framing both sides of the stage with golden tie-back toruses and top valance arch.

---

### 2. Seating Matrix & Color Coding
- **8 Curved Stadium Rows (Row A to H)** with **16 seats per row** (128 total seats) arranged in concentric arcs facing the curved screen center.
- **Central Aisle Separation**: Distinct, illuminated 1.8m central aisle splitting each row into Left Bank (Seats 1-8) and Right Bank (Seats 9-16).
- **Detailed 3D Seat Assembly**:
  - Cushioned seat base, reclined backrest (-12° pitch), left and right armrests with recessed cupholders, and metal mounting pedestal legs.
- **Tier Classification & Color States**:
  - 🟢 **Regular / Emerald Green (`#10b981`)**: Rows A to D (₹150)
  - 🟡 **VIP / Amber Gold (`#f59e0b`)**: Rows E to H (₹250) - wider luxury seating spacing
  - 🔵 **Selected / Vibrant Electric Blue (`#3b82f6`)**: Emissive pulsing highlight
  - ⚫ **Booked / Charcoal Slate (`#475569`)**: ~15% pre-populated clusters (sold out)
- **Interactive Raycasting**: Cursor pointer feedback, hover chime sound, and instant seat selection toggle with real-time price calculation.

---

### 3. Core Feature: "View From Seat" (Seat POV System)
- **Hover & Click Tooltip**:
  - Sleek floating glassmorphic tooltip displaying Row, Seat Number, Tier badge, Price, Availability status, and an explicit **"Sit in Seat (3D POV)"** action button.
- **Smooth TWEEN Camera Flight**:
  - Double-clicking any seat (or clicking "Sit in Seat" on the tooltip) triggers a smooth cubic camera flight into the exact eye level of that seat (**~0.95m elevation above seat cushion**) looking straight at the curved IMAX screen.
- **Realistic 180° Head Turn Controls**:
  - While seated, OrbitControls are smoothly locked to the seat position, enabling an authentic ~180° horizontal head turn (±83° yaw) and realistic neck pitch (-35° down to cup holder/seat, +40° up to screen top) so cinema-goers can test sightline quality and neck strain before booking!
- **Exit POV HUD**:
  - Floating top HUD badge displaying:
    - `"Viewing from: Row X • Seat Y"`
    - Tier badge (VIP / Regular)
    - Real-time calculated **Distance to Screen** (e.g. `19.4m`)
    - **Sightline Quality Assessment** (*Ultra-Wide Immersion*, *Prime Central*, or *Royal VIP*)
    - **"Exit Seat View ✕"** button (or keyboard shortcut `[Esc]`).

---

### 4. Camera Angle Navigation Bar (Pill Bar)
Top-centered floating glassmorphic pill bar with smooth animated transitions between camera presets:
1. **Overview**: Default high-angle stadium 3/4 perspective showing the entire auditorium, screen, and aisle.
2. **From Stage**: Positioned at the screen/stage looking back up into the seating bowl.
3. **Balcony**: High rear elevated VIP perspective looking down over all rows towards the screen.
4. **Bird's Eye**: Direct top-down 2D-style layout inspection.
5. **Tour**: Automated 360-degree orbital drone tour circling the theater with dynamic height sweeps.

---

### 5. Booking HUD & Checkout Modal
- **Top Bar**: Brand title (*CineVerse 3D • Screen 1*), audio effects toggle, house lights toggle, and trailer switcher.
- **Bottom Floating Bar**: Selected seats count badge, scrollable seat chips, dynamic total price in INR (₹), and a vibrant gradient **"Proceed to Book"** button.
- **Checkout Modal**:
  - Movie title, poster thumbnail, showtime, and audi details.
  - Itemized seat breakdown with individual tier pricing.
  - Convenience booking fees (₹25/ticket) + 18% Integrated GST.
  - **5-Minute Seat Hold Countdown Timer** (`05:00` counting down in real-time).
  - **"Confirm Booking & Pay"** button triggering:
    - Celebratory Canvas Confetti explosion!
    - Synthesized victory audio fanfare.
    - **Digital Gate Pass** rendered with:
      - Unique Booking Reference Code (e.g. `CV3D-9482-7104`)
      - Scannable Digital QR Code (generated deterministically on HTML5 Canvas)
      - SVG Barcode (Code128 format)
      - Confirmed seat badges, show details, and date.
      - **Print Pass** and **Done / Book More** buttons.
    - Booked seats are automatically and permanently locked as Booked (`#475569`) in the 3D scene!

---

### 6. Web Audio API Sound Synthesizer
- Zero external audio files required! Synthesizes pure Web Audio API tones:
  - Soft futuristic hover ticks.
  - Musical seat selection chimes (`C5` & `E5`).
  - Cinematic low-frequency POV swooshes.
  - Celebratory victory fanfare chords on payment confirmation.
  - Header Mute/Unmute toggle button.

---

## 🚀 How to Run the Application

This is a **pure client-side single bundle** requiring zero compilation or complex build steps:

1. **Direct Browser**:
   - Double-click `index.html` or open it in any modern browser (Chrome, Edge, Firefox, Safari).

2. **Local HTTP Server** (Optional for optimal performance):
   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```
   Open `http://localhost:8080` in your browser.

---

## 🎮 Keyboard & Mouse Shortcuts

| Action | Control |
|---|---|
| **Rotate / Pan Camera** | Left-click + drag / Right-click + drag |
| **Zoom In / Out** | Mouse scroll wheel / Pinch on touch |
| **Select / Deselect Seat** | Left-click any seat |
| **Sit in Seat (3D POV)** | Double-click any seat (or click "Sit in Seat" on tooltip) |
| **Turn Head in Seat POV** | Click + drag mouse left/right and up/down |
| **Exit Seat View** | Click "Exit Seat View" button or press `[Esc]` |
| **House Lights Intermission** | Click lightbulb button in header |
| **Switch Movie Trailer** | Click trailer button in header |
| **Mute / Unmute Audio** | Click speaker icon in header |

---

## 🛠️ Technology Stack
- **Three.js (r128)**: WebGL 3D rendering engine, shaders, lights, and materials.
- **OrbitControls**: Smooth camera navigation with custom damping.
- **@tweenjs/tween.js**: Interpolation engine for cinematic camera transitions.
- **Tailwind CSS (CDN)**: Modern glassmorphism UI styling with responsive layout.
- **Canvas Confetti**: Celebratory particle physics explosion on booking confirmation.
- **Web Audio API**: Real-time procedural audio synthesis.
- **HTML5 Canvas 2D**: Dynamic movie screen texture generator and deterministic QR code renderer.
