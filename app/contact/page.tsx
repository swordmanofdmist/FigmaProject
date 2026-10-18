import type { Metadata } from "next";
import { PublicFooter, PublicHeader } from "../components/PublicChrome";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact — Mentor Token",
  description: "Contact the Mentor Token team.",
};

export default function ContactPage() {
  return (
    <main className="contact-page">
      <PublicHeader active="contact" />
      <section className="contact-panel" id="contact-form">
        <div className="contact-panel-inner">
          <h1>Let&apos;s Talk!</h1>
          <p>
            We&apos;re thrilled to connect with you! Whether you have a question, need assistance, or want to discuss a potential project, we&apos;re here to listen and help. At Mentor Token, we believe in the power of collaboration and are committed to providing you with the best support and solutions. Fill out the form below, and one of our team members will get back to you as soon as possible.<br />
            <strong>Let&apos;s create something amazing together!</strong>
          </p>
          <ContactForm />
        </div>
      </section>
      <PublicFooter page="contact" />
    </main>
  );
}
