import { useState } from "react";
import { KINDS, PROJECTS, siteRoot } from "../../site/projects.js";

// Every demo on the site, so the home page links to all of them. Filter by kind; the list comes
// from site/projects.js, the same list Stacky and the search use.

type Kind = "web" | "app" | "ux" | "ai";
const FILTERS: Array<["all" | Kind, string]> = [
  ["all", "All"],
  ["web", "Websites"],
  ["app", "Web apps"],
  ["ux", "UI/UX design"],
  ["ai", "AI and automation"],
];

export default function AllProjects() {
  const [kind, setKind] = useState<"all" | Kind>("all");
  const demos = (PROJECTS as Array<{ h: string; t: string; k: string; d: string }>).filter((p) => p.k !== "page");
  const shown = demos.filter((p) => kind === "all" || p.k === kind);

  return (
    <section id="projects" aria-labelledby="projects-heading" className="wrap section-space border-t border-[#1E2024]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="section-label">ALL PROJECTS</p>
          <h2 id="projects-heading" className="mt-3">
            Everything we've built
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#8E949C] sm:text-lg">
            {demos.length} working demos. Point at one and Stacky will tell you about it.
          </p>
        </div>
        <button type="button" data-open-search className="btn-secondary min-h-10 px-4 text-sm">
          Search projects <kbd className="ml-1 rounded border border-[#2A2D32] px-1.5 text-xs text-[#8E949C]">Ctrl K</kbd>
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects">
        {FILTERS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`min-h-10 rounded-[10px] border px-4 text-sm font-semibold transition-colors ${
              kind === k
                ? "border-[#F2F3F5] bg-[#F2F3F5] text-[#0B0C0E]"
                : "border-[#1E2024] bg-[#121316] text-[#C9CDD3] hover:border-[#C9CDD3]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.h} className="project-tile">
            <a href={siteRoot() + p.h} className="studio-card group flex h-full flex-col gap-2 p-6">
              <span className="text-xs font-semibold tracking-[0.12em] text-[#8E949C] uppercase">
                {KINDS[p.k as keyof typeof KINDS]}
              </span>
              <span className="flex items-center justify-between gap-3 text-lg font-semibold text-[#F2F3F5]">
                {p.t}
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-[#C9CDD3] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <path d="M6 18 18 6M8 6h10v10" />
                </svg>
              </span>
              <span className="text-sm leading-relaxed text-[#8E949C]">{p.d}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
