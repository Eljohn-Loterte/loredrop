const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("walkStatus");
const unlockCountEl = document.getElementById("unlockCount");
const progressFill = document.getElementById("walkProgressFill");
const recapGrid = document.getElementById("pathsRecapGrid");
const phraseEmpty = document.getElementById("phraseEmpty");
const phraseContent = document.getElementById("phraseContent");
const phrasePreview = document.getElementById("phrasePreview");
const phraseTag = document.getElementById("phraseTag");
const phraseTitle = document.getElementById("phraseTitle");
const phraseText = document.getElementById("phraseText");

const btnUp = document.getElementById("btnUp");
const btnDown = document.getElementById("btnDown");
const btnLeft = document.getElementById("btnLeft");
const btnRight = document.getElementById("btnRight");
const btnAct = document.getElementById("btnAct");

const W = 320;
const H = 240;
const CANVAS_SCALE = 3;
const HUD_H = 22;
const WALL = 10;
const PLAYER_SPEED = 94;
const PLAYER_R = 7;
const STORAGE_KEY = "three-paths-v1";
const UI_FONT = '"Source Sans 3", -apple-system, BlinkMacSystemFont, sans-serif';

// 9x9 or 11x11 crisp pixel icons ('.' = transparent, '#' = fg, 'o' = bg)
const ICONS = {
  chocodip: [
    "....###....",
    "...#####...",
    "..#######..",
    "..##o#o##..",
    "...#####...",
    "...#####...",
    "....###....",
    "....###....",
    ".....#.....",
    ".....#.....",
    "...........",
  ],
  chili: [
    ".......##..",
    "......#....",
    "....####...",
    "...######..",
    "..####o##..",
    "..#####....",
    ".#####.....",
    ".####......",
    "..##.......",
    "..#........",
    "...........",
  ],
  seafood: [
    "...........",
    "....####...",
    "..#######..",
    ".##o######.",
    "##########.",
    ".#########.",
    "..#######.#",
    "....####.##",
    ".........#.",
    "...........",
    "...........",
  ],
  crate: [
    "###########",
    "#ooooooooo#",
    "#o###o###o#",
    "#ooo###ooo#",
    "#oooo#oooo#",
    "#ooo###ooo#",
    "#o#######o#",
    "#ooooooooo#",
    "###########",
  ],
  crate_open: [
    "###########",
    "#ooooooooo#",
    "#ooooooooo#",
    "#ooooooooo#",
    "#ooooooooo#",
    "#ooooooooo#",
    "#ooooooooo#",
    "#ooooooooo#",
    "###########",
  ],
  jelly: [
    "...#####...",
    "..#######..",
    ".##o###o##.",
    ".#########.",
    "..#.#.#.#..",
    ".#..#.#..#.",
    ".#..#.#..#.",
    "....#.#....",
  ],
  crab: [
    ".#.......#.",
    ".##.....##.",
    "..#######..",
    ".##o###o##.",
    ".#########.",
    "..#######..",
    ".#.#...#.#.",
    "#.........#",
  ],
  shrimp: [
    "....####...",
    "..######...",
    ".##o####...",
    ".#######...",
    "..####.....",
    "...####....",
    "....###.#..",
    ".....###...",
  ],
  fish: [
    "...####....",
    ".#######.#.",
    "##o#######.",
    "#########..",
    ".#######.#.",
    "...####....",
    "...........",
    "...........",
  ],
  seeds: [
    "..#######..",
    ".#ooooooo#.",
    ".#o#ooo#o#.",
    ".#ooo#ooo#.",
    ".#o#ooo#o#.",
    ".#ooooooo#.",
    "..#######..",
  ],
  water: [
    ".....#.....",
    "....###....",
    "...#####...",
    "..#######..",
    "..##o####..",
    "..#o#####..",
    "...#####...",
  ],
  fert: [
    "..#######..",
    ".#########.",
    ".#oo###oo#.",
    ".#oo#oooo#.",
    ".#oo###oo#.",
    ".#oo#oooo#.",
    ".#########.",
  ],
};

const PATHS = [
  {
    id: "path1",
    short: "CHOCODIP",
    title: "ChocoDip Ice Cream",
    icon: "chocodip",
    phrase:
      "You're the hard shell that protects my soft heart. Maangas sa labas malambot na sa loob",
  },
  {
    id: "path2",
    short: "CHILI",
    title: "Chili Pepper",
    icon: "chili",
    phrase:
      "You bring the heat that makes my heart race. Either iinit ulo ko o dugo ko joke HAHAHAHAH",
  },
  {
    id: "path3",
    short: "SEAFOOD",
    title: "Seafood Catch",
    icon: "seafood",
    phrase: "I’m shrimply crazy about you. Rilll",
  },
];

// Input state
const keysDown = new Set();
const dpadState = { up: false, down: false, left: false, right: false };

// Player state
const player = {
  x: 160,
  y: 146,
  dir: "down",
  walkTime: 0,
  moving: false,
};

let currentRoom = "hub"; // hub | path1 | path2 | path3
let activePhraseId = null;
let statusMessage = "Entrance — pick a blind path (Left, Up, or Right)";
let statusLockTimer = 0;
let lastTimestamp = 0;

// Path 1: ChocoDip hidden boxes
const BOX_COORDS = [
  { x: 58, y: 86 },
  { x: 160, y: 86 },
  { x: 262, y: 86 },
  { x: 58, y: 152 },
  { x: 128, y: 152 },
  { x: 192, y: 152 },
  { x: 262, y: 152 },
];
let path1State = {
  boxes: [],
  found: [], // ["CONE", "ICE CREAM", "CHOCOLATE"]
  finished: false,
};

// Path 2: Chili Pepper farming
let path2State = {
  stage: "need_seeds", // need_seeds | need_water | need_fert | growing | ready | harvested
  holding: null, // SEEDS | WATER | FERT
  growTimer: 0,
  finished: false,
};

// Path 3: Seafood swim + dodge jellyfish
let path3State = {
  catches: [],
  collected: 0,
  basketReady: false,
  finished: false,
  jellies: [],
};

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue("--bg").trim() || "#000000",
    fg: styles.getPropertyValue("--fg").trim() || "#ffffff",
    muted: styles.getPropertyValue("--fg-muted").trim() || "#888888",
  };
}

function getCompletedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCompletedId(id) {
  const done = getCompletedIds();
  if (!done.includes(id)) {
    done.push(id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
    } catch {
      // Ignore storage errors
    }
  }
  return done;
}

function setStatus(msg, lockSeconds = 0) {
  statusMessage = msg;
  statusEl.textContent = msg;
  if (lockSeconds > 0) {
    statusLockTimer = lockSeconds;
  }
}

function drawSprite(targetCtx, key, cx, cy, px, colors) {
  const grid = ICONS[key];
  if (!grid) return;
  const rows = grid.length;
  const cols = grid[0].length;
  const sx = Math.round(cx - (cols * px) / 2);
  const sy = Math.round(cy - (rows * px) / 2);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const ch = grid[r][c];
      if (ch === ".") continue;
      targetCtx.fillStyle = ch === "#" ? colors.fg : colors.bg;
      targetCtx.fillRect(sx + c * px, sy + r * px, px, px);
    }
  }
}

function showPhraseCard(pathObj) {
  activePhraseId = pathObj.id;
  const idx = PATHS.findIndex((p) => p.id === pathObj.id);
  phraseEmpty.hidden = true;
  phraseContent.hidden = false;

  phraseContent.style.animation = "none";
  void phraseContent.offsetWidth;
  phraseContent.style.animation = "";

  phraseTag.textContent = `PATH 0${idx + 1} FINISH`;
  phraseTitle.textContent = pathObj.title;
  phraseText.textContent = `"${pathObj.phrase}"`;

  const pCtx = phrasePreview.getContext("2d");
  const colors = getThemeColors();
  pCtx.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
  pCtx.imageSmoothingEnabled = false;
  pCtx.fillStyle = colors.bg;
  pCtx.fillRect(0, 0, 36, 36);
  drawSprite(pCtx, pathObj.icon, 18, 18, 2, colors);

  renderRecapGrid();
}

function renderRecapGrid() {
  const done = getCompletedIds();
  unlockCountEl.textContent = `Paths: ${done.length} / ${PATHS.length}`;
  progressFill.style.width = `${Math.round((done.length / PATHS.length) * 100)}%`;

  recapGrid.innerHTML = "";
  PATHS.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isDone = done.includes(p.id);
    const isActive = activePhraseId === p.id;

    btn.className = "ending-slot";
    if (isDone) btn.classList.add("unlocked");
    if (isActive) btn.classList.add("active");

    btn.textContent = isDone ? `#${idx + 1} ${p.short}` : `?`;
    btn.disabled = !isDone;
    btn.title = isDone ? p.title : "Complete path to unlock";

    if (isDone) {
      btn.addEventListener("click", () => {
        showPhraseCard(p);
      });
    }
    recapGrid.appendChild(btn);
  });
}

function initPath1() {
  const rewards = [
    "CONE",
    "ICE CREAM",
    "CHOCOLATE",
    null,
    null,
    null,
    null,
  ];
  // Fisher-Yates shuffle so hidden boxes vary
  for (let i = rewards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rewards[i], rewards[j]] = [rewards[j], rewards[i]];
  }
  const decoys = [
    "Empty! Just melted ice.",
    "Just paper napkins.",
    "Nothing inside this box!",
    "Wrong crate! Keep looking.",
  ];
  let decoyIdx = 0;

  path1State = {
    boxes: BOX_COORDS.map((pos, idx) => ({
      x: pos.x,
      y: pos.y,
      reward: rewards[idx],
      decoy: rewards[idx] ? null : decoys[decoyIdx++],
      opened: false,
    })),
    found: [],
    finished: false,
  };
}

function initPath2() {
  path2State = {
    stage: "need_seeds",
    holding: null,
    growTimer: 0,
    finished: false,
  };
}

function initPath3() {
  path3State = {
    catches: [
      { id: 1, label: "FISH", sprite: "fish", x: 54, y: 78, taken: false },
      { id: 2, label: "CRAB", sprite: "crab", x: 266, y: 78, taken: false },
      { id: 3, label: "SHRIMP", sprite: "shrimp", x: 266, y: 158, taken: false },
    ],
    collected: 0,
    basketReady: false,
    finished: false,
    jellies: [
      { x: 90, y: 112, minX: 40, maxX: 280, dir: 1, speed: 62 },
      { x: 230, y: 158, minX: 92, maxX: 244, dir: -1, speed: 56 },
    ],
  };
}

function enterRoom(roomId) {
  currentRoom = roomId;
  if (roomId === "hub") {
    player.x = 160;
    player.y = 188;
    player.dir = "up";
    setStatus("Entrance — pick a blind path (Left, Up, or Right)", 1.2);
    return;
  }

  player.x = 160;
  player.y = 192;
  player.dir = "up";

  if (roomId === "path1") {
    initPath1();
    setStatus("Open boxes (ACT) to find Cone, Ice Cream & Chocolate", 2);
  } else if (roomId === "path2") {
    initPath2();
    setStatus("Grab SEEDS, then bring to SOIL (ACT)", 2);
  } else if (roomId === "path3") {
    initPath3();
    setStatus("Catch 3 seafood, dodge jellyfish, pack the BASKET!", 2);
  }
}

function completePath(pathId) {
  const pathObj = PATHS.find((p) => p.id === pathId);
  if (!pathObj) return;
  saveCompletedId(pathId);
  showPhraseCard(pathObj);
  setStatus(`Cleared ${pathObj.title}! Walk to EXIT carpet for next path`, 3.5);
}

const HUB_WALLS = [
  { x: 10, y: 23, w: 120, h: 77 },
  { x: 190, y: 23, w: 120, h: 77 },
  { x: 10, y: 150, w: 120, h: 80 },
  { x: 190, y: 150, w: 120, h: 80 },
];

function getSolidObstacles() {
  if (currentRoom === "hub") {
    return HUB_WALLS;
  }
  if (currentRoom === "path1") {
    return path1State.boxes.map((b) => ({
      x: b.x - 10,
      y: b.y - 8,
      w: 20,
      h: 16,
    }));
  }
  if (currentRoom === "path2") {
    return [
      { x: 36, y: 152, w: 24, h: 20 }, // SEEDS
      { x: 260, y: 152, w: 24, h: 20 }, // WATER
      { x: 260, y: 80, w: 24, h: 20 }, // FERT
    ];
  }
  if (currentRoom === "path3") {
    return [{ x: 40, y: 146, w: 28, h: 24 }]; // Seafood basket
  }
  return [];
}

function collidesWithObstacles(nx, ny, obstacles) {
  const px1 = nx - PLAYER_R;
  const px2 = nx + PLAYER_R;
  const py1 = ny - 5;
  const py2 = ny + 7;

  if (px1 < WALL || px2 > W - WALL || py1 < HUD_H + 4 || py2 > H - WALL) {
    return true;
  }

  for (const box of obstacles) {
    if (
      px1 < box.x + box.w &&
      px2 > box.x &&
      py1 < box.y + box.h &&
      py2 > box.y
    ) {
      return true;
    }
  }
  return false;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function handleInteract() {
  if (currentRoom === "hub") {
    if (distance(player.x, player.y, 20, 125) <= 26) enterRoom("path1");
    else if (distance(player.x, player.y, 160, 34) <= 26) enterRoom("path2");
    else if (distance(player.x, player.y, 300, 125) <= 26) enterRoom("path3");
    return;
  }

  if (distance(player.x, player.y, 160, 214) <= 24) {
    enterRoom("hub");
    return;
  }

  if (currentRoom === "path1") {
    let nearest = null;
    let bestD = Infinity;
    for (const box of path1State.boxes) {
      const d = distance(player.x, player.y, box.x, box.y);
      if (d <= 26 && d < bestD) {
        bestD = d;
        nearest = box;
      }
    }
    if (!nearest) return;

    if (nearest.opened) {
      setStatus(
        nearest.reward
          ? `Already grabbed ${nearest.reward}!`
          : "Already opened this box.",
        1.2
      );
      return;
    }

    nearest.opened = true;
    if (nearest.reward) {
      path1State.found.push(nearest.reward);
      if (path1State.found.length === 3) {
        setStatus("Got all 3! Cross the FINISH line at the top!", 3);
      } else {
        setStatus(
          `Found ${nearest.reward}! (${path1State.found.length}/3)`,
          1.8
        );
      }
    } else {
      setStatus(nearest.decoy, 1.4);
    }
    return;
  }

  if (currentRoom === "path2") {
    const nearSeeds = distance(player.x, player.y, 48, 162) <= 28;
    const nearWater = distance(player.x, player.y, 272, 162) <= 28;
    const nearFert = distance(player.x, player.y, 272, 90) <= 28;
    const nearSoil = distance(player.x, player.y, 160, 122) <= 30;

    if (nearSeeds) {
      if (path2State.stage === "need_seeds") {
        path2State.holding = "SEEDS";
        setStatus("Got SEEDS! Bring them to SOIL.", 1.6);
      } else {
        setStatus("Seeds are already planted!", 1.2);
      }
      return;
    }

    if (nearWater) {
      if (path2State.stage === "need_water") {
        path2State.holding = "WATER";
        setStatus("Got WATER! Pour it on SOIL.", 1.6);
      } else if (path2State.stage === "need_seeds") {
        setStatus("Grab SEEDS and plant them at SOIL first!", 1.5);
      } else {
        setStatus("Already watered!", 1.2);
      }
      return;
    }

    if (nearFert) {
      if (path2State.stage === "need_fert") {
        path2State.holding = "FERT";
        setStatus("Got FERTILIZER! Feed it to SOIL.", 1.6);
      } else if (path2State.stage === "need_seeds" || path2State.stage === "need_water") {
        setStatus("Plant seeds and water the soil first!", 1.5);
      } else {
        setStatus("Soil already fertilized!", 1.2);
      }
      return;
    }

    if (nearSoil) {
      if (path2State.stage === "need_seeds" && path2State.holding === "SEEDS") {
        path2State.holding = null;
        path2State.stage = "need_water";
        setStatus("Seeds planted! Now grab WATER.", 1.8);
      } else if (
        path2State.stage === "need_water" &&
        path2State.holding === "WATER"
      ) {
        path2State.holding = null;
        path2State.stage = "need_fert";
        setStatus("Watered! Now grab FERTILIZER.", 1.8);
      } else if (
        path2State.stage === "need_fert" &&
        path2State.holding === "FERT"
      ) {
        path2State.holding = null;
        path2State.stage = "growing";
        path2State.growTimer = 3.0;
        setStatus("Growing chili... wait 3s!", 1.5);
      } else if (path2State.stage === "ready") {
        path2State.stage = "harvested";
        path2State.holding = "CHILI";
        setStatus("Harvested CHILI! Walk to FINISH at the top!", 2.5);
      } else if (path2State.stage === "growing") {
        setStatus(
          `Growing... ${Math.ceil(path2State.growTimer)}s left!`,
          1.0
        );
      } else {
        setStatus("Bring the next supply to the SOIL!", 1.4);
      }
    }
    return;
  }

  if (currentRoom === "path3") {
    // Also allow ACT to pick up nearby seafood
    for (const item of path3State.catches) {
      if (!item.taken && distance(player.x, player.y, item.x, item.y) <= 24) {
        item.taken = true;
        path3State.collected += 1;
        setStatus(
          path3State.collected === 3
            ? "Caught all 3 seafood! Pack the BASKET."
            : `Caught ${item.label} (${path3State.collected}/3)`,
          1.6
        );
        return;
      }
    }

    if (distance(player.x, player.y, 54, 158) <= 30) {
      if (path3State.basketReady) {
        setStatus("Seafood ready! Cross FINISH at the top!", 1.5);
      } else if (path3State.collected === 3) {
        path3State.basketReady = true;
        setStatus("Seafood packed! Swim to FINISH at the top!", 2.5);
      } else {
        setStatus(
          `Catch all 3 seafood first (${path3State.collected}/3).`,
          1.5
        );
      }
    }
  }
}

function updateContextHint() {
  if (statusLockTimer > 0) return;

  if (currentRoom === "hub") {
    const done = getCompletedIds();
    if (distance(player.x, player.y, 20, 125) <= 28)
      statusEl.textContent = done.includes("path1")
        ? "Left Path (Cleared) — walk in to replay"
        : "Blind Path (Left) — walk in to explore";
    else if (distance(player.x, player.y, 160, 34) <= 28)
      statusEl.textContent = done.includes("path2")
        ? "Top Path (Cleared) — walk in to replay"
        : "Blind Path (Top) — walk in to explore";
    else if (distance(player.x, player.y, 300, 125) <= 28)
      statusEl.textContent = done.includes("path3")
        ? "Right Path (Cleared) — walk in to replay"
        : "Blind Path (Right) — walk in to explore";
    else if (distance(player.x, player.y, 160, 212) <= 24)
      statusEl.textContent = "ENTRANCE — choose Left, Top, or Right path";
    else statusEl.textContent = "Crossroads — follow a blind path";
    return;
  }

  if (distance(player.x, player.y, 160, 214) <= 24) {
    statusEl.textContent = "EXIT carpet — walk down to return to Entrance";
    return;
  }

  if (currentRoom === "path1") {
    for (const box of path1State.boxes) {
      if (!box.opened && distance(player.x, player.y, box.x, box.y) <= 24) {
        statusEl.textContent = "Mystery Box — tap ACT to open";
        return;
      }
    }
    statusEl.textContent =
      path1State.found.length === 3
        ? "All 3 ingredients found! Walk to FINISH"
        : `Find 3 ingredients in boxes (${path1State.found.length}/3)`;
    return;
  }

  if (currentRoom === "path2") {
    if (path2State.stage === "growing") {
      statusEl.textContent = `Growing chili... ${Math.ceil(path2State.growTimer)}s`;
      return;
    }
    if (path2State.stage === "ready") {
      statusEl.textContent = "Chili is ripe! Walk to SOIL & tap ACT";
      return;
    }
    if (path2State.stage === "harvested") {
      statusEl.textContent = "Got Chili! Walk to FINISH at the top";
      return;
    }
    const labels = {
      need_seeds: path2State.holding === "SEEDS" ? "Bring SEEDS to SOIL (ACT)" : "Go to SEEDS (bottom-left) & tap ACT",
      need_water: path2State.holding === "WATER" ? "Bring WATER to SOIL (ACT)" : "Go to WATER (bottom-right) & tap ACT",
      need_fert: path2State.holding === "FERT" ? "Bring FERTILIZER to SOIL (ACT)" : "Go to FERTILIZER (top-right) & tap ACT",
    };
    statusEl.textContent = labels[path2State.stage] || statusMessage;
    return;
  }

  if (currentRoom === "path3") {
    if (path3State.basketReady) {
      statusEl.textContent = "Seafood packed! Swim to FINISH at the top";
    } else if (path3State.collected === 3) {
      statusEl.textContent = "All seafood caught! Go to BASKET & tap ACT";
    } else {
      statusEl.textContent = `Catch 3 seafood & dodge jellyfish (${path3State.collected}/3)`;
    }
  }
}

function step(dt) {
  if (statusLockTimer > 0) {
    statusLockTimer = Math.max(0, statusLockTimer - dt);
  }

  // Movement vector
  let vx = 0;
  let vy = 0;
  if (dpadState.left || keysDown.has("ArrowLeft") || keysDown.has("a")) vx -= 1;
  if (dpadState.right || keysDown.has("ArrowRight") || keysDown.has("d")) vx += 1;
  if (dpadState.up || keysDown.has("ArrowUp") || keysDown.has("w")) vy -= 1;
  if (dpadState.down || keysDown.has("ArrowDown") || keysDown.has("s")) vy += 1;

  if (vx !== 0 && vy !== 0) {
    const inv = 1 / Math.SQRT2;
    vx *= inv;
    vy *= inv;
  }

  player.moving = vx !== 0 || vy !== 0;
  if (player.moving) {
    player.walkTime += dt * 8;
    if (Math.abs(vx) >= Math.abs(vy)) {
      player.dir = vx < 0 ? "left" : "right";
    } else {
      player.dir = vy < 0 ? "up" : "down";
    }

    const obstacles = getSolidObstacles();
    const nextX = player.x + vx * PLAYER_SPEED * dt;
    if (!collidesWithObstacles(nextX, player.y, obstacles)) {
      player.x = nextX;
    }
    const nextY = player.y + vy * PLAYER_SPEED * dt;
    if (!collidesWithObstacles(player.x, nextY, obstacles)) {
      player.y = nextY;
    }
  }

  // Hub doorway transitions on walk-in
  if (currentRoom === "hub") {
    if (player.x <= 24 && Math.abs(player.y - 125) <= 18) {
      enterRoom("path1");
      return;
    }
    if (player.y <= 38 && Math.abs(player.x - 160) <= 20) {
      enterRoom("path2");
      return;
    }
    if (player.x >= W - 24 && Math.abs(player.y - 125) <= 18) {
      enterRoom("path3");
      return;
    }
  } else {
    // Exit mat back to Hub
    if (player.y >= H - 22 && Math.abs(player.x - 160) <= 20) {
      enterRoom("hub");
      return;
    }
  }

  // Room-specific updates & Finish Line checks
  if (currentRoom === "path1") {
    if (
      !path1State.finished &&
      path1State.found.length === 3 &&
      player.y <= 48 &&
      Math.abs(player.x - 160) <= 42
    ) {
      path1State.finished = true;
      completePath("path1");
    }
  } else if (currentRoom === "path2") {
    if (path2State.stage === "growing") {
      path2State.growTimer -= dt;
      if (path2State.growTimer <= 0) {
        path2State.growTimer = 0;
        path2State.stage = "ready";
        setStatus("Chili pepper grew! Pick it from SOIL (ACT)", 2.2);
      }
    }
    if (
      !path2State.finished &&
      path2State.stage === "harvested" &&
      player.y <= 48 &&
      Math.abs(player.x - 160) <= 42
    ) {
      path2State.finished = true;
      completePath("path2");
    }
  } else if (currentRoom === "path3") {
    // Auto-pickup seafood on swim-over
    for (const item of path3State.catches) {
      if (!item.taken && distance(player.x, player.y, item.x, item.y) <= 16) {
        item.taken = true;
        path3State.collected += 1;
        setStatus(
          path3State.collected === 3
            ? "Caught all 3 seafood! Pack the BASKET (ACT)"
            : `Caught ${item.label} (${path3State.collected}/3)`,
          1.6
        );
      }
    }

    // Move jellyfish & check collision
    for (const jelly of path3State.jellies) {
      jelly.x += jelly.dir * jelly.speed * dt;
      if (jelly.x >= jelly.maxX) {
        jelly.x = jelly.maxX;
        jelly.dir = -1;
      } else if (jelly.x <= jelly.minX) {
        jelly.x = jelly.minX;
        jelly.dir = 1;
      }

      if (distance(player.x, player.y, jelly.x, jelly.y) <= 12) {
        player.x = 160;
        player.y = 192;
        setStatus("Stung by a jellyfish! Back to entrance (catch kept)", 1.6);
      }
    }

    if (
      !path3State.finished &&
      path3State.basketReady &&
      player.y <= 48 &&
      Math.abs(player.x - 160) <= 42
    ) {
      path3State.finished = true;
      completePath("path3");
    }
  }

  updateContextHint();
}

function drawBox(x, y, w, h, label, colors, inverted = false) {
  ctx.fillStyle = inverted ? colors.fg : colors.bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = colors.fg;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (label) {
    ctx.fillStyle = inverted ? colors.bg : colors.fg;
    ctx.font = `700 8px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }
}

function drawCarpet(x, y, w, h, label, colors, vertical = false) {
  // Woven rug base
  ctx.fillStyle = colors.bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = colors.fg;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Inner rug stitching border
  ctx.save();
  ctx.setLineDash([2, 2]);
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.restore();

  // Carpet fringe tassels on ends
  ctx.fillStyle = colors.fg;
  if (vertical) {
    for (let fx = x + 2; fx <= x + w - 3; fx += 3) {
      ctx.fillRect(fx, y - 2, 1, 2);
      ctx.fillRect(fx, y + h, 1, 2);
    }
  } else {
    for (let fy = y + 2; fy <= y + h - 3; fy += 3) {
      ctx.fillRect(x - 2, fy, 2, 1);
      ctx.fillRect(x + w, fy, 2, 1);
    }
  }

  if (label) {
    ctx.fillStyle = colors.fg;
    ctx.font = `800 7.5px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }
}

function drawFinishLine(unlocked, colors) {
  const x = 118;
  const y = 26;
  const w = 84;
  const h = 18;

  // Checkered strip when unlocked, dashed outline when locked
  if (unlocked) {
    for (let cx = x; cx < x + w; cx += 6) {
      for (let cy = y; cy < y + 6; cy += 6) {
        const even = (((cx - x) / 6 + (cy - y) / 6) | 0) % 2 === 0;
        ctx.fillStyle = even ? colors.fg : colors.bg;
        ctx.fillRect(cx, cy, 6, 6);
      }
    }
    ctx.fillStyle = colors.fg;
    ctx.fillRect(x, y + 6, w, 12);
    ctx.fillStyle = colors.bg;
    ctx.font = `800 8.5px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FINISH", 160, y + 12.5);
  } else {
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = colors.muted;
    ctx.font = `700 8px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FINISH (LOCKED)", 160, y + 9.5);
  }
}

function drawExitMat(colors) {
  drawCarpet(134, H - 25, 52, 14, "EXIT", colors, false);
}

function drawPlayer(colors) {
  const px = Math.round(player.x);
  const py = Math.round(player.y);
  const legOffset = player.moving ? (Math.sin(player.walkTime) > 0 ? 1 : -1) : 0;

  // Head
  ctx.fillStyle = colors.fg;
  ctx.fillRect(px - 5, py - 8, 10, 7);

  // Direction eyes
  ctx.fillStyle = colors.bg;
  if (player.dir === "left") {
    ctx.fillRect(px - 4, py - 5, 2, 2);
  } else if (player.dir === "right") {
    ctx.fillRect(px + 2, py - 5, 2, 2);
  } else if (player.dir === "down") {
    ctx.fillRect(px - 3, py - 5, 2, 2);
    ctx.fillRect(px + 1, py - 5, 2, 2);
  }

  // Torso
  ctx.fillStyle = colors.fg;
  ctx.fillRect(px - 4, py - 1, 8, 5);

  // Animated legs
  ctx.fillRect(px - 4, py + 4 + (legOffset > 0 ? 1 : 0), 3, 3);
  ctx.fillRect(px + 1, py + 4 + (legOffset < 0 ? 1 : 0), 3, 3);

  // Held badge above head
  const held =
    currentRoom === "path2"
      ? path2State.holding
      : currentRoom === "path3" && path3State.basketReady
        ? "SEAFOOD"
        : null;

  if (held) {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(px - 22, py - 21, 44, 11);
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1;
    ctx.strokeRect(px - 22, py - 21, 44, 11);
    ctx.fillStyle = colors.fg;
    ctx.font = `800 7px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(held, px, py - 15);
  }
}

function renderRoom() {
  const colors = getThemeColors();
  ctx.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = true;

  // Background
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  // Arena border
  ctx.strokeStyle = colors.fg;
  ctx.lineWidth = 2;
  ctx.strokeRect(WALL - 2, HUD_H + 1, W - (WALL - 2) * 2, H - HUD_H - WALL + 1);

  // Top HUD bar
  ctx.fillStyle = colors.fg;
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = colors.bg;
  ctx.font = `800 9.5px ${UI_FONT}`;
  ctx.textBaseline = "middle";

  let leftText = "ENTRANCE";
  let rightText = `PATHS ${getCompletedIds().length}/3`;
  if (currentRoom === "path1") {
    leftText = "PATH 1: CHOCODIP";
    rightText = `ITEMS ${path1State.found.length}/3`;
  } else if (currentRoom === "path2") {
    leftText = "PATH 2: CHILI";
    rightText =
      path2State.stage === "growing"
        ? `WAIT ${Math.ceil(path2State.growTimer)}S`
        : path2State.holding
          ? `HOLD: ${path2State.holding}`
          : path2State.stage.toUpperCase();
  } else if (currentRoom === "path3") {
    leftText = "PATH 3: SEAFOOD";
    rightText = path3State.basketReady
      ? "CATCH READY"
      : `CATCH ${path3State.collected}/3`;
  }

  ctx.textAlign = "left";
  ctx.fillText(leftText, 8, HUD_H / 2 + 0.5);
  ctx.textAlign = "right";
  ctx.fillText(rightText, W - 8, HUD_H / 2 + 0.5);

  if (currentRoom === "hub") {
    const done = getCompletedIds();

    // Draw the 4 solid corridor walls forming 3 blind paths
    for (const wall of HUB_WALLS) {
      ctx.fillStyle = colors.bg;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + 0.5, wall.y + 0.5, wall.w - 1, wall.h - 1);

      // Subtle diagonal architectural hatch inside wall blocks
      ctx.save();
      ctx.beginPath();
      ctx.rect(wall.x + 2, wall.y + 2, wall.w - 4, wall.h - 4);
      ctx.clip();
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 0.7;
      for (let d = -wall.h; d < wall.w + wall.h; d += 12) {
        ctx.beginPath();
        ctx.moveTo(wall.x + d, wall.y);
        ctx.lineTo(wall.x + d - wall.h, wall.y + wall.h);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center floor path markers
    ctx.fillStyle = colors.muted;
    for (let x = 40; x < 130; x += 12) ctx.fillRect(x, 124, 5, 2);
    for (let x = 190; x < 280; x += 12) ctx.fillRect(x, 124, 5, 2);
    for (let y = 50; y < 120; y += 12) ctx.fillRect(159, y, 2, 5);
    for (let y = 132; y < 194; y += 12) ctx.fillRect(159, y, 2, 5);

    // Blind Path Threshold Carpets (NO giveaway icons or names)
    drawCarpet(
      12,
      108,
      16,
      34,
      done.includes("path1") ? "OK" : "?",
      colors,
      true
    );
    drawCarpet(
      142,
      25,
      36,
      15,
      done.includes("path2") ? "OK" : "?",
      colors,
      false
    );
    drawCarpet(
      292,
      108,
      16,
      34,
      done.includes("path3") ? "OK" : "?",
      colors,
      true
    );

    // One Entrance Carpet at the bottom stem
    drawCarpet(133, 206, 54, 16, "ENTRANCE", colors, false);
  } else if (currentRoom === "path1") {
    drawFinishLine(path1State.found.length === 3, colors);
    drawExitMat(colors);

    for (const box of path1State.boxes) {
      drawSprite(
        ctx,
        box.opened ? "crate_open" : "crate",
        box.x,
        box.y,
        2,
        colors
      );
      if (box.opened && box.reward) {
        ctx.fillStyle = colors.fg;
        ctx.font = `800 7px ${UI_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(box.reward, box.x, box.y - 14);
      }
    }
  } else if (currentRoom === "path2") {
    drawFinishLine(path2State.stage === "harvested", colors);
    drawExitMat(colors);

    // Supplies
    drawBox(36, 152, 24, 20, "", colors, false);
    drawSprite(ctx, "seeds", 48, 162, 2, colors);
    ctx.fillStyle = colors.fg;
    ctx.font = `800 7px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SEEDS", 48, 181);

    drawBox(260, 152, 24, 20, "", colors, false);
    drawSprite(ctx, "water", 272, 162, 2, colors);
    ctx.fillStyle = colors.fg;
    ctx.fillText("WATER", 272, 181);

    drawBox(260, 80, 24, 20, "", colors, false);
    drawSprite(ctx, "fert", 272, 90, 2, colors);
    ctx.fillStyle = colors.fg;
    ctx.fillText("FERTILIZER", 272, 109);

    // Soil patch in center
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1;
    ctx.strokeRect(142.5, 110.5, 35, 23);
    ctx.fillStyle = colors.muted;
    for (let sx = 146; sx <= 172; sx += 6) {
      ctx.fillRect(sx, 128, 3, 2);
    }

    if (path2State.stage === "need_water") {
      ctx.fillStyle = colors.fg;
      ctx.fillRect(158, 122, 4, 4);
    } else if (path2State.stage === "need_fert") {
      ctx.fillStyle = colors.fg;
      ctx.fillRect(159, 117, 2, 9);
      ctx.fillRect(156, 119, 3, 2);
    } else if (path2State.stage === "growing") {
      const h = Math.round((3 - path2State.growTimer) * 4) + 4;
      ctx.fillStyle = colors.fg;
      ctx.fillRect(159, 126 - h, 2, h);
      ctx.fillRect(155, 124 - h, 4, 2);
      ctx.fillRect(161, 123 - h, 4, 2);
    } else if (path2State.stage === "ready") {
      drawSprite(ctx, "chili", 160, 118, 2, colors);
    }

    ctx.fillStyle = colors.fg;
    ctx.fillText("SOIL", 160, 143);
  } else if (currentRoom === "path3") {
    drawFinishLine(path3State.basketReady, colors);
    drawExitMat(colors);

    // Subtle ocean ripple lines
    ctx.fillStyle = colors.muted;
    for (let wy = 68; wy <= 178; wy += 28) {
      for (let wx = 26; wx <= 274; wx += 36) {
        ctx.fillRect(wx, wy, 10, 1);
        ctx.fillRect(wx + 12, wy + 2, 8, 1);
      }
    }

    // Seafood Basket
    drawBox(40, 146, 28, 24, "", colors, path3State.basketReady);
    drawSprite(ctx, "seafood", 54, 158, 2, colors);
    ctx.fillStyle = colors.fg;
    ctx.font = `800 7px ${UI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BASKET", 54, 179);

    // Seafood catches
    for (const item of path3State.catches) {
      if (item.taken) continue;
      drawSprite(ctx, item.sprite, item.x, item.y, 2, colors);
      ctx.fillStyle = colors.fg;
      ctx.fillText(item.label, item.x, item.y + 15);
    }

    // Patrolling jellyfish
    for (const jelly of path3State.jellies) {
      drawSprite(ctx, "jelly", jelly.x, jelly.y, 2, colors);
    }
  }

  drawPlayer(colors);
}

function loop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  step(dt);
  renderRoom();
  window.requestAnimationFrame(loop);
}

function bindDpadButton(button, keyName) {
  const start = (e) => {
    e.preventDefault();
    dpadState[keyName] = true;
    button.classList.add("is-pressed");
  };
  const stop = () => {
    dpadState[keyName] = false;
    button.classList.remove("is-pressed");
  };
  button.addEventListener("pointerdown", start);
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}

bindDpadButton(btnUp, "up");
bindDpadButton(btnDown, "down");
bindDpadButton(btnLeft, "left");
bindDpadButton(btnRight, "right");

window.addEventListener("pointerup", () => {
  dpadState.up = false;
  dpadState.down = false;
  dpadState.left = false;
  dpadState.right = false;
  [btnUp, btnDown, btnLeft, btnRight].forEach((b) =>
    b.classList.remove("is-pressed")
  );
});

btnAct.addEventListener("click", handleInteract);

window.addEventListener("keydown", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (
    k === "ArrowUp" ||
    k === "ArrowDown" ||
    k === "ArrowLeft" ||
    k === "ArrowRight" ||
    k === "w" ||
    k === "a" ||
    k === "s" ||
    k === "d"
  ) {
    e.preventDefault();
    keysDown.add(k);
  } else if (k === " " || k === "Enter" || k === "e") {
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      if (k === "Enter") return;
    }
    e.preventDefault();
    handleInteract();
  }
});

window.addEventListener("keyup", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keysDown.delete(k);
});

const themeBtn = document.getElementById("themeToggle");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    window.setTimeout(() => {
      if (activePhraseId) {
        const p = PATHS.find((item) => item.id === activePhraseId);
        if (p) showPhraseCard(p);
      }
    }, 60);
  });
}

renderRecapGrid();
enterRoom("hub");
window.requestAnimationFrame(loop);