"use client";

import { FormEvent, useState } from "react";

export default function ContactForm() {
  const [sent, setSent] = useState(false);

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setSent(true);
  }

  return (
    <form className="contact-form" onSubmit={submitForm} onChange={() => sent && setSent(false)}>
      <label>
        <span className="sr-only">Full Name</span>
        <input name="name" type="text" placeholder="Full Name" autoComplete="name" required />
      </label>
      <label>
        <span className="sr-only">Email address</span>
        <input name="email" type="email" placeholder="Email adress" autoComplete="email" required />
      </label>
      <label className="contact-message-field">
        <span className="sr-only">Your message</span>
        <textarea name="message" placeholder="Your message" required />
      </label>
      <div className="contact-submit-row">
        <p className={sent ? "form-status visible" : "form-status"} role="status">
          Thanks! Your message has been sent.
        </p>
        <button type="submit">{sent ? "MESSAGE SENT" : "SEND MESSAGE"}</button>
      </div>
    </form>
  );
}
