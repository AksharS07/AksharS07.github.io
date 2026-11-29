// Module 1 - Canvas Particle Network
(function particleNetwork() {
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  // Disable expensive particle network on mobile/touch devices for performance
  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (isTouchDevice || window.innerWidth <= 768) return;

  const ctx = canvas.getContext("2d");
  const nodes = [];
  const nodeCount = 80;
  const mouse = { x: -9999, y: -9999 };
  const ripples = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function initNodes() {
    nodes.length = 0;
    for (let i = 0; i < nodeCount; i += 1) {
      nodes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15
      });
    }
  }

  function updateAndDraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const time = performance.now() * 0.00025;

    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];

      const mdx = node.x - mouse.x;
      const mdy = node.y - mouse.y;
      const mouseDist = Math.hypot(mdx, mdy);

      if (mouseDist < 150) {
        node.vx += (node.x - mouse.x) * 0.00012;
        node.vy += (node.y - mouse.y) * 0.00012;
      }

      // Keep background alive with a very slow flow field.
      node.vx += Math.cos(time + i * 0.35) * 0.003;
      node.vy += Math.sin(time + i * 0.31) * 0.003;

      node.vx *= 0.995;
      node.vy *= 0.995;

      node.x += node.vx;
      node.y += node.vy;

      if (node.x <= 0 || node.x >= canvas.width) node.vx *= -1;
      if (node.y <= 0 || node.y >= canvas.height) node.vy *= -1;

      node.x = Math.max(0, Math.min(canvas.width, node.x));
      node.y = Math.max(0, Math.min(canvas.height, node.y));
    }

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy);

        if (dist < 120) {
          const alpha = (1 - dist / 120) * 0.12;
          ctx.strokeStyle = `rgba(79,142,247,${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = "rgba(79,142,247,0.5)";
    for (let i = 0; i < nodes.length; i += 1) {
      ctx.beginPath();
      ctx.arc(nodes[i].x, nodes[i].y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw mouse glow halo
    if (mouse.x > 0 && mouse.x < canvas.width) {
      const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 90);
      g.addColorStop(0, "rgba(79,142,247,0.07)");
      g.addColorStop(1, "rgba(79,142,247,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 90, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw and decay ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rpl = ripples[i];
      rpl.r += 4;
      rpl.alpha -= 0.013;
      if (rpl.alpha <= 0 || rpl.r > rpl.maxR) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(79,142,247,${rpl.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rpl.x, rpl.y, rpl.r, 0, Math.PI * 2);
      ctx.stroke();
      // Inner trailing ring (accent2 color)
      if (rpl.r > 22) {
        ctx.strokeStyle = `rgba(129,140,248,${rpl.alpha * 0.35})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(rpl.x, rpl.y, rpl.r - 20, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    requestAnimationFrame(updateAndDraw);
  }

  let lastMouseTime = performance.now();
  let lastMouseX = -9999;
  let lastMouseY = -9999;

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => {
    const now = performance.now();
    const dt = Math.max(1, now - lastMouseTime);
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    const speed = Math.hypot(dx, dy) / dt;

    mouse.x = e.clientX;
    mouse.y = e.clientY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    lastMouseTime = now;

    // Velocity shockwave: fast mouse movement repels particles dynamically
    if (speed > 1.2) {
      nodes.forEach((node) => {
        const ndx = node.x - mouse.x;
        const ndy = node.y - mouse.y;
        const dist = Math.hypot(ndx, ndy);
        if (dist < 130 && dist > 0) {
          const force = (1 - dist / 130) * Math.min(speed * 0.45, 1.8);
          node.vx += (ndx / dist) * force;
          node.vy += (ndy / dist) * force;
        }
      });
    }
  });

  // Vertical particle momentum on scroll
  let lastScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (Math.abs(dy) > 0.5) {
      nodes.forEach((node) => {
        node.vy += -dy * 0.008;
      });
    }
  }, { passive: true });

  // Global click shockwave ripple
  window.addEventListener("click", (e) => {
    if (e.target && (e.target.closest("button") || e.target.closest("a") || e.target.closest("input") || e.target.closest(".glance-apple-island") || e.target.closest(".selector-modal-content"))) {
      return;
    }
    ripples.push({ x: e.clientX, y: e.clientY, r: 0, maxR: 210, alpha: 0.65 });
    nodes.forEach((node) => {
      const dx = node.x - e.clientX;
      const dy = node.y - e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist < 240 && dist > 0) {
        const force = (1 - dist / 240) * 3.2;
        node.vx += (dx / dist) * force;
        node.vy += (dy / dist) * force;
      }
    });
  });

  resize();
  initNodes();
  updateAndDraw();
})();

// Module 2 - Custom Cursor
(function customCursor() {
  const cursor = document.getElementById("cursor");
  const trail = document.getElementById("trail");
  if (!cursor || !trail) return;

  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (isTouchDevice) {
    document.body.classList.add("no-custom-cursor");
    return;
  }

  cursor.style.display = "block";
  trail.style.display = "block";

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let trailX = mouseX;
  let trailY = mouseY;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
  });

  document.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("mouseenter", () => cursor.classList.add("hover"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
  });

  const nameElement = document.querySelector(".name");
  document.querySelectorAll(".char-wrap").forEach((wrap) => {
    wrap.addEventListener("mouseenter", () => {
      wrap.classList.add("hovered");
      nameElement?.classList.add("hover-active");
    });
    wrap.addEventListener("mouseleave", () => {
      wrap.classList.remove("hovered");
      nameElement?.classList.remove("hover-active");
    });
  });

  function animateTrail() {
    trailX += (mouseX - trailX) * 0.08;
    trailY += (mouseY - trailY) * 0.08;
    trail.style.transform = `translate(${trailX}px, ${trailY}px)`;
    requestAnimationFrame(animateTrail);
  }

  animateTrail();
})();

window.addEventListener("DOMContentLoaded", () => {
  // Module 6 - Floating Orbs
  (function createOrbs() {
    const orbsContainer = document.querySelector(".orbs");
    if (!orbsContainer) return;

    for (let i = 0; i < 5; i += 1) {
      const orb = document.createElement("div");
      orb.className = "orb";

      const size = Math.floor(Math.random() * 301) + 200;
      const top = Math.random() * 100;
      const left = Math.random() * 100;
      const opacity = (Math.random() * (0.07 - 0.03) + 0.03).toFixed(3);
      const duration = (Math.random() * (22 - 12) + 12).toFixed(2);
      const delay = (Math.random() * 8).toFixed(2);
      const useAccent = i % 2 === 0;

      orb.style.width = `${size}px`;
      orb.style.height = `${size}px`;
      orb.style.top = `${top}%`;
      orb.style.left = `${left}%`;
      orb.style.opacity = opacity;
      orb.style.animationDuration = `${duration}s`;
      orb.style.animationDelay = `${delay}s`;
      orb.style.background = useAccent
        ? "radial-gradient(circle, rgba(79,142,247,0.5), transparent)"
        : "radial-gradient(circle, rgba(129,140,248,0.5), transparent)";

      orbsContainer.appendChild(orb);
    }
  })();

  if (typeof gsap === "undefined") return;

  // Module 3 - Lenis Smooth Scroll with Velocity Skew & Ticker Acceleration
  let lenis = null;
  let activeSectionLabel = "01:HERO";

  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true
    });
    window.lenis = lenis;

    lenis.on("scroll", (e) => {
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.update();
      }
      const velocity = e.velocity || 0;
      const absVel = Math.abs(velocity);
      // Elastic skew proportional to scroll velocity (-3.5deg to +3.5deg)
      const skew = Math.max(-3.5, Math.min(3.5, velocity * 0.075));
      document.documentElement.style.setProperty("--scroll-skew", `${skew.toFixed(2)}deg`);
      document.documentElement.style.setProperty("--scroll-velocity", `${absVel.toFixed(1)}`);

      // Update Live Corner Telemetry HUD
      const hudStatus = document.getElementById("hud-status");
      const hudOdometer = document.getElementById("hud-odometer");
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPct = maxScroll > 0 ? Math.round((window.scrollY / maxScroll) * 100) : 0;
      
      if (hudStatus) {
        hudStatus.innerHTML = `<span class="hud-pulse"></span>SYS: ONLINE [${activeSectionLabel}] // ${Math.round(absVel * 10)}PX/S`;
      }
      if (hudOdometer) {
        const pctStr = String(scrollPct).padStart(3, "0");
        const pxStr = String(Math.round(window.scrollY)).padStart(4, "0");
        hudOdometer.textContent = `SCR: ${pctStr}% // ${pxStr}PX`;
      }
    });

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  }

  // Module 5 - ScrollTrigger setup
  if (typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
  }

  // Module 4 - Hero / Identity rail reveal (snappy immediate entrance)
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

  gsap.set(["#bg-canvas", ".orbs"], { opacity: 0 });
  gsap.set(".hero .char, .identity-rail .char", { y: "100%", opacity: 0 });

  tl.to(["#bg-canvas", ".orbs"], { opacity: 1, duration: 0.65 })
    .to(".identity-rail .char", {
      y: 0,
      opacity: 1,
      duration: 0.6,
      stagger: 0.022,
      ease: "power4.out"
    }, "-=0.45");

  // Scroll progress bar
  const progressBar = document.getElementById("scroll-progress-bar");
  let progressTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (progressTicking) return;
      progressTicking = true;
      requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        if (progressBar) progressBar.style.width = `${progress}%`;

        // Living perspective grid plane offset & dynamic HUD odometer
        const gridPlane = document.querySelector(".living-grid-plane");
        if (gridPlane) {
          gridPlane.style.setProperty("--grid-offset-y", `${(scrollTop * 0.12).toFixed(1)}px`);
        }
        const hudOdo = document.getElementById("hud-odometer");
        if (hudOdo) {
          hudOdo.textContent = `SCR: ${String(Math.round(progress)).padStart(3, '0')}% // ${String(Math.round(scrollTop)).padStart(4, '0')}PX`;
        }

        progressTicking = false;
      });
    },
    { passive: true }
  );

  // Active nav link observer
  const links = [...document.querySelectorAll(".nav-links a")];
  const sectionMap = links
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  // Improve top-nav & rail-nav transitions with Lenis-powered section scroll.
  const railLinks = [...document.querySelectorAll(".rail-link")];
  document.querySelectorAll('.nav-links a, .rail-link').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;

      if (lenis) {
        lenis.scrollTo(target, {
          offset: -70,
          duration: 1.15
        });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo({ top, behavior: "smooth" });
      }
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.remove("active"));
          railLinks.forEach((r) => r.classList.remove("active"));
          const active = links.find((l) => l.getAttribute("href") === `#${entry.target.id}`);
          const activeRail = railLinks.find((r) => r.getAttribute("data-rail") === entry.target.id);
          if (active) active.classList.add("active");
          if (activeRail) activeRail.classList.add("active");
        }
      });
    },
    // Narrow trigger band ~30% from the top of the viewport
    { rootMargin: "-30% 0px -69% 0px" }
  );

  sectionMap.forEach((section) => observer.observe(section));

  // Fallback for contact section when scrolled to absolute bottom
  window.addEventListener("scroll", () => {
    if (window.innerHeight + Math.round(window.scrollY) >= document.body.offsetHeight - 10) {
      links.forEach((l) => l.classList.remove("active"));
      if (links.length > 0) links[links.length - 1].classList.add("active");
    }
  }, { passive: true });

  // Magnetic hover effect for interactive elements.
  document.querySelectorAll(".magnetic, .nav-links a").forEach((element) => {
    element.addEventListener("mousemove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      const strength = 0.2;
      element.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    });

    element.addEventListener("mouseleave", () => {
      element.style.transform = "";
    });
  });

  // Hero micro interaction with cursor proximity.
  const hero = document.querySelector(".hero");
  const heroContent = document.querySelector(".hero-content");
  if (hero && heroContent) {
    hero.addEventListener("mousemove", (event) => {
      const rect = hero.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;

      heroContent.style.transform = `translate(${px * 10}px, ${py * 8}px)`;
    });

    hero.addEventListener("mouseleave", () => {
      heroContent.style.transform = "";
    });
  }

  // Bio TL;DR | Deep Dive segmented toggle
  const bioBtns = document.querySelectorAll(".bio-toggle-btn");
  const bioShort = document.getElementById("about-text-short");
  const bioLong = document.getElementById("about-text-long");
  if (bioBtns.length && bioShort && bioLong) {
    bioBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-bio");
        bioBtns.forEach((b) => b.classList.toggle("active", b === btn));
        bioShort.classList.toggle("is-hidden", mode === "long");
        bioLong.classList.toggle("is-hidden", mode !== "long");
        if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
      });
    });
  }

  // Module 5 - Purposeful Kinetic Scroll Engine (60fps GPU-accelerated, zero dead-zones)
  if (typeof ScrollTrigger !== "undefined") {
    gsap.defaults({ force3D: true, lazy: false });

    // 2. Architectural Watermark Numerals Scrub (Continuous Drift)
    gsap.utils.toArray(".section-watermark-num").forEach((num) => {
      gsap.to(num, {
        yPercent: -50,
        ease: "none",
        scrollTrigger: {
          trigger: num.parentElement,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.2
        }
      });
    });

    // 3. Kinetic SVG Blueprint Brackets (tk-bracket Drawing Effect)
    gsap.utils.toArray(".blueprint-bracket-svg").forEach((svg) => {
      const path = svg.querySelector(".blueprint-bracket-path");
      const diamond = svg.querySelector(".blueprint-diamond-node");
      if (!path) return;
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: svg.parentElement,
          start: "top 88%",
          end: "top 25%",
          scrub: 0.8,
          onUpdate: (self) => {
            if (diamond) {
              if (self.progress > 0.88) diamond.classList.add("is-active");
              else diamond.classList.remove("is-active");
            }
          }
        }
      });
    });

    // 4. Editorial Accent Bars & Section Labels
    gsap.utils.toArray(".section-accent-bar").forEach((bar) => {
      gsap.fromTo(bar, 
        { scaleX: 0 }, 
        {
          scaleX: 1,
          duration: 0.75,
          ease: "power3.out",
          scrollTrigger: { trigger: bar, start: "top 88%" }
        }
      );
    });

    gsap.utils.toArray(".section-label").forEach((el) => {
      gsap.fromTo(el,
        { opacity: 0, x: -24 },
        {
          opacity: 1,
          x: 0,
          duration: 0.65,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%" }
        }
      );
    });

    // 5. Editorial Mask Reveals on Section Titles
    gsap.utils.toArray(".section-title-line").forEach((line) => {
      gsap.fromTo(line,
        { clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)", y: 40 },
        {
          clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)",
          y: 0,
          duration: 0.85,
          ease: "power4.out",
          scrollTrigger: { trigger: line, start: "top 88%" }
        }
      );
    });

    // 6. About Section Opposing Parallax Planes (Continuous Motion)
    gsap.fromTo(".about-text",
      { opacity: 0, y: 50 },
      {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: { trigger: ".about-text", start: "top 85%", once: true }
      }
    );
    gsap.to(".about-text", {
      yPercent: -8,
      ease: "none",
      scrollTrigger: {
        trigger: ".about-section",
        start: "top bottom",
        end: "bottom top",
        scrub: 1.1
      }
    });

    const quickFacts = document.querySelector(".quick-facts");
    if (quickFacts) {
      gsap.fromTo(quickFacts,
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          delay: 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: quickFacts, start: "top 85%", once: true }
        }
      );
      gsap.to(quickFacts, {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".about-section",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.4
        }
      });
    }

    // 7. Skills Categories Opposing Parallax & Pills Stagger
    const skillCats = document.querySelectorAll(".skills-category");
    if (skillCats.length >= 2) {
      // Left category drifts up
      gsap.to(skillCats[0], {
        yPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: ".skills-section",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.2
        }
      });
      // Right category drifts down
      gsap.to(skillCats[1], {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".skills-section",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5
        }
      });
    }

    gsap.utils.toArray(".skills-category").forEach((cat, i) => {
      gsap.fromTo(cat,
        { opacity: 0, y: 35 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: i * 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: cat, start: "top 88%", once: true }
        }
      );
    });

    gsap.utils.toArray(".skills-grid").forEach((grid) => {
      gsap.fromTo(grid.querySelectorAll(".skill-pill"),
        { opacity: 0, y: 15 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: grid, start: "top 88%", once: true }
        }
      );
    });

    // 8. Contact Links Stagger & Drift
    gsap.fromTo(".contact-link",
      { opacity: 0, y: 35 },
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: ".contact-links", start: "top 88%", once: true }
      }
    );
    gsap.to(".contact-links", {
      yPercent: -6,
      ease: "none",
      scrollTrigger: {
        trigger: ".contact-section",
        start: "top bottom",
        end: "bottom top",
        scrub: 1.2
      }
    });

    // 9. Section Observer
    const sections = [
      { id: "hero", label: "01:HERO" },
      { id: "about", label: "02:ABOUT" },
      { id: "skills", label: "03:SKILLS" },
      { id: "projects", label: "04:PROJECTS" },
      { id: "contact", label: "05:CONTACT" }
    ];

    sections.forEach((s) => {
      ScrollTrigger.create({
        trigger: `#${s.id}`,
        start: "top 50%",
        end: "bottom 50%",
        onEnter: () => {
          activeSectionLabel = s.label;
        },
        onEnterBack: () => {
          activeSectionLabel = s.label;
        }
      });
    });

    // 10. Living Cursor Torch & 3D Grid Plane Tracking
    const torch = document.getElementById("living-torch");
    const gridPlane = document.querySelector(".living-grid-plane");
    window.addEventListener("mousemove", (e) => {
      if (torch) {
        torch.style.setProperty("--torch-x", `${e.clientX}px`);
        torch.style.setProperty("--torch-y", `${e.clientY}px`);
      }
      if (gridPlane) {
        const px = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
        gridPlane.style.setProperty("--grid-rot", `${(px * 1.5).toFixed(2)}deg`);
      }
    }, { passive: true });
  }
});

// ── Module 7 – GitHub Repos ────────────────────────────────────────────────
(function githubRepos() {
  const GITHUB_USER = "AksharS07";
  const CONFIG_KEY = "portfolio_repos_config";
  const IS_LOCAL = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);

  // ── Featured project metadata ─────────────────────────────────────────────
  // Add an entry here to render a richer featured card instead of a plain repo card.
  const FEATURED_PROJECTS = {
    "glance": {
      displayName: "Glance",
      subtitle: "Cross-Browser Extension",
      role: "Lead Architect & QA",
      shortDesc:
        "A beautifully animated, Apple-style Media controller that lives natively in your browser. " +
        "It supports Spotify Web, Apple Music, YouTube, & YouTube Music with a 60FPS Deep-Media Timer engine, " +
        "Universal Picture-in-Picture teleportation, and live time-synced lyrics.",
      tech: ["Vanilla JavaScript", "CSS", "Chrome Extension API", "Browser Modding", "LRCLib API", "Apple Music API"],
      edgeUrl: "https://microsoftedge.microsoft.com/addons/detail/glance/ihblpkbkbaeojengejgbnlcpfnaneegh",
      firefoxUrl: "https://addons.mozilla.org/en-US/firefox/addon/glance-for-web/",
      features: [
        {
          icon: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></svg>`,
          name: "Live Time-Synced Lyrics",
          desc: "Integrates with LRCLib to display beautifully animated, time-synced lyrics in their original language. Click any lyric to instantly seek the background track to that exact timestamp."
        },
        {
          icon: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
          name: "Deep-Media Sync Engine",
          desc: "Penetrates the DOM to extract true millisecond precision directly from active audio tags, mathematically filtering out hidden looping buffers for flawless 60FPS synchronization across Spotify and YouTube."
        },
        {
          icon: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
          name: "Universal PiP Teleportation",
          desc: "Engineered a 'Teleportation Hack' to bypass strict Manifest V3 cross-origin security rules, instantly teleporting you to the video tab, triggering Picture-in-Picture, and seamlessly teleporting you right back."
        },
        {
          icon: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
          name: "AI Pair-Programming",
          desc: "Built entirely via Agentic AI pair-programming. Defined the product architecture, navigated undocumented browser APIs, and performed rigorous QA to catch edge-case Chromium bugs the AI missed."
        }
      ]
    }
  };

  const DEFAULT_REPO_FALLBACKS = {
    "proxmox-homelab": {
      name: "proxmox-homelab",
      description: "Self-hosted infrastructure with VMs, LXC containers, and VLAN networking configured on Proxmox VE.",
      html_url: `https://github.com/${GITHUB_USER}/proxmox-homelab`,
      langs: ["Shell", "Docker", "Linux", "Networking"]
    },
    "wattwise-ai": {
      name: "wattwise-ai",
      description: "AI-powered smart energy monitoring and optimization platform using predictive analytics.",
      html_url: `https://github.com/${GITHUB_USER}/wattwise-ai`,
      langs: ["Python", "FastAPI", "Machine Learning", "IoT"]
    }
  };

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Fetch repos.json — the source of truth for all visitors. */
  async function fetchReposJson() {
    try {
      const res = await fetch("repos.json?v=" + Date.now());
      if (!res.ok) return null;
      const list = await res.json();
      return Array.isArray(list) ? list : null;
    } catch (_) {
      return null;
    }
  }

  /** Convert a flat name array into the internal {name:{enabled}} map. */
  function listToCfg(list) {
    const cfg = {};
    list.forEach((name) => { cfg[name] = { enabled: true }; });
    return cfg;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  /** Fetch a single repo; returns null on failure. */
  async function fetchRepo(name) {
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${name}`);
      if (!res.ok) return null;
      return res.json();
    } catch (_) {
      return null;
    }
  }

  /** Fetch languages for a single repo; returns [] on failure. */
  async function fetchLanguages(name) {
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${name}/languages`);
      if (!res.ok) return [];
      const obj = await res.json();
      return Object.keys(obj);
    } catch (_) {
      return [];
    }
  }

  /** Fetch all public repos for the user (up to 100, sorted by updated). */
  async function fetchAllPublicRepos() {
    try {
      const res = await fetch(
        `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`
      );
      if (!res.ok) return [];
      return res.json();
    } catch (_) {
      return [];
    }
  }

  // ── Card rendering ────────────────────────────────────────────────────────

  /** Map of repo names that have a dedicated product/landing page. */
  const PRODUCT_PAGES = {
    "glance": "/glance/"
  };

  function buildRepoCard(repo, langs) {
    const name = repo.name;
    const desc = repo.description || "No description provided.";
    const url  = repo.html_url;
    const productUrl = PRODUCT_PAGES[name] || null;

    const langPills = langs
      .slice(0, 4)
      .map((l) => `<span class="lang-pill">${l}</span>`)
      .join("");

    const productBtn = productUrl
      ? `<a class="repo-overlay-btn" href="${productUrl}" style="background:rgba(79,142,247,0.15);color:#4f8ef7;">View Product →</a>`
      : "";

    return `
      <article class="repo-card" aria-label="${name}">
        <div class="repo-card-front">
          <div class="repo-card-top">
            <div>
              <div class="repo-card-tag">${productUrl ? "// product" : "// repo"}</div>
              <div class="repo-card-name">${name}</div>
            </div>
            <a class="repo-card-link" href="${url}" target="_blank" rel="noopener noreferrer"
               aria-label="Open ${name} on GitHub">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </a>
          </div>
          <p class="repo-overlay-desc">${desc}</p>
        </div>
        <div class="repo-card-footer">
          ${langs.length ? `<div class="repo-overlay-langs">${langPills}</div>` : ""}
          <div class="repo-overlay-actions">
            ${productBtn}
            <a class="repo-overlay-btn" href="${url}" target="_blank" rel="noopener noreferrer">
              View on GitHub &rarr;
            </a>
          </div>
        </div>
      </article>`;
  }

  // ── Authentic Apple Dynamic Island Glance Jukebox ─────────────────────────
  const GLANCE_TRACKS = [
    {
      title: "Blinding Lights",
      artist: "The Weeknd",
      img: "assets/img/glance/blinding_lights.png",
      duration: 200, // 3:20
      c1: "#e11d48",
      c2: "#38bdf8",
      glow: "rgba(225, 29, 72, 0.35)",
      lyrics: [
        "I've been tryna call",
        "I've been on my own for long enough",
        "Maybe you can show me how to love, maybe",
        "I'm goin' through withdrawals",
        "You don't even have to do too much"
      ]
    },
    {
      title: "Illuminati",
      artist: "Sushin Shyam",
      img: "assets/img/glance/illuminati.png",
      duration: 192, // 3:12
      c1: "#8b5cf6",
      c2: "#6366f1",
      glow: "rgba(139, 92, 246, 0.35)",
      lyrics: [
        "Athbhutham Kaanan Ullil Aashayodu",
        "Vannu Ninnu Chuttu Nokki",
        "Kannukal Thuranne...",
        "Illuminati!"
      ]
    },
    {
      title: "Apna Bana Le",
      artist: "Arijit Singh",
      img: "assets/img/glance/apna_bana_le.png",
      duration: 261, // 4:21
      c1: "#f59e0b",
      c2: "#fbbf24",
      glow: "rgba(245, 158, 11, 0.35)",
      lyrics: [
        "Tu mera koi na hoke bhi kuch laage",
        "Kiya re jo bhi tune kaise kiya re",
        "Jiya ko mere baandh aise liya re",
        "Apna bana le piya"
      ]
    },
    {
      title: "Arabic Kuthu",
      artist: "Anirudh Ravichander",
      img: "assets/img/glance/arabic_kuthu.png",
      duration: 278, // 4:38
      c1: "#10b981",
      c2: "#34d399",
      glow: "rgba(16, 185, 129, 0.35)",
      lyrics: [
        "Halamithi Habibo",
        "Halamithi Habibo",
        "Malama Pitha Pithadhey",
        "Halamithi Habibo"
      ]
    }
  ];

  let currentTrackIdx = 0;
  let glancePlaying = true;
  let glanceProgress = 0.37;
  let glanceShuffle = false;
  let glanceRepeat = "off"; // off, all, one
  let lyricsOpen = false;
  let currentLyricIdx = 1;

  function formatTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  function applyTrack(idx) {
    currentTrackIdx = (idx + GLANCE_TRACKS.length) % GLANCE_TRACKS.length;
    const t = GLANCE_TRACKS[currentTrackIdx];
    
    // Update elements
    const trackName = document.getElementById("glance-track-name");
    const artistName = document.getElementById("glance-artist-name");
    const marqueeTitle = document.getElementById("glance-marquee-title");
    const albumImg = document.getElementById("glance-album-img");
    const timeTotal = document.getElementById("glance-time-total");
    const cardWrap = document.querySelector(".featured-card.is-product");
    
    if (trackName) trackName.textContent = t.title;
    if (artistName) artistName.textContent = t.artist;
    if (marqueeTitle) marqueeTitle.textContent = `${t.title} — ${t.artist}`;
    if (timeTotal) timeTotal.textContent = formatTime(t.duration);
    
    if (albumImg) {
      albumImg.style.opacity = "0";
      setTimeout(() => {
        albumImg.src = t.img;
        albumImg.style.opacity = "1";
      }, 150);
    }
    
    // Ambient card color update
    const root = document.documentElement;
    root.style.setProperty("--vdi-accent", t.c2);
    root.style.setProperty("--vdi-glow", t.glow);
    if (cardWrap) {
      cardWrap.style.setProperty("--vdi-accent", t.c2);
      cardWrap.style.setProperty("--vdi-glow", t.glow);
    }
    
    // Reset progress
    glanceProgress = 0.25;
    updateProgressUI();
    updateLyricsUI();
  }

  function updateProgressUI() {
    const t = GLANCE_TRACKS[currentTrackIdx];
    const curSec = glanceProgress * t.duration;
    const fill = document.getElementById("glance-progress-fill");
    const timeCur = document.getElementById("glance-time-cur");
    
    if (fill) fill.style.width = `${(glanceProgress * 100).toFixed(1)}%`;
    if (timeCur) timeCur.textContent = formatTime(curSec);
  }

  function updateLyricsUI() {
    const t = GLANCE_TRACKS[currentTrackIdx];
    const container = document.getElementById("glance-lyrics-container");
    if (!container) return;
    
    const lines = t.lyrics;
    const prevIdx = (currentLyricIdx - 1 + lines.length) % lines.length;
    const nextIdx = (currentLyricIdx + 1) % lines.length;
    
    container.innerHTML = `
      <div class="glance-lyric-line passed">${lines[prevIdx]}</div>
      <div class="glance-lyric-line active">${lines[currentLyricIdx]}</div>
      <div class="glance-lyric-line next">${lines[nextIdx]}</div>
    `;
  }

  window.glanceTogglePlay = function() {
    glancePlaying = !glancePlaying;
    const eq = document.getElementById("glance-live-eq");
    const miniIcon = document.getElementById("glance-mini-play-icon");
    const mainIcon = document.getElementById("glance-main-play-icon");
    
    const pauseSvg = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
    const playSvg = '<path d="M8 5v14l11-7z"/>';
    
    if (eq) {
      if (glancePlaying) eq.classList.remove("is-paused");
      else eq.classList.add("is-paused");
    }
    
    const svgPath = glancePlaying ? pauseSvg : playSvg;
    if (miniIcon) miniIcon.innerHTML = svgPath;
    if (mainIcon) mainIcon.innerHTML = svgPath;
  };

  window.glanceNextTrack = function() {
    currentLyricIdx = 0;
    applyTrack(currentTrackIdx + 1);
  };

  window.glancePrevTrack = function() {
    currentLyricIdx = 0;
    applyTrack(currentTrackIdx - 1);
  };

  let glanceCollapseTimeout = null;

  window.glanceExpandIsland = function() {
    clearTimeout(glanceCollapseTimeout);
    glanceCollapseTimeout = null;
    const island = document.getElementById("glance-main-island");
    if (island) {
      island.classList.add("is-expanded");
    }
  };

  window.glanceCollapseIslandWithGrace = function() {
    clearTimeout(glanceCollapseTimeout);
    glanceCollapseTimeout = setTimeout(() => {
      const island = document.getElementById("glance-main-island");
      if (island) {
        island.classList.remove("is-expanded");
      }
      glanceCollapseTimeout = null;
    }, 500);
  };

  window.glanceCollapseImmediate = function(e) {
    if (e) e.stopPropagation();
    clearTimeout(glanceCollapseTimeout);
    glanceCollapseTimeout = null;
    const island = document.getElementById("glance-main-island");
    if (island) {
      island.classList.remove("is-expanded");
    }
  };

  window.glanceToggleExpand = function(e) {
    if (e) e.stopPropagation();
    if (e && e.target && e.target.closest("button")) return;
    clearTimeout(glanceCollapseTimeout);
    glanceCollapseTimeout = null;
    const island = document.getElementById("glance-main-island");
    if (island) {
      island.classList.toggle("is-expanded");
    }
  };

  window.glanceSeek = function(e) {
    e.stopPropagation();
    const wrap = e.currentTarget;
    const rect = wrap.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    glanceProgress = ratio;
    updateProgressUI();
    
    const t = GLANCE_TRACKS[currentTrackIdx];
    currentLyricIdx = (currentLyricIdx + 1) % t.lyrics.length;
    updateLyricsUI();
  };

  window.glanceToggleLyrics = function() {
    lyricsOpen = !lyricsOpen;
    const drawer = document.getElementById("glance-lyrics-drawer");
    const btn = document.getElementById("glance-lyrics-toggle-btn");
    if (drawer) drawer.classList.toggle("is-open", lyricsOpen);
    if (btn) btn.classList.toggle("is-active", lyricsOpen);
  };

  window.glanceToggleShuffle = function() {
    glanceShuffle = !glanceShuffle;
    const btn = document.getElementById("glance-shuffle-btn");
    if (btn) btn.classList.toggle("is-active", glanceShuffle);
  };

  window.glanceToggleRepeat = function() {
    const btn = document.getElementById("glance-repeat-btn");
    if (glanceRepeat === "off") {
      glanceRepeat = "all";
      if (btn) btn.classList.add("is-active");
    } else if (glanceRepeat === "all") {
      glanceRepeat = "one";
      if (btn) btn.classList.add("is-active");
    } else {
      glanceRepeat = "off";
      if (btn) btn.classList.remove("is-active");
    }
  };

  window.glanceTriggerPiP = function() {
    const island = document.getElementById("glance-main-island");
    if (island) {
      island.style.transform = "scale(1.08)";
      setTimeout(() => { island.style.transform = ""; }, 250);
    }
  };

  window.applyTrack = applyTrack;

  // Heartbeat progress tick
  setInterval(() => {
    if (!glancePlaying) return;
    const t = GLANCE_TRACKS[currentTrackIdx];
    glanceProgress += 1 / t.duration;
    if (glanceProgress >= 1) {
      glanceProgress = 0;
      if (glanceRepeat === "all") {
        applyTrack(currentTrackIdx + 1);
      } else if (glanceRepeat === "off") {
        window.glanceTogglePlay();
      }
    }
    updateProgressUI();
  }, 1000);

  window.triggerProductTakeover = function(url) {
    const takeover = document.createElement("div");
    takeover.className = "product-takeover";
    takeover.innerHTML = '<div class="takeover-island"></div>';
    document.body.appendChild(takeover);
    
    // Force reflow
    takeover.offsetHeight;
    takeover.classList.add("active");
    
    setTimeout(() => {
      window.location.href = url;
    }, 1200); // Slower, more cinematic transition
  };

  function buildNextCard() {
    return `
      <article class="repo-card next-card" aria-label="Next project — coming soon">
        <div class="repo-card-tag">// next</div>

        <div class="next-card-inner">
          <div class="next-card-left">
            <div class="next-glitch-wrap">
              <span class="next-glitch-name" data-text="???">???</span>
            </div>
          </div>
          <div class="next-card-right">
            <div class="next-redacted" aria-hidden="true">
              <span class="next-redact-bar" style="width:100%"></span>
              <span class="next-redact-bar" style="width:62%"></span>
              <span class="next-redact-bar" style="width:80%"></span>
            </div>
            <div class="next-progress-track" aria-hidden="true">
              <div class="next-progress-fill"></div>
            </div>
            <div class="next-status-line">
              building<span class="next-blink">_</span>
            </div>
          </div>
        </div>

        <div class="next-hover-hint" aria-hidden="true">Something is cooking...</div>
      </article>`;
  }

  function buildFeaturedCard(repo, langs, meta) {
    const url = repo.html_url;
    const isGlance = repo.name === "glance";

    const techPills = meta.tech
      .map((t) => `<span class="featured-tech-pill">${t}</span>`)
      .join("");

    const featureItems = meta.features
      .map((f) => `
        <div class="featured-feature">
          <div class="featured-feature-icon">${f.icon}</div>
          <div class="featured-feature-body">
            <div class="featured-feature-name">${f.name}</div>
            <div class="featured-feature-desc">${f.desc}</div>
          </div>
        </div>`)
      .join("");

    const chromeBtn = isGlance
      ? `<a class="featured-link-btn store chrome-btn" href="https://chromewebstore.google.com/detail/ijplknahhfcicfpgandihmonfgmkemnf" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
          <svg role="img" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0zM1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29zm13.342 2.167a5.454 5.454 0 0 1 1.453 7.027l-5.346 9.258A12 12 0 0 0 24 12c0-.528-.035-1.047-.1-1.558H12.046l3.227-2.805zM12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728z"/></svg>
          Chrome Web Store
        </a>`
      : "";

    const firefoxBtn = meta.firefoxUrl
      ? `<a class="featured-link-btn store firefox-btn" href="${meta.firefoxUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
          <svg role="img" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm6.9 13.5a8 8 0 0 1-5.4 4.4 7.9 7.9 0 0 1-6.8-2.2 8 8 0 0 1-2.2-6.8 8 8 0 0 1 4.5-6.2c.4-.2.8.2.6.6a4.5 4.5 0 0 0 .8 5.2c.3.3.7.1.8-.3a4.9 4.9 0 0 1 3.5-3.4c.4-.1.7.3.5.6a6 6 0 0 0 1.2 6.7 4 4 0 0 1-2.4 1 3.8 3.8 0 0 1-3.6-3.8c0-.4-.5-.6-.7-.3a5.9 5.9 0 0 0-.8 3.1 6 6 0 0 0 6 6 5.9 5.9 0 0 0 4.1-1.7c.3-.3.8-.1.7.3z"/></svg>
          Firefox Add-ons
        </a>`
      : "";

    const edgeBtn = meta.edgeUrl
      ? `<a class="featured-link-btn store edge-btn" href="${meta.edgeUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
          <svg role="img" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M21.86 17.86q.14 0 .25.12.1.13.1.25t-.11.33l-.32.46-.43.53-.44.5q-.21.25-.38.42l-.22.23q-.58.53-1.34 1.04-.76.51-1.6.91-.86.4-1.74.64t-1.67.24q-.9 0-1.69-.28-.8-.28-1.48-.78-.68-.5-1.22-1.17-.53-.66-.92-1.44-.38-.77-.58-1.6-.2-.83-.2-1.67 0-1 .32-1.96.33-.97.87-1.8.14.95.55 1.77.41.82 1.02 1.5.6.68 1.38 1.21.78.54 1.64.9.86.36 1.77.56.92.2 1.8.2 1.12 0 2.18-.24 1.06-.23 2.06-.72l.2-.1.2-.05zm-15.5-1.27q0 1.1.27 2.15.27 1.06.78 2.03.51.96 1.24 1.77.74.82 1.66 1.4-1.47-.2-2.8-.74-1.33-.55-2.48-1.37-1.15-.83-2.08-1.9-.92-1.07-1.58-2.33T.36 14.94Q0 13.54 0 12.06q0-.81.32-1.49.31-.68.83-1.23.53-.55 1.2-.96.66-.4 1.35-.66.74-.27 1.5-.39.78-.12 1.55-.12.7 0 1.42.1.72.12 1.4.35.68.23 1.32.57.63.35 1.16.83-.35 0-.7.07-.33.07-.65.23v-.02q-.63.28-1.2.74-.57.46-1.05 1.04-.48.58-.87 1.26-.38.67-.65 1.39-.27.71-.42 1.44-.15.72-.15 1.38zM11.96.06q1.7 0 3.33.39 1.63.38 3.07 1.15 1.43.77 2.62 1.93 1.18 1.16 1.98 2.7.49.94.76 1.96.28 1 .28 2.08 0 .89-.23 1.7-.24.8-.69 1.48-.45.68-1.1 1.22-.64.53-1.45.88-.54.24-1.11.36-.58.13-1.16.13-.42 0-.97-.03-.54-.03-1.1-.12-.55-.1-1.05-.28-.5-.19-.84-.5-.12-.09-.23-.24-.1-.16-.1-.33 0-.15.16-.35.16-.2.35-.5.2-.28.36-.68.16-.4.16-.95 0-1.06-.4-1.96-.4-.91-1.06-1.64-.66-.74-1.52-1.28-.86-.55-1.79-.89-.84-.3-1.72-.44-.87-.14-1.76-.14-1.55 0-3.06.45T.94 7.55q.71-1.74 1.81-3.13 1.1-1.38 2.52-2.35Q6.68 1.1 8.37.58q1.7-.52 3.58-.52Z"/></svg>
          Edge Add-ons
        </a>`
      : "";

    const showcaseRight = isGlance ? `
      <div class="glance-flagship-showcase">
        <div class="glance-flagship-island-wrap" onclick="event.stopPropagation()">
          <div class="glance-apple-island" id="glance-main-island" onmouseenter="window.glanceExpandIsland()" onmouseleave="window.glanceCollapseIslandWithGrace()" onclick="window.glanceToggleExpand(event)" title="Hover or click to expand Glance Dynamic Island">
            <!-- Collapsed Pill View -->
            <div class="glance-island-collapsed" id="glance-collapsed-view">
              <div class="glance-eq" id="glance-live-eq">
                <div class="glance-eq-bar b1"></div>
                <div class="glance-eq-bar b2"></div>
                <div class="glance-eq-bar b3"></div>
              </div>
              <div class="glance-collapsed-marquee">
                <span class="glance-marquee-text" id="glance-marquee-title">Blinding Lights — The Weeknd</span>
              </div>
              <button class="glance-mini-play" id="glance-mini-play-btn" onclick="event.stopPropagation(); window.glanceTogglePlay();" title="Play / Pause">
                <svg viewBox="0 0 24 24" id="glance-mini-play-icon"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
              </button>
            </div>
            
            <!-- Expanded Apple Island -->
            <div class="glance-island-expanded" id="glance-expanded-view">
              <button class="glance-gear-btn" title="Glance Settings (Gear)" onclick="event.stopPropagation();">
                <svg viewBox="0 0 24 24"><path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.06-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.73,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.06,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.49-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/></svg>
              </button>
              <button class="glance-teleport-btn" title="Universal PiP Teleport" onclick="event.stopPropagation(); window.glanceTriggerPiP();">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>
              </button>
              <button class="glance-close-btn" title="Collapse" onclick="event.stopPropagation(); window.glanceCollapseImmediate(event);">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
              
              <div class="glance-album-art" id="glance-album-art-wrap">
                <img src="assets/img/glance/blinding_lights.png" id="glance-album-img" alt="Album Cover" />
              </div>
              
              <div class="glance-track-details">
                <div class="glance-title-row">
                  <span class="glance-track-name" id="glance-track-name">Blinding Lights</span>
                </div>
                <div class="glance-artist-name" id="glance-artist-name">The Weeknd</div>
                
                <div class="glance-progress-row" onclick="event.stopPropagation(); window.glanceSeek(event);">
                  <span class="glance-time-cur" id="glance-time-cur">1:14</span>
                  <div class="glance-progress-bar">
                    <div class="glance-progress-fill" id="glance-progress-fill" style="width: 37%;"></div>
                  </div>
                  <span class="glance-time-total" id="glance-time-total">3:20</span>
                </div>
                
                <div class="glance-controls-row">
                  <button class="glance-ctrl-btn" id="glance-shuffle-btn" onclick="event.stopPropagation(); window.glanceToggleShuffle();" title="Shuffle">
                    <svg viewBox="0 0 24 24"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></svg>
                  </button>
                  <button class="glance-ctrl-btn" onclick="event.stopPropagation(); window.glancePrevTrack();" title="Previous Track">
                    <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
                  </button>
                  <button class="glance-apple-play-btn" id="glance-main-play-btn" onclick="event.stopPropagation(); window.glanceTogglePlay();" title="Play / Pause">
                    <svg viewBox="0 0 24 24" id="glance-main-play-icon"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  </button>
                  <button class="glance-ctrl-btn" onclick="event.stopPropagation(); window.glanceNextTrack();" title="Next Track">
                    <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
                  </button>
                  <button class="glance-ctrl-btn" id="glance-repeat-btn" onclick="event.stopPropagation(); window.glanceToggleRepeat();" title="Repeat">
                    <svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg>
                  </button>
                  <button class="glance-ctrl-btn lyrics-btn" id="glance-lyrics-toggle-btn" onclick="event.stopPropagation(); window.glanceToggleLyrics();" title="Live Lyrics">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Synchronized Lyrics Drawer -->
          <div class="glance-lyrics-drawer" id="glance-lyrics-drawer">
            <div class="glance-lyrics-header">
              <span>// LRCLib 60FPS Sync</span>
              <span class="glance-pulse-indicator"></span>
            </div>
            <div class="glance-lyrics-lines" id="glance-lyrics-container">
              <div class="glance-lyric-line passed">I've been tryna call</div>
              <div class="glance-lyric-line active">I've been on my own for long enough</div>
              <div class="glance-lyric-line next">Maybe you can show me how to love, maybe</div>
            </div>
          </div>
        </div>
        
        <div class="glance-telemetry-row">
          <span class="telemetry-chip active"><span class="chip-dot"></span>60FPS SYNC ENGINE</span>
          <span class="telemetry-chip active"><span class="chip-dot"></span>LRCLIB STREAM</span>
          <span class="telemetry-chip active"><span class="chip-dot"></span>PIP TELEPORT</span>
        </div>
        
        <div class="featured-features-label">// Architecture Highlights</div>
        <div class="featured-features">
          ${featureItems}
        </div>
      </div>
    ` : `
      <div class="featured-card-right">
        <div class="featured-features-label">// Key Features</div>
        <div class="featured-features">
          ${featureItems}
        </div>
      </div>
    `;

    return `
      <article class="featured-card is-product" aria-label="${meta.displayName} — featured project">
        <div class="featured-card-inner">

          <div class="featured-card-left">
            <div class="featured-badge">
              <span class="featured-badge-dot"></span>
              Flagship Product &middot; Active Release
            </div>
            <h3 class="featured-title">${meta.displayName}</h3>
            <div class="featured-subtitle">${meta.subtitle}</div>
            <div class="featured-role">// ${meta.role}</div>
            <p class="featured-desc">${meta.shortDesc}</p>
            <div class="featured-tech">${techPills}</div>
            <div class="featured-links">
              <a class="featured-link-btn primary" href="${url}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                View on GitHub
              </a>
              ${chromeBtn}
              ${firefoxBtn}
              ${edgeBtn}
            </div>
          </div>

          ${showcaseRight}

        </div>
      </article>`;
  }

  function buildSkeletons(count) {
    return Array.from({ length: count }, () => `<div class="repo-skeleton"></div>`).join("");
  }

  // ── Animate new cards (called after injection) ────────────────────────────

  function animateNewCards(cards) {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;

    cards.forEach((card, index) => {
      // 1. Initial spring reveal
      gsap.fromTo(
        card,
        { opacity: 0, y: 55, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.75,
          delay: Math.min(index * 0.08, 0.4),
          ease: "power3.out",
          scrollTrigger: { trigger: card, start: "top 88%", once: true }
        }
      );

      // 2. Continuous opposing column scrub parallax
      const isFeatured = card.classList.contains("featured-card");
      if (isFeatured) {
        gsap.to(card, {
          yPercent: -8,
          ease: "none",
          scrollTrigger: {
            trigger: card,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.1
          }
        });
      } else {
        const isOdd = index % 2 === 1;
        gsap.to(card, {
          yPercent: isOdd ? 8 : -8,
          ease: "none",
          scrollTrigger: {
            trigger: card,
            start: "top bottom",
            end: "bottom top",
            scrub: isOdd ? 1.4 : 1.15
          }
        });
      }
    });
  }

  // ── Matrix Character Decoder / Scramble Effect ────────────────────────────
  function scrambleText(element, originalText, duration = 320) {
    if (!element || element._isScrambling) return;
    element._isScrambling = true;
    element.classList.add("is-scrambling");
    const chars = "01#_<>[]*!/x%?&=@$";
    const startTime = performance.now();
    
    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const resolved = Math.floor(progress * originalText.length);
      let output = "";
      for (let i = 0; i < originalText.length; i++) {
        if (i < resolved) {
          output += originalText[i];
        } else if (originalText[i] === " ") {
          output += " ";
        } else {
          output += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      element.textContent = output;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        element.textContent = originalText;
        element.classList.remove("is-scrambling");
        element._isScrambling = false;
      }
    }
    requestAnimationFrame(tick);
  }

  function initGlobalScramble() {
    document.querySelectorAll("[data-scramble]").forEach((el) => {
      if (el._hasScrambleBound) return;
      el._hasScrambleBound = true;
      el.addEventListener("mouseenter", () => {
        const raw = el.getAttribute("data-original-text") || el.textContent.trim();
        el.setAttribute("data-original-text", raw);
        scrambleText(el, raw);
      });
    });
  }

  // ── 3D Gyroscopic Card Tilt & Cursor Spotlight ────────────────────────────
  function initCard3DTiltAndSpotlight() {
    const cards = document.querySelectorAll(".product-card, .repo-card, .featured-card, .skills-category");
    cards.forEach((card) => {
      // Inject 4 architectural corner registration crosshairs (+)
      if (!card.querySelector(".card-crosshair")) {
        ["tl", "tr", "bl", "br"].forEach((c) => {
          const mark = document.createElement("span");
          mark.className = `card-crosshair card-crosshair-${c}`;
          mark.textContent = "+";
          mark.setAttribute("aria-hidden", "true");
          card.appendChild(mark);
        });
      }

      // Inject specular glass reflection overlay
      if (!card.querySelector(".card-specular-overlay")) {
        const spec = document.createElement("div");
        spec.className = "card-specular-overlay";
        spec.setAttribute("aria-hidden", "true");
        card.appendChild(spec);
      }

      if (card._hasTiltBound) return;
      card._hasTiltBound = true;
      let rect = null;
      
      card.addEventListener("mouseenter", () => {
        rect = card.getBoundingClientRect();
        
        // Trigger matrix scramble on project title, tags, and category labels
        const scrambleEls = card.querySelectorAll("[data-scramble], .product-name, .repo-card-name, .featured-title, .skills-category-label, .repo-card-tag");
        scrambleEls.forEach((el) => {
          if (!el._isScrambling) {
            const rawText = el.getAttribute("data-original-text") || el.textContent.trim();
            el.setAttribute("data-original-text", rawText);
            scrambleText(el, rawText);
          }
        });
      });
      
      card.addEventListener("mousemove", (e) => {
        if (!rect) rect = card.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Set CSS variables for radial cursor spotlight & specular reflection
        card.style.setProperty("--mouse-x", `${mouseX}px`);
        card.style.setProperty("--mouse-y", `${mouseY}px`);
        
        // 3D tilt calculation (-6deg to +6deg)
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((mouseY - centerY) / centerY) * -6;
        const rotateY = ((mouseX - centerX) / centerX) * 6;
        
        card.style.setProperty("--card-rot-x", `${rotateX.toFixed(2)}deg`);
        card.style.setProperty("--card-rot-y", `${rotateY.toFixed(2)}deg`);
      });
      
      card.addEventListener("mouseleave", () => {
        card.style.setProperty("--card-rot-x", "0deg");
        card.style.setProperty("--card-rot-y", "0deg");
        card.style.setProperty("--mouse-x", "50%");
        card.style.setProperty("--mouse-y", "50%");
        rect = null;
      });
    });

    initGlobalScramble();
  }

  // ── Render grid ───────────────────────────────────────────────────────────

  async function renderGrid(cfg) {
    const grid = document.getElementById("projects-grid");
    if (!grid) return;

    const enabledNames = Object.keys(cfg).filter((k) => cfg[k].enabled);

    if (enabledNames.length === 0) {
      grid.innerHTML = `
        <p style="font-family:var(--mono);font-size:0.8rem;color:var(--fg-muted);letter-spacing:0.05em;padding:2rem 0;">
          No repos selected &mdash; click &ldquo;Manage Repos&rdquo; to choose some.
        </p>`;
      return;
    }

    // Show skeletons while loading.
    grid.innerHTML = buildSkeletons(enabledNames.length);

    // Fetch all repos in parallel.
    const results = await Promise.all(
      enabledNames.map(async (name) => {
        let [repo, langs] = await Promise.all([fetchRepo(name), fetchLanguages(name)]);
        if (!repo) {
          if (FEATURED_PROJECTS[name]) {
            repo = {
              name,
              html_url: `https://github.com/${GITHUB_USER}/${name}`,
              description: FEATURED_PROJECTS[name].shortDesc
            };
            if (!langs || !langs.length) {
              langs = FEATURED_PROJECTS[name].tech;
            }
          } else if (DEFAULT_REPO_FALLBACKS[name]) {
            repo = {
              name,
              html_url: DEFAULT_REPO_FALLBACKS[name].html_url,
              description: DEFAULT_REPO_FALLBACKS[name].description
            };
            if (!langs || !langs.length) {
              langs = DEFAULT_REPO_FALLBACKS[name].langs;
            }
          } else {
            repo = {
              name,
              html_url: `https://github.com/${GITHUB_USER}/${name}`,
              description: "Open-source software project by Akshar Srijan."
            };
            if (!langs || !langs.length) {
              langs = ["Code"];
            }
          }
        }
        return { name, repo, langs };
      })
    );

    // Featured cards (rich layout) render first; regular repo cards follow.
    const featuredHtml = results
      .filter((r) => r.repo !== null && FEATURED_PROJECTS[r.name])
      .map((r) => buildFeaturedCard(r.repo, r.langs, FEATURED_PROJECTS[r.name]))
      .join("");

    const regularHtml = results
      .filter((r) => r.repo !== null && !FEATURED_PROJECTS[r.name])
      .map((r) => buildRepoCard(r.repo, r.langs))
      .join("");

    grid.innerHTML = featuredHtml + regularHtml + buildNextCard();

    // Initialize Glance flagship jukebox if present
    if (document.getElementById("glance-main-island")) {
      applyTrack(0);
    }

    // Bind hover cursor class to new cards.
    const cursor = document.getElementById("cursor");
    grid.querySelectorAll(".repo-card:not(.next-card) a, .repo-card:not(.next-card) button, .featured-card a, .product-card").forEach((el) => {
      if (!cursor) return;
      el.addEventListener("mouseenter", () => cursor.classList.add("hover"));
      el.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
    });

    // Double-click any real repo card to open GitHub in a new tab.
    grid.querySelectorAll(".repo-card:not(.next-card)").forEach((card) => {
      const url = card.querySelector(".repo-card-link")?.href;
      if (!url) return;
      card.addEventListener("dblclick", () => {
        window.open(url, "_blank", "noopener,noreferrer");
      });
    });

    // Animate featured, product, and regular cards together.
    const newCards = [...grid.querySelectorAll(".repo-card, .featured-card, .product-card")];
    animateNewCards(newCards);
    initCard3DTiltAndSpotlight();
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.refresh();
    }
  }

  // ── Selector panel ────────────────────────────────────────────────────────

  function buildSelectorPanel(allRepos, cfg) {
    // Remove old panel if it exists.
    document.getElementById("repo-selector-panel")?.remove();
    document.getElementById("repo-selector-overlay")?.remove();

    const overlay = document.createElement("div");
    overlay.className = "selector-overlay";
    overlay.id = "repo-selector-overlay";

    const panel = document.createElement("div");
    panel.className = "selector-panel";
    panel.id = "repo-selector-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Repository selector");

    const listHtml = allRepos
      .map((repo) => {
        const isChecked = cfg[repo.name]?.enabled ?? false;
        const checkedClass = isChecked ? "checked" : "";
        const desc = repo.description
          ? repo.description.slice(0, 60) + (repo.description.length > 60 ? "…" : "")
          : "";
        return `
          <div class="selector-item ${checkedClass}" data-repo="${repo.name}" role="checkbox" aria-checked="${isChecked}" tabindex="0">
            <div class="selector-checkbox">
              <span class="selector-checkbox-tick">✓</span>
            </div>
            <div class="selector-item-info">
              <div class="selector-item-name">${repo.name}</div>
              ${desc ? `<div class="selector-item-desc">${desc}</div>` : ""}
            </div>
          </div>`;
      })
      .join("");

    panel.innerHTML = `
      <div class="selector-panel-header">
        <span class="selector-panel-title">// Manage Repos</span>
        <button class="selector-panel-close" aria-label="Close" id="selector-panel-close">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
               fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <p class="selector-panel-subtitle">
        Check the repositories you want displayed in the Projects section.
        Your selection is saved locally.
      </p>
      <div class="selector-list" id="selector-list">
        ${listHtml}
      </div>
      <div class="selector-panel-footer">
        <button class="selector-btn selector-btn-cancel" id="selector-btn-cancel">Cancel</button>
        <button class="selector-btn selector-btn-apply" id="selector-btn-apply">Apply</button>
      </div>`;

    document.body.appendChild(overlay);
    document.body.appendChild(panel);

    // Checkbox toggle logic.
    panel.querySelectorAll(".selector-item").forEach((item) => {
      function toggle() {
        item.classList.toggle("checked");
        item.setAttribute("aria-checked", item.classList.contains("checked").toString());
      }
      item.addEventListener("click", toggle);
      item.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
      });
    });

    function closePanel() {
      panel.classList.remove("open");
      overlay.classList.remove("open");
      document.getElementById("selector-toggle")?.classList.remove("open");
    }

    document.getElementById("selector-panel-close").addEventListener("click", closePanel);
    document.getElementById("selector-btn-cancel").addEventListener("click", closePanel);
    overlay.addEventListener("click", closePanel);

    document.getElementById("selector-btn-apply").addEventListener("click", async () => {
      // Build new config from checked state.
      const newCfg = {};
      panel.querySelectorAll(".selector-item").forEach((item) => {
        newCfg[item.dataset.repo] = { enabled: item.classList.contains("checked") };
      });
      saveConfig(newCfg);
      closePanel();
      await renderGrid(newCfg);

      // Dev toast: show what to put in repos.json to make this permanent.
      if (IS_LOCAL) {
        const enabledList = Object.keys(newCfg).filter((k) => newCfg[k].enabled);
        showDevToast(JSON.stringify(enabledList, null, 2));
      }
    });

    return { panel, overlay };
  }

  // ── Dev toast (localhost only) ────────────────────────────────────────────

  function showDevToast(json) {
    document.getElementById("dev-toast")?.remove();
    const toast = document.createElement("div");
    toast.id = "dev-toast";
    toast.innerHTML = `
      <div class="dev-toast-header">
        <span class="dev-toast-title">// repos.json</span>
        <button class="dev-toast-close" aria-label="Close">×</button>
      </div>
      <p class="dev-toast-sub">Paste this into <code>repos.json</code> and push to update all visitors.</p>
      <pre class="dev-toast-code">${json}</pre>
      <button class="dev-toast-copy">Copy JSON</button>`;
    document.body.appendChild(toast);

    toast.querySelector(".dev-toast-close").addEventListener("click", () => toast.remove());
    toast.querySelector(".dev-toast-copy").addEventListener("click", () => {
      navigator.clipboard.writeText(json).then(() => {
        const btn = toast.querySelector(".dev-toast-copy");
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy JSON"; }, 2000);
      });
    });

    // Auto-dismiss after 20 seconds.
    setTimeout(() => toast?.remove(), 20000);
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  async function init() {
    // repos.json is the source of truth for what everyone sees.
    const reposFromJson = await fetchReposJson();

    let cfg;
    if (IS_LOCAL) {
      // On localhost: use localStorage preview if it exists, else seed from repos.json.
      const stored = loadConfig();
      if (stored) {
        cfg = stored;
      } else if (reposFromJson) {
        cfg = listToCfg(reposFromJson);
        saveConfig(cfg);
      } else {
        cfg = {};
      }
    } else {
      // On live site: always use repos.json, ignore localStorage.
      cfg = reposFromJson ? listToCfg(reposFromJson) : {};
    }

    // Decorate static cards (skills categories) and scramble labels immediately
    initCard3DTiltAndSpotlight();

    // Render the grid immediately.
    await renderGrid(cfg);

    // Wire up the toggle button.
    const toggleBtn = document.getElementById("selector-toggle");
    if (!toggleBtn) return;

    // Hide Manage Repos on live site. Use Konami code to unlock: ↑↑↓↓←→←→ba
    if (!IS_LOCAL) {
      toggleBtn.style.display = "none";
      const KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
      let ki = 0;
      document.addEventListener("keydown", (e) => {
        if (e.key === KONAMI[ki]) { ki++; } else { ki = e.key === KONAMI[0] ? 1 : 0; }
        if (ki === KONAMI.length) { ki = 0; toggleBtn.click(); }
      });
    }

    toggleBtn.addEventListener("click", async () => {
      const isOpen = document.getElementById("repo-selector-panel")?.classList.contains("open");
      if (isOpen) {
        document.getElementById("repo-selector-panel")?.classList.remove("open");
        document.getElementById("repo-selector-overlay")?.classList.remove("open");
        toggleBtn.classList.remove("open");
        return;
      }

      // Load all public repos to populate the selector.
      const allPublic = await fetchAllPublicRepos();

      // Merge with config: known repos keep their enabled state; new ones default to disabled.
      const freshCfg = loadConfig() || cfg;
      allPublic.forEach((r) => {
        if (!(r.name in freshCfg)) freshCfg[r.name] = { enabled: false };
      });
      saveConfig(freshCfg);

      const { panel, overlay } = buildSelectorPanel(allPublic, freshCfg);

      // Force a reflow then open.
      requestAnimationFrame(() => {
        panel.classList.add("open");
        overlay.classList.add("open");
        toggleBtn.classList.add("open");
      });
    });
  }

  // Kick off after the DOM is ready.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
