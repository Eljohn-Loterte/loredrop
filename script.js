const progressFill = document.getElementById("progressFill");
const headerChapter = document.getElementById("headerChapter");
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

window.addEventListener("scroll", updateScrollUI, { passive: true });
window.addEventListener("resize", updateScrollUI, { passive: true });
updateScrollUI();
