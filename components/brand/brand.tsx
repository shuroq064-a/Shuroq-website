import { withBasePath } from "@/lib/base-path";

import Image from "next/image";
import Link from "next/link";

/**
 * The two Shuroq brand assets, prepared from the files in `branding/`:
 * the full "Shuroq — Tech Redefined" lockup and the sun/circuit icon.
 * Transparent PNG versions live in `public/branding/`; the original JPGs are
 * kept alongside them.
 */

/**
 * The sun/circuit mark.
 *
 * `source="jpg"` uses the original JPG artwork — a light rounded tile — which
 * is what the homepage branding uses; `png` is the transparent cut-out that
 * sits better on the site's own surfaces.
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

export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <Image
      src={withBasePath("/branding/brand-logo.png")}
      alt="Shuroq — Tech Redefined"
      width={756}
      height={255}
      className={`brand-wordmark ${className}`.trim()}
    />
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
