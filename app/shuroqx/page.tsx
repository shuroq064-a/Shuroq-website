import type { Metadata } from "next";

import ShuroqxPage from "@/components/marketplace/shuroqx-page";

export const metadata: Metadata = {
  title: "Shuroqx · AI Marketplace · Shuroq",
  description:
    "Shuroqx is an AI marketplace for real-world services: describe the job, get matched with a verified specialist nearby, see the visit charge upfront, and track the work to completion.",
};

export default function ShuroqxRoute() {
  return <ShuroqxPage />;
}
