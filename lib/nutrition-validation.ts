export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB (~13.3 MB base64, within Gemini's 20 MB inline limit)
export const MAX_MEAL_NOTES_LENGTH = 280;

export function normalizeImageMimeType(mimeType: string): string {
  const lower = mimeType.trim().toLowerCase();
  if (lower === "image/jpg") return "image/jpeg";
  return lower;
}

export function isAllowedImageMimeType(
  mimeType: string,
): mimeType is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(
    normalizeImageMimeType(mimeType),
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Inspects leading file bytes so spoofed MIME headers (e.g. a text file renamed
 * to .jpg) are rejected before base64 encoding or sending to Gemini.
 */
export function detectImageMimeFromBytes(
  bytes: Uint8Array,
): AllowedImageMimeType | null {
  if (bytes.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export interface MacroSummary {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

/**
 * Extracts total macro badges from the Markdown table when present.
 * Returns null if the response doesn't include a recognizable totals row
 * (for example, when the model notes the image isn't food).
 */
export function extractMacroSummary(markdown: string): MacroSummary | null {
  const lines = markdown.split(/\r?\n/);

  let caloriesCol = -1;
  let proteinCol = -1;
  let carbsCol = -1;
  let fatCol = -1;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith("|")) continue;

    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim().replace(/\*\*/g, ""));

    if (cells.length < 4) continue;

    if (caloriesCol === -1) {
      const lower = cells.map((c) => c.toLowerCase());
      const cIdx = lower.findIndex((c) => c.includes("calorie") || c.includes("kcal"));
      const pIdx = lower.findIndex((c) => c.includes("protein"));
      const cbIdx = lower.findIndex((c) => c.includes("carb"));
      const fIdx = lower.findIndex((c) => c.includes("fat"));

      if (cIdx !== -1 && pIdx !== -1 && cbIdx !== -1 && fIdx !== -1) {
        caloriesCol = cIdx;
        proteinCol = pIdx;
        carbsCol = cbIdx;
        fatCol = fIdx;
      }
      continue;
    }

    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;

    const label = (cells[0] ?? "").toLowerCase();
    if (label.includes("total")) {
      const cal = cleanMacroCell(cells[caloriesCol], "kcal");
      const pro = cleanMacroCell(cells[proteinCol], "g");
      const carb = cleanMacroCell(cells[carbsCol], "g");
      const fat = cleanMacroCell(cells[fatCol], "g");

      if (cal && pro && carb && fat) {
        return { calories: cal, protein: pro, carbs: carb, fat };
      }
    }
  }

  return null;
}

function cleanMacroCell(raw: string | undefined, unit: "kcal" | "g"): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[`*_~]/g, "").trim();
  if (!/\d/.test(cleaned)) return null;
  const lower = cleaned.toLowerCase();
  if (lower.includes(unit)) return cleaned;
  return `${cleaned} ${unit}`;
}
