/* Portfolio interactions, scroll choreography, milestone slider, and filter controls */

(function () {
  // Reading progress indicator
  const progressBar = document.getElementById("reading-progress");
  if (progressBar) {
    window.addEventListener(
      "scroll",
      () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const height =
          document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = height > 0 ? Math.min(100, (scrollTop / height) * 100) : 0;
        progressBar.style.width = `${pct}%`;
      },
      { passive: true }
    );
  }

  // Mobile navigation toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }

  // Scroll-triggered reveal observer
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  // Category filter tabs + Tag chip triggers
  const filterBtns = document.querySelectorAll(".filter-btn");
  const workCards = document.querySelectorAll(".work-card, .featured-story[data-category]");

  function applyFilter(category) {
    filterBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === category);
    });
    workCards.forEach((card) => {
      const cats = (card.dataset.category || "").split(" ");
      const show = category === "all" || cats.includes(category);
      card.classList.toggle("is-hidden", !show);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.filter || "all");
    });
  });

  document.querySelectorAll(".tag-chip[data-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const target = chip.dataset.filter || "all";
      applyFilter(target);
      const sec = document.getElementById("projects");
      if (sec) sec.scrollIntoView({ behavior: "smooth" });
    });
  });

  // One-click email copy
  const copyBtn = document.getElementById("copy-email-btn");
  const emailInput = document.getElementById("email-input");
  if (copyBtn && emailInput) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(emailInput.value);
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1800);
      } catch {
        emailInput.select();
      }
    });
  }

  // One-click share URL copy buttons
  document.querySelectorAll(".copy-share-btn[data-copy-url]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const url = btn.getAttribute("data-copy-url") || window.location.href;
      const originalText = btn.textContent || "Copy Share Link";
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = "Link Copied!";
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      } catch {
        window.prompt("Copy this link:", url);
      }
    });
  });

  // Conference photo lightbox viewer
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  if (lightbox && lightboxImg && lightboxCaption) {
    document.querySelectorAll("[data-lightbox-src]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const src = trigger.getAttribute("data-lightbox-src");
        const cap = trigger.getAttribute("data-lightbox-caption") || "";
        if (!src) return;
        lightboxImg.setAttribute("src", src);
        lightboxImg.setAttribute("alt", cap);
        lightboxCaption.textContent = cap;
        lightbox.classList.add("open");
      });
    });

    function closeLightbox() {
      lightbox.classList.remove("open");
      lightboxImg.setAttribute("src", "");
    }

    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
    });
  }

  // Milestones interactive carousel
  const milestones = [
    {
      kicker: "Recent Conference · Dec 2026",
      title: "Oral Presenter — 2nd ISRC 2026 (DU)",
      desc: "Presented 'Why Formal Autonomy Alone Falls Short' at DU Senate Bhaban (ID: ISRC-2026-2700) and held 1-on-1 talks with three keynote speakers.",
    },
    {
      kicker: "Organizational Leadership",
      title: "Co-Founder & President — RSBRU",
      desc: "Co-founded Research Society - BRUR (2025–Present), leading campus AI & methodology workshops.",
    },
    {
      kicker: "Flagship OSINT System",
      title: "The Sentinel Project — Live Observatory",
      desc: "GDELT-style global safety monitor uniting MapLibre 3D/2D maps, live news feeds, and EN/BN rumor verification.",
    },
    {
      kicker: "Youth Innovation & Field Work",
      title: "BRAC Carnival of Change (2025)",
      desc: "Active contributor across BRAC youth carnivals and the Amra Notun changemaker community.",
    },
    {
      kicker: "Presentation Award",
      title: "Best Presenter — Cogniverse 1.0",
      desc: "Recognized for structured delivery and visual clarity at the BRUR Business Club competition.",
    },
    {
      kicker: "National Research Stage",
      title: "1st Undergraduate Research Summit",
      desc: "Presented undergraduate research at the TSC Auditorium, University of Dhaka (Certificate of Participation, 2023).",
    },
    {
      kicker: "Applied Industry Research",
      title: "Research Assistant — HIAR",
      desc: "Conducted unsupervised stock-market anomaly screening and structured verification workflows (Jan–Dec 2025).",
    },
  ];
  let slideIdx = 0;
  const slideKicker = document.getElementById("slide-kicker");
  const slideTitle = document.getElementById("slide-title");
  const slideDesc = document.getElementById("slide-desc");
  const prevBtn = document.getElementById("prev-slide");
  const nextBtn = document.getElementById("next-slide");

  function renderSlide() {
    if (!slideKicker || !slideTitle || !slideDesc) return;
    const item = milestones[slideIdx];
    slideKicker.textContent = item.kicker;
    slideTitle.textContent = item.title;
    slideDesc.textContent = item.desc;
  }

  if (prevBtn && nextBtn) {
    prevBtn.addEventListener("click", () => {
      slideIdx = (slideIdx - 1 + milestones.length) % milestones.length;
      renderSlide();
    });
    nextBtn.addEventListener("click", () => {
      slideIdx = (slideIdx + 1) % milestones.length;
      renderSlide();
    });
    renderSlide();
  }
})();
