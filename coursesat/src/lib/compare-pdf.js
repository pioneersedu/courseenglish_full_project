import { getBackendOrigin, getImageUrl } from "@/lib/api";
import { formatPriceAmount, isCurrencyAfterAmount } from "@/lib/format-currency";
import {
  getCompareCardTitle,
  getCompareLocation,
  getCompareTotalAmount,
} from "@/lib/student-compare";
import { prepareSarInvoiceIcons, sarInlineIconHtml } from "@/lib/sar-icon-inline";

const LANDSCAPE_WIDTH_PX = 1122;

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveCompareAssetUrl(path) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;

  const resolved = getImageUrl(trimmed) || trimmed;

  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    const storageIndex = resolved.indexOf("/storage/");
    if (storageIndex !== -1 && typeof window !== "undefined") {
      return `${window.location.origin}${resolved.slice(storageIndex)}`;
    }
    return resolved;
  }

  if (resolved.startsWith("/storage/")) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${resolved}`;
    }
    return `${getBackendOrigin()}${resolved}`;
  }

  if (typeof window !== "undefined") {
    return `${window.location.origin}${resolved.startsWith("/") ? resolved : `/${resolved}`}`;
  }

  return resolved;
}

async function fetchAsDataUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:")) return url;

  try {
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) return "";
    const blob = await response.blob();
    if (!blob.size) return "";

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

function waitForDocumentImages(doc) {
  const images = Array.from(doc?.querySelectorAll("img") ?? []);
  return Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
    ),
  );
}

function waitForDocumentFonts(doc) {
  const fonts = doc?.fonts;
  if (!fonts?.ready) return Promise.resolve();
  return fonts.ready.catch(() => undefined);
}

function formatComparePriceHtml(amount, currency, language, sarIcons, { total = false } = {}) {
  const formatted = formatPriceAmount(amount);
  if (formatted == null) return "—";

  const code = String(currency || "SAR").toUpperCase();
  const after = isCurrencyAfterAmount(language);
  const color = total ? "#0070CD" : "#102233";

  if (code === "SAR") {
    const iconSrc = sarIcons?.sarIconBlack;
    const iconHtml = iconSrc
      ? `<img src="${iconSrc}" alt="" style="height:14px;width:auto;display:inline-block;vertical-align:middle;" />`
      : sarInlineIconHtml(null, 14);
    const amountHtml = `<span style="font-weight:${total ? 700 : 600};color:${color}">${formatted}</span>`;
    return after
      ? `<span style="display:inline-flex;align-items:center;gap:4px;direction:rtl">${amountHtml}${iconHtml}</span>`
      : `<span style="display:inline-flex;align-items:center;gap:4px">${iconHtml}${amountHtml}</span>`;
  }

  if (code === "GBP") {
    const text = after ? `${formatted} £` : `£${formatted}`;
    return `<span style="font-weight:${total ? 700 : 600};color:${color}">${esc(text)}</span>`;
  }

  const text = after ? `${formatted} ${code}` : `${code} ${formatted}`;
  return `<span style="font-weight:${total ? 700 : 600};color:${color}">${esc(text)}</span>`;
}

function resolveRowCellHtml(row, item, language, currency, sarIcons) {
  if (!item) return "";
  if (row.isPrice) {
    return formatComparePriceHtml(row.getAmount(item), currency, language, sarIcons, { total: row.isTotal });
  }
  return esc(row.value(item));
}

function renderCardImage(imageSrc, title) {
  if (imageSrc && imageSrc.startsWith("data:")) {
    return `<img src="${esc(imageSrc)}" alt="${esc(title)}" style="width:100%;height:100%;object-fit:cover;display:block;" />`;
  }

  return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#dbeafe,#eff6ff);color:#64748B;font-size:12px;font-weight:600;">${esc(title)}</div>`;
}

export function buildComparePdfHtml({
  items = [],
  rows = [],
  heading = "Compare",
  sectionLabel = "Compare institutes",
  language = "en",
  direction = "ltr",
  currency = "SAR",
  inlineImages = {},
  sarIcons = {},
}) {
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const cols = Math.max(items.length, 1);
  const gridCols = `repeat(${cols}, minmax(0, 1fr))`;
  const pagePadding = "20px 24px";
  const pageWidthPx = Math.min(LANDSCAPE_WIDTH_PX, 48 + cols * 250 + Math.max(0, cols - 1) * 16);

  const cardsHtml = items
    .map((item, index) => {
      const course = item.course || {};
      const title = getCompareCardTitle(course, isArabic);
      const location = getCompareLocation(course, isArabic);
      const imageSrc = inlineImages[index] || "";
      const totalHtml = formatComparePriceHtml(
        getCompareTotalAmount(item, currency),
        currency,
        language,
        sarIcons,
        { total: true },
      );

      return `<article style="border:1px solid #E5EAF0;border-radius:16px;background:#fff;overflow:hidden;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
        <div style="margin:12px;height:120px;border-radius:12px;overflow:hidden;background:#f1f5f9;">
          ${renderCardImage(imageSrc, title)}
        </div>
        <div style="padding:0 16px 16px;display:flex;flex-direction:column;gap:8px;text-align:${isRtl ? "right" : "left"};">
          <h3 style="margin:0;font-size:14px;font-weight:700;line-height:1.45;color:#102233;">${esc(title)}</h3>
          <p style="margin:0;font-size:12px;color:#64748B;">${esc(location)}</p>
          <p style="margin:0;font-size:15px;">${totalHtml}</p>
        </div>
      </article>`;
    })
    .join("");

  const tableRowsHtml = rows
    .map((row, rowIndex) => {
      const headerBg = row.isTotal ? "#EAF3FB" : "#F4F6F8";
      const bodyBg = row.isTotal ? "#F8FBFF" : "#fff";
      const cells = items
        .map((item) => {
          const content = resolveRowCellHtml(row, item, language, currency, sarIcons);
          const textColor = row.isTotal ? "#0070CD" : "#334155";
          const fontWeight = row.isTotal ? 700 : 400;
          return `<div style="font-size:13px;line-height:1.45;color:${textColor};font-weight:${fontWeight};text-align:${isRtl ? "right" : "left"};">${content || "—"}</div>`;
        })
        .join("");

      return `<div>
        <div style="padding:12px 16px;font-size:13px;font-weight:600;color:#102233;background:${headerBg};text-align:${isRtl ? "right" : "left"};">${esc(row.label)}</div>
        <div style="display:grid;grid-template-columns:${gridCols};gap:16px;padding:14px 16px;background:${bodyBg};">${cells}</div>
        ${rowIndex < rows.length - 1 ? '<div style="height:1px;background:#EEF2F6;"></div>' : ""}
      </div>`;
    })
    .join("");

  const logoSrc = inlineImages.logo || "";

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const fontBase = `${origin}/fonts/graphik-arabic`;

  return `<!doctype html>
<html lang="${language}" dir="${direction}">
<head>
<meta charset="utf-8"/>
<title>${esc(heading)}</title>
<style>
  @font-face { font-family: "Graphik Arabic"; src: url("${fontBase}/GraphikArabic-Regular.woff2") format("woff2"); font-weight: 400; font-style: normal; }
  @font-face { font-family: "Graphik Arabic"; src: url("${fontBase}/GraphikArabic-Bold.woff2") format("woff2"); font-weight: 700; font-style: normal; }
  *{box-sizing:border-box}
  html,body{width:${pageWidthPx}px;margin:0 auto;padding:0;background:#fff;color:#102233;font-family:"Graphik Arabic",sans-serif}
  .page{width:100%;padding:${pagePadding}}
</style>
</head>
<body>
  <div class="page">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:20px;flex-direction:${isRtl ? "row-reverse" : "row"};">
      <div style="flex:1;text-align:${isRtl ? "right" : "left"};">
        <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#64748B;">Course English</p>
        <h1 style="margin:0;font-size:28px;font-weight:700;color:#102233;">${esc(heading)}</h1>
        <p style="margin:8px 0 0;font-size:14px;color:#64748B;">${esc(sectionLabel)} (${items.length})</p>
      </div>
      ${logoSrc && logoSrc.startsWith("data:") ? `<img src="${esc(logoSrc)}" alt="Course English" style="height:44px;width:auto;object-fit:contain;flex-shrink:0;" />` : ""}
    </div>

    <div style="display:grid;grid-template-columns:${gridCols};gap:16px;margin-bottom:20px;width:100%;">${cardsHtml}</div>

    <div style="overflow:hidden;border:1px solid #E5EAF0;border-radius:16px;background:#fff;width:100%;">${tableRowsHtml}</div>
  </div>
</body>
</html>`;
}

async function fetchFirstCompareImage(course) {
  const candidates = [
    course?.image,
    ...(Array.isArray(course?.gallery_urls) ? course.gallery_urls : []),
    course?.logo,
    course?.school_logo,
    "/assets/hero.png",
  ].filter(Boolean);

  for (const path of candidates) {
    const dataUrl = await fetchAsDataUrl(resolveCompareAssetUrl(path));
    if (dataUrl.startsWith("data:")) {
      return dataUrl;
    }
  }

  return "";
}

async function prepareCompareInlineImages(items) {
  const [logo, ...cardImages] = await Promise.all([
    fetchAsDataUrl(resolveCompareAssetUrl("/assets/logo/logo.png")),
    ...items.map((item) => fetchFirstCompareImage(item.course || {})),
  ]);

  return {
    logo,
    ...Object.fromEntries(cardImages.map((src, index) => [index, src])),
  };
}

export async function downloadComparePdf({
  items = [],
  rows = [],
  heading = "Compare",
  sectionLabel = "Compare institutes",
  language = "en",
  direction = "ltr",
  currency = "SAR",
  filename = "compare.pdf",
} = {}) {
  if (typeof window === "undefined" || !items.length) return;

  const [{ jsPDF }, html2canvasModule, inlineImages, sarIcons] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
    prepareCompareInlineImages(items),
    prepareSarInvoiceIcons(),
  ]);

  const html2canvas = html2canvasModule.default;
  const html = buildComparePdfHtml({
    items,
    rows,
    heading,
    sectionLabel,
    language,
    direction,
    currency,
    inlineImages,
    sarIcons,
  });

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = `${Math.min(LANDSCAPE_WIDTH_PX, 48 + items.length * 250 + Math.max(0, items.length - 1) * 16 + 48)}px`;
  iframe.style.height = "1600px";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) return;

    doc.open();
    doc.write(html);
    doc.close();

    await waitForDocumentFonts(doc);
    await waitForDocumentImages(doc);

    const pageEl = doc.querySelector(".page") || doc.body;
    const contentWidth = pageEl.scrollWidth || LANDSCAPE_WIDTH_PX;
    const contentHeight = pageEl.scrollHeight || 1200;

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: contentWidth,
      height: contentHeight,
      windowWidth: contentWidth,
      windowHeight: contentHeight,
    });

    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgData = canvas.toDataURL("image/png");

    let renderWidth = pageWidth;
    let renderHeight = (canvas.height / canvas.width) * renderWidth;

    if (renderHeight > pageHeight) {
      renderHeight = pageHeight;
      renderWidth = (canvas.width / canvas.height) * renderHeight;
    }

    const xOffset = Math.max(0, (pageWidth - renderWidth) / 2);
    const yOffset = Math.max(0, (pageHeight - renderHeight) / 2);

    pdf.addImage(imgData, "PNG", xOffset, yOffset, renderWidth, renderHeight);

    const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
    pdf.save(safeName);
  } finally {
    document.body.removeChild(iframe);
  }
}
