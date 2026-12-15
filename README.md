# 🎬 CineVerse 3D • Grand 600-Seat Cinema Booking & Theatre POS

A complete, responsive **3D Multiplex Seat Booking Web Application** paired with a **Theatre Manager Admin POS Dashboard** — built with **HTML5**, **Vanilla JavaScript**, **Tailwind CSS (CDN)**, **Three.js (r128)**, and **@tweenjs/tween.js**.

---

## 🌐 Live Portal Links (Vercel)

- **🎟️ Customer Booking Portal:** https://cinema-3d-booking-zeta.vercel.app/
- **🛡️ Theatre Admin POS Portal:** https://cinema-3d-booking-zeta.vercel.app/admin.html

| Portal | Live URL (Vercel) | Local Server URL | Purpose |
|---|---|---|---|
| **🎟️ Customer Booking Portal** | [https://cinema-3d-booking-zeta.vercel.app/](https://cinema-3d-booking-zeta.vercel.app/) | `http://localhost:8080/index.html` | Showtimes landing page, 3D seat selection, 3D Seat POV, trailer playback & QR/PNG ticket booking |
| **🛡️ Theatre Admin POS Portal** | [https://cinema-3d-booking-zeta.vercel.app/admin.html](https://cinema-3d-booking-zeta.vercel.app/admin.html) | `http://localhost:8080/admin.html` | Movie catalog, showtime scheduling (Add / Edit / Pause / Delete), `.MP4`/YouTube trailer assignment, price cards & box-office analytics |

### 🔑 Admin POS Demo Login Credentials
- **Email / Manager ID:** `manager@cineverse.in`
- **Password / PIN:** `admin123`

*(Note: Both portals sync in real time within the same browser via `localStorage`, `BroadcastChannel`, and `IndexedDB`.)*

---

## ✨ Key Features

### 1. BookMyShow-Style Showtimes Landing Page (`index.html`)
- Crisp theatre header with location details, favourite toggle, and horizontal multi-day date selector (`FRI`, `SAT`, `SUN`, ...).
- Movies grouped with censor ratings, language/format tags, and color-coded showtime pills (**Available** green / **Fast Filling** amber) with hover ticket rate previews.
- **🎟️ My Tickets**: View all previously booked QR gate passes anytime, **Download Ticket as PNG**, or **Print Pass**.

### 2. Grand 600-Seat 3D Auditorium & Mega Screen (`28.2m × 11.8m`)
- **600 Seats Matrix (`20 Rows A–T × 30 Seats/Row`)**:
  - **Front Row (`Rows A–B`)**: 60 seats *(includes Wheelchair Accessible seats `A15–A16`)*
  - **Regular (`Rows C–L`)**: 300 seats
  - **VIP Gold (`Rows M–T`)**: 240 seats *(includes Couple Lounger twin loveseat pods `T12–T19`)*
  - **Color Coding**: Matte Black (Available, with optional Slight Green toggle), Light Yellow (Booked), Electric Blue (Selected).
- **Full Wall-to-Wall Mega Screen**: `28.2m × 11.8m` CinemaScope screen with real-time dynamic trailer video playback (`.MP4` / `.WebM` upload from Admin POS or direct `.MP4` / YouTube link) and real-time reactive room lighting.
- **Center Staircase Steps ("Padi")**: Illuminated nose strips, floor plaques (`▲ FRONT`, `▼ BACK ROW T`), and directional seat range signs (`◀ A1 to 15` / `A16 to 30 ▶`).
- **Screen-Wise 3D Hall Themes**: Automatically adapts auditorium walls and trim based on screen (**Screen 1**: *IMAX Red*, **Screen 2**: *Dolby Blue*, **Screen 3**: *Gold Lounge*).
- **60 FPS Performance**: Renders 600 detailed armchair frames, armrests, cupholders, and bases via `THREE.InstancedMesh`.

### 3. Customer "View From Seat" (3D POV) & Smart Seat Finder
- **Double-Click or Tooltip "Sit in Seat"**: Smoothly flies the camera to exact seat eye level (`~0.95m` above cushion) with ~180° panoramic head-turn controls, screen distance metrics, Prev/Next seat hopping, and direct booking inside POV.
- **🎯 Smart Best Seats Finder**: Choose `1–4` seats and preference (**Center View**, **VIP Luxury**, **Budget Front**, or **Couple Pod**) to auto-pick contiguous side-by-side seats and immediately preview them in 3D POV.

### 4. Interactive Lighting Setup & Show Start Experience
- **Lighting Modes**:
  - **Lights Off**: Full cinema blackout (screen & aisle guides only).
  - **House Warm**: Warm intermission hall lighting.
  - **Color RGB (Blinking Mode)**: Rhythmic animated RGB blinking across ceiling grid, wall nodes, cove strips, sconces, and wash lights in 5 selectable colors (Magenta Purple, Cyber Blue, Crimson Red, Emerald Green, Amber Gold).
  - **Scene Sync**: Dynamic mood lighting reactive to the active movie.
- **🎬 Start Show Experience**: Automated curtain-time sequence (*House Warm ➔ Blackout Dimming ➔ Full-Volume Trailer Playback*).

### 5. Checkout, Promo Codes & Digital QR/PNG Pass
- **5-Minute Seat Hold Countdown Timer**, itemized tier breakdown, convenience fee, and 18% GST.
- **Promo Codes**: Apply `CINE50` (Flat ₹50 off), `WELCOME20` (20% off up to ₹120), or `VIP100` (₹100 off on ₹450+).
- **Digital Ticket Pass**: Confetti celebration, scannable QR Code, SVG Barcode, **Download PNG** image export, and **Print Pass**.

### 6. Private Theatre Admin POS (`admin.html`)
- **4-Step Showtime Publisher**: Add movies + upload `.MP4`/`.WebM` trailer videos (stored via IndexedDB) or paste YouTube/MP4 URLs, schedule screens/dates/times, configure 3-tier prices, and publish live.
- **Show Management**: Edit show details/rates, Pause/Resume (`● LIVE` / `PAUSED`), Delete shows, Change trailers, or jump directly to 3D Seat View (`?view=3d&show=...`).
- **Live Revenue & Booking Ledger**: Tracks box-office revenue, occupancy across 600 seats/show, partner API sync feed, and promo discounts.

---

## 🚀 How to Run Locally

```powershell
cd "e:\My Projects\Cinema"
python -m http.server 8080
```
Then open:
- **Customer Booking Site:** `http://localhost:8080/index.html`
- **Theatre Admin POS:** `http://localhost:8080/admin.html`

---

## ☁️ Deploy on Vercel (1 Minute)

```powershell
cd "e:\My Projects\Cinema"
npx vercel login
npx vercel --prod
```
Select `./` as root directory with **no build command** (`Framework Preset: Other`).

---

## 🎮 Controls & Shortcuts

| Action | Control |
|---|---|
| **Rotate / Pan Camera** | Left-click + drag / Right-click + drag |
| **Zoom In / Out** | Mouse scroll wheel / Pinch |
| **Select / Unselect Seat** | Left-click any available seat |
| **Sit in Seat (3D POV)** | Double-click seat (or click **Sit in Seat** on tooltip) |
| **Turn Head in Seat POV** | Click + drag mouse left/right/up/down |
| **Exit Seat View** | Click **Exit View** or press `Esc` |
| **Camera Presets** | Top pill bar: `Overview`, `From Stage`, `Balcony`, `Bird's Eye`, `Tour` |
