import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs/promises";
import pdfRouter from "./routes/pdf.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "mergeit-server" });
});

app.use("/api/pdf", pdfRouter);

// Central error handler — keeps responses consistent for the frontend.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Internal server error" });
});

// Ensure the temp upload directory exists, then start.
const tmpDir = path.join(__dirname, "tmp");
await fs.mkdir(tmpDir, { recursive: true });

app.listen(PORT, () => {
  console.log(`mergeIT server running on http://localhost:${PORT}`);
});
