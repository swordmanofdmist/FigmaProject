import type { Metadata } from "next";
import Image from "next/image";
import { PublicFooter, PublicHeader } from "../components/PublicChrome";

export const metadata: Metadata = {
  title: "About — Mentor Token",
  description: "Meet the team behind Mentor Token.",
};

const members = [
  { name: "Ian Sorell", role: "CEO", image: "/assets/ian-sorell.png", bio: "Enjoys adventurous travel, seeks new cultures and offbeat destinations" },
  { name: "Maya Matt", role: "Founder", image: "/assets/maya-matt.png", bio: "Pop music lover, seeks joy and exciting pop concerts" },
  { name: "Alex Jensen", role: "CTO", image: "/assets/alex-jensen.png", bio: "Bookworm, creative software developer with precision" },
  { name: "Keira Battye", role: "Product Designer", image: "/assets/keira-battye.png", bio: "Creative painter capturing beauty with imaginative artwork" },
  { name: "Dominic Game", role: "3D Artist", image: "/assets/dominic-game.png", bio: "Football enthusiast, enjoys movie nights with friends" },
  { name: "James Vial", role: "Head of Front-End", image: "/assets/james-vial.png", bio: "Culinary artist, explores diverse flavors, skilled in cooking" },
];

function SocialLinks() {
  return (
    <div className="member-socials" aria-label="Social links">
      <a href="#contact" aria-label="Facebook">f</a>
      <a href="#contact" aria-label="GitHub">◆</a>
      <a href="#contact" aria-label="LinkedIn">in</a>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="about-page">
      <PublicHeader active="about" />
      <section className="about-hero">
        <h1>Meet our team members</h1>
        <p>We Focus on the details of everything we do. All to help businesses around the world<br />Focus on what&apos;s most important to them.</p>
        <a className="button" href="#team"><span aria-hidden="true">→</span> Get in touch</a>
      </section>
      <section className="team-grid" id="team" aria-label="Mentor Token team">
        {members.map((member) => (
          <article className="team-member" key={member.name}>
            <Image src={member.image} alt={member.name} width={1536} height={1536} loading="eager" />
            <h2>{member.name}</h2>
            <h3>{member.role}</h3>
            <p>{member.bio}</p>
            <SocialLinks />
          </article>
        ))}
      </section>
      <PublicFooter page="about" />
    </main>
  );
}
