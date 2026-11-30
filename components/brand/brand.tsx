import Image from "next/image";
import Link from "next/link";

/**
 * The two Shuroq brand assets, prepared from the files in `branding/`:
 * the full "Shuroq — Tech Redefined" lockup and the sun/circuit icon.
 * Transparent PNG versions live in `public/branding/`; the original JPGs are
 * kept alongside them.
 */

export function BrandIcon({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/branding/brand-icon.png"
      alt=""
      aria-hidden="true"
      width={248}
      height={218}
      className={`brand-icon ${className}`.trim()}
    />
  );
}

export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/branding/brand-logo.png"
      alt="Shuroq — Tech Redefined"
      width={756}
      height={255}
      className={`brand-wordmark ${className}`.trim()}
    />
  );
}

/** Nav-bar brand: icon + wordmark, linked home. Sized by CSS for each breakpoint. */
export function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`brand-lockup ${className}`.trim()} aria-label="Shuroq — home">
      <BrandIcon />
      <BrandWordmark />
    </Link>
  );
}
