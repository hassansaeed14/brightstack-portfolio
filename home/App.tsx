/// <reference types="vite/client" />
import { useEffect, useRef, useState } from "react";
import mark from "/brightstack-mark.png?url";
import BrightStack3D from "./components/BrightStack3D";
import CollectionsCarousel from "./components/CollectionsCarousel";
import SelectedWork from "./components/SelectedWork";
import StudioSection from "./components/StudioSection";
import AllProjects from "./components/AllProjects";
import Background3D from "./components/Background3D";
import { startMotion } from "./motion";

const email = "brightstack.coofficial@gmail.com";
const mail = `mailto:${email}?subject=Project%20enquiry%20for%20BrightStack`;
const whatsapp = "https://wa.me/923374371999";
const links = [
  ["Work", "#work"],
  ["Services", "#services"],
  ["Projects", "#projects"],
  ["Studio", "#studio"],
  ["FAQ", "#faq"],
  ["Contact", "#contact"],
] as const;

const faq = [
  [
    "How much does a project cost?",
    "Websites start from Rs 50,000. Every project gets a fixed price in writing once we agree on the plan.",
  ],
  [
    "How long does it take?",
    "A small website usually takes 3 to 7 days and a web app takes 1 to 2 weeks. Larger builds get clear dates in the written plan.",
  ],
  [
    "Will I own the source code?",
    "Yes. You receive the full source code at handover and we walk you through running it.",
  ],
  [
    "Can we work together remotely?",
    "Yes. We work online with clients in Pakistan and abroad, sharing a clickable design and a private live link at each stage.",
  ],
  [
    "Are the demos client projects?",
    "Most are working demos built with sample data so you can test how we build. ATLAS is our final-year university project.",
  ],
] as const;

function Brand() {
  return (
    <a
      href="#top"
      className="inline-flex w-fit items-center gap-2.5 text-xl font-semibold tracking-[-0.03em] text-[#F2F3F5]"
    >
      <img src={mark} alt="" className="h-8 w-6 object-contain" />
      BrightStack
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <header
      className="relative z-20 border-b border-[#1E2024] bg-[#0B0C0E]"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setOpen(false);
      }}
    >
      <div className="wrap flex h-20 items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
        <Brand />

        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(!open)}
          className="order-last ml-2 grid size-10 place-items-center rounded-[8px] border border-[#1E2024] text-[#F2F3F5] md:hidden"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.75"
            fill="none"
          >
            <path d={open ? "M6 6l12 12M6 18L18 6" : "M4 8h16M4 16h16"} />
          </svg>
        </button>

        <nav
          id="nav"
          aria-label="Main navigation"
          className={`${
            open ? "flex" : "hidden"
          } absolute inset-x-0 top-full flex-col gap-4 border-b border-[#1E2024] bg-[#0B0C0E] p-6 text-sm text-[#8E949C] md:static md:flex md:flex-row md:gap-8 md:border-none md:bg-transparent md:p-0 lg:gap-10`}
        >
          {links.map(([name, href]) => (
            <a
              key={href}
              href={href}
              className="transition-colors hover:text-[#F2F3F5] md:last:hidden"
            >
              {name}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <button
            type="button"
            data-open-search
            aria-label="Search projects (Ctrl K)"
            className="btn-secondary min-h-10 gap-2 px-3 text-sm text-[#8E949C]"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <kbd className="text-xs">Ctrl K</kbd>
          </button>
          <a href="#contact" className="btn-secondary min-h-10 px-4 text-sm">
            Contact
          </a>
        </div>
      </div>
    </header>
  );
}

const HEADLINE = "Websites and apps that bring you customers.";

function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="wrap py-16 md:py-24 lg:py-28">
      <div className="grid items-center gap-12 md:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <div>
          <h1 id="hero-heading" className="max-w-[14ch]">
            {HEADLINE.split(" ").map((word, i) => (
              <span key={i}>
                <span className="hero-word">
                  <span style={{ animationDelay: `${0.1 + i * 0.07}s` }}>{word}</span>
                </span>{" "}
              </span>
            ))}
          </h1>
          <p style={{ animationDelay: "0.6s" }} className="hero-fade mt-6 max-w-[52ch] text-base leading-relaxed text-[#8E949C] sm:text-lg">
            BrightStack is a small studio in Mansehra, Pakistan. You talk directly to the people who
            design and write the code.
          </p>
          <div style={{ animationDelay: "0.75s" }} className="hero-fade mt-8 flex flex-wrap items-center gap-3.5">
            <a href="#work" className="btn-primary">
              See our work
            </a>
            <a href={whatsapp} target="_blank" rel="noreferrer" className="btn-secondary">
              Message us on WhatsApp
            </a>
          </div>
        </div>

        <div className="scene relative overflow-hidden">
          <div className="absolute inset-0">
            <BrightStack3D />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  useEffect(() => startMotion(), []);

  return (
    <div id="top" className="min-h-screen text-[#F2F3F5]">
      <Background3D />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[8px] focus:bg-[#F2F3F5] focus:px-4 focus:py-2 focus:font-semibold focus:text-[#0B0C0E]"
      >
        Skip to content
      </a>

      <Header />

      <main id="main" className="relative z-10">
        <Hero />
        <SelectedWork />
        <CollectionsCarousel />
        <AllProjects />
        <StudioSection />

        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="wrap section-space border-t border-[#1E2024]"
        >
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="section-label">FAQ</p>
              <h2 id="faq-heading" className="mt-3">
                Questions
              </h2>
            </div>

            <div className="divide-y divide-[#1E2024] border-y border-[#1E2024]">
              {faq.map(([question, answer]) => (
                <details className="group py-5" key={question}>
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-base font-semibold text-[#F2F3F5] sm:text-lg">
                    <span>{question}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl font-normal text-[#C9CDD3] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-[#8E949C]">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="wrap section-space border-t border-[#1E2024]"
        >
          <div className="max-w-2xl">
            <p className="section-label">CONTACT</p>
            <h2 id="contact-heading" className="mt-3">
              Let's build something together.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#8E949C] sm:text-lg">
              Tell us what you need. We reply within a day.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a href={mail} className="btn-primary">
                Email us
              </a>
              <a href={whatsapp} target="_blank" rel="noreferrer" className="btn-secondary">
                WhatsApp
              </a>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <a href={mail} className="silver-link text-sm font-normal">
                {email}
              </a>
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="silver-link text-sm font-normal"
              >
                +92 337 4371999
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#1E2024]">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-8">
          <Brand />
          <span className="text-sm text-[#8E949C]">
            © {new Date().getFullYear()} BrightStack. Mansehra, Pakistan.
          </span>
          <a href="#top" className="silver-link text-sm">
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
