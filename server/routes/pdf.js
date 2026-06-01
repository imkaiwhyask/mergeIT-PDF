import { Router } from "express";
import multer from "multer";
import { PDFDocument, degrees } from "pdf-lib";
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs/promises";
import os from "os";
import crypto from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();

// Keep uploads in memory; PDFs here are short-lived and processed immediately.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 30 }, // 100 MB per file
});

function sendPdf(res, bytes, filename) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(Buffer.from(bytes));
}

/**
 * POST /api/pdf/merge
 * Body: multipart form with one or more "files" (PDFs), in order.
 * Returns a single merged PDF.
 */
router.post("/merge", upload.array("files"), async (req, res, next) => {
  try {
    const files = req.files || [];
    if (files.length < 2) {
      return res.status(400).json({ error: "Upload at least 2 PDF files to merge." });
    }

    const merged = await PDFDocument.create();
    for (const file of files) {
      const src = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
      const pages = await merged.copyPages(src, src.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }

    const bytes = await merged.save();
    sendPdf(res, bytes, "merged.pdf");
  } catch (err) {
    next(err);
  }
});

/**
 * Parse a page-range string like "1-3,5,8-10" into a sorted list of
 * zero-based page indices, validated against the document length.
 */
function parseRanges(rangeStr, pageCount) {
  const indices = new Set();
  const parts = rangeStr.split(",").map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw Object.assign(new Error(`Invalid range segment: "${part}"`), { status: 400 });
    const start = parseInt(match[1], 10);
    const end = match[2] ? parseInt(match[2], 10) : start;
    if (start < 1 || end < 1 || start > end || end > pageCount) {
      throw Object.assign(
        new Error(`Range "${part}" is out of bounds (document has ${pageCount} pages).`),
        { status: 400 }
      );
    }
    for (let i = start; i <= end; i++) indices.add(i - 1);
  }
  if (indices.size === 0) throw Object.assign(new Error("No pages selected."), { status: 400 });
  return [...indices].sort((a, b) => a - b);
}

/**
 * POST /api/pdf/split
 * Body: multipart form with one "file" and a "ranges" field (e.g. "1-3,5").
 * Returns a new PDF containing only the selected pages.
 */
router.post("/split", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Upload a PDF file to split." });
    const ranges = (req.body.ranges || "").trim();
    if (!ranges) return res.status(400).json({ error: 'Provide a page range, e.g. "1-3,5".' });

    const src = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
    const pageCount = src.getPageCount();
    const indices = parseRanges(ranges, pageCount);

    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, indices);
    pages.forEach((p) => out.addPage(p));

    const bytes = await out.save();
    sendPdf(res, bytes, "split.pdf");
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/pdf/organize
 * Body: multipart form with one or more "files" and an "order" JSON field:
 *   [{ "file": 0, "page": 2, "rotate": 90 }, ...]
 * `file` and `page` are zero-based. `rotate` (optional) is added to the page's
 * existing rotation. Produces one assembled PDF in the given order — this also
 * covers merge (pages from several files), reorder, and delete (omitted pages).
 */
router.post("/organize", upload.array("files"), async (req, res, next) => {
  try {
    const files = req.files || [];
    if (files.length === 0) return res.status(400).json({ error: "Upload at least one PDF." });

    let order;
    try {
      order = JSON.parse(req.body.order || "[]");
    } catch {
      return res.status(400).json({ error: "Invalid page order data." });
    }
    if (!Array.isArray(order) || order.length === 0) {
      return res.status(400).json({ error: "No pages to keep — the result would be empty." });
    }

    // Load each source document once.
    const srcDocs = await Promise.all(
      files.map((f) => PDFDocument.load(f.buffer, { ignoreEncryption: true }))
    );

    const out = await PDFDocument.create();
    for (const item of order) {
      const fi = item.file;
      const pi = item.page;
      const doc = srcDocs[fi];
      if (!doc) throw Object.assign(new Error(`Unknown file index ${fi}.`), { status: 400 });
      if (pi < 0 || pi >= doc.getPageCount()) {
        throw Object.assign(new Error(`Page ${pi} out of range for file ${fi}.`), { status: 400 });
      }
      const [page] = await out.copyPages(doc, [pi]);
      if (item.rotate) {
        const base = page.getRotation().angle || 0;
        page.setRotation(degrees((((base + item.rotate) % 360) + 360) % 360));
      }
      out.addPage(page);
    }

    const bytes = await out.save();
    sendPdf(res, bytes, "organized.pdf");
  } catch (err) {
    next(err);
  }
});

const GS_QUALITY = {
  low: "/screen", // smallest, lowest quality (72 dpi)
  medium: "/ebook", // good balance (150 dpi)
  high: "/printer", // larger, high quality (300 dpi)
};

/**
 * Compress a PDF with Ghostscript. Returns the compressed bytes, or null if
 * Ghostscript is unavailable / fails so the caller can fall back.
 */
function ghostscriptCompress(inputPath, outputPath, quality) {
  return new Promise((resolve) => {
    const args = [
      "-sDEVICE=pdfwrite",
      "-dCompatibilityLevel=1.4",
      `-dPDFSETTINGS=${GS_QUALITY[quality] || GS_QUALITY.medium}`,
      "-dNOPAUSE",
      "-dQUIET",
      "-dBATCH",
      `-sOutputFile=${outputPath}`,
      inputPath,
    ];
    const gs = spawn("gs", args);
    let stderr = "";
    gs.stderr.on("data", (d) => (stderr += d));
    gs.on("error", () => resolve(false)); // gs not installed
    gs.on("close", (code) => {
      if (code === 0) resolve(true);
      else {
        console.error("Ghostscript failed:", stderr);
        resolve(false);
      }
    });
  });
}

/**
 * POST /api/pdf/compress
 * Body: multipart form with one "file" and optional "quality" (low|medium|high).
 * Uses Ghostscript when available; falls back to a pdf-lib re-save otherwise.
 */
router.post("/compress", upload.single("file"), async (req, res, next) => {
  const work = path.join(os.tmpdir(), `ilovepdf-${crypto.randomUUID()}`);
  const inputPath = `${work}-in.pdf`;
  const outputPath = `${work}-out.pdf`;
  try {
    if (!req.file) return res.status(400).json({ error: "Upload a PDF file to compress." });
    const quality = (req.body.quality || "medium").toLowerCase();

    await fs.writeFile(inputPath, req.file.buffer);
    const ok = await ghostscriptCompress(inputPath, outputPath, quality);

    let bytes;
    if (ok) {
      bytes = await fs.readFile(outputPath);
    } else {
      // Fallback: pdf-lib re-save with object streams. Modest but dependency-free.
      const doc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      bytes = await doc.save({ useObjectStreams: true });
    }

    // If "compression" grew the file (rare for already-optimized PDFs), keep the original.
    const original = req.file.buffer;
    const finalBytes = bytes.length < original.length ? bytes : original;

    res.setHeader("X-Original-Size", String(original.length));
    res.setHeader("X-Compressed-Size", String(finalBytes.length));
    res.setHeader("Access-Control-Expose-Headers", "X-Original-Size, X-Compressed-Size");
    sendPdf(res, finalBytes, "compressed.pdf");
  } catch (err) {
    next(err);
  } finally {
    fs.rm(inputPath, { force: true }).catch(() => {});
    fs.rm(outputPath, { force: true }).catch(() => {});
  }
});

export default router;
