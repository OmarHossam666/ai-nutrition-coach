"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { NutritionFeedback } from "./NutritionFeedback";
import {
  AlertIcon,
  CarbsIcon,
  CloseIcon,
  CopyIcon,
  FatIcon,
  FlameIcon,
  LeafIcon,
  ProteinIcon,
  RefreshIcon,
  UploadPhotoIcon,
} from "./NutritionIcons";
import {
  extractMacroSummary,
  formatBytes,
  isAllowedImageMimeType,
  MAX_IMAGE_BYTES,
  MAX_MEAL_NOTES_LENGTH,
} from "@/lib/nutrition-validation";

type AnalysisStatus = "idle" | "loading" | "success" | "error";

interface AnalysisResult {
  markdown: string;
  model: string;
}

export function NutritionCoachApp() {
  const fileInputId = useId();
  const notesInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [copied, setCopied] = useState(false);

  const replaceSelectedFile = useCallback((file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const macroSummary = useMemo(
    () => (result ? extractMacroSummary(result.markdown) : null),
    [result],
  );

  const validateAndSelectFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;

      abortControllerRef.current?.abort();

      if (!isAllowedImageMimeType(file.type)) {
        replaceSelectedFile(null);
        setResult(null);
        setStatus("error");
        setErrorMessage(
          `Unsupported file format (${file.type || "unknown"}). Please upload a JPEG, PNG, or WebP meal photo.`,
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      if (file.size === 0) {
        replaceSelectedFile(null);
        setResult(null);
        setStatus("error");
        setErrorMessage(
          "That file appears to be empty. Please choose another photo.",
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      if (file.size > MAX_IMAGE_BYTES) {
        replaceSelectedFile(null);
        setResult(null);
        setStatus("error");
        setErrorMessage(
          `Photo is too large (${formatBytes(file.size)}). Please choose a JPEG, PNG, or WebP image under ${formatBytes(MAX_IMAGE_BYTES)}.`,
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      replaceSelectedFile(file);
      setResult(null);
      setErrorMessage(null);
      setCopied(false);
      setStatus("idle");
    },
    [replaceSelectedFile],
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    validateAndSelectFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    validateAndSelectFile(file);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    replaceSelectedFile(null);
    setNotes("");
    setResult(null);
    setErrorMessage(null);
    setCopied(false);
    setStatus("idle");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const runAnalysis = useCallback(async () => {
    if (!selectedFile) {
      setStatus("error");
      setErrorMessage("Please upload a meal photo before running an analysis.");
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStatus("loading");
    setErrorMessage(null);
    setCopied(false);

    const formData = new FormData();
    formData.append("image", selectedFile);
    if (notes.trim()) {
      formData.append("notes", notes.trim());
    }

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as {
        markdown?: string;
        model?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.markdown) {
        setResult(null);
        setStatus("error");
        setErrorMessage(
          payload?.error ||
            "We couldn't analyze this meal photo right now. Please try again.",
        );
        return;
      }

      setResult({
        markdown: payload.markdown,
        model: payload.model || "gemini-3.8-flash",
      });
      setStatus("success");
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setResult(null);
      setStatus("error");
      setErrorMessage(
        "Network error while sending your meal photo. Check your connection and try again.",
      );
    }
  }, [notes, selectedFile]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runAnalysis();
  };

  const handleCopyMarkdown = async () => {
    if (!result?.markdown) return;
    try {
      await navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(320px,400px)_1fr] lg:gap-8">
      <section
        aria-labelledby="meal-upload-heading"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="meal-upload-heading"
              className="font-heading text-xl font-bold tracking-[-0.015em] text-[var(--ink)]"
            >
              Meal Photo
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Snap or upload a photo of your plate, bowl, or drink.
            </p>
          </div>
          {selectedFile ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
              Clear
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />

            {previewUrl && selectedFile ? (
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
                  <Image
                    src={previewUrl}
                    alt={`Selected meal photo: ${selectedFile.name}`}
                    fill
                    unoptimized
                    sizes="(max-width: 1023px) 100vw, 400px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                  <span className="truncate font-medium text-[var(--ink)] max-w-[220px]">
                    {selectedFile.name}
                  </span>
                  <span className="tabular-nums text-[var(--ink-muted)]">
                    {formatBytes(selectedFile.size)}
                  </span>
                </div>
                <label
                  htmlFor={fileInputId}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--surface-muted)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]"
                >
                  Choose a different photo
                </label>
              </div>
            ) : (
              <label
                htmlFor={fileInputId}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-8 text-center transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)] ${
                  isDragging
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)] shadow-xs">
                  <UploadPhotoIcon className="h-7 w-7" />
                </span>
                <span className="mt-3.5 text-sm font-semibold text-[var(--ink)]">
                  Click to upload or drag a photo here
                </span>
                <span className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  JPEG, PNG, or WebP up to {formatBytes(MAX_IMAGE_BYTES)}
                </span>
              </label>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={notesInputId}
                className="text-sm font-medium text-[var(--ink)]"
              >
                Meal notes{" "}
                <span className="font-normal text-[var(--ink-muted)]">
                  (optional)
                </span>
              </label>
              <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                {notes.length}/{MAX_MEAL_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id={notesInputId}
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value.slice(0, MAX_MEAL_NOTES_LENGTH))
              }
              rows={2}
              maxLength={MAX_MEAL_NOTES_LENGTH}
              placeholder="e.g., grilled in 1 tbsp olive oil, half portion of rice, no dressing"
              className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors duration-150 focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)]"
            />
          </div>

          <button
            type="submit"
            disabled={status === "loading"}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <LeafIcon className="h-4 w-4" />
            {status === "loading" ? "Analyzing meal..." : "Analyze meal"}
          </button>
        </form>
      </section>

      <section
        aria-labelledby="coach-results-heading"
        aria-live="polite"
        aria-busy={status === "loading"}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <h2
            id="coach-results-heading"
            className="font-heading text-xl font-bold tracking-[-0.015em] text-[var(--ink)]"
          >
            Nutrition Coaching
          </h2>

          {status === "success" && result ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <CopyIcon className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy Markdown"}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <RefreshIcon className="h-3.5 w-3.5" />
                New meal
              </button>
            </div>
          ) : null}
        </div>

        {status === "idle" ? (
          <div className="py-6 sm:py-7">
            <p className="max-w-[60ch] text-[15.5px] leading-[1.7] text-[var(--ink-secondary)]">
              Upload a photo of any meal, snack, or drink to receive structured
              calorie and macronutrient estimates along with practical coaching.
            </p>

            <ul className="mt-6 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              <li className="flex items-start gap-3.5 py-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--macro-cal-bg)] text-[var(--macro-cal-ink)]">
                  <FlameIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Meal Summary &amp; Calorie Estimate
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Identifies visible ingredients, cooking methods, and rough
                    portion sizes.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5 py-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--macro-pro-bg)] text-[var(--macro-pro-ink)]">
                  <ProteinIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Protein, Carbs &amp; Fat Breakdown Table
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Itemized estimates and totals for calories and each macro.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5 py-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <LeafIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Coach Feedback &amp; One Actionable Tip
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Supportive highlights on balance plus one realistic next-step
                    upgrade.
                  </p>
                </div>
              </li>
            </ul>

            <p className="mt-5 text-xs leading-relaxed text-[var(--ink-muted)]">
              Tip: Overhead or slightly angled daylight photos with all items
              visible give the clearest estimates. Hidden oils and sauces can
              shift totals, so add short meal notes if helpful.
            </p>
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="space-y-6 py-6" aria-label="Analyzing meal photo">
            <p className="text-sm font-medium text-[var(--ink-secondary)]">
              Inspecting ingredients, portions, and macronutrients...
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="nutrition-shimmer h-16 rounded-xl" />
              <div className="nutrition-shimmer h-16 rounded-xl" />
              <div className="nutrition-shimmer h-16 rounded-xl" />
              <div className="nutrition-shimmer h-16 rounded-xl" />
            </div>

            <div className="space-y-3">
              <div className="nutrition-shimmer h-5 w-40 rounded-md" />
              <div className="nutrition-shimmer h-4 w-full rounded-md" />
              <div className="nutrition-shimmer h-4 w-5/6 rounded-md" />
            </div>

            <div className="nutrition-shimmer h-36 w-full rounded-xl" />

            <div className="space-y-2.5">
              <div className="nutrition-shimmer h-5 w-36 rounded-md" />
              <div className="nutrition-shimmer h-4 w-11/12 rounded-md" />
              <div className="nutrition-shimmer h-4 w-4/5 rounded-md" />
            </div>
          </div>
        ) : null}

        {status === "error" && errorMessage ? (
          <div
            role="alert"
            className="nutrition-fade-in my-6 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-4 text-[var(--error-ink)] sm:p-5"
          >
            <div className="flex items-start gap-3">
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  Could not complete meal analysis
                </p>
                <p className="mt-1 text-sm leading-relaxed">{errorMessage}</p>
                {selectedFile ? (
                  <button
                    type="button"
                    onClick={() => void runAnalysis()}
                    className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--error-border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <RefreshIcon className="h-3.5 w-3.5" />
                    Try again
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {status === "success" && result ? (
          <div className="nutrition-fade-in pt-5">
            {macroSummary ? (
              <div
                aria-label="Estimated nutrition totals"
                className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
              >
                <div className="rounded-xl border border-[var(--macro-cal-border)] bg-[var(--macro-cal-bg)] px-3.5 py-2.5 text-[var(--macro-cal-ink)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <FlameIcon className="h-4 w-4 shrink-0" />
                    <span>Calories</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {macroSummary.calories}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--macro-pro-border)] bg-[var(--macro-pro-bg)] px-3.5 py-2.5 text-[var(--macro-pro-ink)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <ProteinIcon className="h-4 w-4 shrink-0" />
                    <span>Protein</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {macroSummary.protein}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--macro-carb-border)] bg-[var(--macro-carb-bg)] px-3.5 py-2.5 text-[var(--macro-carb-ink)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <CarbsIcon className="h-4 w-4 shrink-0" />
                    <span>Carbs</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {macroSummary.carbs}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--macro-fat-border)] bg-[var(--macro-fat-bg)] px-3.5 py-2.5 text-[var(--macro-fat-ink)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <FatIcon className="h-4 w-4 shrink-0" />
                    <span>Fat</span>
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {macroSummary.fat}
                  </p>
                </div>
              </div>
            ) : null}

            <NutritionFeedback markdown={result.markdown} />

            <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-muted)]">
              <span>
                Visual estimate only (not medical advice). Model:{" "}
                <code className="font-mono text-[var(--ink-secondary)]">
                  {result.model}
                </code>
              </span>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
