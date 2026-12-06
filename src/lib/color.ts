export type RGB = [number, number, number];

export const FALLBACK_COLOR: RGB = [56, 150, 220];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

/** Определяет основной (самый выразительный) цвет обложки через скрытый Canvas. */
export async function extractDominantColor(src: string): Promise<RGB> {
  if (!src) return FALLBACK_COLOR;
  try {
    const img = await loadImage(src);
    const size = 48;
    const canvas = document.createElement("canvas"); // скрытый, в DOM не добавляется
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return FALLBACK_COLOR;
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const BINS = 24;
    const bins = Array.from({ length: BINS }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let allR = 0;
    let allG = 0;
    let allB = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 125) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      allR += r;
      allG += g;
      allB += b;
      count++;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const v = max / 255;
      const s = max === 0 ? 0 : (max - min) / max;
      let h = 0;
      const d = max - min;
      if (d > 0) {
        if (max === r) h = ((g - b) / d) % 6;
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
        if (h < 0) h += 360;
      }
      const weight = s * s * (0.25 + v) * (v < 0.12 ? 0.1 : 1) + 0.001;
      const bin = bins[Math.min(BINS - 1, Math.floor((h / 360) * BINS))];
      bin.w += weight;
      bin.r += r * weight;
      bin.g += g * weight;
      bin.b += b * weight;
    }

    if (count === 0) return FALLBACK_COLOR;
    let best = bins[0];
    for (const b of bins) if (b.w > best.w) best = b;

    let rgb: RGB;
    if (best.w < 0.5) {
      rgb = [allR / count, allG / count, allB / count];
    } else {
      rgb = [best.r / best.w, best.g / best.w, best.b / best.w];
    }
    // подтягиваем яркость, чтобы свечение было заметным
    const mx = Math.max(...rgb);
    if (mx < 150) {
      const k = 150 / Math.max(mx, 1);
      rgb = [rgb[0] * k, rgb[1] * k, rgb[2] * k];
    }
    return [Math.min(255, Math.round(rgb[0])), Math.min(255, Math.round(rgb[1])), Math.min(255, Math.round(rgb[2]))];
  } catch {
    return FALLBACK_COLOR;
  }
}

function mix(c: RGB, k: number): string {
  return `rgb(${Math.round(c[0] * k)}, ${Math.round(c[1] * k)}, ${Math.round(c[2] * k)})`;
}

/** Радиальный градиент: яркое свечение в центре → глубокий чёрный #05070a по краям и углам. */
export function glowGradient(c: RGB): string {
  return `radial-gradient(ellipse 85% 75% at 50% 30%, ${mix(c, 0.95)} 0%, ${mix(c, 0.62)} 18%, ${mix(c, 0.32)} 38%, ${mix(c, 0.12)} 58%, #05070a 82%)`;
}

/** Уменьшает загруженное изображение и возвращает dataURL (чтобы уместиться в localStorage). */
export function fileToCover(file: File, maxW = 640, maxH = 860): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("bad image"));
      img.onload = () => {
        const k = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * k));
        const h = Math.max(1, Math.round(img.height * k));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no ctx"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
