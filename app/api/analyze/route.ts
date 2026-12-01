import { NextResponse } from "next/server";
import { analyzeMealImage, NutritionServiceError } from "@/lib/gemini";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  detectImageMimeFromBytes,
  formatBytes,
  isAllowedImageMimeType,
  MAX_IMAGE_BYTES,
  MAX_MEAL_NOTES_LENGTH,
  normalizeImageMimeType,
} from "@/lib/nutrition-validation";

// Cache Components requires the default Node.js runtime and forbids exporting `runtime`.
export const maxDuration = 60;

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        error:
          "Please submit your meal photo using multipart form data.",
      },
      { status: 400 },
    );
  }

  const uploadedEntry = formData.get("image");
  if (!(uploadedEntry instanceof File) || uploadedEntry.size === 0) {
    return NextResponse.json(
      {
        error: "Please select a food photo (JPEG, PNG, or WebP) before analyzing.",
      },
      { status: 400 },
    );
  }

  if (uploadedEntry.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      {
        error: `Image is too large (${formatBytes(uploadedEntry.size)}). Please upload a photo under ${formatBytes(MAX_IMAGE_BYTES)}.`,
      },
      { status: 413 },
    );
  }

  const normalizedMime = normalizeImageMimeType(uploadedEntry.type);
  if (!isAllowedImageMimeType(normalizedMime)) {
    return NextResponse.json(
      {
        error: `Unsupported file type (${uploadedEntry.type || "unknown"}). Please upload a JPEG, PNG, or WebP image (${ALLOWED_IMAGE_MIME_TYPES.join(", ")}).`,
      },
      { status: 415 },
    );
  }

  const arrayBuffer = await uploadedEntry.arrayBuffer();
  const imageBytes = new Uint8Array(arrayBuffer);

  if (imageBytes.byteLength === 0 || imageBytes.byteLength > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      {
        error: `Image must be between 1 byte and ${formatBytes(MAX_IMAGE_BYTES)}.`,
      },
      { status: 400 },
    );
  }

  const detectedMime = detectImageMimeFromBytes(imageBytes);
  if (!detectedMime) {
    return NextResponse.json(
      {
        error:
          "This file doesn't appear to be a valid JPEG, PNG, or WebP image. Please try another photo.",
      },
      { status: 415 },
    );
  }

  if (detectedMime !== normalizedMime) {
    return NextResponse.json(
      {
        error:
          "The file content doesn't match its declared image type. Please re-export or choose a valid JPEG, PNG, or WebP photo.",
      },
      { status: 415 },
    );
  }

  const rawNotes = formData.get("notes");
  const notes =
    typeof rawNotes === "string"
      ? rawNotes.trim().slice(0, MAX_MEAL_NOTES_LENGTH)
      : undefined;

  try {
    const result = await analyzeMealImage({
      imageBytes,
      mimeType: detectedMime,
      notes: notes || undefined,
    });

    return NextResponse.json(
      {
        markdown: result.markdown,
        model: result.model,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    if (error instanceof NutritionServiceError) {
      if (error.code === "MISSING_API_KEY") {
        console.error(error.message);
        return NextResponse.json(
          {
            error:
              "Nutrition analysis is unavailable right now because the server API key is not configured.",
          },
          { status: error.statusCode },
        );
      }

      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Unexpected error in /api/analyze", {
      errorName: error instanceof Error ? error.name : typeof error,
    });

    return NextResponse.json(
      {
        error:
          "Something went wrong while analyzing your meal. Please try again.",
      },
      { status: 500 },
    );
  }
}
