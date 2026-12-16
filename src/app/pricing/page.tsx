import type { Metadata } from "next";
import { PricingAndAdminConsole } from "@/components/PricingAndAdminConsole";

export const metadata: Metadata = {
  title: "Plans, Credits & Cohort | MPN Conservatory",
  description:
    "Founding 50-seat cohort, monthly and annual Conservatory SaaS memberships, transparent Gemini AI credit schedule, and live usage metering.",
};

export default function PricingPage() {
  return <PricingAndAdminConsole />;
}
