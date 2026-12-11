import type { Metadata } from "next";

import NizamPage from "@/components/marketplace/nizam-page";

export const metadata: Metadata = {
  title: "Nizam · AI EMS · Shuroq",
  description:
    "Nizam is the AI EMS for people operations: employee records, shifts, leave, approvals and reporting in one system, with agents handling the routine work and named people holding every decision.",
};

export default function NizamRoute() {
  return <NizamPage />;
}
