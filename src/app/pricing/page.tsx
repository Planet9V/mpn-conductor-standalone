import type { Metadata } from "next";
import { PricingAndAdminConsole } from "@/components/PricingAndAdminConsole";

export const metadata: Metadata = {
  title: "Plans, Credits & Cohort — MPN Conservatory | Powered by Eigenia",
  description:
    "Founding 50-seat cohort, monthly and annual Conservatory SaaS memberships, transparent Gemini AI credit schedule, and live usage metering — Powered by Eigenia.",
};

export default function PricingPage() {
  return <PricingAndAdminConsole />;
}
