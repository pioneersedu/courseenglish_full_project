export const SAR_ICON_PATH_MAIN =
  "M307.7,0c0,1.5,0,3,0,4.5c0,74.5,0,149.1,0,223.7c0,4.2,0,4.2,4.2,3.4c15.2-3,30.5-6.3,45.8-9.2c2.9-0.5,3-1.9,3-4.1c0-49.3,0-98.5-0.1-147.8c0-2.2,0.6-3.9,2.1-5.6c13.6-15.2,29.5-28.2,47.6-38.3c3.3-1.9,3.4-1.8,3.4,1.9c0,59.4,0,118.7,0,178.1c0,4.4,0,4.4,4.4,3.6c41.1-8.4,82.2-16.7,123.3-25.1c4.7-0.9,4.7-1.1,4.2,3.7c-2.1,16.6-6.7,32.6-13.6,47.9c-0.8,1.8-2,2.6-4,3c-37,7.5-73.9,14.9-110.9,22.4c-2.6,0.5-3.5,1.5-3.5,4.1c0.1,14.9,0.1,29.7,0.1,44.7c0,3.8,0,3.8,4.1,3c41.6-8.5,83.2-16.9,124.7-25.4c3.9-0.7,3.7-0.8,3.3,3c-2.1,16.8-6.7,33-13.8,48.7c-0.9,1.9-2,2.8-4.2,3.3c-54.7,11-109.2,22.2-163.9,33.3c-3.2,0.6-3.3-0.5-3.3-2.8c0-32.1,0-64.1,0.1-96.3c0-3-0.6-3.9-4-3.2c-15.4,3.3-30.9,6.4-46.4,9.5c-2.4,0.5-2.8,1.7-2.8,3.7c0.1,17.8,0,35.4,0.1,53.2c0,6.1-1.8,11.6-5.4,16.6c-8.4,11.8-16.8,23.4-25,35.4c-8,11.7-18.9,18.8-33.3,21.7c-48.2,9.7-96.3,19.6-144.5,29.3c-3.9,0.7-3.7,0.7-3.2-3.2c2.1-16.7,6.7-32.8,13.5-48.3c0.9-2.1,2.2-2.9,4.4-3.4c45.4-9.1,91-18.4,136.4-27.5c3-0.6,4.1-1.6,4-4.6c-0.1-19-0.1-38-0.1-57.2c0-4.2,0-4.3-4.5-3.4c-41.7,8.5-83.4,16.9-125.1,25.4c-4.4,0.9-4.5,0.9-4-3.4c2.2-16.5,6.7-32.4,13.4-47.7c1-2.2,2.3-3.3,4.8-3.8c37.3-7.5,74.6-15,111.9-22.5c3.2-0.6,3.2-2.2,3.2-4.5c0-64.2,0-128.5-0.1-192.8c0-3.4,0.9-6,3.3-8.5c13.4-14.6,28.7-26.9,46.2-36.8c0.8-0.4,1.7-0.8,2.4-1.2C306.9-0.1,307.2,0,307.7,0z";

export const SAR_ICON_PATH_TAIL =
  "M361.1,477.5c2.2-17.3,6.7-33.6,13.8-49.3c0.9-1.9,2-2.8,4.2-3.3c51.6-10.4,103.1-20.9,154.6-31.4c3.3-0.6,6.5-1.3,9.8-2c2-0.4,2.9-0.3,2.5,2.1c-2.2,17.1-6.7,33.7-13.9,49.6c-0.9,1.9-2,2.9-4.2,3.4c-54.7,11-109.4,22.1-164,33.2C361,480.4,360.2,479.7,361.1,477.5z";

const SAR_VIEWBOX = "195 0 355 480";
const SAR_ASPECT = 350 / 480;

export function sarAccentColor(accent) {
  if (accent === "green") return "#16a34a";
  if (accent === "blue") return "#40a6e6";
  return "#102233";
}

export function sarSvgMarkup(color = "#102233", height = 18) {
  const width = Math.max(1, Math.round(height * SAR_ASPECT));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SAR_VIEWBOX}" width="${width}" height="${height}" aria-hidden="true" focusable="false"><g fill="${color}"><path d="${SAR_ICON_PATH_MAIN}"/><path d="${SAR_ICON_PATH_TAIL}"/></g></svg>`;
}

export function sarInlineIconHtml(accent = null, height = 18) {
  const color = sarAccentColor(accent);
  const width = Math.max(1, Math.round(height * SAR_ASPECT));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SAR_VIEWBOX}" width="${width}" height="${height}" aria-hidden="true" focusable="false" style="display:block;height:${height}px;width:auto;flex-shrink:0;"><g fill="${color}"><path d="${SAR_ICON_PATH_MAIN}"/><path d="${SAR_ICON_PATH_TAIL}"/></g></svg>`;
}

/** Rasterize SAR icon to PNG — html2canvas renders PNG reliably (not SVG img / CSS filters). */
export async function renderSarIconDataUrl(color = "#102233", height = 18) {
  if (typeof document === "undefined") return "";

  const width = Math.max(1, Math.round(height * SAR_ASPECT));
  const svg = sarSvgMarkup(color, height);
  const objectUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));

  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = 3;
        const padX = 2;
        const canvas = document.createElement("canvas");
        canvas.width = width * scale + padX * scale * 2;
        canvas.height = height * scale;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("");
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, padX * scale, 0, width * scale, height * scale);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve("");
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareSarInvoiceIcons() {
  const [sarIconBlack, sarIconGreen, sarIconBlue] = await Promise.all([
    renderSarIconDataUrl("#102233", 13),
    renderSarIconDataUrl("#16a34a", 13),
    renderSarIconDataUrl("#40a6e6", 13),
  ]);

  return { sarIconBlack, sarIconGreen, sarIconBlue };
}
