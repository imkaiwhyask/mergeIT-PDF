<script setup>
import { ref, computed } from "vue";
import FileDrop from "../components/FileDrop.vue";
import { splitPdf, downloadBlob, withSuffix } from "../api.js";

const files = ref([]);
const ranges = ref("");
const loading = ref(false);
const error = ref("");
const done = ref(false);

const canSubmit = computed(() => files.value.length === 1 && ranges.value.trim() && !loading.value);

async function run() {
  error.value = "";
  done.value = false;
  loading.value = true;
  try {
    const { blob } = await splitPdf(files.value[0], ranges.value.trim());
    downloadBlob(blob, withSuffix(files.value[0].name, "split"));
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
      <h2>Split PDF</h2>
      <p class="hint">
        Extract the exact pages you need from a larger document. Specify ranges and the rest
        is left behind — ideal for distributing only the relevant sections.
      </p>

      <FileDrop v-model="files" :multiple="false" />

      <div class="field">
        <label>Pages to extract</label>
        <input v-model="ranges" type="text" placeholder="e.g. 1-3, 5, 8-10" />
        <p class="hint">Use commas and ranges. Page numbers start at 1.</p>
      </div>

      <div v-if="error" class="alert error">{{ error }}</div>
      <div v-if="done" class="alert success">Done! Your split PDF has been downloaded.</div>

      <button class="btn" :disabled="!canSubmit" @click="run">
        {{ loading ? "Splitting…" : "Split PDF" }}
      </button>
    </div>
  </div>
</template>
