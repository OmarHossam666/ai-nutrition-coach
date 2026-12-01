import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function BrandBowlLeafIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M4 12h16a8 8 0 0 1-16 0Z" />
      <path d="M8.5 20h7" />
      <path d="M12 12c0-4 2.5-7 6.5-7.5-.5 4-3 6.5-6.5 7.5Z" />
      <path d="M12 12c0-2.5-1.5-4.5-4-5" />
    </svg>
  );
}

export function LeafIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M19.5 4.5C12.5 4.5 6 8.5 5 16.5c6.5 1 13.5-3 14.5-12Z" />
      <path d="M5 19.5c2-4 5.5-7.5 10.5-10.5" />
    </svg>
  );
}

export function FlameIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12 3.2c1.8 3 4.8 5.2 4.8 9.2a4.8 4.8 0 1 1-9.6 0c0-1.7.7-3.4 1.8-4.7.2 1.4.9 2.2 1.8 2.6-.2-2.4.1-4.8 1.2-7.1Z" />
    </svg>
  );
}

export function ProteinIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12 3.5 18.5 7.25v7.5L12 18.5l-6.5-3.75v-7.5L12 3.5Z" />
      <circle cx="12" cy="11" r="2.5" />
      <path d="M12 18.5v2.5" />
    </svg>
  );
}

export function CarbsIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12 20.5V5.5" />
      <path d="M12 7.5c-2.5 0-4.2-1.4-4.5-3.5 2.4.2 4.2 1.4 4.5 3.5Z" />
      <path d="M12 11.5c-2.8 0-4.7-1.4-5-3.7 2.6.2 4.5 1.5 5 3.7Z" />
      <path d="M12 15.5c-2.8 0-4.7-1.4-5-3.7 2.6.2 4.5 1.5 5 3.7Z" />
      <path d="M12 7.5c2.5 0 4.2-1.4 4.5-3.5-2.4.2-4.2 1.4-4.5 3.5Z" />
      <path d="M12 11.5c2.8 0 4.7-1.4 5-3.7-2.6.2-4.5 1.5-5 3.7Z" />
      <path d="M12 15.5c2.8 0 4.7-1.4 5-3.7-2.6.2-4.5 1.5-5 3.7Z" />
    </svg>
  );
}

export function FatIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12 3.5c3.4 4.3 6 7.8 6 11a6 6 0 1 1-12 0c0-3.2 2.6-6.7 6-11Z" />
      <path d="M9.5 14.8a2.7 2.7 0 0 0 2.7 2.7" />
    </svg>
  );
}

export function UploadPhotoIcon({ className = "h-8 w-8", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="3.5" y="5.5" width="17" height="14" rx="3" />
      <circle cx="9" cy="10.5" r="1.5" />
      <path d="m6 17 4.2-4.2a1.2 1.2 0 0 1 1.7 0L15 16" />
      <path d="m14.5 14.5 1.6-1.6a1.2 1.2 0 0 1 1.7 0L20.5 15.6" />
    </svg>
  );
}

export function AlertIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <circle cx="12" cy="16.2" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function RefreshIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

export function CloseIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </svg>
  );
}

export function CopyIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
