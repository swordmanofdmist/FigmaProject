import type { Metadata } from "next";
import RegisterFlow from "./RegisterFlow";

export const metadata: Metadata = {
  title: "Register your startup — Mentor Token",
  description: "Create a Mentor Token account and set up your startup.",
};

export default function RegisterPage() {
  return <RegisterFlow />;
}
