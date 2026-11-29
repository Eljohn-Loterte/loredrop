const progressFill = document.getElementById("progressFill");
const headerChapter = document.getElementById("headerChapter");
const themeToggle = document.getElementById("themeToggle");
const memePlayer = document.getElementById("memePlayer");
const memeToggle = document.getElementById("memeToggle");
const memeSoundToggle = document.getElementById("memeSoundToggle");
const chapters = Array.from(document.querySelectorAll("[data-chapter-label]"));

let lastLabel = "";
let isTransitioning = false;
let ytPlayer = null;
let isMuted = true;
let userInteractedSound = false;

if (memePlayer) {
  memePlayer.dataset.muted = "true";
}

function updateScrollUI() {
  const scrollTop = window.scrollY;
  const docHeight =
    document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0;

  progressFill.style.width = `${progress}%`;

  const threshold = 110;
  let activeLabel = "";

  if (docHeight > 0 && scrollTop >= docHeight - 4 && chapters.length > 0) {
    activeLabel = chapters[chapters.length - 1].dataset.chapterLabel || "";
  } else {
    for (const chapter of chapters) {
      if (chapter.getBoundingClientRect().top <= threshold) {
        activeLabel = chapter.dataset.chapterLabel || "";
      } else {
        break;
      }
    }
  }

  if (activeLabel !== lastLabel) {
    lastLabel = activeLabel;
    if (activeLabel) {
      headerChapter.textContent = `• ${activeLabel}`;
      headerChapter.classList.remove("animate-up");
      void headerChapter.offsetWidth;
      headerChapter.classList.add("visible", "animate-up");
    } else {
      headerChapter.classList.remove("visible", "animate-up");
      headerChapter.textContent = "";
    }
  }
}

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

function setVideoMuted(muted) {
  isMuted = muted;
  if (memePlayer) {
    memePlayer.dataset.muted = muted ? "true" : "false";
  }
  if (memeSoundToggle) {
    const label = muted ? "Unmute video" : "Mute video";
    memeSoundToggle.setAttribute("aria-label", label);
    memeSoundToggle.setAttribute("title", label);
  }
  if (ytPlayer && typeof ytPlayer.mute === "function") {
    if (muted) {
      ytPlayer.mute();
    } else {
      ytPlayer.unMute();
      ytPlayer.playVideo();
    }
  }
}

function initMemeVideo() {
  const slot = document.getElementById("ytMemeSlot");
  const frame = document.getElementById("memeFrame");
  if (!slot || !frame) return;

  if (window.location.protocol === "file:") {
    frame.innerHTML =
      '<div class="meme-file-note">Open over localhost or HTTPS (GitHub Pages / Vercel) to play video</div>';
    return;
  }

  if (!window.YT || typeof window.YT.Player !== "function") return;

  ytPlayer = new window.YT.Player("ytMemeSlot", {
    videoId: "i0M4ARe9v0Y",
    playerVars: {
      autoplay: 1,
      mute: 1,
      loop: 1,
      playlist: "i0M4ARe9v0Y",
      controls: 0,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
      playsinline: 1,
      rel: 0,
      origin: window.location.origin,
    },
    events: {
      onReady: (event) => {
        const iframe = event.target.getIframe();
        if (iframe) {
          iframe.setAttribute(
            "referrerpolicy",
            "strict-origin-when-cross-origin"
          );
          iframe.setAttribute(
            "allow",
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          );
        }
        event.target.mute();
        event.target.playVideo();
      },
      onStateChange: (event) => {
        if (
          event.data === window.YT.PlayerState.PAUSED ||
          event.data === window.YT.PlayerState.ENDED
        ) {
          event.target.playVideo();
        }
      },
    },
  });
}

window.onYouTubeIframeAPIReady = initMemeVideo;

if (window.YT && typeof window.YT.Player === "function") {
  initMemeVideo();
} else if (window.location.protocol === "file:") {
  initMemeVideo();
}

// Unmute automatically on the first tap/click anywhere unless user toggled sound manually
function handleFirstTapUnmute(event) {
  if (userInteractedSound) return;
  if (
    memeSoundToggle &&
    (event.target === memeSoundToggle || memeSoundToggle.contains(event.target))
  ) {
    return;
  }
  userInteractedSound = true;
  if (ytPlayer) {
    setVideoMuted(false);
  }
}

document.addEventListener("pointerdown", handleFirstTapUnmute, { once: true });

if (memeSoundToggle) {
  memeSoundToggle.addEventListener("click", () => {
    userInteractedSound = true;
    setVideoMuted(!isMuted);
  });
}

if (memeToggle && memePlayer) {
  memeToggle.addEventListener("click", () => {
    const isCollapsed = memePlayer.classList.toggle("collapsed");
    memeToggle.textContent = isCollapsed ? "▶" : "×";
    const label = isCollapsed ? "Show video" : "Hide video";
    memeToggle.setAttribute("aria-label", label);
    memeToggle.setAttribute("title", label);
  });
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
window.addEventListener("scroll", updateScrollUI, { passive: true });
window.addEventListener("resize", updateScrollUI, { passive: true });
updateScrollUI();
