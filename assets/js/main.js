document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hero: Die Tür geht auf
(function () {
  const hero = document.querySelector(".hero");
  const photo = document.querySelector(".hero-photo");
  if (!hero || !photo) return;
  const img = photo.querySelector("img");
  let done = false;
  const open = () => {
    if (done) return;
    done = true;
    requestAnimationFrame(() => {
      hero.classList.add("is-ready");
      photo.classList.add("is-open");
    });
  };
  if (img.complete) open();
  else {
    img.addEventListener("load", open, { once: true });
    img.addEventListener("error", open, { once: true });
    setTimeout(open, 1200);
  }
})();

// Header bekommt Schatten, sobald der Seitenanfang verlassen ist
(function () {
  const header = document.querySelector(".site-header");
  const hero = document.querySelector(".hero");
  if (!header || !hero || !("IntersectionObserver" in window)) return;
  const sentinel = document.createElement("div");
  sentinel.style.cssText = "position:absolute;top:0;height:1px;width:1px;";
  hero.prepend(sentinel);
  new IntersectionObserver(([e]) => header.classList.toggle("is-scrolled", !e.isIntersecting)).observe(sentinel);
})();

// Zitat in Wörter teilen (für das Einfärben beim Lesen)
(function () {
  const p = document.querySelector(".about-quote p");
  if (!p || !CSS.supports("animation-timeline: view()")) return;
  p.innerHTML = p.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`)
    .join(" ");
})();

// Einblenden beim Scrollen: Masken, Listen, Fotos, Ablauf
(function () {
  const els = document.querySelectorAll("[data-reveal]");
  // Kürzer werdende Abstände: wirkt wie eine Welle, nicht wie ein Metronom
  const gaps = [0, 0.09, 0.16, 0.21, 0.25, 0.28, 0.3];
  els.forEach((el) => {
    const type = el.dataset.reveal;
    if (type === "list") [...el.children].forEach((c, i) => c.style.setProperty("--d", (gaps[i] ?? 0.3) + "s"));
    if (type === "steps") [...el.children].forEach((c, i) => c.style.setProperty("--d", i * 0.28 + "s"));
  });
  if (!("IntersectionObserver" in window) || reduceMotion) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        (e.target._revealEl || e.target).classList.add("is-in");
        io.unobserve(e.target);
      }
    }),
    { rootMargin: "0px 0px -12% 0px", threshold: 0.15 }
  );
  els.forEach((el) => {
    // Maskierte Überschriften sind unsichtbar beschnitten: den Elternblock beobachten
    if (el.dataset.reveal === "mask") {
      el.parentElement._revealEl = el;
      io.observe(el.parentElement);
    } else io.observe(el);
  });
})();

// Anfrageformular in drei Schritten (Versand wird in WordPress angebunden)
(function () {
  const form = document.getElementById("anfrage");
  if (!form) return;
  const steps = [...form.querySelectorAll(".form-step")];
  const bars = [...form.querySelectorAll(".form-progress span")];
  const now = form.querySelector("[data-step-now]");
  const btnNext = form.querySelector("[data-next]");
  const btnBack = form.querySelector("[data-back]");
  const btnSubmit = form.querySelector(".btn-submit");
  let current = 0;

  const rules = {
    "f-anliegen": (el) => el.value.trim().length > 2,
    "f-name": (el) => el.value.trim().length > 1,
    "f-kontakt": (el) => el.value.trim().length > 4,
    "f-ds": (el) => el.checked,
  };

  const check = (el) => {
    const test = rules[el.id];
    if (!test) return true;
    const field = el.closest(".field");
    const ok = test(el);
    field.classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    const err = field.querySelector(".error");
    if (err) ok ? el.removeAttribute("aria-describedby") : el.setAttribute("aria-describedby", err.id);
    return ok;
  };

  Object.keys(rules).forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener(el.type === "checkbox" ? "change" : "blur", () => {
      if (el.closest(".field").classList.contains("invalid")) check(el);
    });
    el.addEventListener("input", () => {
      if (el.closest(".field").classList.contains("invalid")) check(el);
    });
  });

  const validStep = (i) => {
    const fields = [...steps[i].querySelectorAll("input, textarea")].filter((el) => rules[el.id]);
    const results = fields.map(check);
    const bad = fields[results.indexOf(false)];
    if (bad) bad.focus();
    return !bad;
  };

  const show = (i, dir) => {
    steps[current].hidden = true;
    steps[current].classList.remove("is-current", "enter-next", "enter-back");
    current = i;
    const step = steps[current];
    step.hidden = false;
    step.classList.add("is-current", dir === "back" ? "enter-back" : "enter-next");
    bars.forEach((b, j) => b.classList.toggle("is-active", j <= current));
    now.textContent = current + 1;
    btnBack.hidden = current === 0;
    btnNext.hidden = current === steps.length - 1;
    btnSubmit.hidden = current !== steps.length - 1;
    const legend = step.querySelector("legend");
    legend.setAttribute("tabindex", "-1");
    legend.focus({ preventScroll: true });
    const top = form.getBoundingClientRect().top;
    if (top < 80) form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  btnNext.addEventListener("click", () => {
    if (validStep(current)) show(current + 1, "next");
  });
  btnBack.addEventListener("click", () => show(current - 1, "back"));

  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && current < steps.length - 1) {
      e.preventDefault();
      btnNext.click();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validStep(current)) return;
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Wird gesendet …";
    setTimeout(() => {
      [...form.children].forEach((c) => { if (!c.classList.contains("form-success")) c.hidden = true; });
      const ok = form.querySelector(".form-success");
      ok.hidden = false;
      ok.focus();
    }, 600);
  });
})();
