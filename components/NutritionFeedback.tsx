import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

function omitMarkdownNode<T extends ExtraProps>(props: T): Omit<T, "node"> {
  const cleaned = { ...props };
  Reflect.deleteProperty(cleaned, "node");
  return cleaned;
}

function isExternalHref(href: string | undefined): boolean {
  if (!href) return false;
  return /^(https?:)?\/\//i.test(href);
}

const markdownComponents: Components = {
  h1: (props) => (
    <h1
      {...omitMarkdownNode(props)}
      className="font-heading mt-6 first:mt-0 mb-3 text-2xl font-bold leading-snug tracking-[-0.02em] text-[var(--ink)] sm:text-[1.65rem]"
    />
  ),
  h2: (props) => (
    <h2
      {...omitMarkdownNode(props)}
      className="font-heading mt-7 first:mt-0 mb-2.5 text-lg font-bold leading-snug tracking-[-0.015em] text-[var(--ink)] sm:text-xl"
    />
  ),
  h3: (props) => (
    <h3
      {...omitMarkdownNode(props)}
      className="font-heading mt-5 first:mt-0 mb-2 text-base font-semibold leading-snug text-[var(--ink)]"
    />
  ),
  p: (props) => (
    <p
      {...omitMarkdownNode(props)}
      className="mb-4 last:mb-0 text-[15.5px] leading-[1.7] text-[var(--ink-secondary)] break-words sm:text-base"
    />
  ),
  ul: (props) => (
    <ul
      {...omitMarkdownNode(props)}
      className="nutrition-stagger-list my-3.5 list-disc space-y-2 pl-5 text-[var(--ink-secondary)] marker:text-[var(--accent)] [&_ul]:mt-2 [&_ul]:mb-1 [&_ul]:list-[circle] [&_ol]:mt-2 [&_ol]:mb-1"
    />
  ),
  ol: (props) => (
    <ol
      {...omitMarkdownNode(props)}
      className="nutrition-stagger-list my-3.5 list-decimal space-y-2 pl-5 text-[var(--ink-secondary)] marker:font-semibold marker:text-[var(--accent)] [&_ol]:mt-2 [&_ol]:mb-1 [&_ul]:mt-2 [&_ul]:mb-1"
    />
  ),
  li: (props) => (
    <li
      {...omitMarkdownNode(props)}
      className="pl-1 text-[15.5px] leading-[1.65] break-words sm:text-base [&_input[type='checkbox']]:mr-2 [&_input[type='checkbox']]:align-middle [&_input[type='checkbox']]:accent-[var(--accent)]"
    />
  ),
  strong: (props) => (
    <strong
      {...omitMarkdownNode(props)}
      className="font-semibold text-[var(--ink)]"
    />
  ),
  em: (props) => (
    <em
      {...omitMarkdownNode(props)}
      className="italic text-[var(--ink)]"
    />
  ),
  table: (props) => (
    <div className="nutrition-scroll-x my-5 w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <table
        {...omitMarkdownNode(props)}
        className="w-full min-w-[440px] border-collapse text-left text-sm tabular-nums"
      />
    </div>
  ),
  thead: (props) => (
    <thead
      {...omitMarkdownNode(props)}
      className="border-b border-[var(--border)] bg-[var(--surface-muted)]"
    />
  ),
  tbody: (props) => (
    <tbody
      {...omitMarkdownNode(props)}
      className="divide-y divide-[var(--border-subtle)]"
    />
  ),
  tr: (props) => (
    <tr
      {...omitMarkdownNode(props)}
      className="transition-colors duration-150 hover:bg-[var(--surface-hover)]"
    />
  ),
  th: (props) => (
    <th
      {...omitMarkdownNode(props)}
      className="px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--ink-secondary)] whitespace-nowrap"
    />
  ),
  td: (props) => (
    <td
      {...omitMarkdownNode(props)}
      className="px-3.5 py-2.5 align-top text-sm text-[var(--ink)]"
    />
  ),
  blockquote: (props) => (
    <blockquote
      {...omitMarkdownNode(props)}
      className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-[15px] leading-[1.65] text-[var(--ink-secondary)] [&_p]:mb-0"
    />
  ),
  pre: (props) => (
    <pre
      {...omitMarkdownNode(props)}
      className="nutrition-scroll-x my-4 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--code-bg)] p-4 font-mono text-[13.5px] leading-relaxed text-[var(--code-ink)] [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit [&_code]:rounded-none"
    />
  ),
  code: (props) => (
    <code
      {...omitMarkdownNode(props)}
      className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--ink)] break-words"
    />
  ),
  hr: (props) => (
    <hr
      {...omitMarkdownNode(props)}
      className="my-6 h-px border-0 bg-[var(--border)]"
    />
  ),
  a: (props) => {
    const cleanProps = omitMarkdownNode(props);
    const external = isExternalHref(cleanProps.href);

    return (
      <a
        {...cleanProps}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className="rounded-sm font-medium text-[var(--accent)] underline decoration-[var(--accent-underline)] underline-offset-3 transition-colors duration-150 hover:text-[var(--accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      />
    );
  },
};

export interface NutritionFeedbackProps {
  markdown: string;
  className?: string;
}

export function NutritionFeedback({
  markdown,
  className = "",
}: NutritionFeedbackProps) {
  return (
    <div
      className={`nutrition-prose max-w-[65ch] text-[var(--ink)] ${className}`.trim()}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
