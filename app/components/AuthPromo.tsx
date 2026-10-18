import Image from "next/image";
import Link from "next/link";
import BrandMark from "./BrandMark";

export default function AuthPromo({ login = false }: { login?: boolean }) {
  return (
    <section className={`register-promo ${login ? "login-promo" : ""}`} aria-label="Grow your startup">
      <div className="register-promo-copy">
        <h1>GROW<br />YOUR<br />STARTUP!</h1>
        <p>MONITORING AND EVALUATING NOW IS EASY!</p>
      </div>
      <Image className="register-rocket" src="/assets/rocket-vectary.png" alt="" width={1302} height={1399} priority aria-hidden="true" />
      <Link className="register-promo-brand" href="/">
        <span><BrandMark /> Mentor Token</span>
        <small>mentortoken.com</small>
      </Link>
    </section>
  );
}
