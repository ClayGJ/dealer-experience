import Image from "next/image";
import Link from "next/link";
import easyDriveLogo from "@/assets/brand/easy-drive-logo.png";

type KiaLogoProps = {
  className?: string;
  /** Per Kia CI: logo is Midnight Black or Polar White only — never Live Red. */
  variant?: "midnight" | "polar";
  href?: string | null;
  withWordmark?: boolean;
};

/**
 * Same brand mark import pattern as Easy Drive web (`next/image` + PNG + filter).
 * Midnight = black on Polar. Polar = white on Midnight.
 */
export function KiaLogo({
  className = "",
  variant = "midnight",
  href = "/",
  withWordmark = false,
}: KiaLogoProps) {
  const mark = (
    <Image
      src={easyDriveLogo}
      alt="Kia Easy Drive"
      width={120}
      height={22}
      priority
      className="h-5 w-auto object-contain sm:h-[22px]"
      style={{
        filter:
          variant === "polar" ? "brightness(0) invert(1)" : "brightness(0)",
      }}
    />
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
    return <span className="inline-flex items-center">{content}</span>;
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center"
      aria-label="Kia Easy Drive — Dealer Experience home"
    >
      {content}
    </Link>
  );
}
