import { useEffect, useState } from "react";
import salon from "/glow-salon.webp?url";

const DEMOS_BASE = "https://hassansaeed14.github.io/brightstack-portfolio/";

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

/* -------------------------------------------------------------------------- */
/* FEATURED PROJECT: GLOW STUDIO                                              */
/* -------------------------------------------------------------------------- */

const GLOW_TREATMENTS = [
  { id: "cut", name: "Cut and blow-dry", duration: "45 min", price: 2500 },
  { id: "facial", name: "Facial", duration: "60 min", price: 3500 },
  { id: "mani", name: "Manicure", duration: "40 min", price: 1500 },
] as const;

const GLOW_SLOTS = ["10:00", "13:00", "14:30", "16:00"] as const;

function GlowFeature() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [slot, setSlot] = useState<(typeof GLOW_SLOTS)[number]>("14:30");
  const treatment = GLOW_TREATMENTS[selectedIdx];

  return (
    <article className="studio-card overflow-hidden">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        {/* Interactive Salon Booking & Owner Schedule Preview */}
        <div className="relative min-h-[400px] border-b border-[#1E2024] bg-[#0B0C0E] p-5 sm:p-7 lg:border-r lg:border-b-0">
          <img
            src={salon}
            alt="Glow Studio salon interior"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-35 grayscale-[35%]"
          />

          <div className="relative z-10 grid gap-4 sm:grid-cols-[1.15fr_0.85fr] sm:items-start">
            {/* Client Booking Sheet */}
            <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
              <div className="flex items-center justify-between border-b border-[#1E2024] pb-3">
                <span className="text-sm font-semibold text-[#F2F3F5]">Book a visit</span>
                <span className="text-xs text-[#8E949C]">Sample data</span>
              </div>

              <div className="mt-3 space-y-1.5" role="group" aria-label="Salon treatments">
                {GLOW_TREATMENTS.map((item, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      aria-pressed={active}
                      className={`flex w-full items-center justify-between rounded-[8px] border px-3 py-2 text-left text-xs transition-colors ${
                        active
                          ? "border-[#C9CDD3] bg-[#0B0C0E] text-[#F2F3F5]"
                          : "border-[#1E2024] bg-[#121316] text-[#8E949C] hover:text-[#F2F3F5]"
                      }`}
                    >
                      <span className="font-semibold text-[#F2F3F5]">
                        {item.name}{" "}
                        <span className="ml-1 font-normal text-[#8E949C]">{item.duration}</span>
                      </span>
                      <span>Rs {item.price.toLocaleString()}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2024] pt-3">
                <div className="flex flex-wrap gap-1" role="group" aria-label="Available times">
                  {GLOW_SLOTS.map((time) => {
                    const active = time === slot;
                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setSlot(time)}
                        aria-pressed={active}
                        className={`rounded-[6px] border px-2 py-1 text-xs transition-colors ${
                          active
                            ? "border-[#C9CDD3] bg-[#F2F3F5] font-semibold text-[#0B0C0E]"
                            : "border-[#1E2024] bg-[#0B0C0E] text-[#8E949C] hover:text-[#F2F3F5]"
                        }`}
                      >
                        {time}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-[#F2F3F5]">
                  Total: Rs {treatment.price.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Owner Schedule View */}
            <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
              <div className="flex items-center justify-between border-b border-[#1E2024] pb-3">
                <span className="text-xs font-semibold text-[#F2F3F5]">Owner schedule</span>
                <span className="text-xs text-[#8E949C]">Sample data</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs">
                <li className="flex items-center justify-between text-[#8E949C]">
                  <span>Ayesha M. (Cut)</span>
                  <span>10:00</span>
                </li>
                <li className="flex items-center justify-between text-[#8E949C]">
                  <span>Fatima N. (Facial)</span>
                  <span>11:30</span>
                </li>
                <li className="flex items-center justify-between rounded-[6px] border border-[#1E2024] bg-[#0B0C0E] px-2.5 py-1.5 font-semibold text-[#F2F3F5]">
                  <span>Selected ({treatment.name})</span>
                  <span className="text-[#C9CDD3]">{slot}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Feature Copy */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
          <div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#F2F3F5] sm:text-3xl">
              Glow Studio
            </h3>
            <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-[#8E949C]">
              A booking page for a salon. Clients pick a treatment and a free time, and the owner
              sees the day's schedule in one place.
            </p>
          </div>

          <div className="mt-8">
            <a
              href={`${DEMOS_BASE}booking-system-demo.html`}
              target="_blank"
              rel="noreferrer"
              className="silver-link"
            >
              Open live demo <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* TWO-COLUMN GRID PROJECTS                                                   */
/* -------------------------------------------------------------------------- */

type TaskStatus = "To do" | "In progress" | "Done";
const STATUS_ORDER: TaskStatus[] = ["To do", "In progress", "Done"];

const CURRENCIES = {
  USD: { symbol: "$", amount: 1250, pkrRate: 278.5 },
  EUR: { symbol: "EUR ", amount: 1150, pkrRate: 301.2 },
  GBP: { symbol: "GBP ", amount: 980, pkrRate: 352.4 },
} as const;

function NexoraCard() {
  const [tasks, setTasks] = useState<
    Array<{ id: string; title: string; client: string; status: TaskStatus }>
  >([
    { id: "t1", title: "Design system setup", client: "Vanguard", status: "In progress" },
    { id: "t2", title: "Payment gateway", client: "Nexus Corp", status: "To do" },
    { id: "t3", title: "Invoice export", client: "FinTech Core", status: "Done" },
  ]);
  const [currency, setCurrency] = useState<keyof typeof CURRENCIES>("USD");

  const cycleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const next = STATUS_ORDER[(STATUS_ORDER.indexOf(task.status) + 1) % STATUS_ORDER.length];
        return { ...task, status: next };
      }),
    );
  };

  const activeCurrency = CURRENCIES[currency];
  const convertedPkr = Math.round(activeCurrency.amount * activeCurrency.pkrRate);

  return (
    <article className="studio-card flex flex-col justify-between overflow-hidden">
      <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5">
        <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
          <div className="flex items-center justify-between border-b border-[#1E2024] pb-2.5 text-xs">
            <span className="font-semibold text-[#F2F3F5]">Tasks and invoices</span>
            <span className="text-[#8E949C]">Sample data</span>
          </div>

          <div className="divide-y divide-[#1E2024]">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => cycleTask(task.id)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs"
              >
                <span>
                  <span className="font-semibold text-[#F2F3F5]">{task.title}</span>
                  <span className="ml-2 text-[#8E949C]">{task.client}</span>
                </span>
                <span className="rounded-[6px] border border-[#1E2024] bg-[#0B0C0E] px-2 py-0.5 text-[#C9CDD3]">
                  {task.status}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2024] pt-3 text-xs">
            <div className="flex gap-1" role="group" aria-label="Select currency">
              {(Object.keys(CURRENCIES) as Array<keyof typeof CURRENCIES>).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  aria-pressed={currency === code}
                  className={`rounded-[6px] border px-2 py-0.5 transition-colors ${
                    currency === code
                      ? "border-[#C9CDD3] bg-[#F2F3F5] font-semibold text-[#0B0C0E]"
                      : "border-[#1E2024] text-[#8E949C] hover:text-[#F2F3F5]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <span className="text-[#8E949C]">
              Sample invoice: {activeCurrency.symbol}
              {activeCurrency.amount.toLocaleString()} ={" "}
              <span className="font-semibold text-[#F2F3F5]">
                Rs {convertedPkr.toLocaleString()}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-2xl">
            Nexora
          </h3>
          <p className="mt-2.5 text-base leading-relaxed text-[#8E949C]">
            A dashboard for a small agency: tasks, client status and invoices in one screen.
          </p>
        </div>
        <div className="mt-6">
          <a
            href={`${DEMOS_BASE}nexora-flagship-project.html`}
            target="_blank"
            rel="noreferrer"
            className="silver-link"
          >
            Open live demo <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}

const INITIAL_GRID = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
  [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1],
  [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
];
const TRACK_NAMES = ["Kick", "Snare", "Hat", "Bass"] as const;

function CadenceCard() {
  const [grid, setGrid] = useState<number[][]>(INITIAL_GRID);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % 12);
    }, 180);
    return () => window.clearInterval(timer);
  }, [playing]);

  const toggleCell = (row: number, col: number) => {
    setGrid((prev) =>
      prev.map((r, rIdx) =>
        rIdx === row ? r.map((cell, cIdx) => (cIdx === col ? (cell ? 0 : 1) : cell)) : r,
      ),
    );
  };

  return (
    <article className="studio-card flex flex-col justify-between overflow-hidden">
      <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5">
        <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
          <div className="flex items-center justify-between border-b border-[#1E2024] pb-2.5 text-xs">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="rounded-[6px] border border-[#1E2024] bg-[#0B0C0E] px-2.5 py-1 font-semibold text-[#F2F3F5] hover:border-[#C9CDD3]"
            >
              {playing ? "Pause" : "Play pattern"}
            </button>
            <span className="text-[#8E949C]">124 BPM (Sample data)</span>
          </div>

          <div className="mt-3 space-y-1.5" role="group" aria-label="Step sequencer grid">
            {grid.map((row, rIdx) => (
              <div
                key={TRACK_NAMES[rIdx]}
                className="grid grid-cols-[2.6rem_1fr] items-center gap-2"
              >
                <span className="text-xs text-[#8E949C]">{TRACK_NAMES[rIdx]}</span>
                <div className="grid grid-cols-12 gap-1">
                  {row.map((on, cIdx) => {
                    const isPlayhead = playing && cIdx === step;
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        onClick={() => toggleCell(rIdx, cIdx)}
                        aria-label={`${TRACK_NAMES[rIdx]} step ${cIdx + 1}`}
                        aria-pressed={Boolean(on)}
                        className={`h-6 rounded-[4px] border transition-colors ${
                          on
                            ? isPlayhead
                              ? "border-[#F2F3F5] bg-[#F2F3F5]"
                              : "border-[#C9CDD3] bg-[#C9CDD3]"
                            : isPlayhead
                              ? "border-[#C9CDD3] bg-[#1E2024]"
                              : "border-[#1E2024] bg-[#0B0C0E] hover:border-[#8E949C]"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-2xl">
            Cadence
          </h3>
          <p className="mt-2.5 text-base leading-relaxed text-[#8E949C]">
            A beat maker that runs in the browser. Upload your own sounds, add effects, play.
          </p>
        </div>
        <div className="mt-6">
          <a
            href={`${DEMOS_BASE}cadence-beatmaker.html`}
            target="_blank"
            rel="noreferrer"
            className="silver-link"
          >
            Open live demo <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}

const ATLAS_COMMANDS = [
  {
    label: "Organize files",
    command: '"Sort today\'s downloads into folders and send a summary."',
    steps: [
      ["Voice check", "Confirms registered speaker"],
      ["Step plan", "Lists folder and message actions"],
      ["Execution", "Runs desktop tools and verifies result"],
    ],
  },
  {
    label: "Recover error",
    command: '"Check why the local server stopped and restart it."',
    steps: [
      ["Screen check", "Reads active terminal window"],
      ["Step plan", "Finds port conflict and fallback"],
      ["Recovery", "Frees port and restarts process"],
    ],
  },
] as const;

function AtlasCard() {
  const [idx, setIdx] = useState(0);
  const current = ATLAS_COMMANDS[idx];

  return (
    <article className="studio-card flex flex-col justify-between overflow-hidden">
      <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5">
        <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2024] pb-2.5 text-xs">
            <div className="flex gap-1" role="group" aria-label="Sample voice commands">
              {ATLAS_COMMANDS.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-pressed={idx === i}
                  className={`rounded-[6px] border px-2.5 py-1 transition-colors ${
                    idx === i
                      ? "border-[#C9CDD3] bg-[#F2F3F5] font-semibold text-[#0B0C0E]"
                      : "border-[#1E2024] text-[#8E949C] hover:text-[#F2F3F5]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="text-[#8E949C]">Sample data</span>
          </div>

          <p className="mt-3 rounded-[6px] border border-[#1E2024] bg-[#0B0C0E] px-3 py-2 text-xs text-[#F2F3F5]">
            {current.command}
          </p>

          <ol className="mt-2.5 space-y-1.5 text-xs">
            {current.steps.map(([stage, detail], stepIdx) => (
              <li
                key={stage}
                className="flex items-center justify-between gap-3 rounded-[6px] border border-[#1E2024] bg-[#0B0C0E] px-3 py-1.5"
              >
                <span className="font-semibold text-[#F2F3F5]">
                  {stepIdx + 1}. {stage}
                </span>
                <span className="truncate text-[#8E949C]">{detail}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-2xl">
            ATLAS
          </h3>
          <p className="mt-2.5 text-base leading-relaxed text-[#8E949C]">
            A voice assistant for Windows. It checks who is speaking, plans the steps, uses the
            computer and recovers when a step fails. Built by Syed Abdur Raffay.
          </p>
        </div>
        <div className="mt-6">
          <a
            href="https://contra.com/p/qgY7UqgL-atlas-ai-voice-assistant-for-windows"
            target="_blank"
            rel="noreferrer"
            className="silver-link"
          >
            View project details <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}

const SCATTER_POINTS: Array<[number, number, 0 | 1]> = [
  [28, 30, 1],
  [44, 48, 1],
  [58, 28, 1],
  [74, 54, 1],
  [90, 40, 1],
  [108, 60, 1],
  [152, 74, 0],
  [170, 58, 0],
  [188, 86, 0],
  [208, 70, 0],
  [228, 90, 0],
  [246, 80, 0],
];

function ChurnCard() {
  const [engagement, setEngagement] = useState(6.8);
  const z = -1.15 * (engagement - 5.1);
  const churnProb = Math.round((1 / (1 + Math.exp(-z))) * 100);
  const probeX = 20 + ((engagement - 1) / 9) * 240;
  const probeY = 96 - ((engagement - 1) / 9) * 58;

  return (
    <article className="studio-card flex flex-col justify-between overflow-hidden">
      <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5">
        <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2024] pb-2.5 text-xs">
            <span className="font-semibold text-[#F2F3F5]">Churn risk: {churnProb}%</span>
            <span className="text-[#8E949C]">Sample data</span>
          </div>

          <svg
            viewBox="0 0 280 112"
            className="mt-3 h-[112px] w-full rounded-[6px] border border-[#1E2024] bg-[#0B0C0E]"
            aria-hidden="true"
          >
            <line
              x1="92"
              y1="8"
              x2="176"
              y2="104"
              stroke="#C9CDD3"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {SCATTER_POINTS.map(([cx, cy, churned], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="3" fill={churned ? "#8E949C" : "#C9CDD3"} />
            ))}
            <circle cx={probeX} cy={probeY} r="5" fill="#F2F3F5" stroke="#0B0C0E" strokeWidth="2" />
          </svg>

          <label className="mt-3 flex items-center justify-between gap-4 text-xs text-[#8E949C]">
            <span>Activity score: {engagement.toFixed(1)} (Sample data)</span>
            <input
              type="range"
              min="1"
              max="10"
              step="0.2"
              value={engagement}
              onChange={(e) => setEngagement(Number(e.target.value))}
              aria-label="Sample customer activity score"
              className="h-1.5 w-32 accent-[#C9CDD3] sm:w-40"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-2xl">
            Churn Model
          </h3>
          <p className="mt-2.5 text-base leading-relaxed text-[#8E949C]">
            A small machine learning model that trains inside your browser and shows how it makes
            its decision.
          </p>
        </div>
        <div className="mt-6">
          <a
            href={`${DEMOS_BASE}churn-risk-model.html`}
            target="_blank"
            rel="noreferrer"
            className="silver-link"
          >
            Open live demo <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}


/* -------------------------------------------------------------------------- */
/* FEATURED PROJECT: MIRRORA                                                  */
/* -------------------------------------------------------------------------- */

// Numbers from a real run of MIRRORA's sample study (12 synthetic users, seed 2026).
const MIRRORA_PROFILES = [
  { name: "First-time visitor", users: 4, done: 4, time: 229 },
  { name: "Mobile-first user", users: 3, done: 3, time: 74 },
  { name: "Keyboard-only user", users: 2, done: 2, time: 126 },
  { name: "Impatient shopper", users: 2, done: 1, time: 58 },
  { name: "Price-conscious customer", users: 1, done: 1, time: 152 },
] as const;

function MirroraFeature() {
  const [pick, setPick] = useState(3);
  const p = MIRRORA_PROFILES[pick];

  return (
    <article className="studio-card overflow-hidden">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5 sm:p-7 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between pb-3 text-xs">
            <span className="font-semibold text-[#F2F3F5]">Study: order two pastries at Noor Bakehouse</span>
            <span className="text-[#8E949C]">From a real run</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              ["Synthetic users", "12"],
              ["Completed", "92%"],
              ["Median time", "126s"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-3">
                <p className="text-xs text-[#8E949C]">{k}</p>
                <p className="mt-1 text-lg font-semibold text-[#F2F3F5]">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-[10px] border border-[#1E2024] bg-[#121316] p-3" role="group" aria-label="Results by profile">
            <p className="mb-2 text-xs font-semibold text-[#C9CDD3]">By profile. Pick one.</p>
            <div className="space-y-1.5">
              {MIRRORA_PROFILES.map((x, i) => (
                <button
                  key={x.name}
                  type="button"
                  aria-pressed={i === pick}
                  onClick={() => setPick(i)}
                  className={`grid w-full grid-cols-[1fr_auto] items-center gap-3 rounded-[8px] border px-3 py-2 text-left text-xs transition-colors ${
                    i === pick ? "border-[#C9CDD3] bg-[#0B0C0E]" : "border-[#1E2024] hover:border-[#8E949C]"
                  }`}
                >
                  <span className="text-[#F2F3F5]">{x.name}</span>
                  <span className="flex items-center gap-2 text-[#8E949C]">
                    <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#1E2024] sm:block" aria-hidden="true">
                      <span className="block h-full rounded-full bg-[#C9CDD3]" style={{ width: `${(x.done / x.users) * 100}%` }} />
                    </span>
                    {x.done}/{x.users} done
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-[10px] border border-[#1E2024] bg-[#121316] p-3 text-xs leading-relaxed" aria-live="polite">
            <p className="font-semibold text-[#F2F3F5]">{p.name}</p>
            <p className="mt-1 text-[#8E949C]">
              {p.done} of {p.users} completed, median {p.time} simulated seconds.
              {p.done < p.users
                ? " One gave up looking for the next step. The report links to that session and the step where it happened."
                : " No problems recorded for this profile."}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold text-[#8E949C]">New · React, a browser engine and ML</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-3xl">
              MIRRORA
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[#8E949C]">
              Synthetic user research. MIRRORA creates visitors with different patience, habits and
              needs, from first-timers to keyboard-only users, sends them through a task on a real
              website and records every click. Then it groups them by behaviour, flags unusual
              sessions and writes a report where every finding links to its evidence.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#8E949C]">
              Its first runs found two real bugs in our own demo sites. Set up the sample study and
              watch 12 users try to order pastries.
            </p>
          </div>
          <div className="mt-6">
            <a href={`${DEMOS_BASE}mirrora/`} target="_blank" rel="noreferrer" className="silver-link">
              Open MIRRORA <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* FEATURED PROJECT: TABLY                                                    */
/* -------------------------------------------------------------------------- */

type TicketStage = "New" | "Cooking" | "Ready";
const TICKET_STAGES: TicketStage[] = ["New", "Cooking", "Ready"];

function TablyFeature() {
  const [tickets, setTickets] = useState<
    Array<{ id: string; table: number; items: string; stage: TicketStage }>
  >([
    { id: "a", table: 4, items: "1 Chicken karahi, 3 Garlic naan", stage: "Cooking" },
    { id: "b", table: 7, items: "2 Smash burger, 1 Loaded fries", stage: "New" },
    { id: "c", table: 2, items: "1 Chicken alfredo, 1 Cold coffee", stage: "Ready" },
  ]);
  const advance = (id: string) =>
    setTickets((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, stage: TICKET_STAGES[(TICKET_STAGES.indexOf(t.stage) + 1) % TICKET_STAGES.length] }
          : t,
      ),
    );

  return (
    <article className="studio-card overflow-hidden">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <div className="border-b border-[#1E2024] bg-[#0B0C0E] p-5 sm:p-7 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between pb-3 text-xs">
            <span className="font-semibold text-[#F2F3F5]">Kitchen board</span>
            <span className="text-[#8E949C]">Sample data. Tap a ticket to move it.</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {TICKET_STAGES.map((stage) => (
              <div key={stage} className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-3">
                <p className="mb-2 text-xs font-semibold text-[#C9CDD3]">
                  {stage}{" "}
                  <span className="text-[#8E949C]">
                    {tickets.filter((t) => t.stage === stage).length}
                  </span>
                </p>
                <div className="space-y-2">
                  {tickets
                    .filter((t) => t.stage === stage)
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => advance(t.id)}
                        className="block w-full rounded-[8px] border border-[#1E2024] bg-[#0B0C0E] p-2.5 text-left text-xs transition-colors hover:border-[#C9CDD3]"
                        aria-label={`Table ${t.table}, ${stage}. Move to next stage`}
                      >
                        <span className="block text-base font-semibold text-[#F2F3F5]">T{t.table}</span>
                        <span className="mt-1 block leading-snug text-[#8E949C]">{t.items}</span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1.2fr]">
            <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-3">
              <p className="text-xs text-[#8E949C]">Sales today</p>
              <p className="mt-1 text-lg font-semibold text-[#F2F3F5]">Rs 15,010</p>
            </div>
            <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-3">
              <p className="text-xs text-[#8E949C]">Average kitchen time</p>
              <p className="mt-1 text-lg font-semibold text-[#F2F3F5]">12 min</p>
            </div>
            <div className="rounded-[10px] border border-[#1E2024] bg-[#121316] p-3">
              <p className="text-xs text-[#8E949C]">Customer's phone, table 7</p>
              <p className="mt-1 text-sm font-semibold text-[#F2F3F5]">
                Order is{" "}
                {(tickets.find((t) => t.id === "b")?.stage ?? "New") === "New"
                  ? "received"
                  : (tickets.find((t) => t.id === "b")?.stage ?? "").toLowerCase()}
              </p>
              <p className="mt-0.5 text-xs text-[#8E949C]">Updates when the kitchen moves T7</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold text-[#8E949C]">New · React and Firebase</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#F2F3F5] sm:text-3xl">
              Tably
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[#8E949C]">
              A live restaurant ordering system. Customers scan the QR code on their table and order
              from their phone, the ticket lands on the kitchen board in under a second, and the owner
              changes the menu and sees today's sales as they happen. On a real database, with its own
              security rules.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#8E949C]">
              Open it on your laptop, scan the code with your phone, and watch your order arrive.
            </p>
          </div>
          <div className="mt-6">
            <a href={`${DEMOS_BASE}tably/`} target="_blank" rel="noreferrer" className="silver-link">
              Open live demo <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function SelectedWork() {
  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="wrap section-space border-t border-[#1E2024]"
    >
      <div className="max-w-2xl">
        <p className="section-label">WORK</p>
        <h2 id="work-heading" className="mt-3">
          Selected work
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#8E949C] sm:text-lg">
          Every project below is a working demo. Click around, it's real.
        </p>
      </div>

      <div className="mt-10 space-y-6">
        <MirroraFeature />
        <TablyFeature />
        <GlowFeature />
        <div className="grid gap-6 md:grid-cols-2">
          <NexoraCard />
          <CadenceCard />
          <AtlasCard />
          <ChurnCard />
        </div>
      </div>
    </section>
  );
}
