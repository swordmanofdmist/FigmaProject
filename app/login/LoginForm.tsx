"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import AuthPromo from "../components/AuthPromo";
import BrandMark from "../components/BrandMark";
import { authRequest } from "../lib/auth";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authRequest("login", { email, password });
      setPassword("");
      setLoggedIn(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to log in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="register-page login-page">
      <AuthPromo login />
      <section className="register-card login-card" aria-live="polite">
        {loggedIn ? (
          <div className="register-form-content register-complete login-complete">
            <BrandMark className="register-form-mark" />
            <div className="complete-check">✓</div>
            <h2>WELCOME BACK!</h2>
            <p>You have successfully logged in to Mentor Token.</p>
            <Link className="register-primary register-home-link" href="/dashboard">Open dashboard</Link>
          </div>
        ) : (
          <div className="register-form-content login-form-content">
            <BrandMark className="register-form-mark" />
            <h1>LOG IN TO MENTOR TOKEN</h1>
            <p className="login-subtitle">Enter your email and pass to login</p>
            <form className="register-form login-form" onSubmit={logIn}>
              <label className="register-floating-field">
                <span>Email</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
              </label>
              <label className="login-password-field">
                <span className="sr-only">Password</span>
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" autoComplete="current-password" required />
              </label>
              <button className="forgot-password" type="button" onClick={() => setResetSent(true)}>Forgot password?</button>
              {resetSent && <p className="login-reset-status" role="status">Please contact support for help recovering your account.</p>}
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="register-primary login-submit" type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
            </form>
            <p className="login-register-link">Don’t have account? <Link href="/register">Register.</Link></p>
          </div>
        )}
      </section>
    </main>
  );
}
