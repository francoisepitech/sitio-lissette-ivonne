/* Lissette Ivonne — comportements du site (sans dépendance) */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const CONTENIDO = window.CONTENIDO || { galerias: {} };
  const MEDIOS = window.MEDIOS || {};
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- En-tête : fond plein après le haut de page ---------- */
  const header = $(".site-header");
  if (header && !header.hasAttribute("data-solid")) {
    const onScroll = () => header.classList.toggle("is-solid", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Menu mobile ---------- */
  const toggle = $(".menu-toggle");
  const nav = $(".nav");
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Cerrar" : "Menú";
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    $$("a", nav).forEach((a) => a.addEventListener("click", () => setOpen(false)));
  }

  /* ---------- Lien actif dans le menu ---------- */
  const navLinks = $$('.nav a[href^="#"]');
  if ("IntersectionObserver" in window && navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          navLinks.forEach((a) => a.removeAttribute("aria-current"));
          const link = byId.get(e.target.id);
          if (link) link.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* ---------- Emplacements vides : photo/vidéo absente => cadre "por venir" ---------- */
  $$(".slot").forEach((slot) => {
    const media = $("img, video", slot);
    if (!media) return slot.classList.add("is-empty");
    const markEmpty = () => slot.classList.add("is-empty");
    if (media.tagName === "IMG") {
      if (media.complete && media.naturalWidth === 0 && media.getAttribute("src")) markEmpty();
      media.addEventListener("error", markEmpty);
    } else {
      const sources = $$("source", media);
      const last = sources[sources.length - 1];
      (last || media).addEventListener("error", markEmpty);
    }
  });

  /* ---------- Galeries automatiques ---------- */
  const srcsetOf = (item) =>
    Object.entries(item.srcset).map(([w, path]) => `${path} ${w}w`).join(", ");
  const smallestOf = (item) => {
    const w = Object.keys(item.srcset).map(Number).sort((a, b) => a - b);
    return item.srcset[w[0]];
  };
  const largestOf = (item) => {
    const w = Object.keys(item.srcset).map(Number).sort((a, b) => b - a);
    return item.srcset[w[0]];
  };

  const lightboxSets = {};

  $$("[data-galeria]").forEach((el) => {
    const name = el.dataset.galeria;
    const conf = CONTENIDO.galerias[name] || {};
    const hide = new Set(conf.ocultar || []);
    const order = conf.orden || [];
    let items = (MEDIOS[name] || []).filter((i) => i.srcset && !hide.has(i.id));
    items.sort((a, b) => {
      const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.id.localeCompare(b.id);
    });
    const limit = Number(el.dataset.max || 0);
    if (limit) items = items.slice(0, limit);

    lightboxSets[name] = items.map((i) => ({
      src: largestOf(i),
      alt: (conf.alt || {})[i.id] || "Lissette Ivonne",
      credit: (conf.credito || {})[i.id] || "",
    }));

    const frag = document.createDocumentFragment();
    items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gallery-item reveal";
      const alt = lightboxSets[name][idx].alt;
      btn.setAttribute("aria-label", "Ampliar: " + alt);
      const img = document.createElement("img");
      img.src = smallestOf(item);
      img.srcset = srcsetOf(item);
      img.sizes = el.dataset.sizes || "(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw";
      img.width = item.width;
      img.height = item.height;
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = alt;
      btn.appendChild(img);
      btn.addEventListener("click", () => openLightbox(name, idx));
      frag.appendChild(btn);
    });

    const min = Number(conf.minimo || 0);
    for (let k = items.length; k < min; k++) {
      const ph = document.createElement("div");
      ph.className = "gallery-item slot is-empty ratio-4-5";
      ph.style.cursor = "default";
      ph.innerHTML = '<div class="slot-msg"><strong>Foto por venir</strong><span>img/' + name + "/</span></div>";
      frag.appendChild(ph);
    }
    el.appendChild(frag);
  });

  /* ---------- Bandeau photo : flèches ---------- */
  $$("[data-strip]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const strip = btn.closest(".wrap").querySelector(".gallery-strip");
      if (strip) strip.scrollBy({ left: Number(btn.dataset.strip) * strip.clientWidth * 0.8, behavior: "smooth" });
    })
  );

  /* ---------- Visionneuse photo ---------- */
  const lb = $("#lightbox");
  let lbSet = [], lbIndex = 0, lastFocus = null;
  function showLb() {
    const it = lbSet[lbIndex];
    $(".lightbox-img", lb).src = it.src;
    $(".lightbox-img", lb).alt = it.alt;
    $(".lightbox-count", lb).textContent =
      `${lbIndex + 1} / ${lbSet.length}` + (it.credit ? ` — ${it.credit}` : "");
  }
  function openLightbox(name, idx) {
    if (!lb) return;
    lbSet = lightboxSets[name]; lbIndex = idx; lastFocus = document.activeElement;
    showLb();
    lb.classList.add("is-open");
    document.body.style.overflow = "hidden";
    $(".modal-close", lb).focus();
  }
  function closeModal(modal) {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
    const frame = $("iframe", modal);
    if (frame) frame.src = "";
    if (lastFocus) lastFocus.focus();
  }
  if (lb) {
    $(".lightbox-prev", lb).addEventListener("click", () => { lbIndex = (lbIndex - 1 + lbSet.length) % lbSet.length; showLb(); });
    $(".lightbox-next", lb).addEventListener("click", () => { lbIndex = (lbIndex + 1) % lbSet.length; showLb(); });
  }

  /* ---------- Reel YouTube ---------- */
  const vm = $("#video-modal");
  $$("[data-open-reel]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!vm) return;
      lastFocus = document.activeElement;
      $("iframe", vm).src = CONTENIDO.reel;
      vm.classList.add("is-open");
      document.body.style.overflow = "hidden";
      $(".modal-close", vm).focus();
    })
  );

  $$(".modal").forEach((m) => {
    $(".modal-close", m).addEventListener("click", () => closeModal(m));
    m.addEventListener("click", (e) => { if (e.target === m) closeModal(m); });
  });
  document.addEventListener("keydown", (e) => {
    const open = $(".modal.is-open");
    if (!open) return;
    if (e.key === "Escape") closeModal(open);
    if (open === lb && e.key === "ArrowRight") $(".lightbox-next", lb).click();
    if (open === lb && e.key === "ArrowLeft") $(".lightbox-prev", lb).click();
  });

  /* ---------- Vidéo de présentation : lecture au clic ---------- */
  $$(".video-card").forEach((card) => {
    const v = $("video", card);
    const play = () => {
      card.classList.add("is-playing");
      v.controls = true;
      v.play();
    };
    $(".play", card).addEventListener("click", (e) => { e.stopPropagation(); play(); });
    v.addEventListener("click", () => { if (!card.classList.contains("is-playing")) play(); });
  });

  /* ---------- Vidéos d'ambiance : pause hors écran / si mouvement réduit ---------- */
  $$("video[data-ambient]").forEach((v) => {
    if (reduceMotion) { v.removeAttribute("autoplay"); v.pause(); return; }
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()))
      .observe(v);
  });

  /* ---------- Défilement page par page, lent et doux (ordinateur) ----------
     La molette, PageDown/PageUp/Espace et les liens du menu amènent en douceur
     au début de la section suivante. Une section plus haute que l'écran
     (galerie) se lit normalement jusqu'à son bas avant de passer à la suivante.
     Sur téléphone/tablette, c'est le calage natif du navigateur (CSS). */
  const DUREE = 700; // ms — augmenter pour plus lent, diminuer pour plus vif
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const panelMode = window.matchMedia("(min-width: 961px) and (min-height: 640px)");
  const pages = $$(".poster, .section, .page-hero");
  if (finePointer && !reduceMotion && pages.length > 1) {
    const syncMode = () => document.documentElement.classList.toggle("js-snap", panelMode.matches);
    syncMode();
    panelMode.addEventListener("change", syncMode);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let animating = false;
    let quietUntil = 0;
    let quietMax = 0;

    const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
    const tops = () => pages.map((p) => p.getBoundingClientRect().top + window.scrollY);

    function animateTo(y) {
      y = Math.max(0, Math.min(maxY(), Math.round(y)));
      const from = window.scrollY;
      if (Math.abs(y - from) < 2) return;
      animating = true;
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / DUREE);
        window.scrollTo(0, from + (y - from) * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else {
          animating = false;
          const end = performance.now();
          quietUntil = end + 120;   // petite pause après l'arrivée
          quietMax = end + 350;     // jamais plus longtemps que ça
        }
      };
      requestAnimationFrame(step);
    }

    // Renvoie la cible, ou null si le défilement normal doit s'appliquer
    function target(dir, delta) {
      const y = window.scrollY, vh = window.innerHeight, T = tops();
      let i = 0;
      T.forEach((top, k) => { if (top <= y + 2) i = k; });
      const top = T[i];
      const bottom = i + 1 < T.length ? T[i + 1] : maxY() + vh;
      const tall = bottom - top > vh + 2; // section plus haute que l'écran (rare sur ordinateur)
      if (dir > 0) {
        if (tall && y + vh < bottom - 2) {           // section haute, pas encore en bas
          return y + vh + delta < bottom ? null : bottom - vh;
        }
        return i + 1 < T.length ? T[i + 1] : maxY();
      }
      if (y > top + 2) {                      // remonter dans la section
        return tall && y - delta > top ? null : top;
      }
      if (i === 0) return 0;
      const prevTop = T[i - 1];
      return top - prevTop > vh + 2 ? top - vh : prevTop; // section haute : arriver par son bas
    }

    window.addEventListener("wheel", (e) => {
      if (!panelMode.matches || e.ctrlKey || Math.abs(e.deltaY) < 3 || $(".modal.is-open")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // geste horizontal (bandeau photo)
      const now = performance.now();
      if (animating || now < quietUntil) {
        e.preventDefault();
        // absorbe la fin d'inertie du pavé tactile, sans jamais bloquer longtemps
        if (!animating) quietUntil = Math.min(quietMax, now + 120);
        return;
      }
      const dir = Math.sign(e.deltaY);
      const t = target(dir, Math.abs(e.deltaY));
      if (t === null) return;
      e.preventDefault();
      animateTo(t);
    }, { passive: false });

    window.addEventListener("keydown", (e) => {
      if (!panelMode.matches || $(".modal.is-open") || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const keys = { PageDown: 1, PageUp: -1, " ": e.shiftKey ? -1 : 1 };
      const dir = keys[e.key];
      if (!dir) return;
      e.preventDefault();
      if (animating) return;
      const t = target(dir, window.innerHeight * 0.9);
      animateTo(t === null ? window.scrollY + dir * window.innerHeight * 0.9 : t);
    });

    $$('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href").slice(1);
        const el = id && document.getElementById(id);
        if (!el || !panelMode.matches) return;
        e.preventDefault();
        animateTo(el.getBoundingClientRect().top + window.scrollY);
        history.replaceState(null, "", "#" + id);
      })
    );
  }

  /* ---------- Téléphone / tablette : défilement libre, enchaînement en fin de section ----------
     On fait défiler normalement. Quand on s'arrête alors que la frontière entre deux sections
     est à l'écran et que la section suivante en occupe déjà une bonne part (SEUIL), la page
     glisse en douceur jusqu'à elle. En remontant, c'est la même chose vers la section précédente.
     Partout ailleurs (au milieu d'une section, d'une galerie…), rien ne bouge. */
  const SEUIL = 0.3; // 0.3 = la section suivante doit occuper au moins 30 % de l'écran
  if (!finePointer && !reduceMotion && pages.length > 1) {
    let lastY = window.scrollY, dir = 1, touching = false, auto = false, timer = 0, autoTimer = 0;
    const topsT = () => pages.map((p) => p.getBoundingClientRect().top + window.scrollY);

    const settle = () => {
      if (touching || auto || $(".modal.is-open") || $(".nav.is-open")) return;
      const y = window.scrollY, vh = window.innerHeight, T = topsT();
      // une frontière entre deux sections est-elle visible ?
      const k = T.findIndex((t, i) => i > 0 && t > y + 1 && t < y + vh - 1);
      if (k < 0) return;                              // au milieu d'une section : défilement normal
      const b = T[k] - y;                             // hauteur de la frontière dans l'écran
      let target;
      if (dir > 0) {
        if (b > vh * (1 - SEUIL)) return;             // la suite est à peine visible : on ne fait rien
        target = T[k];                                // → début de la section suivante
      } else {
        if (b < vh * SEUIL) return;                   // la section précédente est à peine visible
        const prev = T[k - 1];
        target = T[k] - prev > vh ? T[k] - vh : prev; // → fin (section haute) ou début de la précédente
      }
      if (Math.abs(target - y) < 2) return;
      auto = true;
      window.scrollTo({ top: target, behavior: "smooth" });
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => { auto = false; lastY = window.scrollY; }, 1000);
    };

    window.addEventListener("touchstart", () => { touching = true; auto = false; }, { passive: true });
    window.addEventListener("touchend", () => { touching = false; }, { passive: true });
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (!auto && Math.abs(y - lastY) > 1) dir = y > lastY ? 1 : -1;
      lastY = y;
      clearTimeout(timer);
      timer = setTimeout(settle, 160); // attend la fin de l'élan du doigt
    }, { passive: true });
  }

  /* ---------- Apparition au défilement ---------- */
  const reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((r) => r.classList.add("is-visible"));
  } else {
    const ro = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); ro.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((r) => ro.observe(r));
  }

  /* ---------- Année du pied de page ---------- */
  $$("[data-year]").forEach((y) => (y.textContent = new Date().getFullYear()));
})();
