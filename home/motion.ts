// Page-wide motion for the home page: sections and cards fade in as they scroll into view,
// a light passes along each section's top border, cards tilt toward the mouse with a soft
// glare, primary buttons lean toward the pointer, and a thin bar at the top shows scroll progress.
// Everything is skipped when the visitor asks for reduced motion.

export function startMotion(): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(pointer: fine)").matches;
  const cleanups: Array<() => void> = [];
  const root = document.documentElement;
  root.classList.add("motion-ready");

  // Scroll progress bar
  const bar = document.createElement("div");
  bar.className = "scroll-bar";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const onScroll = () => {
    const h = root.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  cleanups.push(() => {
    window.removeEventListener("scroll", onScroll);
    bar.remove();
  });

  if (reduced) {
    return () => cleanups.forEach((f) => f());
  }

  // Reveal on scroll: section headings, cards, list rows
  const targets = [
    ...document.querySelectorAll<HTMLElement>(
      "main section .section-label, main section h2, main section h2 + p, main .studio-card, main details, #process ol > li",
    ),
  ].filter((el) => !el.closest("#hero") && !el.closest(".studio-card .studio-card"));
  targets.forEach((el, i) => {
    el.classList.add("reveal");
    const siblings = el.parentElement ? [...el.parentElement.children].indexOf(el) : i;
    el.style.setProperty("--d", `${Math.min(siblings, 5) * 0.08}s`);
  });
  const sections = [...document.querySelectorAll<HTMLElement>("main section.section-space")];
  sections.forEach((s) => s.classList.add("sweep"));
  const revealObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        revealObserver.unobserve(e.target);
      }),
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  [...targets, ...sections].forEach((el) => revealObserver.observe(el));
  cleanups.push(() => revealObserver.disconnect());

  if (fine) {
    // Card tilt with glare
    document.querySelectorAll<HTMLElement>("main .studio-card").forEach((card) => {
      if (card.closest(".studio-card-tilt")) return;
      card.classList.add("tilt-card");
      const glare = document.createElement("span");
      glare.className = "card-glare";
      glare.setAttribute("aria-hidden", "true");
      card.appendChild(glare);
      const move = (e: PointerEvent) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--gx", `${x * 100}%`);
        card.style.setProperty("--gy", `${y * 100}%`);
        card.style.transform = `perspective(1400px) rotateX(${(0.5 - y) * 3}deg) rotateY(${(x - 0.5) * 4}deg) translateY(-4px)`;
      };
      const leave = () => {
        card.style.transform = "";
      };
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerleave", leave);
        glare.remove();
      });
    });

    // Buttons lean toward the pointer
    document.querySelectorAll<HTMLElement>(".btn-primary, .btn-secondary").forEach((b) => {
      const move = (e: PointerEvent) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.14}px, ${(e.clientY - r.top - r.height / 2) * 0.22}px)`;
      };
      const leave = () => {
        b.style.transform = "";
      };
      b.addEventListener("pointermove", move);
      b.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        b.removeEventListener("pointermove", move);
        b.removeEventListener("pointerleave", leave);
      });
    });
  }

  return () => cleanups.forEach((f) => f());
}
