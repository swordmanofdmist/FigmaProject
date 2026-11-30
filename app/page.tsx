import Image from "next/image";
import Link from "next/link";
import BrandMark from "./components/BrandMark";

type IconName = "rocket" | "chart" | "trophy" | "library";

const featureCards: Array<{ icon: IconName; title: string; body: string }> = [
  {
    icon: "rocket",
    title: "Goal Setting",
    body: "Set clear and achievable goals for your startup's success.",
  },
  {
    icon: "chart",
    title: "Performance Tracking",
    body: "Monitor mentor performance in real-time and track progress.",
  },
  {
    icon: "trophy",
    title: "Reward System",
    body: "Motivate mentors with a secure and rewarding token-based reward system.",
  },
  {
    icon: "library",
    title: "Knowledge Library",
    body: "Access a comprehensive knowledge library to equip mentors with the skills and motivation.",
  },
];

const mentors = [
  { initials: "KP", name: "Kierra Press", role: "Sales · Management · Problem-solving", tone: "warm" },
  { initials: "AV", name: "Alison Vetrovs", role: "Sales · Management · Problem-solving", tone: "blue" },
  { initials: "MC", name: "Marcus Carder", role: "Leadership · Management · Product sales", tone: "gold" },
];

const companyLogos = [
  { name: "Adobe", row: 1, position: 0 },
  { name: "Braze", row: 1, position: 25 },
  { name: "HelloSign", row: 1, position: 50 },
  { name: "Maze", row: 1, position: 75 },
  { name: "Ghost", row: 1, position: 100 },
  { name: "Atlassian", row: 2, position: 0 },
  { name: "Treehouse", row: 2, position: 25 },
  { name: "Intercom", row: 2, position: 50 },
  { name: "Opendoor", row: 2, position: 75 },
  { name: "HubSpot", row: 2, position: 100 },
];

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link className={`brand ${inverse ? "brand--inverse" : ""}`} href="/" aria-label="Mentor Token home">
      <BrandMark />
      <span>Mentor Token</span>
    </Link>
  );
}

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function FeatureIcon({ name }: { name: IconName }) {
  if (name === "rocket") {
    return <svg viewBox="0 0 24 24"><path d="M14 4c2.5-1.4 5.7-1 5.7-1s.4 3.2-1 5.7l-4.2 4.2-3.4-.1-.1-3.4L14 4Z"/><path d="m10.8 10.6-3.3-.3-2.8 2.8 4.1 1.1m5.1-1.1.3 3.4-2.8 2.8-1.1-4.1M15.8 7.2h.1"/><path d="M7.7 16.3c-2 0-3 1-3 3 2 0 3-1 3-3Z"/></svg>;
  }
  if (name === "chart") {
    return <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m6 15 4-4 3 2 5-5m-3 0h3v3"/></svg>;
  }
  if (name === "trophy") {
    return <svg viewBox="0 0 24 24"><path d="M8 4h8v4a4 4 0 0 1-8 0V4Zm4 8v5m-3 3h6M8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4"/></svg>;
  }
  return <svg viewBox="0 0 24 24"><path d="M5 4h3v16H5zm6 2h3v14h-3zm6-1 3-.8 3.5 14.9-3 .7z"/></svg>;
}

function Header() {
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Brand />
        <nav className="main-nav" aria-label="Primary navigation">
          <Link className="active" href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="nav-actions">
          <Link className="login-link" href="/login">Login</Link>
          <Link className="button button--small" href="/register"><Arrow /> Get Started</Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero shell" id="top">
      <div className="hero-copy">
        <p className="eyebrow mobile-only">Mentorship, reimagined</p>
        <h1>Grow your StartUp!<br />Monitoring and<br />Evaluating now is easy!</h1>
        <p className="hero-description">
          Welcome to Mentor Token, where we redefine the dynamics of start-up success. Our innovative platform offers a transformative approach to mentorship, ensuring that mentors are not just engaged but motivated to drive the success of the ventures they support.
        </p>
        <div className="hero-actions">
          <Link className="button" href="/register"><Arrow /> Get Started</Link>
          <a className="text-link" href="#contact">Get in Touch</a>
        </div>
      </div>
      <div className="hero-visual" aria-label="Mentor Token dashboard shown on a laptop">
        <Image src="/assets/mentor-laptop.png" alt="Mentor Token dashboard on an open laptop" width={1536} height={1024} priority />
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="trust shell" aria-label="Trusted companies">
      <div className="company-logo-grid">
        {companyLogos.map((logo) => (
          <span
            className={`company-logo company-logo--row-${logo.row}`}
            style={{ backgroundPosition: `${logo.position}% center` }}
            role="img"
            aria-label={logo.name}
            key={logo.name}
          />
        ))}
      </div>
      <p>More than 25+ Startups around the<br />world trusted Mentor Token.</p>
    </section>
  );
}

function Features() {
  return (
    <section className="features shell" id="features">
      <Image className="rocket-art" src="/assets/rocket-vectary.png" alt="" width={1302} height={1399} aria-hidden="true" />
      <div className="features-heading">
        <span>FEATURES</span>
        <h2>Boost Your Startup’s Journey:<br />Discover Mentor Token’s Robust<br />Features</h2>
      </div>
      <div className="feature-grid">
        {featureCards.map((feature) => (
          <article className="feature-card" key={feature.title}>
            <FeatureIcon name={feature.icon} />
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Dashboard() {
  return (
    <section className="showcase shell">
      <h2>Every <span>success</span> is rewarded!</h2>
      <Image className="success-art" src="/assets/success-illustration.png" alt="A startup mentor planning goals and milestones" width={1536} height={1024} />
      <div className="dashboard-frame">
        <aside className="dash-sidebar">
          <Brand />
          <div className="side-links">
            <span>⌘ <i>Dashboard</i></span>
            <span className="selected">♙ <i>Mentors</i></span>
            <span>⊙ <i>Tokens</i></span>
          </div>
          <span className="logout">← &nbsp; Logout</span>
        </aside>
        <div className="dash-main">
          <div className="search">⌕ <span>Search Mentor...</span></div>
          <div className="dash-title-card">
            <h3>Mentors</h3>
            <p>Monitor and add new mentors</p>
            <div><button>＋ Add New Mentor</button><button className="ghost-button">Create New Job</button></div>
          </div>
          <div className="mentor-list">
            {mentors.map((mentor, index) => (
              <article className="mentor-card" key={mentor.name}>
                <div className={`avatar avatar--${mentor.tone}`}>{mentor.initials}</div>
                <div className="mentor-copy">
                  <strong>{mentor.name}</strong>
                  <span className="stars">★★★★★ <small>{42 - index * 3} average based on KPI success rate.</small></span>
                  <p><b>Skills:</b> {mentor.role}</p>
                  <p>Field sales training, 5+ years in an outside sales position</p>
                </div>
                <button>View Mentor</button>
              </article>
            ))}
          </div>
        </div>
        <aside className="overview">
          <h3>Quick Overview</h3>
          <span>In the last month</span>
          <div><small>Total Mentors</small><strong>32</strong></div>
          <div className="overview-active"><small>Assigned Jobs</small><strong>63</strong></div>
          <div><small>Monthly Progres <b>▲</b></small><strong>19%</strong></div>
          <div><small>Tokens Reserved</small><strong>35,125.00</strong></div>
          <p>‹ &nbsp; ›</p>
        </aside>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="landing-footer" id="contact">
      <div className="footer-shell shell">
        <div className="footer-intro">
          <Brand inverse />
          <p>With Mentor Token, every failure<br />transforms into an opportunity for<br />growth.</p>
        </div>
        <div className="footer-column">
          <h3>Pages</h3>
          <Link href="/">Home</Link>
          <Link href="/contact">Contact US</Link>
        </div>
        <div className="footer-column">
          <h3>Contact</h3>
          <a href="mailto:info@mentortoken.com">info@mentortoken.com</a>
          <a href="tel:+389123456789">+ (389) 123 456 789</a>
        </div>
        <div className="footer-column social-column">
          <h3>Follow Us</h3>
          <div className="socials"><a href="#contact">in</a><a href="#contact">♥</a><a href="#contact">f</a></div>
        </div>
        <div className="copyright">©2024 Mentor Token. &nbsp; All right reserved.</div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <main>
      <Header />
      <Hero />
      <TrustStrip />
      <Features />
      <Dashboard />
      <Footer />
      <a className="mentor-chat-link" href="/dashboard#chat">Chat with Cohere</a>
    </main>
  );
}
