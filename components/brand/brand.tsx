import { withBasePath } from "@/lib/base-path";

import Image from "next/image";
import Link from "next/link";

/**
 * Shuroq's full "Shuroq — Tech Redefined" lockup and sun/circuit icon.
 * The transparent PNG versions are served from `public/branding/`.
 */

/**
 * The sun/circuit mark.
 *
 * `source="jpg"` uses the original JPG artwork with its rounded tile;
 * `png` is the transparent cut-out for the site's own surfaces.
 */
export function BrandIcon({ className = "", source = "png" }: { className?: string; source?: "png" | "jpg" }) {
  const jpg = source === "jpg";
  return (
    <Image
      src={jpg ? withBasePath("/branding/brand-icon.jpg") : withBasePath("/branding/brand-icon.png")}
      alt=""
      aria-hidden="true"
      width={jpg ? 343 : 248}
      height={jpg ? 351 : 218}
      className={`brand-icon ${className}`.trim()}
    />
  );
}

export function BrandWordmark({
  className = "",
  variant = "auto",
}: {
  className?: string;
  /** Use a light-ink logo on dark/inverted surfaces, regardless of site theme. */
  variant?: "auto" | "light";
}) {
  if (variant === "light") {
    return (
      <span className={`brand-wordmark-forced-light${className ? ` ${className}` : ""}`} aria-hidden="true">
        <Image
          src={withBasePath("/branding/brand-logo-light.png")}
          alt=""
          width={756}
          height={255}
          className="brand-wordmark"
        />
      </span>
    );
  }

  return (
    <span className={`brand-wordmark-set${className ? ` ${className}` : ""}`}>
      <Image src={withBasePath("/branding/brand-logo.png")} alt="Shuroq — Tech Redefined" width={756} height={255} className="brand-wordmark brand-wordmark-dark-ink" />
      <Image src={withBasePath("/branding/brand-logo-light.png")} alt="" aria-hidden="true" width={756} height={255} className="brand-wordmark brand-wordmark-light-ink" />
    </span>
  );
}

/** Nav-bar brand: wordmark only, linked home. Sized by CSS for each breakpoint. */
export function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`brand-lockup ${className}`.trim()} aria-label="Shuroq — home">
      <BrandWordmark />
    </Link>
  );
}
