# mergeIT — your own PDF toolkit

A self-hosted "iLovePDF"-style web app built with **Vue 3 (Vite)** on the frontend and
**Node.js (Express)** on the backend. Three tools, all processed on your own server:

| Tool         | What it does                                                          |
| ------------ | --------------------------------------------------------------------- |
| **Merge**    | Combine several PDFs into one, in the order you choose.                |
| **Split**    | Extract page ranges (e.g. `1-3, 5, 8-10`) into a new PDF.              |
| **Compress** | Shrink file size at low / medium / high quality (batch upload + zip).  |
| **Organize** | Visual page grid: drag to reorder, rotate, delete, and add more files. |

The UI uses a **Material You (Material 3)** design system with the **Poppins** font.

## Project layout

```
pdf/
├── server/            # Express API
│   ├── index.js       # app setup + error handling
│   └── routes/pdf.js  # /merge, /split, /compress
└── client/            # Vue 3 + Vite app
    └── src/
        ├── api.js              # fetch wrapper for the API
        ├── components/FileDrop.vue
        └── views/{Home,Merge,Split,Compress}.vue
```

## Requirements

- **Node.js 18+**
- **Ghostscript** (`gs`) for real compression. Optional — without it, compression
  falls back to a lighter pdf-lib re-save.
  - Ubuntu/Debian: `sudo apt install ghostscript`
  - macOS: `brew install ghostscript`

## Running it (development)

Open two terminals.

**1. Backend** (port 3000):

```bash
cd server
npm install
npm run dev        # or: npm start
```

**2. Frontend** (port 5173):

```bash
cd client
npm install
npm run dev
```

Then open **http://localhost:5173**. The Vite dev server proxies `/api/*` calls to the
backend automatically, so there are no CORS issues during development.

## Production build

```bash
cd client && npm run build      # outputs to client/dist/
```

Serve `client/dist` with any static host and point its `/api` at the running Node server
(set up a reverse proxy, or have Express serve the built files).

## API reference

All endpoints accept `multipart/form-data` and return `application/pdf`.

| Method & path           | Fields                                            |
| ----------------------- | ------------------------------------------------- |
| `POST /api/pdf/merge`   | `files` (2+ PDFs)                                 |
| `POST /api/pdf/split`   | `file` (1 PDF), `ranges` (e.g. `1-3,5`)           |
| `POST /api/pdf/compress`| `file` (1 PDF), `quality` (`low`/`medium`/`high`) |
| `POST /api/pdf/organize`| `files` (1+ PDFs), `order` (JSON: `[{file,page,rotate}]`, 0-based) |

Errors are returned as JSON: `{ "error": "message" }`.

## Notes & limits

- Max upload: 100 MB per file, 30 files per request (configurable in `routes/pdf.js`).
- Uploads are held in memory and never written to disk, except compression, which uses a
  temporary file that is deleted immediately after the response.
- Encrypted PDFs are loaded with `ignoreEncryption` where possible.

## Ideas to extend

Rotate pages, images → PDF, PDF → images, page reordering, or a job queue for very large
files. The backend is structured so each new tool is just another route + a Vue view.
