<script setup>
import { ref, computed } from "vue";
import FileDrop from "../components/FileDrop.vue";
import { mergePdfs, downloadBlob, withSuffix } from "../api.js";

const files = ref([]);
const loading = ref(false);
const error = ref("");
const done = ref(false);

const canSubmit = computed(() => files.value.length >= 2 && !loading.value);

async function run() {
  error.value = "";
  done.value = false;
  loading.value = true;
  try {
    const { blob } = await mergePdfs(files.value);
    downloadBlob(blob, withSuffix(files.value[0].name, "merged"));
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
      <h2>Merge PDF</h2>
      <p class="hint">
        Combine two or more documents into a single file. Pages are assembled in the order
        listed below — drag-free, deterministic, and processed on your own server.
      </p>

      <FileDrop v-model="files" :multiple="true" />

      <div v-if="error" class="alert error">{{ error }}</div>
      <div v-if="done" class="alert success">Done! Your merged PDF has been downloaded.</div>

      <button class="btn" :disabled="!canSubmit" @click="run">
        {{ loading ? "Merging…" : "Merge PDFs" }}
      </button>
    </div>
  </div>
</template>
