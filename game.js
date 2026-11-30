const canvas = document.getElementById("clawCanvas");
const ctx = canvas.getContext("2d");
const moveLeftBtn = document.getElementById("moveLeftBtn");
const moveRightBtn = document.getElementById("moveRightBtn");
const dropBtn = document.getElementById("dropBtn");
const statusEl = document.getElementById("clawStatus");
const unlockCountEl = document.getElementById("unlockCount");
const progressFill = document.getElementById("clawProgressFill");
const collectionGrid = document.getElementById("collectionGrid");
const prizeEmpty = document.getElementById("prizeEmpty");
const prizeContent = document.getElementById("prizeContent");
const prizePreview = document.getElementById("prizePreview");
const prizeTag = document.getElementById("prizeTag");
const prizeName = document.getElementById("prizeName");
const prizeQuote = document.getElementById("prizeQuote");

const LOGICAL_W = 320;
const LOGICAL_H = 240;
const RAIL_Y = 24;
const CHUTE_X = 36;
const CHUTE_WALL_X = 68;
const PIT_MIN_X = 86;
const PIT_MAX_X = 296;
const FLOOR_Y = 218;

// 11x11 monochrome pixel sprites ('.' = transparent, '#' = fg, 'o' = bg)
const SPRITES = {
  cat: [
    ".#.......#.",
    ".##.....##.",
    ".#########.",
    ".##o###o##.",
    ".#########.",
    ".####o####.",
    "..#######..",
    "..#######..",
    "..#######.#",
    "..##...##.#",
    "..##...###.",
  ],
  star: [
    ".....#.....",
    ".....#.....",
    "....###....",
    ".#########.",
    "..#######..",
    "...#o#o#...",
    "..#######..",
    "..###.###..",
    ".##.....##.",
    ".#.......#.",
    "...........",
  ],
  bear: [
    ".##.....##.",
    ".#o#####o#.",
    ".#########.",
    ".##o###o##.",
    ".####o####.",
    "..#######..",
    ".#########.",
    ".#o#####o#.",
    "..#######..",
    "..##...##..",
    "..##...##..",
  ],
  bunny: [
    "..##...##..",
    "..#o#.#o#..",
    "..#o#.#o#..",
    "..#######..",
    ".#########.",
    ".##o###o##.",
    ".####o####.",
    "..#######..",
    "..#######..",
    "..##...##..",
    "..##...##..",
  ],
  ball_heart: [
    "...#####...",
    ".#########.",
    ".###o#o###.",
    "##o#####o##",
    "###########",
    "#ooooooooo#",
    "#ooo###ooo#",
    "##ooooooo##",
    ".##ooooo##.",
    "...#####...",
    "...........",
  ],
  ball_star: [
    "...#####...",
    ".#########.",
    ".####o####.",
    "###oo#oo###",
    "###########",
    "#oooo#oooo#",
    "#ooo###ooo#",
    "##ooooooo##",
    ".##ooooo##.",
    "...#####...",
    "...........",
  ],
  ball_cat: [
    "...#####...",
    ".#########.",
    ".##o###o##.",
    "###########",
    "###########",
    "#o#######o#",
    "#ooooooooo#",
    "##ooooooo##",
    ".##ooooo##.",
    "...#####...",
    "...........",
  ],
  ball_lucky: [
    "...#####...",
    ".###ooo###.",
    ".##ooooo##.",
    "###########",
    "####ooo####",
    "####o#o####",
    "#ooo###ooo#",
    "##ooooooo##",
    ".##ooooo##.",
    "...#####...",
    "...........",
  ],
};

const PRIZES = [
  {
    id: "p1",
    name: "Pixel Cat",
    sprite: "cat",
    quote:
      "Small steps still move you forward. Be proud of how far you've come today.",
  },
  {
    id: "p2",
    name: "Pocket Star",
    sprite: "star",
    quote:
      "Even on quiet days when nobody notices, you are still shining.",
  },
  {
    id: "p3",
    name: "Bear Plushie",
    sprite: "bear",
    quote:
      "Rest is part of the journey too. You don't have to carry everything at once.",
  },
  {
    id: "p4",
    name: "Capsule #04",
    sprite: "ball_heart",
    quote:
      "Your kindness leaves a bigger mark on people than you realize.",
  },
  {
    id: "p5",
    name: "Bunny Plushie",
    sprite: "bunny",
    quote:
      "Good things take time—give yourself the same patience you give others.",
  },
  {
    id: "p6",
    name: "Star Ball #06",
    sprite: "ball_star",
    quote:
      "Hard days don't get the final chapter. Keep turning the page.",
  },
  {
    id: "p7",
    name: "Cat Ball #07",
    sprite: "ball_cat",
    quote:
      "You deserve the same warmth and effort you so effortlessly give away.",
  },
  {
    id: "p8",
    name: "Lucky Capsule #08",
    sprite: "ball_lucky",
    quote:
      "Whenever you doubt yourself, remember people are quietly cheering for you.",
  },
];

const STORAGE_KEY = "claw-prizes-v1";

let pitItems = [];
let clawX = 88;
let clawY = RAIL_Y;
let jawOpen = 0.55;
let state = "idle"; // idle | descending | grabbing | lifting | carrying | dropping | resetting
let stateTimer = 0;
let grabbedItem = null;
let droppingItem = null;
let moveDirection = 0; // -1 left, 0 stopped, 1 right
let lastTime = 0;
let activePrizeId = null;

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue("--bg").trim() || "#000000",
    fg: styles.getPropertyValue("--fg").trim() || "#ffffff",
    muted: styles.getPropertyValue("--fg-muted").trim() || "#888888",
  };
}

function getUnlockedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUnlockedId(id) {
  const unlocked = getUnlockedIds();
  if (!unlocked.includes(id)) {
    unlocked.push(id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocked));
    } catch {
      // Ignore storage errors
    }
  }
  return unlocked;
}

function drawSprite(targetCtx, spriteKey, centerX, centerY, pixelSize, colors) {
  const grid = SPRITES[spriteKey];
  if (!grid) return;
  const rows = grid.length;
  const cols = grid[0].length;
  const startX = Math.round(centerX - (cols * pixelSize) / 2);
  const startY = Math.round(centerY - (rows * pixelSize) / 2);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ch = grid[r][c];
      if (ch === ".") continue;
      targetCtx.fillStyle = ch === "#" ? colors.fg : colors.bg;
      targetCtx.fillRect(
        startX + c * pixelSize,
        startY + r * pixelSize,
        pixelSize,
        pixelSize
      );
    }
  }
}

function spawnPitItems() {
  const unlocked = getUnlockedIds();
  const remaining = PRIZES.filter((p) => !unlocked.includes(p.id));
  const pool = remaining.length > 0 ? remaining : [...PRIZES];

  // Deterministic spread across the pit with 2 staggered heights
  const slots = [
    { x: 96, y: 198 },
    { x: 126, y: 184 },
    { x: 156, y: 198 },
    { x: 186, y: 182 },
    { x: 216, y: 198 },
    { x: 246, y: 185 },
    { x: 274, y: 198 },
    { x: 294, y: 184 },
  ];

  pitItems = pool.map((prize, i) => {
    const slot = slots[i % slots.length];
    return {
      ...prize,
      x: slot.x,
      y: slot.y,
    };
  });
}

function showPrizeCard(prize, index) {
  activePrizeId = prize.id;
  prizeEmpty.hidden = true;
  prizeContent.hidden = false;

  // Re-trigger subtle reveal animation
  prizeContent.style.animation = "none";
  void prizeContent.offsetWidth;
  prizeContent.style.animation = "";

  prizeTag.textContent = `PRIZE #${index + 1} / ${PRIZES.length}`;
  prizeName.textContent = prize.name;
  prizeQuote.textContent = `"${prize.quote}"`;

  const pCtx = prizePreview.getContext("2d");
  const colors = getThemeColors();
  pCtx.imageSmoothingEnabled = false;
  pCtx.fillStyle = colors.bg;
  pCtx.fillRect(0, 0, prizePreview.width, prizePreview.height);
  drawSprite(pCtx, prize.sprite, 18, 18, 2, colors);

  renderCollectionGrid();
}

function renderCollectionGrid() {
  const unlocked = getUnlockedIds();
  unlockCountEl.textContent = `Prizes: ${unlocked.length} / ${PRIZES.length}`;
  progressFill.style.width = `${Math.round((unlocked.length / PRIZES.length) * 100)}%`;

  collectionGrid.innerHTML = "";
  PRIZES.forEach((prize, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isUnlocked = unlocked.includes(prize.id);
    const isActive = activePrizeId === prize.id;

    btn.className = "ending-slot";
    if (isUnlocked) btn.classList.add("unlocked");
    if (isActive) btn.classList.add("active");

    btn.textContent = isUnlocked ? `#${idx + 1}` : "?";
    btn.disabled = !isUnlocked;
    btn.title = isUnlocked ? `${prize.name}` : "Locked prize";
    btn.setAttribute(
      "aria-label",
      isUnlocked ? `Recap #${idx + 1}: ${prize.name}` : `Prize ${idx + 1} locked`
    );

    if (isUnlocked) {
      btn.addEventListener("click", () => {
        showPrizeCard(prize, idx);
      });
    }

    collectionGrid.appendChild(btn);
  });
}

function updateControlsUI() {
  const busy = state !== "idle";
  moveLeftBtn.disabled = busy;
  moveRightBtn.disabled = busy;
  dropBtn.disabled = busy;
}

function triggerDrop() {
  if (state !== "idle") return;
  stopMoveHold();
  state = "descending";
  jawOpen = 0.7;
  statusEl.textContent = "Dropping claw...";
  updateControlsUI();
}

function findGrabCandidate() {
  let best = null;
  let bestDist = Infinity;
  for (const item of pitItems) {
    const dist = Math.abs(item.x - clawX);
    if (dist <= 16 && dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

function stepPhysics(dt) {
  const moveSpeed = 128;
  const dropSpeed = 155;
  const liftSpeed = 135;
  const carrySpeed = 140;

  if (state === "idle") {
    if (moveDirection !== 0) {
      clawX = Math.max(
        PIT_MIN_X,
        Math.min(PIT_MAX_X, clawX + moveDirection * moveSpeed * dt)
      );
    }
    return;
  }

  if (state === "descending") {
    clawY += dropSpeed * dt;
    const candidate = findGrabCandidate();
    const stopY = candidate ? candidate.y - 16 : FLOOR_Y - 16;

    if (clawY >= stopY) {
      clawY = stopY;
      state = "grabbing";
      stateTimer = 0.18;
      if (candidate) {
        grabbedItem = candidate;
        pitItems = pitItems.filter((item) => item.id !== candidate.id);
      }
    }
    return;
  }

  if (state === "grabbing") {
    jawOpen = Math.max(0.12, jawOpen - 3.5 * dt);
    stateTimer -= dt;
    if (stateTimer <= 0) {
      state = "lifting";
      statusEl.textContent = grabbedItem ? "Got one!" : "Missed! Align closer";
    }
    return;
  }

  if (state === "lifting") {
    clawY -= liftSpeed * dt;
    if (grabbedItem) {
      grabbedItem.x = clawX;
      grabbedItem.y = clawY + 18;
    }
    if (clawY <= RAIL_Y) {
      clawY = RAIL_Y;
      state = grabbedItem ? "carrying" : "resetting";
    }
    return;
  }

  if (state === "carrying") {
    clawX -= carrySpeed * dt;
    if (grabbedItem) {
      grabbedItem.x = clawX;
      grabbedItem.y = clawY + 18;
    }
    if (clawX <= CHUTE_X) {
      clawX = CHUTE_X;
      droppingItem = grabbedItem;
      grabbedItem = null;
      jawOpen = 0.7;
      state = "dropping";
    }
    return;
  }

  if (state === "dropping") {
    if (droppingItem) {
      droppingItem.y += 220 * dt;
      if (droppingItem.y >= FLOOR_Y - 12) {
        const won = droppingItem;
        droppingItem = null;
        saveUnlockedId(won.id);
        const prizeIndex = PRIZES.findIndex((p) => p.id === won.id);
        showPrizeCard(won, prizeIndex);
        if (pitItems.length === 0) {
          spawnPitItems();
          statusEl.textContent = "Machine refilled! Keep grabbing";
        } else {
          statusEl.textContent = `Unlocked ${won.name}!`;
        }
        state = "resetting";
      }
    } else {
      state = "resetting";
    }
    return;
  }

  if (state === "resetting") {
    const dir = clawX < PIT_MIN_X ? 1 : -1;
    clawX += dir * carrySpeed * dt;
    if (
      (dir === 1 && clawX >= PIT_MIN_X) ||
      (dir === -1 && clawX <= PIT_MIN_X)
    ) {
      clawX = PIT_MIN_X;
      jawOpen = 0.55;
      state = "idle";
      updateControlsUI();
    }
  }
}

function drawClaw(colors) {
  ctx.strokeStyle = colors.fg;
  ctx.fillStyle = colors.fg;
  ctx.lineWidth = 2;

  // Trolley on rail
  ctx.fillRect(Math.round(clawX - 8), RAIL_Y - 6, 16, 6);

  // Cable
  ctx.beginPath();
  ctx.moveTo(Math.round(clawX), RAIL_Y);
  ctx.lineTo(Math.round(clawX), Math.round(clawY + 6));
  ctx.stroke();

  // Claw hub
  const hubY = Math.round(clawY + 6);
  ctx.fillRect(Math.round(clawX - 5), hubY, 10, 5);

  // Articulated pincers
  const spread = Math.round(6 + jawOpen * 9);
  const midY = hubY + 11;
  const tipY = hubY + 20;
  const tipIn = Math.round(spread * 0.45);

  ctx.beginPath();
  // Left arm
  ctx.moveTo(Math.round(clawX - 4), hubY + 4);
  ctx.lineTo(Math.round(clawX - spread), midY);
  ctx.lineTo(Math.round(clawX - tipIn), tipY);
  // Right arm
  ctx.moveTo(Math.round(clawX + 4), hubY + 4);
  ctx.lineTo(Math.round(clawX + spread), midY);
  ctx.lineTo(Math.round(clawX + tipIn), tipY);
  ctx.stroke();
}

function renderScene() {
  const colors = getThemeColors();
  ctx.imageSmoothingEnabled = false;

  // Clear cabinet background
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Top rail
  ctx.fillStyle = colors.fg;
  ctx.fillRect(8, RAIL_Y - 8, LOGICAL_W - 16, 2);

  // Drop chute divider & floor
  ctx.fillRect(CHUTE_WALL_X, 150, 2, FLOOR_Y - 150);
  ctx.fillRect(8, FLOOR_Y, LOGICAL_W - 16, 2);

  // Chute label
  ctx.fillStyle = colors.muted;
  ctx.font = "bold 8px monospace";
  ctx.textAlign = "center";
  ctx.fillText("CHUTE", CHUTE_X, 206);

  // Subtle pixel floor dots in pit
  ctx.fillStyle = colors.muted;
  for (let x = 80; x < LOGICAL_W - 14; x += 12) {
    ctx.fillRect(x, FLOOR_Y + 5, 2, 2);
  }

  // Draw pit prizes (2px per pixel cell -> 22x22)
  for (const item of pitItems) {
    drawSprite(ctx, item.sprite, item.x, item.y, 2, colors);
  }

  if (grabbedItem) {
    drawSprite(ctx, grabbedItem.sprite, grabbedItem.x, grabbedItem.y, 2, colors);
  }

  if (droppingItem) {
    drawSprite(
      ctx,
      droppingItem.sprite,
      droppingItem.x,
      droppingItem.y,
      2,
      colors
    );
  }

  drawClaw(colors);
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  stepPhysics(dt);
  renderScene();
  window.requestAnimationFrame(loop);
}

function startMoveHold(dir, button, event) {
  if (event) event.preventDefault();
  if (state !== "idle") return;
  moveDirection = dir;
  moveLeftBtn.classList.toggle("is-pressed", dir === -1);
  moveRightBtn.classList.toggle("is-pressed", dir === 1);
  if (button) button.classList.add("is-pressed");
  statusEl.textContent = "Aiming... tap DROP ↓";
}

function stopMoveHold() {
  moveDirection = 0;
  moveLeftBtn.classList.remove("is-pressed");
  moveRightBtn.classList.remove("is-pressed");
}

function bindMoveHold(button, dir) {
  button.addEventListener("pointerdown", (e) => startMoveHold(dir, button, e));
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}

bindMoveHold(moveLeftBtn, -1);
bindMoveHold(moveRightBtn, 1);
window.addEventListener("pointerup", stopMoveHold);
window.addEventListener("pointercancel", stopMoveHold);

dropBtn.addEventListener("click", triggerDrop);

// Keyboard support (ArrowLeft/A, ArrowRight/D, Space/Enter/ArrowDown)
window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
    if (state === "idle") {
      event.preventDefault();
      startMoveHold(-1, moveLeftBtn);
    }
  } else if (
    event.key === "ArrowRight" ||
    event.key === "d" ||
    event.key === "D"
  ) {
    if (state === "idle") {
      event.preventDefault();
      startMoveHold(1, moveRightBtn);
    }
  } else if (
    event.key === " " ||
    event.key === "Enter" ||
    event.key === "ArrowDown"
  ) {
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      if (event.key === "Enter") return;
    }
    event.preventDefault();
    triggerDrop();
  }
});

window.addEventListener("keyup", (event) => {
  if (
    event.key === "ArrowLeft" ||
    event.key === "a" ||
    event.key === "A" ||
    event.key === "ArrowRight" ||
    event.key === "d" ||
    event.key === "D"
  ) {
    stopMoveHold();
  }
});

// Keep prize preview canvas synced with light/dark mode toggle
const themeBtn = document.getElementById("themeToggle");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    window.setTimeout(() => {
      if (activePrizeId) {
        const idx = PRIZES.findIndex((p) => p.id === activePrizeId);
        if (idx !== -1) showPrizeCard(PRIZES[idx], idx);
      }
    }, 60);
  });
}

spawnPitItems();
renderCollectionGrid();
updateControlsUI();
window.requestAnimationFrame(loop);
