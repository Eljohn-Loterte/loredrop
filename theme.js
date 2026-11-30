(function initThemeController() {
  const themeToggle = document.getElementById("themeToggle");
  if (!themeToggle) return;

  let isTransitioning = false;

  /** Apply theme to the document root and persist preference. */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const label =
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
    try {
      localStorage.setItem("loredrop-theme", theme);
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  /** Toggle light/dark theme with a circular expansion starting at the button. */
  function toggleThemeWithCircle() {
    if (isTransitioning) return;

    const currentTheme =
      document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    const rect = themeToggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      applyTheme(nextTheme);
      return;
    }

    if (typeof document.startViewTransition === "function") {
      isTransitioning = true;
      const transition = document.startViewTransition(() => {
        applyTheme(nextTheme);
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {});

      transition.finished.finally(() => {
        isTransitioning = false;
      });
      return;
    }

    // Fallback growing circle for browsers without View Transitions API
    isTransitioning = true;
    const circle = document.createElement("div");
    circle.className = "theme-circle-fallback";
    circle.style.left = `${x}px`;
    circle.style.top = `${y}px`;
    circle.style.width = `${endRadius * 2}px`;
    circle.style.height = `${endRadius * 2}px`;
    circle.style.backgroundColor = nextTheme === "dark" ? "#000000" : "#ffffff";
    document.body.appendChild(circle);

    requestAnimationFrame(() => {
      circle.style.transform = "translate(-50%, -50%) scale(1)";
    });

    window.setTimeout(() => {
      applyTheme(nextTheme);
      circle.style.opacity = "0";
      window.setTimeout(() => {
        circle.remove();
        isTransitioning = false;
      }, 180);
    }, 500);
  }

  try {
    const savedTheme = localStorage.getItem("loredrop-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      applyTheme(savedTheme);
    }
  } catch {
    // Ignore storage errors
  }

  themeToggle.addEventListener("click", toggleThemeWithCircle);
})();
