document.documentElement.classList.add("js");

// Die Tür geht auf: Raumfoto und Text einmal beim Laden einblenden
(function () {
  const hero = document.querySelector(".hero");
  const photo = document.querySelector(".hero-photo");
  if (!hero || !photo) return;
  const img = photo.querySelector("img");
  const open = () => requestAnimationFrame(() => {
    hero.classList.add("is-ready");
    photo.classList.add("is-open");
  });
  if (img.complete) open();
  else {
    img.addEventListener("load", open, { once: true });
    img.addEventListener("error", open, { once: true });
    setTimeout(open, 1200);
  }
})();

// Anfrageformular: Prüfung und Bestätigung (Versand wird in WordPress angebunden)
(function () {
  const form = document.getElementById("anfrage");
  if (!form) return;
  const required = [
    ["f-name", (el) => el.value.trim().length > 1],
    ["f-kontakt", (el) => el.value.trim().length > 4],
    ["f-anliegen", (el) => el.value.trim().length > 2],
    ["f-ds", (el) => el.checked],
  ];

  const check = (id, test) => {
    const el = document.getElementById(id);
    const field = el.closest(".field");
    const ok = test(el);
    field.classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    const err = field.querySelector(".error");
    if (err) {
      err.id = err.id || id + "-err";
      if (ok) el.removeAttribute("aria-describedby");
      else el.setAttribute("aria-describedby", err.id);
    }
    return ok;
  };

  required.forEach(([id, test]) => {
    const el = document.getElementById(id);
    el.addEventListener(el.type === "checkbox" ? "change" : "blur", () => {
      if (el.closest(".field").classList.contains("invalid") || el.value) check(id, test);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = required.map(([id, test]) => check(id, test));
    const firstBad = required[results.indexOf(false)];
    if (firstBad) {
      document.getElementById(firstBad[0]).focus();
      return;
    }
    const btn = form.querySelector(".btn-submit");
    btn.disabled = true;
    btn.textContent = "Wird gesendet …";
    setTimeout(() => {
      [...form.children].forEach((c) => { if (!c.classList.contains("form-success")) c.hidden = true; });
      const ok = form.querySelector(".form-success");
      ok.hidden = false;
      ok.setAttribute("tabindex", "-1");
      ok.focus();
    }, 600);
  });
})();
