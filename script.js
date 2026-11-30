const progressFill = document.getElementById("progressFill");
const headerChapter = document.getElementById("headerChapter");
const memePlayer = document.getElementById("memePlayer");
const memeToggle = document.getElementById("memeToggle");
const memeVideo = document.getElementById("memeVideo");
const chapters = Array.from(document.querySelectorAll("[data-chapter-label]"));

let lastLabel = "";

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

if (memeVideo) {
  const keepPlaying = () => {
    if (!memePlayer || !memePlayer.classList.contains("collapsed")) {
      memeVideo.play().catch(() => { });
    }
  };

  memeVideo.addEventListener("pause", keepPlaying);
  memeVideo.addEventListener("ended", keepPlaying);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) keepPlaying();
  });
  keepPlaying();
}

if (memeToggle && memePlayer) {
  memeToggle.addEventListener("click", () => {
    const isCollapsed = memePlayer.classList.toggle("collapsed");
    memeToggle.textContent = isCollapsed ? "▶" : "×";
    const label = isCollapsed ? "Show video" : "Hide video";
    memeToggle.setAttribute("aria-label", label);
    memeToggle.setAttribute("title", label);
    if (!isCollapsed && memeVideo) {
      memeVideo.play().catch(() => { });
    }
  });
}

window.addEventListener("scroll", updateScrollUI, { passive: true });
window.addEventListener("resize", updateScrollUI, { passive: true });
updateScrollUI();
