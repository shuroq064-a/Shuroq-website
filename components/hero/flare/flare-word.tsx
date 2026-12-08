"use client";

import { BrandWordmark } from "@/components/brand/brand";

export function FlareWord({ variant = "auto" }: { variant?: "auto" | "light" }) {
  return (
    <div aria-hidden="true">
      <BrandWordmark variant={variant} />
    </div>
  );
}

export default FlareWord;
