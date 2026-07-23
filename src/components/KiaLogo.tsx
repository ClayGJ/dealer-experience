import Link from "next/link";

type KiaLogoProps = {
  className?: string;
  /** Per Kia CI: logo is Midnight Black or Polar White only — never Live Red. */
  variant?: "midnight" | "polar";
  href?: string | null;
  withWordmark?: boolean;
};

/**
 * Kia 2021 wordmark (symmetry · rhythm · rising).
 * Use only in midnight or polar — Live Red is reserved for point accents.
 */
export function KiaLogo({
  className = "",
  variant = "midnight",
  href = "/",
  withWordmark = true,
}: KiaLogoProps) {
  const fill = variant === "polar" ? "#FFFFFF" : "#05141F";

  const mark = (
    <svg
      viewBox="0 0 96 32"
      fill={fill}
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-auto"
      aria-hidden
    >
      {/* Continuous-stroke Kia wordmark approximation */}
      <path d="M1.5 3.2h8.4L19.2 16 9.9 28.8H1.5l9.3-12.8L1.5 3.2Z" />
      <path d="M23.2 3.2h9.4c6.5 0 10.7 3.5 10.7 9.1 0 4.1-2.1 7.1-5.7 8.5l6.7 8H35.1l-5.8-7.8h-.9v7.8h-8.8V3.2Zm8.8 13.1h.8c2.4 0 3.8-1.2 3.8-3.1 0-1.9-1.4-3-3.8-3h-.8v6.1Z" />
      <path d="M54.6 3.2h8.8v25.6h-8.8V3.2Z" />
      <path d="M74.8 3.2h8.4L92.5 16l-9.3 12.8h-8.4L83.9 16 74.8 3.2Z" />
    </svg>
  );

  const content = (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {mark}
      {withWordmark && (
        <span
          className={`border-l pl-3 text-[11px] font-semibold uppercase tracking-[0.18em] ${
            variant === "polar"
              ? "border-white/25 text-white/60"
              : "border-[var(--kia-light-gray)] text-[var(--kia-dark-gray)]"
          }`}
        >
          Dealer Experience
        </span>
      )}
    </span>
  );

  if (href == null) {
    return (
      <span className="inline-flex" aria-label="Kia">
        {content}
      </span>
    );
  }

  return (
    <Link href={href} className="inline-flex items-center" aria-label="Kia Dealer Experience home">
      {content}
    </Link>
  );
}
