"use client";

import { buildApiUrl } from "@/lib/api";

/**
 * Download an authenticated file (PDF) from the API and trigger a browser save.
 */
export async function downloadAuthFile(path, filename) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const url = buildApiUrl(normalized);

  const headers = { Accept: "application/pdf, application/octet-stream, */*" };

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("auth_token");
    const tokenType = localStorage.getItem("auth_token_type") || "Bearer";
    if (token) {
      headers.Authorization = `${tokenType} ${token}`;
    }
  }

  const response = await fetch(url, { headers, cache: "no-store" });

  if (!response.ok) {
    const json = await response.json().catch(() => ({}));
    throw new Error(json?.message || `Download failed (${response.status})`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
