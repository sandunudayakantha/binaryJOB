# Static assets (served at the site root by Vite)

Active brand files:

- bjlogo.png         -> app logo (sidebar + login screen)
- bjfv.png           -> browser favicon
- apple-touch-icon.png -> iOS home-screen icon (generated from bjfv)

Original high-resolution images are kept in frontend/brand-assets/ and are NOT
served to browsers. Replace the optimized files in this folder (or regenerate
them from the originals) when the brand changes.

Recommended sizes:
- bjlogo.png: up to 512px wide, transparent background
- bjfv.png: 64x64 (or 32x32)
- apple-touch-icon.png: 180x180
