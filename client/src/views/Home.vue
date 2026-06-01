<script setup>
import { useRouter } from "vue-router";
const router = useRouter();

// Tool icons are inline Lucide-style SVGs (stroke = currentColor).
const tools = [
  {
    path: "/merge",
    title: "Merge PDF",
    desc: "Consolidate multiple documents into a single, ordered file — contracts, reports, and appendices in one pass.",
    icon: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
  },
  {
    path: "/split",
    title: "Split PDF",
    desc: "Extract precise page ranges from large documents to distribute only what each stakeholder needs.",
    icon: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',
  },
  {
    path: "/compress",
    title: "Compress PDF",
    desc: "Reduce file size for email, archival, and storage limits — process entire batches in one operation.",
    icon: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
  },
  {
    path: "/organize",
    title: "Organize PDF",
    desc: "Reorder, rotate, and remove pages across multiple files with a visual editor built for accuracy.",
    icon: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  },
];

const trust = [
  {
    title: "Self-hosted & private",
    desc: "Documents are processed entirely on your own infrastructure — never sent to a third party.",
    icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  },
  {
    title: "Zero data retention",
    desc: "Files are handled in memory and discarded the moment processing completes.",
    icon: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  },
  {
    title: "Built for scale",
    desc: "Batch operations and large files handled efficiently for high-volume teams.",
    icon: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  },
  {
    title: "Open & auditable",
    desc: "Built on proven open-source PDF engines with a transparent, inspectable pipeline.",
    icon: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
  },
];
</script>

<template>
  <div class="container">
    <section class="hero">
      <span class="eyebrow">Enterprise PDF Platform</span>
      <h1>The secure document workspace for modern teams</h1>
      <p>
        Merge, split, compress, and organize PDFs at scale — processed entirely on your own
        infrastructure. No third-party uploads, no file caps, no compromises.
      </p>
      <div class="hero-actions">
        <button class="btn" @click="router.push('/merge')">Get started</button>
        <button class="btn outlined" @click="router.push('/organize')">Organize documents</button>
      </div>
    </section>

    <section class="trust-grid">
      <div v-for="t in trust" :key="t.title" class="trust-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" v-html="t.icon"></svg>
        <div>
          <strong>{{ t.title }}</strong>
          <p>{{ t.desc }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="section-title">Tools</h2>
      <div class="tool-grid">
        <div v-for="t in tools" :key="t.path" class="tool-card" @click="router.push(t.path)">
          <div class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round" v-html="t.icon"></svg>
          </div>
          <h3>{{ t.title }}</h3>
          <p>{{ t.desc }}</p>
          <span class="card-link">Open tool →</span>
        </div>
      </div>
    </section>

    <footer class="site-footer">
      <span><strong>merge<span class="accent">IT</span></strong> — self-hosted PDF platform</span>
      <span>Processed on-premise · No data leaves your server</span>
    </footer>
  </div>
</template>
