<script setup>
import { ref, computed } from "vue";
import draggable from "vuedraggable";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { organizePdf, downloadBlob, withSuffix } from "../api.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

// Source files (order matters — backend references pages by file index).
const files = ref([]);
// Flat, reorderable list of page tiles: { id, fileIndex, pageIndex, thumb, rotate, name }
const pages = ref([]);

const rendering = ref(false);
const loading = ref(false);
const error = ref("");
const done = ref(false);
const fileInput = ref(null);

const canSubmit = computed(() => pages.value.length > 0 && !loading.value && !rendering.value);

// Render every page of a file to a thumbnail data URL.
async function renderThumbs(file, fileIndex) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const tiles = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 0.5 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    tiles.push({
      id: crypto.randomUUID(),
      fileIndex,
      pageIndex: p - 1,
      thumb: canvas.toDataURL("image/jpeg", 0.8),
      rotate: 0,
      name: file.name,
    });
    page.cleanup();
  }
  return tiles;
}

async function ingest(fileList) {
  const pdfs = [...fileList].filter(
    (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
  );
  if (!pdfs.length) return;
  error.value = "";
  done.value = false;
  rendering.value = true;
  try {
    for (const file of pdfs) {
      const fileIndex = files.value.length;
      files.value.push(file);
      const tiles = await renderThumbs(file, fileIndex);
      pages.value.push(...tiles);
    }
  } catch (e) {
    error.value = "Couldn’t read one of the PDFs. Is it a valid file?";
    console.error(e);
  } finally {
    rendering.value = false;
  }
}

function onPick(e) {
  ingest(e.target.files);
  e.target.value = "";
}

function rotate(tile) {
  tile.rotate = (tile.rotate + 90) % 360;
}

function remove(id) {
  pages.value = pages.value.filter((p) => p.id !== id);
}

async function run() {
  error.value = "";
  done.value = false;
  loading.value = true;
  try {
    const order = pages.value.map((p) => ({ file: p.fileIndex, page: p.pageIndex, rotate: p.rotate }));
    const { blob } = await organizePdf(files.value, order);
    downloadBlob(blob, withSuffix(files.value[0]?.name || "document", "organized"));
    done.value = true;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="container">
    <router-link to="/" class="back-link">← All tools</router-link>
    <div class="panel">
      <h2>Organize PDF</h2>
      <p class="hint">
        Assemble the perfect document from multiple sources. Drag to reorder, rotate, or
        remove pages across every uploaded file — then export as one clean PDF.
      </p>

      <!-- Empty state: first upload -->
      <div v-if="!pages.length && !rendering" class="dropzone" @click="fileInput.click()">
        <p style="font-size: 2rem; margin: 0">🗂️</p>
        <p><strong>Click to choose</strong> PDF files to organize</p>
      </div>

      <div v-if="rendering" class="empty-state">
        <div class="spinner" style="margin: 0 auto 12px"></div>
        Reading pages…
      </div>

      <!-- Page grid -->
      <draggable
        v-if="pages.length"
        v-model="pages"
        item-key="id"
        class="page-grid"
        ghost-class="sortable-ghost"
        chosen-class="sortable-chosen"
        :animation="180"
      >
        <template #item="{ element, index }">
          <div class="page-tile">
            <span class="page-badge">{{ index + 1 }}</span>
            <img :src="element.thumb" :style="{ transform: `rotate(${element.rotate}deg)` }" alt="page" />
            <div class="tile-meta">
              <span :title="element.name">p{{ element.pageIndex + 1 }}</span>
              <span class="tile-actions">
                <button class="icon-btn" title="Rotate 90°" @click="rotate(element)">↻</button>
                <button class="icon-btn" title="Delete page" @click="remove(element.id)">🗑</button>
              </span>
            </div>
          </div>
        </template>
      </draggable>

      <input
        ref="fileInput"
        type="file"
        accept="application/pdf"
        multiple
        style="display: none"
        @change="onPick"
      />

      <div v-if="error" class="alert error">{{ error }}</div>
      <div v-if="done" class="alert success">Done! Your organized PDF has been downloaded.</div>

      <div class="btn-row">
        <button class="btn outlined" :disabled="rendering" @click="fileInput.click()">
          ＋ Add more files
        </button>
        <button class="btn" :disabled="!canSubmit" @click="run">
          {{ loading ? "Building…" : `Organize${pages.length ? " (" + pages.length + " pages)" : ""}` }}
        </button>
      </div>
    </div>
  </div>
</template>
