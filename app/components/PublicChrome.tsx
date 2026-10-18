import Link from "next/link";
import BrandMark from "./BrandMark";

type PublicPage = "about" | "contact";

function Brand() {
  return (
    <Link className="about-brand" href="/" aria-label="Mentor Token home">
      <BrandMark />
      <span>Mentor Token</span>
    </Link>
  );
}

export function PublicHeader({ active }: { active: PublicPage }) {
  return (
    <header className="about-header">
      <div className="about-nav-shell">
        <Brand />
        <nav className="about-nav" aria-label="Primary navigation">
          <Link href="/">Home</Link>
          <Link className={active === "about" ? "active" : ""} href="/about">About</Link>
          <Link className={active === "contact" ? "active" : ""} href="/contact">Contact</Link>
        </nav>
        <div className="about-nav-actions">
          <Link href="/login">Login</Link>
          <Link className="button button--small" href="/register"><span aria-hidden="true">→</span> Get Started</Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter({ page }: { page: PublicPage }) {
  const anchor = page === "contact" ? "#contact-form" : "#contact";
  return (
    <footer className={`about-footer ${page === "contact" ? "contact-footer" : ""}`} id={page === "about" ? "contact" : undefined}>
      <div className="about-footer-shell">
        <div className="about-footer-intro">
          <Brand />
          <p>With Mentor Token, every failure<br />transforms into an opportunity for<br />growth.</p>
        </div>
        <div className="about-footer-column">
          <h3>Pages</h3>
          <Link href="/">Home</Link>
          <Link href="/contact">Contact US</Link>
        </div>
        <div className="about-footer-column">
          <h3>Contact</h3>
          <a href="mailto:info@mentortoken.com">info@mentortoken.com</a>
          <a href="tel:+389123456789">+ (389) 123 456 789</a>
        </div>
        <div className="about-footer-column">
          <h3>Follow Us</h3>
          <div className="about-socials about-socials--footer" aria-label="Social links">
            <a href={anchor} aria-label="LinkedIn">in</a>
            <a href={anchor} aria-label="Twitter">♥</a>
            <a href={anchor} aria-label="Facebook">f</a>
          </div>
        </div>
        <div className="about-copyright">©2024 Mentor Token. &nbsp; All rights reserved.</div>
      </div>
    </footer>
  );
}
