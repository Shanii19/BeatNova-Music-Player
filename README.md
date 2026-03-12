# BeatNova — Premium Music Player V2

BeatNova is a modern, minimalist music player built with React and Vite. It features a sleek, professional "Scandinavian-inspired" dark mode interface designed for an distraction-free listening experience.

## ✨ Key Features

* **Minimalist V2 UI:** Deep charcoal backgrounds, flat slate-blue accents, and sharp typography—completely free of neon glows and glassmorphism.
* **Canvas Audio Visualizer:** A high-performance, real-time frequency bar visualizer powered by the Web Audio API. Smoothly falls back to an elegant idle sine-wave when no music is playing.
* **Local & Remote Playback:** Drag and drop local audio files (MP3, WAV, OGG) or load remote tracks via direct URLs.
* **Crossfade & Gapless Transitions:** Configurable crossfade duration (1s - 5s) for seamless blending between tracks.
* **Smart Playlist Management:** Reorder songs with drag-and-drop, remove tracks, and save remote streams to local storage for persistence across sessions.
* **Metadata Parsing:** Automatically extracts ID3 tags (Title, Artist, Album Art) from local MP3 files using `jsmediatags`.
* **Hardware Media Sessions:** Full integration with the browser's Media Session API, allowing control from your keyboard media keys or lock screen.
* **Mobile Responsive:** Fluid layout that fits perfectly within mobile browser viewports with fully functional touch controls and seek bars.

## 🛠 Tech Stack

* **Framework:** React 18, Vite
* **Styling:** Pure CSS (CSS Variables for robust theming)
* **Audio:** HTML5 `<audio>`, Web Audio API (`AudioContext`)
* **Libraries:** `@hello-pangea/dnd` (Drag-and-drop), `jsmediatags` (MP3 Metadata parsing)

## 🚀 Running Locally

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd BeatNova-player
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   *Open `http://localhost:5173` in your browser.*

## 🌍 Deployment (Vercel Ready)

This project is fully configured for one-click deployment on **Vercel**!

The repository contains a customized `vite.config.js` for optimal chunk splitting and a `vercel.json` file to handle SPA routing rules seamlessly.

**To deploy:**
1. Push your code to a GitHub repository.
2. Log into [Vercel](https://vercel.com/) and click **Add New Project**.
3. Import your GitHub repository.
4. Leave all default build settings as they are:
   * **Framework Preset:** Vite
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
5. Click **Deploy**.

*BeatNova will be live and production-ready within seconds!*
