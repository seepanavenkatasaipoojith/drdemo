/**
 * Clinic Website Interactive Script
 * Pure vanilla JavaScript — works offline and over file:// or HTTP.
 */

(function () {
  "use strict";

  // Official Medicover Hospitals Srikakulam OPD Schedule (Mon–Sat: 10:00 AM – 4:00 PM)
  const CLINIC_SCHEDULE = {
    0: { label: "Sunday", sessions: [] }, // Routine OPD closed; 24/7 Emergency Trauma at Medicover
    1: { label: "Monday", sessions: [[10 * 60, 16 * 60]] },
    2: { label: "Tuesday", sessions: [[10 * 60, 16 * 60]] },
    3: { label: "Wednesday", sessions: [[10 * 60, 16 * 60]] },
    4: { label: "Thursday", sessions: [[10 * 60, 16 * 60]] },
    5: { label: "Friday", sessions: [[10 * 60, 16 * 60]] },
    6: { label: "Saturday", sessions: [[10 * 60, 16 * 60]] },
  };

  /* -------------------- Helper Functions -------------------- */
  function formatMinutesTo12h(totalMinutes) {
    const hours24 = Math.floor(totalMinutes / 60);
    const mins = String(totalMinutes % 60).padStart(2, "0");
    const suffix = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return `${hours12}:${mins} ${suffix}`;
  }

  /* -------------------- 1. Sticky Header & Mobile Menu -------------------- */
  function initNavigation() {
    const header = document.getElementById("site-header");
    const menuToggle = document.getElementById("menu-toggle");
    const mobileNav = document.getElementById("mobile-nav");
    const desktopLinks = Array.from(document.querySelectorAll(".nav-desktop .nav-link"));

    if (header) {
      const updateHeaderScroll = () => {
        header.classList.toggle("is-scrolled", window.scrollY > 12);
      };
      updateHeaderScroll();
      window.addEventListener("scroll", updateHeaderScroll, { passive: true });
    }

    function setMobileMenuOpen(isOpen) {
      if (!menuToggle || !mobileNav) return;
      menuToggle.classList.toggle("is-open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );
      mobileNav.hidden = !isOpen;
    }

    if (menuToggle && mobileNav) {
      menuToggle.addEventListener("click", () => {
        const currentlyOpen = menuToggle.getAttribute("aria-expanded") === "true";
        setMobileMenuOpen(!currentlyOpen);
      });

      mobileNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMobileMenuOpen(false));
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !mobileNav.hidden) {
          setMobileMenuOpen(false);
          menuToggle.focus();
        }
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth > 960 && !mobileNav.hidden) {
          setMobileMenuOpen(false);
        }
      });
    }

    // Active section highlight using IntersectionObserver
    const sections = desktopLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const targetId = `#${entry.target.id}`;
            desktopLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === targetId);
            });
          });
        },
        {
          rootMargin: "-30% 0px -55% 0px",
          threshold: 0,
        }
      );

      sections.forEach((section) => observer.observe(section));
    }
  }

  /* -------------------- 2. Live Clinic Status & Today Row -------------------- */
  function initClinicTimings() {
    const now = new Date();
    const todayIndex = now.getDay();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    // Highlight current day in schedule table
    const todayRow = document.querySelector(`.hours-table tr[data-day="${todayIndex}"]`);
    if (todayRow) {
      todayRow.classList.add("is-today");
      const todayBadge = todayRow.querySelector(".today-pill");
      if (todayBadge) {
        todayBadge.hidden = false;
      }
    }

    // Compute live open/closed status
    const todaySchedule = CLINIC_SCHEDULE[todayIndex];
    let isOpenNow = false;
    let statusMessage = "Closed Now";
    let headerSummary = "Closed Today • 24/7 Helpline: 040-68334455";

    if (todaySchedule && todaySchedule.sessions.length > 0) {
      const activeSession = todaySchedule.sessions.find(
        ([start, end]) => nowMinutes >= start && nowMinutes < end
      );

      if (activeSession) {
        isOpenNow = true;
        const closeStr = formatMinutesTo12h(activeSession[1]);
        statusMessage = `Open Now • Closes at ${closeStr}`;
        headerSummary = `OPD Open Today until ${closeStr}`;
      } else {
        const nextTodaySession = todaySchedule.sessions.find(([start]) => nowMinutes < start);
        if (nextTodaySession) {
          const openStr = formatMinutesTo12h(nextTodaySession[0]);
          statusMessage = `Closed Now • Opens at ${openStr}`;
          headerSummary = `OPD Opens Today at ${openStr}`;
        } else {
          statusMessage = "Closed for Today";
          headerSummary = "OPD Closed for Today • 24/7 Helpline: 040-68334455";
        }
      }
    } else {
      statusMessage = "Closed Today (Sunday)";
    }

    const liveBadge = document.getElementById("clinic-live-badge");
    if (liveBadge) {
      liveBadge.textContent = statusMessage;
      liveBadge.classList.toggle("is-open", isOpenNow);
      liveBadge.classList.toggle("is-closed", !isOpenNow);
    }

    const headerStatus = document.getElementById("header-clinic-status");
    if (headerStatus) {
      headerStatus.textContent = headerSummary;
    }

    const statusDot = document.querySelector(".top-bar__status .status-dot");
    if (statusDot) {
      statusDot.classList.toggle("is-closed", !isOpenNow);
    }
  }

  /* -------------------- 3. Scroll Reveal Animations -------------------- */
  function initScrollReveal() {
    const targets = Array.from(
      document.querySelectorAll(".section-header, .card, .emergency-box, .testimonials-note")
    );
    if (targets.length === 0) return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      return;
    }

    document.documentElement.classList.add("has-motion");

    // Stagger cards slightly within their parent grid/container
    const containerCounters = new WeakMap();
    targets.forEach((el) => {
      el.classList.add("reveal");
      const parent = el.parentElement;
      if (parent) {
        const index = containerCounters.get(parent) || 0;
        containerCounters.set(parent, index + 1);
        el.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 65}ms`);
      }
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        el.classList.add("is-revealed");
      } else {
        observer.observe(el);
      }
    });
  }

  /* -------------------- 4. Footer Year -------------------- */
  function initFooterYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* -------------------- Initialize All -------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initClinicTimings();
    initScrollReveal();
    initFooterYear();
  });
})();
