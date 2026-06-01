<script setup>
import { ref } from "vue";

const props = defineProps({
  multiple: { type: Boolean, default: false },
  modelValue: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue"]);

const dragging = ref(false);
const input = ref(null);

function addFiles(fileList) {
  const pdfs = [...fileList].filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
  if (pdfs.length === 0) return;
  const next = props.multiple ? [...props.modelValue, ...pdfs] : [pdfs[0]];
  emit("update:modelValue", next);
}

function onDrop(e) {
  dragging.value = false;
  addFiles(e.dataTransfer.files);
}

function onPick(e) {
  addFiles(e.target.files);
  e.target.value = ""; // allow re-selecting the same file
}

function remove(index) {
  const next = [...props.modelValue];
  next.splice(index, 1);
  emit("update:modelValue", next);
}

function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
</script>

<template>
  <div>
    <div
      class="dropzone"
      :class="{ dragging }"
      @click="input.click()"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <p style="font-size: 2rem; margin: 0">📄</p>
      <p>
        <strong>Click to choose</strong> or drag &amp; drop
        {{ multiple ? "PDF files" : "a PDF file" }} here
      </p>
      <input
        ref="input"
        type="file"
        accept="application/pdf"
        :multiple="multiple"
        style="display: none"
        @change="onPick"
      />
    </div>

    <ul v-if="modelValue.length" class="file-list">
      <li v-for="(file, i) in modelValue" :key="i">
        <span class="name">{{ file.name }}</span>
        <span class="size">{{ fmtSize(file.size) }}</span>
        <button type="button" class="icon-btn" title="Remove" @click.stop="remove(i)">✕</button>
      </li>
    </ul>
  </div>
</template>
