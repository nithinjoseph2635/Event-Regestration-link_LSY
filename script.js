/**
 * ============================================================
 *  LSY Event Registration Website – Main JavaScript
 *  Single-page application controller with particle effects,
 *  portal animation, page navigation, scroll animations,
 *  mobile menu, lazy loading, and back-to-top functionality.
 * ============================================================
 */

(function () {
  'use strict';

  /* ──────────────────────────────────────────────────────────
   *  CONSTANTS & CONFIGURATION
   * ────────────────────────────────────────────────────────── */

  const PARTICLE_COUNT = 100;            // Number of particles on intro canvas
  const PARTICLE_CONNECTION_DIST = 120;  // Max px distance to draw connecting lines
  const PARTICLE_COLORS = [
    'rgba(255, 255, 255,',               // white
    'rgba(173, 216, 230,',               // light blue
    'rgba(255, 215, 0,'                  // gold
  ];

  const PORTAL_PHASE_TIMINGS = {
    phase1: 0,
    phase2: 1500,
    phase3: 3500,
    phase4: 5500,
    phase5: 7000,
    end: 8000
  };

  const MIST_LAYER_COUNT = 7;
  const PORTAL_FLOATING_PARTICLE_COUNT = 30;
  const SCROLL_TOP_THRESHOLD = 300;

  /* ──────────────────────────────────────────────────────────
   *  DOM REFERENCES  (resolved once on DOMContentLoaded)
   * ────────────────────────────────────────────────────────── */

  let particlesCanvas;
  let ctx;
  let enterBtn;
  let mainNav;
  let navLinks;
  let mobileMenuBtn;
  let navLinksContainer;
  let portalOverlay;
  let pages;
  let backToTopBtn;

  /* ──────────────────────────────────────────────────────────
   *  STATE
   * ────────────────────────────────────────────────────────── */

  let particles = [];
  let animationFrameId = null;
  let currentPage = 'intro-page';
  let isPortalAnimating = false;

  /* ============================================================
   *  1. PARTICLE SYSTEM
   * ============================================================ */

  /**
   * Create a single particle object with randomised properties.
   */
  function createParticle(canvasW, canvasH) {
    const colorBase = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    const opacity = 0.2 + Math.random() * 0.6; // 0.2 – 0.8
    return {
      x: Math.random() * canvasW,
      y: Math.random() * canvasH,
      size: 1 + Math.random() * 2,             // 1 – 3 px
      speedX: (Math.random() - 0.5) * 0.6,
      speedY: (Math.random() - 0.5) * 0.6,
      opacity: opacity,
      color: colorBase + opacity + ')'
    };
  }

  /**
   * Initialise all particles for the intro canvas.
   */
  function initParticles() {
    particlesCanvas = document.getElementById('particles-canvas');
    if (!particlesCanvas) return;

    ctx = particlesCanvas.getContext('2d');
    resizeCanvas();
    particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(createParticle(particlesCanvas.width, particlesCanvas.height));
    }
    animateParticles();
  }

  /**
   * Fit canvas to its parent / viewport.
   */
  function resizeCanvas() {
    if (!particlesCanvas) return;
    particlesCanvas.width = particlesCanvas.parentElement
      ? particlesCanvas.parentElement.offsetWidth
      : window.innerWidth;
    particlesCanvas.height = particlesCanvas.parentElement
      ? particlesCanvas.parentElement.offsetHeight
      : window.innerHeight;
  }

  /**
   * Main render loop – move particles, draw them & connections.
   */
  function animateParticles() {
    // Only run while the intro page is visible
    const introPage = document.getElementById('intro-page');
    if (!introPage || !introPage.classList.contains('active')) {
      animationFrameId = null;
      return;
    }

    const w = particlesCanvas.width;
    const h = particlesCanvas.height;

    ctx.clearRect(0, 0, w, h);

    // Update & draw each particle
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      // Move
      p.x += p.speedX;
      p.y += p.speedY;

      // Wrap around edges
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      // Draw particle dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }

    // Draw connections between nearby particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < PARTICLE_CONNECTION_DIST) {
          const lineOpacity = (1 - dist / PARTICLE_CONNECTION_DIST) * 0.15;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = 'rgba(255, 255, 255, ' + lineOpacity + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    animationFrameId = requestAnimationFrame(animateParticles);
  }

  /**
   * Restart particle animation (e.g. when navigating back to intro).
   */
  function ensureParticleAnimation() {
    if (!animationFrameId) {
      animateParticles();
    }
  }

  /* ============================================================
   *  2. PAGE NAVIGATION SYSTEM
   * ============================================================ */

  /**
   * Navigate to a page by its id.
   * Handles fade-out / fade-in transitions, nav visibility, scroll reset.
   *
   * @param {string} pageId – e.g. 'home-page', 'intro-page'
   */
  function navigateTo(pageId) {
    if (isPortalAnimating) return;

    const target = document.getElementById(pageId);
    if (!target) return;

    const activePage = document.querySelector('.page.active');

    // If already on the target page, do nothing
    if (activePage && activePage.id === pageId) return;

    // --- Fade out current page ---
    if (activePage) {
      activePage.classList.add('fade-out');

      setTimeout(function () {
        // Remove active from all pages
        pages.forEach(function (p) {
          p.classList.remove('active', 'fade-out', 'fade-in-page');
        });

        // Activate target
        showPage(pageId, target);
      }, 300);
    } else {
      // No active page yet – just show target immediately
      pages.forEach(function (p) {
        p.classList.remove('active', 'fade-out', 'fade-in-page');
      });
      showPage(pageId, target);
    }
  }

  /**
   * Internal helper – make target page visible and update nav.
   */
  function showPage(pageId, target) {
    currentPage = pageId;
    target.classList.add('active', 'fade-in-page');

    // Show / hide main navigation
    if (mainNav) {
      if (pageId === 'intro-page') {
        mainNav.style.display = 'none';
      } else {
        mainNav.style.display = '';
      }
    }

    // Highlight active nav link
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.classList.remove('active');
      if (link.getAttribute('data-page') === pageId) {
        link.classList.add('active');
      }
    });

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Trigger scroll-based animations for elements in the new page
    triggerScrollAnimations();

    // If we navigated back to intro, restart particles
    if (pageId === 'intro-page') {
      ensureParticleAnimation();
    }

    // Close mobile menu if open
    closeMobileMenu();
  }

  /**
   * Bind navigation click handlers.
   */
  function initNavigation() {
    // Nav links
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const targetPage = this.getAttribute('data-page');
        if (targetPage) {
          navigateTo(targetPage);
        }
      });
    });

    // Back buttons
    document.querySelectorAll('.back-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        const targetPage = this.getAttribute('data-page');
        if (targetPage) {
          navigateTo(targetPage);
        }
      });
    });

    // Nav logo → navigate home
    var navLogoBtn = document.getElementById('nav-logo-btn');
    if (navLogoBtn) {
      navLogoBtn.addEventListener('click', function (e) {
        e.preventDefault();
        navigateTo('home-page');
      });
    }

    // Event cards on home page
    const summerSlamCard = document.querySelector('.event-card-home.summer-slam-card');
    if (summerSlamCard) {
      summerSlamCard.addEventListener('click', function (e) {
        // Don't navigate if user clicked a link/button inside the card
        if (e.target.closest('a, button')) return;
        navigateTo('summer-slam-page');
      });
      summerSlamCard.style.cursor = 'pointer';
    }

    const graceGalaCard = document.querySelector('.event-card-home.grace-gala-card');
    if (graceGalaCard) {
      graceGalaCard.addEventListener('click', function (e) {
        if (e.target.closest('a, button')) return;
        navigateTo('grace-gala-page');
      });
      graceGalaCard.style.cursor = 'pointer';
    }
  }

  /* ============================================================
   *  3. VIDEO TRANSITION (replaces portal animation)
   * ============================================================ */

  var introVideo = null;
  var skipVideoBtn = null;

  /**
   * Play the intro video, then navigate to home when it ends.
   */
  function startVideoTransition() {
    if (isPortalAnimating || !portalOverlay) return;
    isPortalAnimating = true;

    // Show overlay
    portalOverlay.style.display = 'flex';
    portalOverlay.classList.add('active');

    introVideo = document.getElementById('intro-video');
    skipVideoBtn = document.getElementById('skip-video-btn');

    if (introVideo) {
      introVideo.currentTime = 0;
      introVideo.play().catch(function () {
        // Autoplay blocked – go straight to home
        finishVideoTransition();
      });

      // When video ends, navigate to home
      introVideo.addEventListener('ended', finishVideoTransition, { once: true });
    } else {
      // No video element – go straight to home
      setTimeout(finishVideoTransition, 500);
    }

    // Skip button
    if (skipVideoBtn) {
      skipVideoBtn.style.display = 'flex';
      skipVideoBtn.addEventListener('click', function () {
        if (introVideo) {
          introVideo.pause();
          introVideo.removeEventListener('ended', finishVideoTransition);
        }
        finishVideoTransition();
      }, { once: true });
    }
  }

  /**
   * End the video transition and navigate to home page.
   */
  function finishVideoTransition() {
    // Stop the video immediately
    if (introVideo) {
      introVideo.pause();
      introVideo.currentTime = 0;
    }

    // Hide video overlay instantly
    if (portalOverlay) {
      portalOverlay.style.display = 'none';
      portalOverlay.classList.remove('active', 'fade-out-video');
    }

    // Directly swap pages — skip navigateTo's 300ms fade-out
    var allPages = document.querySelectorAll('.page');
    allPages.forEach(function (p) {
      p.classList.remove('active', 'fade-out', 'fade-in-page');
    });

    var homePage = document.getElementById('home-page');
    if (homePage) {
      homePage.classList.add('active', 'fade-in-page');
    }

    // Show nav
    if (mainNav) {
      mainNav.style.display = '';
    }

    // Update state
    currentPage = 'home-page';
    isPortalAnimating = false;

    // Update nav highlights
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.classList.toggle('active', link.getAttribute('data-page') === 'home-page');
    });

    // Scroll to top
    window.scrollTo(0, 0);
  }

  /**
   * Bind the enter button to trigger the video transition.
   */
  function initPortal() {
    enterBtn = document.getElementById('enter-btn');
    portalOverlay = document.getElementById('portal-overlay');

    if (enterBtn) {
      enterBtn.addEventListener('click', function (e) {
        e.preventDefault();
        startVideoTransition();
      });
    }
  }

  /* ============================================================
   *  4. (Mist/Fog is handled inline within portal animation –
   *      see createMistLayers() above)
   * ============================================================ */

  /* ============================================================
   *  5. DROPDOWN / COLLAPSIBLE CARDS  (Accordion)
   * ============================================================ */

  function initDropdowns() {
    document.querySelectorAll('.event-dropdown-header').forEach(function (header) {
      header.addEventListener('click', function () {
        const dropdown = this.closest('.event-dropdown');
        if (!dropdown) return;

        const isCurrentlyOpen = dropdown.classList.contains('open');

        // Accordion: close all other dropdowns in the same page
        const parentPage = dropdown.closest('.page');
        if (parentPage) {
          parentPage.querySelectorAll('.event-dropdown.open').forEach(function (openDropdown) {
            if (openDropdown !== dropdown) {
              openDropdown.classList.remove('open');
            }
          });
        }

        // Toggle current
        if (isCurrentlyOpen) {
          dropdown.classList.remove('open');
        } else {
          dropdown.classList.add('open');
        }
      });
    });
  }

  /* ============================================================
   *  6. MOBILE MENU
   * ============================================================ */

  function closeMobileMenu() {
    if (navLinksContainer) {
      navLinksContainer.classList.remove('open');
    }
    if (mobileMenuBtn) {
      mobileMenuBtn.classList.remove('open');
    }
  }

  function toggleMobileMenu() {
    if (navLinksContainer) {
      navLinksContainer.classList.toggle('open');
    }
    if (mobileMenuBtn) {
      mobileMenuBtn.classList.toggle('open');
    }
  }

  function initMobileMenu() {
    mobileMenuBtn = document.getElementById('mobile-menu-btn');
    navLinksContainer = document.getElementById('nav-links');

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMobileMenu();
      });
    }

    // Close when a nav link is clicked
    if (navLinksContainer) {
      navLinksContainer.querySelectorAll('.nav-link').forEach(function (link) {
        link.addEventListener('click', function () {
          closeMobileMenu();
        });
      });
    }

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!navLinksContainer || !mobileMenuBtn) return;
      if (
        navLinksContainer.classList.contains('open') &&
        !navLinksContainer.contains(e.target) &&
        !mobileMenuBtn.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });
  }

  /* ============================================================
   *  7. SCROLL ANIMATIONS  (Intersection Observer)
   * ============================================================ */

  let scrollObserver = null;

  function initScrollAnimations() {
    if (!('IntersectionObserver' in window)) {
      // Fallback: make everything visible immediately
      document.querySelectorAll('.fade-in').forEach(function (el) {
        el.classList.add('visible');
      });
      return;
    }

    scrollObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            // Once visible, stop observing for performance
            scrollObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '-50px 0px'
      }
    );

    document.querySelectorAll('.fade-in').forEach(function (el) {
      scrollObserver.observe(el);
    });
  }

  /**
   * Re-observe fade-in elements inside the currently active page
   * (called after page transitions).
   */
  function triggerScrollAnimations() {
    if (!scrollObserver) return;

    const activePage = document.querySelector('.page.active');
    if (!activePage) return;

    activePage.querySelectorAll('.fade-in').forEach(function (el) {
      if (!el.classList.contains('visible')) {
        scrollObserver.observe(el);
      }
    });
  }

  /* ============================================================
   *  8. PARALLAX-LIKE EFFECTS
   * ============================================================ */

  function initParallax() {
    let ticking = false;

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          applyParallax();
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  function applyParallax() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;

    // Subtle movement on section headers within the active page
    const activePage = document.querySelector('.page.active');
    if (!activePage) return;

    // Parallax on section headers / hero elements
    activePage.querySelectorAll('.section-header, .page-header, .hero-section').forEach(function (el) {
      const rect = el.getBoundingClientRect();
      const elementCenter = rect.top + rect.height / 2;
      const viewportCenter = window.innerHeight / 2;
      const offset = (elementCenter - viewportCenter) * 0.04; // very subtle
      el.style.transform = 'translateY(' + offset + 'px)';
    });

    // Subtle parallax on background decorative elements
    activePage.querySelectorAll('.parallax-bg, .bg-decoration').forEach(function (el) {
      const speed = parseFloat(el.getAttribute('data-parallax-speed')) || 0.05;
      const yOffset = scrollY * speed;
      el.style.transform = 'translateY(' + yOffset + 'px)';
    });
  }

  /* ============================================================
   *  9. SMOOTH SCROLL  (Internal Anchor Links)
   * ============================================================ */

  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;

      const targetId = anchor.getAttribute('href');
      // Ignore if it's just "#" or handled by navigation
      if (!targetId || targetId === '#' || anchor.classList.contains('nav-link')) return;

      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* ============================================================
   *  10. LAZY LOADING  (Images with data-src)
   * ============================================================ */

  function initLazyLoading() {
    if (!('IntersectionObserver' in window)) {
      // Fallback: load everything immediately
      document.querySelectorAll('img[data-src]').forEach(function (img) {
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      });
      return;
    }

    const lazyObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const img = entry.target;
            const src = img.getAttribute('data-src');
            if (src) {
              img.src = src;
              img.removeAttribute('data-src');
              img.addEventListener('load', function () {
                img.classList.add('lazy-loaded');
              });
            }
            lazyObserver.unobserve(img);
          }
        });
      },
      {
        rootMargin: '200px 0px' // Start loading 200px before entering viewport
      }
    );

    document.querySelectorAll('img[data-src]').forEach(function (img) {
      lazyObserver.observe(img);
    });
  }

  /* ============================================================
   *  11. BACK TO TOP BUTTON
   * ============================================================ */

  function initBackToTop() {
    // Create the button element
    backToTopBtn = document.createElement('button');
    backToTopBtn.id = 'back-to-top-btn';
    backToTopBtn.setAttribute('aria-label', 'Back to top');
    backToTopBtn.setAttribute('title', 'Back to top');
    backToTopBtn.innerHTML = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
      '  <polyline points="18 15 12 9 6 15"></polyline>',
      '</svg>'
    ].join('');

    // Inline styles so it works without extra CSS
    backToTopBtn.style.cssText = [
      'position: fixed',
      'bottom: 30px',
      'right: 30px',
      'z-index: 9999',
      'width: 48px',
      'height: 48px',
      'border-radius: 50%',
      'border: none',
      'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'color: #fff',
      'cursor: pointer',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'opacity: 0',
      'visibility: hidden',
      'transform: translateY(20px)',
      'transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease, box-shadow 0.3s ease',
      'box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4)'
    ].join(';');

    document.body.appendChild(backToTopBtn);

    // Show / hide on scroll
    let scrollTicking = false;
    window.addEventListener('scroll', function () {
      if (!scrollTicking) {
        window.requestAnimationFrame(function () {
          const scrollY = window.pageYOffset || document.documentElement.scrollTop;
          if (scrollY > SCROLL_TOP_THRESHOLD) {
            backToTopBtn.style.opacity = '1';
            backToTopBtn.style.visibility = 'visible';
            backToTopBtn.style.transform = 'translateY(0)';
          } else {
            backToTopBtn.style.opacity = '0';
            backToTopBtn.style.visibility = 'hidden';
            backToTopBtn.style.transform = 'translateY(20px)';
          }
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    });

    // Hover effect
    backToTopBtn.addEventListener('mouseenter', function () {
      this.style.boxShadow = '0 6px 25px rgba(102, 126, 234, 0.6)';
      this.style.transform = 'translateY(-3px)';
    });
    backToTopBtn.addEventListener('mouseleave', function () {
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollY > SCROLL_TOP_THRESHOLD) {
        this.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
        this.style.transform = 'translateY(0)';
      }
    });

    // Click – smooth scroll to top
    backToTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ============================================================
   *  12. INITIALISATION
   * ============================================================ */

  /**
   * Inject a small <style> block for dynamically-created elements
   * (portal particles, mist layers, back-to-top) so we don't
   * require the CSS to know about them ahead of time.
   */
  function injectDynamicStyles() {
    const style = document.createElement('style');
    style.textContent = [
      /* Portal floating particles animation */
      '@keyframes portalParticleFloat {',
      '  0%   { transform: translateY(0) translateX(0); opacity: 0; }',
      '  20%  { opacity: 1; }',
      '  50%  { transform: translateY(-40px) translateX(20px); }',
      '  80%  { opacity: 1; }',
      '  100% { transform: translateY(-80px) translateX(-10px); opacity: 0; }',
      '}',
      '',
      /* Mist drift animation */
      '@keyframes mistDrift {',
      '  0%   { transform: scale(1) translateX(0); opacity: 0; }',
      '  25%  { opacity: 0.6; }',
      '  50%  { transform: scale(1.3) translateX(30px); opacity: 0.8; }',
      '  75%  { opacity: 0.5; }',
      '  100% { transform: scale(1) translateX(-20px); opacity: 0; }',
      '}',
      '',
      /* Page transition helpers */
      '.page { display: none; }',
      '.page.active { display: block; }',
      '.page.fade-out {',
      '  animation: pageFadeOut 0.3s ease forwards;',
      '}',
      '.page.fade-in-page {',
      '  animation: pageFadeIn 0.4s ease forwards;',
      '}',
      '@keyframes pageFadeOut {',
      '  from { opacity: 1; transform: translateY(0); }',
      '  to   { opacity: 0; transform: translateY(-10px); }',
      '}',
      '@keyframes pageFadeIn {',
      '  from { opacity: 0; transform: translateY(10px); }',
      '  to   { opacity: 1; transform: translateY(0); }',
      '}',
      '',
      /* Portal overlay base (in case CSS misses it) */
      '#portal-overlay {',
      '  display: none;',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 10000;',
      '  align-items: center;',
      '  justify-content: center;',
      '  background: #000;',
      '  overflow: hidden;',
      '}',
      '',
      /* Back to top focus outline */
      '#back-to-top-btn:focus-visible {',
      '  outline: 2px solid #fff;',
      '  outline-offset: 3px;',
      '}'
    ].join('\n');

    document.head.appendChild(style);
  }

  /**
   * Master initialisation – called on DOMContentLoaded.
   */
  function init() {
    // Inject dynamic keyframes / styles
    injectDynamicStyles();

    // Cache DOM references
    mainNav = document.getElementById('main-nav');
    pages = Array.from(document.querySelectorAll('.page'));

    // Set intro page as active
    const introPage = document.getElementById('intro-page');
    if (introPage) {
      introPage.classList.add('active');
    }

    // Hide main nav initially
    if (mainNav) {
      mainNav.style.display = 'none';
    }

    // Initialise subsystems
    initParticles();
    initPortal();
    initNavigation();
    initDropdowns();
    initMobileMenu();
    initScrollAnimations();
    initParallax();
    initSmoothScroll();
    initLazyLoading();
    initBackToTop();

    // Handle canvas resize
    window.addEventListener('resize', function () {
      resizeCanvas();
    });
  }

  /* ──────────────────────────────────────────────────────────
   *  Boot
   * ────────────────────────────────────────────────────────── */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already ready (script loaded with defer or at end of body)
    init();
  }
})();
