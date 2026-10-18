"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import AuthPromo from "../components/AuthPromo";
import BrandMark from "../components/BrandMark";
import { authRequest } from "../lib/auth";

type Credentials = { email: string; username: string; password: string; role: "startup" | "mentor" };

function AccountStep({ account, onChange, onContinue }: { account: Credentials; onChange: (account: Credentials) => void; onContinue: (account: Credentials) => void }) {
  const { email, username, password, role } = account;
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const emailName = email.split("@")[0].toLowerCase();
  const checks = {
    length: password.length >= 8 && new TextEncoder().encode(password).length <= 72,
    identity: password.length > 0 && !password.toLowerCase().includes(emailName) && !password.toLowerCase().includes(username.toLowerCase()),
    mixed: /[A-Za-z]/.test(password) && /[^A-Za-z]/.test(password),
  };

  const strength = password.length === 0 ? "Weak" : Object.values(checks).filter(Boolean).length === 3 ? "Strong" : "Medium";
  function continueRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const details = { email: String(data.get("email")).trim(), username: String(data.get("username")).trim(), password: String(data.get("password")), role };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) return setError("Enter a valid email address.");
    if (!/^[a-z0-9_.-]{3,40}$/i.test(details.username)) return setError("Choose a username with 3–40 letters, numbers, dots, underscores or hyphens.");
    if (details.password.length < 8 || new TextEncoder().encode(details.password).length > 72) return setError("Your password must have at least 8 characters and be no longer than 72 bytes.");
    if (!/[A-Za-z]/.test(details.password) || !/[^A-Za-z]/.test(details.password)) return setError("Add a letter and a number or symbol to your password.");
    if (details.password.toLowerCase().includes(details.username.toLowerCase()) || details.password.toLowerCase().includes(details.email.split("@")[0].toLowerCase())) return setError("Choose a password that does not contain your username or the part of your email before @.");
    setError("");
    onContinue(details);
  }

  return (
    <div className="register-form-content register-account-step">
      <BrandMark className="register-form-mark" />
      <h2>CHOOSE ACCOUNT TYPE</h2>
      <div className="account-tabs" role="group" aria-label="Account type">
        <button className={role === "startup" ? "active" : ""} type="button" onClick={() => onChange({ ...account, role: "startup" })}>Startup</button>
        <button className={role === "mentor" ? "active" : ""} type="button" onClick={() => onChange({ ...account, role: "mentor" })}>Mentor</button>
      </div>
      <form className="register-form" onSubmit={continueRegistration} noValidate>
        <label className="register-floating-field">
          <span>Email</span>
          <input name="email" type="email" value={email} onChange={(event) => onChange({ ...account, email: event.target.value })} autoComplete="email" maxLength={254} required />
        </label>
        <label className="register-standard-field">
          <span>Username</span>
          <input name="username" value={username} onChange={(event) => onChange({ ...account, username: event.target.value })} placeholder="Choose a username" autoComplete="username" minLength={3} maxLength={40} required />
        </label>
        <label className="register-standard-field">
          <span>Password</span>
          <span className="register-password-input">
            <input name="password" aria-label="Password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => onChange({ ...account, password: event.target.value })} placeholder="Create a password" autoComplete="new-password" minLength={8} required />
            <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
          </span>
        </label>
        <ul className="password-rules" aria-label="Password requirements">
          <li className={password.length > 0 ? "met" : ""}>Password Strength : {strength}</li>
          <li className={checks.identity ? "met" : ""}>Cannot contain your username or email name</li>
          <li className={checks.length ? "met" : ""}>At least 8 characters</li>
          <li className={checks.mixed ? "met" : ""}>Contains a number or symbol</li>
        </ul>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="register-primary" type="submit">Continue</button>
      </form>
      <p className="register-login">Already have account? <Link href="/login">Login.</Link></p>
    </div>
  );
}

function SetupStep({ account, onBack, onComplete }: { account: Credentials; onBack: () => void; onComplete: () => void }) {
  const [logoName, setLogoName] = useState("");
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    setLogoName(event.target.files?.[0]?.name ?? "");
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("startupName") || "").trim();
    const representative = String(data.get("representative") || "").trim();
    const address = String(data.get("address") || "").trim();
    const mentorEmail = String(data.get("mentorEmail") || "").trim();
    if (!name) return setError(account.role === "startup" ? "Enter your startup name." : "Enter your full name.");
    if (account.role === "startup" && !representative) return setError("Enter the legal representative's name.");
    if (account.role === "startup" && !address) return setError("Enter your registered business address.");
    if (mentorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mentorEmail)) return setError("Enter a valid mentor email or leave the invitation field empty.");
    if (!data.has("terms")) return setError("Accept the terms to create your account.");
    setBusy(true);
    setError("");
    try {
      await authRequest("register", {
        ...account,
        name,
        representative,
        address,
        mentorEmail,
      });
      setCompleted(true);
      onComplete();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to register.");
    } finally {
      setBusy(false);
    }
  }

  if (completed) {
    return (
      <div className="register-form-content register-complete">
        <BrandMark className="register-form-mark" />
        <div className="complete-check">✓</div>
        <h2>YOUR ACCOUNT IS READY!</h2>
        <p>Your Mentor Token account has been created successfully.</p>
        <Link className="register-primary register-home-link" href="/login">Log in to your account</Link>
      </div>
    );
  }

  return (
    <div className="register-form-content register-setup-step">
      <button className="register-back" type="button" onClick={onBack} aria-label="Back to account details">←</button>
      <BrandMark className="register-form-mark" />
      <h2>SETUP {account.role.toUpperCase()} ACCOUNT</h2>
      <label className="startup-logo-picker">
        <input type="file" accept="image/*" onChange={chooseLogo} />
        <span className="briefcase-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <rect x="10" y="20" width="44" height="31" rx="6" />
            <path d="M24 20v-5c0-3 2-5 5-5h6c3 0 5 2 5 5v5M10 32h44M27 32v5h10v-5" />
          </svg>
        </span>
        <span className="camera-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            <path d="M10 9 12 6h8l2 3h3a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3h3Z" />
            <circle cx="16" cy="17" r="5" />
          </svg>
        </span>
      </label>
      {logoName && <span className="chosen-logo-name">{logoName}</span>}
      <form className="register-form setup-form" onSubmit={register} noValidate>
        <label className="register-floating-field">
          <span>{account.role === "startup" ? "Startup Name" : "Full Name"}</span>
          <input name="startupName" placeholder={account.role === "startup" ? "Your startup name" : "Name and surname"} maxLength={120} required />
        </label>
        {account.role === "startup" && <><label className="register-standard-field">
          <span>Legal Representative<sup>*</sup></span>
          <input name="representative" placeholder="Name and surname" maxLength={120} required />
        </label>
        <label className="register-standard-field">
          <span>Registered Business Adress<sup>*</sup></span>
          <input name="address" placeholder="Registered Business Adress" maxLength={300} required />
        </label>
        <label className="register-standard-field">
          <span>Invite Mentors via email</span>
          <input name="mentorEmail" type="email" placeholder="Enter email adres to invite mentor" maxLength={254} />
        </label></>}
        <label className="terms-check">
          <input name="terms" type="checkbox" defaultChecked required />
          <span>By signing up to create an account I accept Company&apos;s <a href="#terms">Terms of use &amp; Privacy Policy.</a></span>
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="register-primary" type="submit" disabled={busy}>{busy ? "Creating account…" : "Register"}</button>
      </form>
    </div>
  );
}

export default function RegisterFlow() {
  const [step, setStep] = useState<1 | 2>(1);
  const [account, setAccount] = useState<Credentials>({ email: "", username: "", password: "", role: "startup" });

  return (
    <main className="register-page">
      <AuthPromo />
      <section className="register-card" aria-live="polite">
        {step === 1 ? (
          <AccountStep account={account} onChange={setAccount} onContinue={(details) => { setAccount(details); setStep(2); }} />
        ) : (
          <SetupStep account={account} onBack={() => setStep(1)} onComplete={() => setAccount((current) => ({ ...current, password: "" }))} />
        )}
      </section>
    </main>
  );
}
