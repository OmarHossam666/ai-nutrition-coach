import { NutritionCoachApp } from "@/components/NutritionCoachApp";
import { BrandBowlLeafIcon } from "@/components/NutritionIcons";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3.5 px-4 py-5 sm:px-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <BrandBowlLeafIcon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-[-0.02em] text-[var(--ink)] sm:text-[1.75rem]">
              AI Nutrition Coach
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Photo-based calorie &amp; macro estimates with practical meal
              feedback.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <NutritionCoachApp />
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface)]">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-xs leading-relaxed text-[var(--ink-muted)] sm:px-6">
          Nutritional values are AI-generated visual estimates for everyday
          awareness and do not replace personalized medical or dietetic care.
        </div>
      </footer>
    </div>
  );
}
