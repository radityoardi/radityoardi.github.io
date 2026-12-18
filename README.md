# Radityo Ardi — Site

Scaffolded Vite + React + TypeScript site using Material Web (M3). Run with:

```
npm install
npm run dev
```

Environment
- The Blog section retrieves posts from `https://svc.radityoardi.qzz.io/api/blogs`.
- Create a `.env` or set environment variable `VITE_GIPHY_APIKEY` with your Giphy API key before running the app or building for production. Example file provided as `.env.example`.

For production builds (e.g., GitHub Pages), set the env var at build time:

```bash
VITE_GIPHY_APIKEY=your_key_here npm run build
```
