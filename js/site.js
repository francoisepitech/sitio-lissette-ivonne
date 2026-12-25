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
    // data-apercu="3" : n'afficher que les premières photos sur la page (la visionneuse garde tout)
    const apercu = Number(el.dataset.apercu || 0);
    const visibles = apercu ? items.slice(0, apercu) : items;
    visibles.forEach((item, idx) => {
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

    const min = apercu ? 0 : Number(conf.minimo || 0);
    for (let k = items.length; k < min; k++) {
      const ph = document.createElement("div");
      ph.className = "gallery-item slot is-empty ratio-4-5";
      ph.style.cursor = "default";
      ph.innerHTML = '<div class="slot-msg"><strong>Foto por venir</strong><span>img/' + name + "/</span></div>";
      frag.appendChild(ph);
    }
    el.appendChild(frag);
  });

  /* ---------- Bouton « Ver todas las fotos » ----------
     Ouvre la visionneuse sur toutes les photos de la galerie, ou, si une page est indiquée
     dans js/contenido.js (galerias.<nom>.pagina), mène à cette page. */
  $$("[data-ver-galeria]").forEach((btn) => {
    const name = btn.dataset.verGaleria;
    const conf = CONTENIDO.galerias[name] || {};
    const total = (lightboxSets[name] || []).length;
    const grid = $('[data-galeria="' + name + '"]');
    const shown = grid ? grid.children.length : 0;
    const box = btn.closest(".gallery-more") || btn;
    if (!conf.pagina && total <= shown) { box.hidden = true; return; }
    if (!conf.pagina) btn.textContent += " (" + total + ")";
    btn.addEventListener("click", () => {
      if (conf.pagina) window.location.href = conf.pagina;
      else openLightbox(name, 0);
    });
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

  /* ---------- Défilement section par section (souris, pavé tactile, écran tactile, clavier) ----------
     Un geste = une section : la page glisse en douceur jusqu'au début de la section suivante
     (ou précédente). Un petit geste involontaire ne déclenche rien (SEUIL_*), et l'élan d'un
     pavé tactile ne fait jamais sauter plus d'une section. Pour aller vite, on enchaîne :
     un nouveau geste pendant le glissement le prolonge jusqu'à la section d'après, sans à-coup.
     Une section plus haute que l'écran (téléphone, galerie) se lit normalement ; dès que le geste
     dépasse son bord, la page enchaîne sur la section voisine (jamais de retour en arrière). */
  const DUREE = 900;        // ms — durée du glissement (plus grand = plus lent et plus doux)
  const SEUIL_ROUE = 60;    // px cumulés à la molette / au pavé tactile avant de changer de section
  const SEUIL_DOIGT = 45;   // px à parcourir du doigt (ou un geste vif)
  const FIN_GESTE = 220;    // ms sans événement molette = fin du geste (et de son élan)
  const ECART_MIN = 300;    // ms minimum entre deux sections enchaînées
  const pages = $$(".poster, .section, .page-hero");
  if (!reduceMotion && pages.length > 1) {
    document.documentElement.classList.add("js-snap"); // le script remplace le calage CSS
    const busy = () => $(".modal.is-open") || $(".nav.is-open");
    const vh = () => window.innerHeight;
    const maxY = () => document.documentElement.scrollHeight - vh();
    const tops = () => pages.map((p) => p.getBoundingClientRect().top + window.scrollY);
    let animating = false, frame = 0, anim = null, goal = 0, lastStep = -1e9;
    let lastY = window.scrollY, dir = 1, timer = 0, mouseDown = false, from = null; // défilement libre

    // Courbe douce (départ et arrivée en douceur) qui garde la vitesse acquise si on la prolonge
    function sample(now) {
      const { p0, v0, p1, t0, d } = anim;
      const s = Math.min(1, (now - t0) / d), s2 = s * s, s3 = s2 * s;
      return {
        s,
        p: (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * d * v0 + (3 * s2 - 2 * s3) * p1,
        v: ((6 * s2 - 6 * s) * p0 + (3 * s2 - 4 * s + 1) * d * v0 + (6 * s - 6 * s2) * p1) / d,
      };
    }
    // v0 : vitesse du défilement déjà en cours (px/ms), pour enchaîner sans à-coup
    function animateTo(y, duree = DUREE, v0 = 0) {
      y = Math.max(0, Math.min(maxY(), Math.round(y)));
      const now = performance.now();
      const p = window.scrollY;
      const v = Math.sign(v0) === Math.sign(y - p) ? Math.max(-2, Math.min(2, v0)) : 0;
      const cur = anim ? sample(now) : { p, v };
      clearTimeout(timer);
      if (Math.abs(y - cur.p) < 2 && !anim) return;
      goal = y;
      anim = { p0: cur.p, v0: cur.v, p1: y, t0: now, d: duree };
      if (animating) return; // la boucle en cours suit la nouvelle cible
      animating = true;
      const step = (t) => {
        const c = sample(t);
        window.scrollTo(0, c.p);
        if (c.s < 1) frame = requestAnimationFrame(step);
        else { animating = false; anim = null; lastY = window.scrollY; from = null; } // arrivé : rien à caler
      };
      frame = requestAnimationFrame(step);
    }
    const base = () => (animating ? goal : window.scrollY); // d'où partir : la cible en cours, s'il y en a une

    // Où aller dans la direction dir depuis y ; null = défilement normal (dans une section haute)
    function target(dir, delta, y = base()) {
      const h = vh(), T = tops();
      let i = 0;
      T.forEach((top, k) => { if (top <= y + 2) i = k; });
      const top = T[i];
      const bottom = i + 1 < T.length ? T[i + 1] : maxY() + h;
      const tall = bottom - top > h + 2;
      if (dir > 0) {
        if (tall && y + h + delta < bottom - 2) return null; // il reste à lire en dessous
        return i + 1 < T.length ? T[i + 1] : maxY();
      }
      if (y > top + 2) {
        if (!tall) return top;
        if (y - delta > top) return null;                    // il reste à lire au-dessus
      }
      if (i === 0) return 0;
      const prevTop = T[i - 1];
      return top - prevTop > h + 2 ? top - h : prevTop; // section haute : arriver par son bas
    }

    // Change de section, au plus une fois tous les ECART_MIN ms
    function go(t, v0 = 0) {
      const now = performance.now();
      if (animating && Math.abs(t - goal) > 2 && now - lastStep < ECART_MIN) return;
      lastStep = now;
      animateTo(t, DUREE, v0);
    }
    const isStep = (t) => Math.abs(t - base()) > vh() / 2; // un simple ajustement au bord ne demande pas de seuil

    /* Molette et pavé tactile */
    let wheelSum = 0, wheelLast = 0, wheelAbs = 0, wheelLocked = false, pad = false, wheelV = 0, wheelVAt = 0;
    window.addEventListener("wheel", (e) => {
      if (e.ctrlKey || !e.deltaY || busy()) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // geste horizontal (bandeau photo)
      const now = performance.now();
      const delta = e.deltaMode ? 100 : Math.abs(e.deltaY); // Firefox : lignes / pages
      // Nouveau geste : après une pause, à chaque cran de souris, ou quand le pavé tactile
      // accélère de nouveau (son élan, lui, ne fait que ralentir)
      const cran = e.deltaMode !== 0 ||
        (e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && e.wheelDeltaY !== -3 * e.deltaY); // -3 : pavé tactile Mac
      const gap = now - wheelLast, pause = gap > FIN_GESTE;
      pad = !cran || (pad && !pause); // un geste de pavé tactile le reste jusqu'à la pause (son élan peut imiter un cran)
      const fresh = pause || (cran && !pad) || (delta >= 40 && delta > wheelAbs * 1.3);
      wheelLast = now; wheelAbs = delta;
      if (fresh) { wheelSum = 0; wheelLocked = false; }
      const dir = Math.sign(e.deltaY);
      const t = wheelLocked ? undefined : target(dir, delta);
      if (t === null && !animating) { // lecture d'une section haute : défilement normal
        wheelSum = 0; wheelV = (dir * delta) / Math.max(16, gap); wheelVAt = now;
        return;
      }
      e.preventDefault();
      if (t == null) return; // élan d'un geste déjà utilisé
      if (Math.sign(wheelSum) !== dir) wheelSum = 0;
      wheelSum += dir * delta;
      if (isStep(t) && Math.abs(wheelSum) < SEUIL_ROUE) return;
      wheelLocked = true;
      go(t, now - wheelVAt < 100 ? wheelV : 0);
    }, { passive: false });

    /* Écran tactile : le doigt tire légèrement la page, puis elle glisse à la section voisine.
       Pendant un glissement, un nouveau geste l'emmène à la section d'après. */
    let touch = null;
    window.addEventListener("touchstart", (e) => {
      touch = e.touches.length === 1 && !busy()
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY, from: window.scrollY, t: performance.now(), mode: null }
        : null;
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (!touch) return;
      const dx = e.touches[0].clientX - touch.x, dy = touch.y - e.touches[0].clientY;
      if (!touch.mode) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        const dir = Math.sign(dy);
        const t = Math.abs(dx) > Math.abs(dy) ? null : target(dir, Math.abs(dy));
        if (animating) touch.mode = t === null ? "lock" : "page";
        else touch.mode = t === null || Math.abs(t - touch.from) < 2 ? "native" : "page";
        touch.dir = dir; touch.to = t; touch.pull = !animating;
      }
      if (touch.mode === "native") return;
      e.preventDefault();
      if (touch.pull && touch.mode === "page" && Math.sign(dy) === touch.dir) window.scrollTo(0, touch.from + dy * 0.25);
    }, { passive: false });
    window.addEventListener("touchend", (e) => {
      const tc = touch; touch = null;
      if (from !== null && !animating) { clearTimeout(timer); timer = setTimeout(settle, 180); } // doigt relevé sans élan
      if (!tc || tc.mode !== "page") return;
      const dy = tc.y - e.changedTouches[0].clientY;
      const speed = Math.abs(dy) / (performance.now() - tc.t);
      const enough = Math.sign(dy) === tc.dir && (Math.abs(dy) > SEUIL_DOIGT || (Math.abs(dy) > 25 && speed > 0.4));
      if (enough || (tc.pull && !isStep(tc.to))) go(tc.to);
      else if (tc.pull) animateTo(tc.from, 300); // geste trop petit : retour en place
    });
    window.addEventListener("touchcancel", () => { if (touch && touch.pull && touch.mode === "page") animateTo(touch.from, 300); touch = null; });

    /* Clavier */
    window.addEventListener("keydown", (e) => {
      if (busy() || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || e.target.isContentEditable) return;
      const keys = { PageDown: 1, PageUp: -1, ArrowDown: 1, ArrowUp: -1, " ": e.shiftKey ? -1 : 1 };
      const dir = keys[e.key];
      if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
      const step = e.key.startsWith("Arrow") ? 80 : vh() * 0.9;
      const t = target(dir, step);
      if (t === null && !animating) return; // section haute : défilement normal
      e.preventDefault();
      if (t !== null) go(t);
    });

    /* Liens du menu (#section) */
    $$('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href").slice(1);
        const el = id && document.getElementById(id);
        if (!el) return;
        e.preventDefault();
        animateTo(el.getBoundingClientRect().top + window.scrollY);
        history.replaceState(null, "", "#" + id);
      })
    );

    /* Défilement libre (élan du doigt, ascenseur, Début/Fin…) : si une frontière reste à l'écran,
       on continue dans le sens du mouvement vers la section voisine */
    window.addEventListener("mousedown", () => { mouseDown = true; });
    window.addEventListener("mouseup", () => {
      mouseDown = false;
      if (from !== null) { clearTimeout(timer); timer = setTimeout(settle, 180); } // ascenseur relâché
    });
    const settle = () => {
      if (touch || mouseDown) return; // doigt ou ascenseur encore tenus : on attend qu'ils lâchent
      const start = from; from = null; // position au début de ce défilement libre
      if (animating || busy()) return;
      const y = window.scrollY, h = vh(), T = tops();
      if (y >= maxY() - 1 || T.some((t) => Math.abs(t - y) < 2)) return; // déjà calé
      const k = T.findIndex((t, i) => i > 0 && t > y + 1 && t < y + h - 1);
      if (k >= 0) {
        const prev = T[k - 1];
        animateTo(dir > 0 ? T[k] : T[k] - prev > h ? T[k] - h : prev); // précédente : par son bas si elle est haute
        return;
      }
      // L'élan a franchi de peu le début d'une section (ou le bas, en remontant) : on s'y cale
      const lines = dir > 0 ? T : T.slice(1).map((t) => t - h);
      const crossed = lines.find((l) => (dir > 0 ? start < l - 1 && y > l : start > l + 1 && y < l) && Math.abs(y - l) < h / 2);
      if (start !== null && crossed !== undefined) animateTo(crossed);
    };
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (animating || Math.abs(y - lastY) < 1) { lastY = y; return; } // mouvement du script, pas de l'utilisateur
      if (from === null) from = lastY;
      dir = y > lastY ? 1 : -1;
      lastY = y;
      clearTimeout(timer);
      timer = setTimeout(settle, 180); // attend la fin de l'élan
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
