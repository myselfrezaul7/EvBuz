# ⚡ EVBUZ | Bangladesh's Premium EV & Hybrid Enthusiast Hub

Welcome to **EVBUZ** (`evbuz.com`), a visually gorgeous, responsive, mobile-first web experience engineered for the Bangladeshi car market. EVBUZ is tailored to guide local buyers transitioning from fuel cars to EVs and hybrids, while catering to Dhaka's high-octane car customization and enthusiast scene.

---

## 🎨 Premium Design & Aesthetics

The application is styled with a highly engaging, cyber-adjacent dark glassmorphic design language:
- **HSL Curated Color Palette**: Obsidian backgrounds, deep slate panels (`#0a0c10`), custom glowing neon gradients representing electric currents (`#00f2fe` to `#4facfe`), and cyber amber highlights (`#f9d423`).
- **Mobile-First UX Architecture**: Layouts are designed specifically to mimic highly intuitive native mobile app layouts. It features a sticky glassmorphic header, full-width swipeable tabs, scroll-linked dynamic categories, and a premium fixed bottom navigation bar optimized for standard thumb reaches.
- **Glassmorphism & Micro-animations**: Backdrops utilize rich blur systems (`backdrop-filter: blur(25px)`), border glow accents, custom range sliders with animated thumbs, dynamic profile avatars, and fluid tab transitions.

---

## 🚀 Key Interactive Features

1. **⚡ Showroom Hub**:
   - Spotlights popular EV and Hybrid vehicles currently trending on Bangladeshi streets (BYD Seal, Toyota Corolla Cross Hybrid, Wuling Bingo EV, Tesla Model 3 Highland, MG4 EV, and Toyota Harrier Hybrid).
   - Filter vehicles dynamically by body type (SUV, Sedan, Hatchback) or drive source (BEV vs. Self-Charging Hybrid).
   - Fully animated card details modal detailing complex specs (battery, power HP, charging speeds) and a custom **"Dhaka Speedbump Suitability Rating"** addressing high potholes and low vehicle ground clearance.

2. **৳ BD Auto Calculators**:
   - **EV vs. Octane Savings Calculator**: Integrates sliders and interactive dropdowns to calculate monthly fuel costs vs. EV charging bills based on current Dhaka DPDC residential rates and BDT 125/L Octane prices.
   - **BD Import Tax Estimator**: Computes full landed costs based on National Board of Revenue (NBR) brackets! Calculates depreciation deductions for reconditioned grades (recon5 vs. recon2 vs. brand new), and handles duty brackets for CC ratings (hybrid/ICE) or kW ratings (EV).

3. **🔥 Dhaka Car Culture Community**:
   - Interactive enthusiast feed with topics like USS Japanese auction sheet verifications, battery balancing in local Dhaka shops, and performance modifications.
   - Supports active upvoting (likes) with interactive animations and a **real-time posting box** allowing users to submit new custom posts immediately into the community feed!

4. **📍 Active Charging & Workshop Directory**:
   - Instant search and filtering for active charging hubs in Dhaka/Purbachal and specialized hybrid repair workshops.
   - Features animated real-time status pulses (e.g. Green pulse for "Active charger free", Red static for "Temporary offline").
   - Integrated click-to-call phone linkages for immediate contact with hubs.

---

## 🛠️ Technology Stack

- **Structure**: Semantic HTML5 with custom inline SVG graphic icons for low latency and high definition scaling.
- **Styling**: Native CSS3 using custom properties (Variables), Glassmorphic templates, fluid Flexbox/CSS Grid layouts, and hardware-accelerated CSS Keyframe animations. No bloated frameworks (Tailwind/Bootstrap) ensuring instantaneous loads.
- **Engine Logic**: Pure, modular, client-side Vanilla ES6 JavaScript controlling calculators, modals, state shifts, filters, searches, and mock database models.

---

## 💻 Local Hosting Instructions

Since this is a client-side SPA with zero external build requirements, running is extremely easy. You can host this using any lightweight web server:

### Option A: Using VS Code Live Server
1. Open this directory `C:\Users\mysel\.gemini\antigravity\scratch\evbuz` in VS Code.
2. Click **Go Live** in your status bar.

### Option B: Using Node.js (npx)
In your terminal, navigate to this project folder and run:
```bash
npx browser-sync start --server --files "*.html, *.css, *.js"
```
Or simply:
```bash
npx serve .
```

### Option C: Using Python
If you have Python installed, run this from the project folder:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your web browser.
