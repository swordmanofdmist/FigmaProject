import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Log in — Mentor Token",
  description: "Log in to your Mentor Token account.",
};

export default function LoginPage() {
  return <LoginForm />;
}
