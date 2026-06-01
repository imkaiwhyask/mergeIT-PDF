<script setup>
import { ref, computed } from "vue";
import FileDrop from "../components/FileDrop.vue";
import { compressPdf, downloadBlob, withSuffix, zipBlobs } from "../api.js";

const files = ref([]);
const quality = ref("medium");
const loading = ref(false);
const error = ref("");
const progress = ref(""); // e.g. "Compressing 2 / 5…"
const results = ref([]); // [{ name, original, compressed, savings }]

const canSubmit = computed(() => files.value.length >= 1 && !loading.value);

function fmtSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function savingsPct(original, compressed) {
  if (!original) return 0;
  return Math.max(0, Math.round((1 - compressed / original) * 100));
}

const totalSavings = computed(() => {
  if (!results.value.length) return null;
  const orig = results.value.reduce((s, r) => s + r.original, 0);
  const comp = results.value.reduce((s, r) => s + r.compressed, 0);
  return { orig, comp, pct: savingsPct(orig, comp) };
});

async function run() {
  error.value = "";
  results.value = [];
  loading.value = true;

  const outputs = []; // { name, blob } for zipping
  const stats = [];
  try {
    for (let i = 0; i < files.value.length; i++) {
      const file = files.value[i];
      progress.value = `Compressing ${i + 1} / ${files.value.length}…`;
      const { blob, headers } = await compressPdf(file, quality.value);
      const name = withSuffix(file.name, "compressed");
      outputs.push({ name, blob });
      stats.push({
        name,
        original: Number(headers.get("X-Original-Size")) || file.size,
        compressed: Number(headers.get("X-Compressed-Size")) || blob.size,
      });
    }

    // One file → download the PDF directly. Many → bundle into a single zip.
    if (outputs.length === 1) {
      downloadBlob(outputs[0].blob, outputs[0].name);
    } else {
      const zip = await zipBlobs(outputs);
      downloadBlob(zip, "compressed_pdfs.zip");
    }

    results.value = stats.map((s) => ({ ...s, savings: savingsPct(s.original, s.compressed) }));
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
    progress.value = "";
  }
}
</script>

<template>
  <div class="container">
    <router-link to="/" class="back-link">← All tools</router-link>
    <div class="panel">
      <h2>Compress PDF</h2>
      <p class="hint">
        Reduce file size for email limits, archival, and faster transfers. Add multiple
        documents to process an entire batch at once — delivered together as a single archive.
      </p>

      <FileDrop v-model="files" :multiple="true" />

      <div class="field">
        <label>Compression level</label>
        <select v-model="quality">
          <option value="low">Strong — smallest file (72 dpi)</option>
          <option value="medium">Recommended — good balance (150 dpi)</option>
          <option value="high">Light — best quality (300 dpi)</option>
        </select>
      </div>

      <div v-if="error" class="alert error">{{ error }}</div>

      <div v-if="results.length" class="alert success">
        Done! Compressed {{ results.length }} file{{ results.length > 1 ? "s" : "" }}.
        <template v-if="totalSavings">
          Total {{ fmtSize(totalSavings.orig) }} → {{ fmtSize(totalSavings.comp) }}
          <strong>({{ totalSavings.pct }}% smaller)</strong>.
        </template>
      </div>

      <ul v-if="results.length > 1" class="file-list">
        <li v-for="r in results" :key="r.name">
          <span class="name">{{ r.name }}</span>
          <span class="size">
            {{ fmtSize(r.original) }} → {{ fmtSize(r.compressed) }} ({{ r.savings }}%)
          </span>
        </li>
      </ul>

      <button class="btn" :disabled="!canSubmit" @click="run">
        {{ loading ? progress || "Compressing…" : `Compress ${files.length > 1 ? files.length + " PDFs" : "PDF"}` }}
      </button>
    </div>
  </div>
</template>
