/* ==========================================================================
   Amaldev V S — Portfolio interactions
   1. Theme (dark mode) toggle with localStorage + OS preference
   2. Smooth scrolling that accounts for the sticky header
   3. Mobile navigation menu
   4. Active nav link highlighting on scroll
   5. Scroll reveal animations
   6. Header shadow + reading progress bar
   7. Footer year
   ========================================================================== */

(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     1. THEME TOGGLE
     --------------------------------------------------------------- */
  const THEME_KEY = 'avs-portfolio-theme';
  const themeToggle = document.getElementById('themeToggle');

  function readStoredTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (err) {
      return null; // private browsing / storage disabled
    }
  }

  function storeTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      /* non-fatal */
    }
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);

    if (themeToggle) {
      const isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a1120' : '#f7f9fc');
  }

  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  applyTheme(readStoredTheme() || (systemDark.matches ? 'dark' : 'light'));

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeTheme(next);
    });
  }

  // Follow the OS only while the visitor has not made an explicit choice.
  systemDark.addEventListener('change', function (event) {
    if (!readStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });

  /* ---------------------------------------------------------------
     2 + 3. NAVIGATION: smooth scroll and mobile menu
     --------------------------------------------------------------- */
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('primaryNav');
  const navToggle = document.getElementById('navToggle');
  const navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));

  function headerHeight() {
    return header ? header.offsetHeight : 0;
  }

  function closeMenu() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
  }

  function toggleMenu() {
    if (!nav || !navToggle) return;
    const isOpen = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  }

  if (navToggle) navToggle.addEventListener('click', toggleMenu);

  // Close the mobile menu on Escape or when clicking outside it.
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && nav && nav.classList.contains('is-open')) {
      closeMenu();
      navToggle.focus();
    }
  });

  document.addEventListener('click', function (event) {
    if (!nav || !nav.classList.contains('is-open')) return;
    if (nav.contains(event.target) || navToggle.contains(event.target)) return;
    closeMenu();
  });

  // Smooth scroll with sticky-header offset for every in-page anchor.
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;

      const target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      closeMenu();

      const top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight() + 1;

      window.scrollTo({
        top: top,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      // Keep the URL shareable without triggering a second jump.
      if (history.replaceState) history.replaceState(null, '', id);

      // Move keyboard focus to the destination for screen-reader users.
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------------------------------------------------------------
     4. ACTIVE NAV LINK HIGHLIGHTING
     --------------------------------------------------------------- */
  const sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute('href'));
    })
    .filter(Boolean);

  function setActiveLink() {
    const offset = headerHeight() + 90;
    let currentId = sections.length ? '#' + sections[0].id : null;

    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= offset) currentId = '#' + section.id;
    });

    // At the very bottom, force the last section active.
    if (window.innerHeight + window.pageYOffset >= document.body.offsetHeight - 4 && sections.length) {
      currentId = '#' + sections[sections.length - 1].id;
    }

    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('href') === currentId);
    });
  }

  /* ---------------------------------------------------------------
     5. SCROLL REVEAL
     --------------------------------------------------------------- */
  const revealItems = document.querySelectorAll('.reveal');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          // Slight stagger for items that share a row.
          const delay = Number(entry.target.dataset.revealDelay || 0);
          setTimeout(function () {
            entry.target.classList.add('is-visible');
          }, delay);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );

    // Stagger siblings inside each grid/list container.
    document.querySelectorAll('.grid, .timeline, .edu-list').forEach(function (group) {
      Array.prototype.slice.call(group.querySelectorAll('.reveal')).forEach(function (el, i) {
        el.dataset.revealDelay = String(Math.min(i, 5) * 80);
      });
    });

    revealItems.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ---------------------------------------------------------------
     6. HEADER STATE + READING PROGRESS
     --------------------------------------------------------------- */
  const progressBar = document.getElementById('scrollProgress');

  function onScroll() {
    const y = window.pageYOffset;

    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? (y / max) * 100 : 0;
      progressBar.style.width = pct.toFixed(2) + '%';
    }

    setActiveLink();
  }

  // rAF-throttled scroll handler.
  let ticking = false;
  window.addEventListener(
    'scroll',
    function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        onScroll();
        ticking = false;
      });
    },
    { passive: true }
  );

  window.addEventListener('resize', function () {
    if (window.innerWidth > 820) closeMenu();
    onScroll();
  });

  onScroll();

  /* ---------------------------------------------------------------
     7. FOOTER YEAR
     --------------------------------------------------------------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
