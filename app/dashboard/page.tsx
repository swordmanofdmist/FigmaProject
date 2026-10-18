import type { Metadata } from "next";
import DashboardApp from "./DashboardApp";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Dashboard — Mentor Token",
  description: "Monitor assigned jobs, mentor performance, and startup progress.",
};

export default async function DashboardPage() {
  const token = (await cookies()).get("mentor_token")?.value;
  if (!token) redirect("/login");
  const response = await fetch(`${process.env.BACKEND_URL || "http://127.0.0.1:3001"}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (!response) return <main className="register-page"><p role="alert">The account service is unavailable. Please try again shortly.</p></main>;
  if (response.status === 401) redirect("/login");
  if (!response.ok) return <main className="register-page"><p role="alert">Unable to load your account. Please try again shortly.</p></main>;
  const { user } = await response.json();
  return <DashboardApp user={user} />;
}
