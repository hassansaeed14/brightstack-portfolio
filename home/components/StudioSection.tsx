import { useEffect, useRef, useState } from "react";
import mark from "/brightstack-mark.png?url";
import hassanPhoto from "/team/hassan-saeed.webp?url";
import malikPhoto from "/team/malik-fida-hussain.webp?url";
import raffayPhoto from "/team/syed-abdur-raffay.webp?url";

const EMAIL = "brightstack.coofficial@gmail.com";

interface TeamMember {
  name: string;
  role: string;
  photo: string;
  github?: string;
  linkedin: string;
}

const TEAM: TeamMember[] = [
  {
    name: "Hassan Saeed",
    role: "Founder",
    photo: hassanPhoto,
    github: "https://github.com/hassansaeed14",
    linkedin: "https://www.linkedin.com/in/hassan-saeed-30a845394",
  },
  {
    name: "Syed Abdur Raffay",
    role: "Co-founder",
    photo: raffayPhoto,
    github: "https://github.com/raffaysyed314-arch",
    linkedin: "https://www.linkedin.com/in/syedabdurraffay",
  },
  {
    name: "Malik Fida Hussain",
    role: "Co-founder",
    photo: malikPhoto,
    linkedin: "https://www.linkedin.com/in/malik-fida-hussain-6a54a4325",
  },
];

function GitHubOutlineIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedInOutlineIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const PROCESS_STEPS = [
  "1. We talk and send you a written plan with a fixed price.",
  "2. You try a clickable design on your phone before we build.",
  "3. You follow the build on a private live link.",
  "4. We launch it and stay available for fixes.",
] as const;

function StudioBusinessCard() {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let clientX = 0;
    let clientY = 0;

    const updateTilt = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const nx = (clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      el.style.setProperty("--card-rx", `${(-ny * 10).toFixed(2)}deg`);
      el.style.setProperty("--card-ry", `${(nx * 12).toFixed(2)}deg`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduced.matches) return;
      clientX = e.clientX;
      clientY = e.clientY;
      if (!raf) raf = requestAnimationFrame(updateTilt);
    };

    const onLeave = () => {
      el.style.setProperty("--card-rx", "0deg");
      el.style.setProperty("--card-ry", "0deg");
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <div ref={stageRef} className="[perspective:1200px]">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label={
            flipped
              ? "Flip studio card to front emblem side"
              : "Flip studio card to founder contact details"
          }
          className="studio-card-tilt relative block aspect-[269/161] w-full rounded-[12px] text-left"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(var(--card-rx, 0deg)) rotateY(calc(var(--card-ry, 0deg) + ${
              flipped ? 180 : 0
            }deg))`,
          }}
        >
          {/* Front side */}
          <div
            aria-hidden={flipped}
            style={{ backfaceVisibility: "hidden" }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-[12px] border border-[#1E2024] bg-[#121316] p-6"
          >
            <img src={mark} alt="" className="h-14 w-auto object-contain sm:h-16" />
            <span className="mt-4 text-sm font-semibold tracking-[0.3em] text-[#F2F3F5] uppercase">
              BRIGHTSTACK
            </span>
            <span className="mt-1.5 text-[10px] tracking-[0.18em] text-[#8E949C] uppercase">
              WEBSITES · WEB APPS · AUTOMATION
            </span>
          </div>

          {/* Back side */}
          <div
            aria-hidden={!flipped}
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            className="absolute inset-0 flex flex-col justify-between rounded-[12px] border border-[#1E2024] bg-[#121316] p-6 sm:p-7"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="block text-xl font-semibold tracking-tight text-[#F2F3F5]">
                  Hassan Saeed
                </span>
                <span className="mt-0.5 block text-xs text-[#8E949C]">Founder</span>
                <span className="mt-2.5 block h-px w-7 bg-[#C9CDD3]" />
              </div>
              <img src={mark} alt="" className="h-7 w-auto opacity-85" />
            </div>

            <div className="space-y-1 text-xs text-[#F2F3F5]">
              <div>+92 337 4371999</div>
              <div className="truncate">{EMAIL}</div>
              <div className="text-[#8E949C]">Mansehra, Pakistan</div>
            </div>
          </div>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8E949C]">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="font-semibold text-[#C9CDD3] hover:text-[#F2F3F5]"
        >
          {flipped ? "Show front of card" : "Flip business card"}
        </button>
        <button
          type="button"
          onClick={copyEmail}
          className="font-semibold text-[#C9CDD3] hover:text-[#F2F3F5]"
        >
          {copied ? "Email copied" : "Copy email"}
        </button>
      </div>
    </div>
  );
}

export default function StudioSection() {
  return (
    <>
      <section
        id="studio"
        aria-labelledby="studio-heading"
        className="wrap section-space border-t border-[#1E2024]"
      >
        <div className="grid items-start gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="section-label">STUDIO</p>
            <h2 id="studio-heading" className="mt-3">
              Who we are
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#8E949C] sm:text-lg">
              BrightStack was started in Mansehra by Hassan Saeed with Syed Abdur Raffay and Malik
              Fida Hussain. No sales team, no templates. The people on your first call are the same
              people who design your site, write the code and test it on real phones.
            </p>

            <ul className="mt-8 space-y-5">
              {TEAM.map((person) => (
                <li key={person.name} className="flex items-center gap-4">
                  <a
                    href={person.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${person.name} on LinkedIn`}
                    className="shrink-0 rounded-[10px]"
                  >
                    <img
                      src={person.photo}
                      alt=""
                      loading="lazy"
                      width="64"
                      height="64"
                      className="size-14 rounded-[10px] border border-[#1E2024] bg-[#121316] object-cover transition-[filter] duration-200 hover:brightness-115 sm:size-16"
                    />
                  </a>
                  <div>
                    <span className="block text-base text-[#F2F3F5]">
                      <span className="font-semibold">{person.name}</span>
                      <span className="text-[#8E949C]">, {person.role}</span>
                    </span>
                    <div className="mt-1.5 flex items-center gap-3">
                      {person.github && (
                        <a
                          href={person.github}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${person.name} on GitHub`}
                          className="text-[#8E949C] transition-colors hover:text-[#F2F3F5]"
                        >
                          <GitHubOutlineIcon />
                        </a>
                      )}
                      <a
                        href={person.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${person.name} on LinkedIn`}
                        className="text-[#8E949C] transition-colors hover:text-[#F2F3F5]"
                      >
                        <LinkedInOutlineIcon />
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:pt-8">
            <StudioBusinessCard />
          </div>
        </div>
      </section>

      <section
        id="process"
        aria-labelledby="process-heading"
        className="wrap section-space border-t border-[#1E2024]"
      >
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="section-label">PROCESS</p>
            <h2 id="process-heading" className="mt-3">
              How a project works
            </h2>
          </div>

          <ol className="divide-y divide-[#1E2024] border-y border-[#1E2024]">
            {PROCESS_STEPS.map((step) => (
              <li key={step} className="py-5 text-base leading-relaxed text-[#F2F3F5] sm:text-lg">
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
