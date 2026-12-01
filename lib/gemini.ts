import {
  ApiError,
  BlockedReason,
  createPartFromBase64,
  FinishReason,
  GoogleGenAI,
} from "@google/genai";
import type { AllowedImageMimeType } from "./nutrition-validation";

/**
 * Verified against Google AI Studio Gemini API documentation (gemini-api-guides/models/gemini-3.8-flash.md):
 * `gemini-3.8-flash` is the latest stable Gemini Flash multimodal model (1M input / 65K output tokens).
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

const GEMINI_TIMEOUT_MS = 50_000;

export const NUTRITION_SYSTEM_INSTRUCTION = `You are a friendly, practical, evidence-based AI Nutrition Coach.
When given a photo of a meal, snack, or drink (plus optional user notes), analyze what is visible and respond in clear, well-structured Markdown using this exact section order and heading levels (starting at ## so it nests cleanly under the page heading):

## Meal Summary
Briefly describe the foods, visible preparation cues (e.g., grilled, baked, sautéed, dressed), and approximate portion sizes you observe. Explicitly note up front that all calorie and macronutrient figures below are visual estimates rather than laboratory measurements.

## Estimated Nutrition Breakdown
Provide a GitHub-Flavored Markdown table with these exact columns:
| Item / Metric | Calories (kcal) | Protein (g) | Carbs (g) | Fat (g) |
Include rows for the major visible components when identifiable, followed by a final bold **Total (Estimated)** row summarizing estimated Calories, Protein, Carbs, and Fat. Use clean numeric values or tight ranges (for example \`420 kcal\`, \`32 g\`, or \`400–460 kcal\`).

## Coach Feedback
Write 2–4 concise bullet points highlighting what works well in the meal (protein adequacy, fiber, micronutrients, healthy fats) and any likely hidden calorie sources or nutrition gaps (such as cooking oils, dressings, or low fiber) in a supportive, non-judgmental tone.

## One Actionable Tip
Give **one** realistic, specific, practical tip the user could try alongside this meal or next time.

Guidelines:
- Keep the tone warm, encouraging, and human — never clinical, scolding, or prescriptive.
- State clearly that numbers are estimates based on visual inspection and can vary with hidden ingredients, oils, and exact weights.
- If the photo does not show food or beverages, or is too blurry or dark to evaluate reliably, explain that gently, omit the nutrition table rather than guessing numbers, and invite the user to try a clearer meal photo.
- Output standard Markdown only (never raw HTML tags).`;

export class NutritionServiceError extends Error {
  readonly statusCode: number;
  readonly code:
    | "MISSING_API_KEY"
    | "INVALID_API_KEY"
    | "RATE_LIMITED"
    | "SAFETY_BLOCKED"
    | "EMPTY_RESPONSE"
    | "TIMEOUT"
    | "UPSTREAM_ERROR";

  constructor(
    message: string,
    statusCode: number,
    code: NutritionServiceError["code"],
  ) {
    super(message);
    this.name = "NutritionServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new NutritionServiceError(
      "GEMINI_API_KEY is not configured on the server.",
      500,
      "MISSING_API_KEY",
    );
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim();
  return {
    apiKey,
    model: configuredModel || DEFAULT_GEMINI_MODEL,
  };
}

export interface AnalyzeMealParams {
  imageBytes: Uint8Array;
  mimeType: AllowedImageMimeType;
  notes?: string;
}

export interface AnalyzeMealResult {
  markdown: string;
  model: string;
}

const BLOCKING_FINISH_REASONS = new Set<string>([
  FinishReason.SAFETY,
  FinishReason.RECITATION,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.BLOCKLIST,
  FinishReason.SPII,
  FinishReason.IMAGE_SAFETY,
  FinishReason.IMAGE_PROHIBITED_CONTENT,
  FinishReason.IMAGE_RECITATION,
]);

export async function analyzeMealImage({
  imageBytes,
  mimeType,
  notes,
}: AnalyzeMealParams): Promise<AnalyzeMealResult> {
  const { apiKey, model } = getGeminiConfig();

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: GEMINI_TIMEOUT_MS,
    },
  });

  const base64Image = Buffer.from(imageBytes).toString("base64");
  const promptText = notes
    ? `Please analyze this meal photo and share nutritional estimates and coaching feedback.\n\nAdditional context from the user: ${notes}`
    : "Please analyze this meal photo and share nutritional estimates and coaching feedback.";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [promptText, createPartFromBase64(base64Image, mimeType)],
      config: {
        systemInstruction: NUTRITION_SYSTEM_INSTRUCTION,
        abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      },
    });

    const blockReason = response.promptFeedback?.blockReason;
    if (
      blockReason &&
      blockReason !== BlockedReason.BLOCKED_REASON_UNSPECIFIED
    ) {
      console.warn("Gemini blocked meal analysis prompt", { blockReason, model });
      throw new NutritionServiceError(
        "The AI could not analyze this photo due to content safety filters. Please try a different meal photo.",
        422,
        "SAFETY_BLOCKED",
      );
    }

    const firstCandidate = response.candidates?.[0];
    const finishReason = firstCandidate?.finishReason;

    if (finishReason && BLOCKING_FINISH_REASONS.has(finishReason)) {
      console.warn("Gemini candidate blocked", { finishReason, model });
      throw new NutritionServiceError(
        "The AI stopped generating feedback because the image or response triggered safety filters. Please try a clearer food photo.",
        422,
        "SAFETY_BLOCKED",
      );
    }

    const text = response.text?.trim();
    if (!text) {
      console.warn("Gemini returned an empty response", {
        finishReason,
        candidateCount: response.candidates?.length ?? 0,
        model,
      });
      throw new NutritionServiceError(
        "The AI returned an empty response for this photo. Please try again or upload a clearer photo.",
        502,
        "EMPTY_RESPONSE",
      );
    }

    return {
      markdown: text,
      model,
    };
  } catch (error: unknown) {
    if (error instanceof NutritionServiceError) {
      throw error;
    }

    if (error instanceof ApiError) {
      const status = error.status;
      const lowerMessage = error.message.toLowerCase();

      console.error("Gemini ApiError during meal analysis", {
        status,
        model,
        message: error.message,
      });

      if (
        status === 401 ||
        status === 403 ||
        (status === 400 &&
          (lowerMessage.includes("api key") ||
            lowerMessage.includes("api_key") ||
            lowerMessage.includes("permission")))
      ) {
        throw new NutritionServiceError(
          "The AI service rejected the server API key. Please check your GEMINI_API_KEY configuration.",
          502,
          "INVALID_API_KEY",
        );
      }

      if (status === 429) {
        throw new NutritionServiceError(
          "We're hitting AI rate limits right now. Please wait a few seconds and try again.",
          429,
          "RATE_LIMITED",
        );
      }

      if (status === 400) {
        throw new NutritionServiceError(
          "The AI couldn't process that image format or request. Please try another JPEG, PNG, or WebP photo.",
          400,
          "UPSTREAM_ERROR",
        );
      }

      if (status === 408 || status === 504) {
        throw new NutritionServiceError(
          "The AI analysis timed out. Please try again in a moment.",
          504,
          "TIMEOUT",
        );
      }

      throw new NutritionServiceError(
        "The AI nutrition service ran into a temporary error. Please try again shortly.",
        502,
        "UPSTREAM_ERROR",
      );
    }

    if (isAbortOrTimeoutError(error)) {
      console.error("Gemini request timed out or aborted", {
        model,
        name: error instanceof Error ? error.name : "UnknownError",
      });
      throw new NutritionServiceError(
        "The nutrition analysis took too long and timed out. Please try again.",
        504,
        "TIMEOUT",
      );
    }

    console.error("Unexpected error calling Gemini", {
      model,
      errorName: error instanceof Error ? error.name : typeof error,
      errorMessage: error instanceof Error ? error.message : String(error),
    });

    throw new NutritionServiceError(
      "Could not reach the AI nutrition service. Please check your connection and try again.",
      502,
      "UPSTREAM_ERROR",
    );
  }
}

function isAbortOrTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") {
    return true;
  }
  const msg = error.message.toLowerCase();
  return msg.includes("timeout") || msg.includes("aborted");
}
