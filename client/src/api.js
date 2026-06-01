import JSZip from "jszip";

// Thin wrapper around the backend PDF API. Each call posts multipart form data
// and returns a Blob (the resulting PDF) plus any useful response headers.

async function postForm(endpoint, formData) {
  const res = await fetch(`/api/pdf/${endpoint}`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    // The backend sends JSON errors; surface the message to the UI.
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data.error) message = data.error;
    } catch {
      /* non-JSON error body — keep default message */
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  return { blob, headers: res.headers };
}

export function mergePdfs(files) {
  const fd = new FormData();
  files.forEach((f) => fd.append("files", f));
  return postForm("merge", fd);
}

export function splitPdf(file, ranges) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("ranges", ranges);
  return postForm("split", fd);
}

export function compressPdf(file, quality) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("quality", quality);
  return postForm("compress", fd);
}

// Build an output filename from the original: "report.pdf" -> "report_merged.pdf".
export function withSuffix(originalName, suffix) {
  const base = (originalName || "document").replace(/\.pdf$/i, "");
  return `${base}_${suffix}.pdf`;
}

export function organizePdf(files, order) {
  const fd = new FormData();
  files.forEach((f) => fd.append("files", f));
  fd.append("order", JSON.stringify(order));
  return postForm("organize", fd);
}

// Bundle several named blobs into a single .zip Blob for one-click download.
export async function zipBlobs(entries) {
  const zip = new JSZip();
  for (const { name, blob } of entries) {
    zip.file(name, blob);
  }
  return zip.generateAsync({ type: "blob" });
}

// Trigger a browser download for a returned Blob.
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
