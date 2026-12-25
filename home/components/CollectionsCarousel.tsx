const DEMOS_BASE = "https://hassansaeed14.github.io/brightstack-portfolio/";

interface ServiceItem {
  title: string;
  price: string;
  visual: "browser" | "dash" | "phone" | "flow";
  description: string;
  href: string;
}

const SERVICES: ServiceItem[] = [
  {
    title: "Websites",
    price: "Price on request",
    visual: "browser",
    description:
      "Clear, fast websites, storefronts and booking pages built from scratch for phones and desktops.",
    href: `${DEMOS_BASE}web-design-collection.html`,
  },
  {
    title: "Web apps",
    price: "Price on request",
    visual: "dash",
    description:
      "Dashboards, client portals and internal tools built around how your team works every day.",
    href: `${DEMOS_BASE}web-apps-collection.html`,
  },
  {
    title: "UI/UX design",
    price: "Price on request",
    visual: "phone",
    description:
      "Wireframes and clickable phone prototypes so you can test the flow before code is written.",
    href: `${DEMOS_BASE}uiux-collection.html`,
  },
  {
    title: "AI and automation",
    price: "Price on request",
    visual: "flow",
    description:
      "Practical assistants, classifiers and connected workflows that cut down manual tasks.",
    href: `${DEMOS_BASE}ai-automation-collection.html`,
  },
];

// Small animated pictures of each kind of work, carried over from the old portfolio's collection cards.
function ServiceVisual({ kind }: { kind: ServiceItem["visual"] }) {
  if (kind === "browser")
    return (
      <div className="vis" aria-hidden="true">
        <div className="vis-browser">
          <div className="bar"><i /><i /><i /></div>
          <div className="body">
            <div>
              <b className="h" />
              <b className="h h2" />
              <b />
              <b style={{ width: "70%" }} />
              <u />
            </div>
            <div className="img" />
          </div>
        </div>
      </div>
    );
  if (kind === "dash")
    return (
      <div className="vis" aria-hidden="true">
        <div className="vis-dash">
          <div className="kpis">
            <div>Tasks<b>24</b></div>
            <div>Clients<b>9</b></div>
            <div>Paid<b>96%</b></div>
          </div>
          <div className="chart">
            <svg viewBox="0 0 300 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="vis-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#c9cdd3" stopOpacity=".3" />
                  <stop offset="1" stopColor="#c9cdd3" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 80 L40 66 L80 72 L120 46 L160 54 L200 28 L240 36 L300 10 L300 100 L0 100Z" fill="url(#vis-area)" />
              <path className="line" d="M0 80 L40 66 L80 72 L120 46 L160 54 L200 28 L240 36 L300 10" fill="none" stroke="#f2f3f5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    );
  if (kind === "phone")
    return (
      <div className="vis" aria-hidden="true">
        <div className="vis-phone">
          <small>Today</small>
          <b>Move goal</b>
          <div className="ring" />
          <div className="row" />
          <div className="row" />
          <div className="row" />
        </div>
      </div>
    );
  return (
    <div className="vis vis-flow" aria-hidden="true">
      <svg viewBox="0 0 440 190" preserveAspectRatio="xMidYMid meet">
        <path d="M96 95 H168 M272 95 H344" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="1.5" />
        <path d="M96 95 H168 M272 95 H344" fill="none" stroke="#c9cdd3" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="4 5">
          <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1s" repeatCount="indefinite" />
        </path>
        <g fill="#17181c" stroke="rgba(255,255,255,.2)" strokeWidth="1.2">
          <rect x="14" y="68" width="82" height="54" rx="12" />
          <rect x="168" y="68" width="104" height="54" rx="12" stroke="#c9cdd3" strokeOpacity=".6" />
          <rect x="344" y="68" width="82" height="54" rx="12" />
        </g>
        <text x="55" y="100" textAnchor="middle">Inquiry</text>
        <text x="220" y="100" textAnchor="middle" style={{ fill: "#f2f3f5" }}>Classify</text>
        <text x="385" y="100" textAnchor="middle">Reply</text>
        <circle r="4.5" fill="#f2f3f5">
          <animateMotion dur="3.2s" repeatCount="indefinite" path="M96 95 H344" />
        </circle>
        <circle cx="220" cy="95" r="30" fill="none" stroke="#f2f3f5">
          <animate attributeName="r" values="30;62" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="stroke-opacity" values=".35;0" dur="3.2s" repeatCount="indefinite" />
        </circle>
      </svg>
    </div>
  );
}

function ArrowUpRight() {
  return (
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
    >
      <path d="M6 18 18 6M8 6h10v10" />
    </svg>
  );
}

export default function CollectionsCarousel() {
  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="wrap section-space border-t border-[#1E2024]"
    >
      <div className="max-w-2xl">
        <p className="section-label">SERVICES</p>
        <h2 id="services-heading" className="mt-3">
          What we do
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#8E949C] sm:text-lg">
          Four kinds of work. Each one has live examples you can try before you hire us.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {SERVICES.map((service) => (
          <article
            key={service.title}
            className="studio-card flex flex-col justify-between p-7 sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-2xl">
                  {service.title}
                </h3>
                <span className="text-sm font-semibold text-[#C9CDD3]">{service.price}</span>
              </div>
              <p className="mt-3 max-w-[48ch] text-base leading-relaxed text-[#8E949C]">
                {service.description}
              </p>
              <ServiceVisual kind={service.visual} />
            </div>

            <div className="mt-7">
              <a href={service.href} target="_blank" rel="noreferrer" className="silver-link">
                See examples <ArrowUpRight />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
