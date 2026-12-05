/**
 * Toxic Zone (G0165)
 * Complete 2D Top-Down Survival Game:
 * - 3 playable levels (Containment Training, Contamination Control, Final Survival Protocol)
 * - Filter capacity management, residual contamination anti-exploit, safe zones, filter supplies
 * - Static toxic spills, periodic warning vents, patrolling toxic drones
 * - Objectives & airlock extraction progression, scoring, HUD, overlays, and optional Web Audio
 */

const GAME_CONFIG = {
  id: "G0165",
  title: "Toxic Zone",
  totalLevels: 3,
  canvasWidth: 960,
  canvasHeight: 540,
  maxFilterCapacity: 100,
  wallThickness: 20,
  playerRadius: 14,
  playerSpeed: 220,
  residualDuration: 1.1,
  residualDrainRate: 3.5,
  entryShockDrain: 1.5,
  entryShockCooldown: 0.5,
};

const GAME_STATES = {
  MENU: "menu",
  INSTRUCTIONS: "instructions",
  LEVEL_INTRO: "level_intro",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  WON: "won",
  LOST: "lost",
};

const MOVEMENT_KEYS = new Set([
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
]);

const dom = {
  canvas: document.getElementById("game-canvas"),
  stageWrapper: document.getElementById("stage-wrapper"),
  tutorialBanner: document.getElementById("tutorial-banner"),
  hudLevel: document.getElementById("hud-level"),
  hudLevelName: document.getElementById("hud-level-name"),
  hudObjectives: document.getElementById("hud-objectives"),
  hudScore: document.getElementById("hud-score"),
  hudTimer: document.getElementById("hud-timer"),
  hudFilterText: document.getElementById("hud-filter-text"),
  hudFilterFill: document.getElementById("hud-filter-fill"),
  hudStatus: document.getElementById("hud-status"),
  filterTrack: document.querySelector(".filter-bar-track"),
  footerObjective: document.getElementById("footer-objective"),
  btnSound: document.getElementById("btn-sound"),
  btnPause: document.getElementById("btn-pause"),
  btnRestart: document.getElementById("btn-restart"),
  overlay: document.getElementById("game-overlay"),
  overlayCard: document.querySelector(".overlay-card"),
  overlayKicker: document.getElementById("overlay-kicker"),
  overlayTitle: document.getElementById("overlay-title"),
  overlayMessage: document.getElementById("overlay-message"),
  overlayBody: document.getElementById("overlay-body"),
  overlayMeta: document.getElementById("overlay-meta"),
  btnOverlayAction: document.getElementById("btn-overlay-action"),
  btnOverlaySecondary: document.getElementById("btn-overlay-secondary"),
  btnOverlayTertiary: document.getElementById("btn-overlay-tertiary"),
};

const ctx = dom.canvas.getContext("2d");

const player = {
  x: 95,
  y: 270,
  vx: 0,
  vy: 0,
  radius: GAME_CONFIG.playerRadius,
  speed: GAME_CONFIG.playerSpeed,
  facingAngle: 0,
  walkCycle: 0,
  isMoving: false,
  stepTimer: 0,
};

const gameState = {
  status: GAME_STATES.MENU,
  previousOverlayState: GAME_STATES.MENU,
  currentLevel: 1,
  levelData: LEVELS[0],
  score: 0,
  levelStartScore: 0,
  totalElapsedSeconds: 0,
  levelElapsedSeconds: 0,
  animationTime: 0,
  filterCapacity: GAME_CONFIG.maxFilterCapacity,
  lastTimestamp: 0,
  keys: new Set(),

  // Per-level runtime entity state
  supplies: [],
  objectives: [],
  vents: [],
  drones: [],
  airlockUnlocked: false,

  // Survival & hazard tracking
  inSafeZone: false,
  isExposed: false,
  exposureSource: "",
  residualExposure: 0,
  entryShockTimer: 0,
  lockedAirlockNoticeCooldown: 0,
  ambientFumeTimer: 0,

  // Visual feedback pools
  particles: [],
  floatingTexts: [],
  lastLevelSummary: null,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getCollectedObjectiveCount() {
  return gameState.objectives.filter((obj) => obj.collected).length;
}

function loadLevel(levelNumber) {
  const index = clamp(levelNumber - 1, 0, LEVELS.length - 1);
  const level = LEVELS[index];

  gameState.currentLevel = level.number;
  gameState.levelData = level;
  gameState.levelElapsedSeconds = 0;
  gameState.filterCapacity = GAME_CONFIG.maxFilterCapacity;
  gameState.airlockUnlocked = false;
  gameState.inSafeZone = false;
  gameState.isExposed = false;
  gameState.exposureSource = "";
  gameState.residualExposure = 0;
  gameState.entryShockTimer = 0;
  gameState.lockedAirlockNoticeCooldown = 0;
  gameState.particles = [];
  gameState.floatingTexts = [];

  gameState.supplies = level.filterSupplies.map((s) => ({
    ...s,
    collected: false,
  }));

  gameState.objectives = level.objectives.map((o) => ({
    ...o,
    collected: false,
  }));

  gameState.vents = level.vents.map((v) => ({
    ...v,
    timer: v.phaseOffset || 0,
    phase: "idle",
  }));

  gameState.drones = level.drones.map((d) => {
    const start = d.waypoints[0] || { x: 200, y: 200 };
    const next = d.waypoints[1] || start;
    const angle = Math.atan2(next.y - start.y, next.x - start.x);
    return {
      ...d,
      x: start.x,
      y: start.y,
      targetIndex: d.waypoints.length > 1 ? 1 : 0,
      direction: 1,
      angle,
      fumeTimer: 0,
    };
  });

  player.x = level.spawn.x;
  player.y = level.spawn.y;
  player.vx = 0;
  player.vy = 0;
  player.facingAngle = level.spawn.angle || 0;
  player.walkCycle = 0;
  player.isMoving = false;
  player.stepTimer = 0;
}

/* ===========================
 * OVERLAY & HUD MANAGEMENT
 * =========================== */

function configureOverlay({
  kicker = "G0165 • SURVIVAL PROTOCOL",
  title,
  message,
  bodyHtml = "",
  metaText = "",
  primaryLabel,
  secondaryLabel = "",
  tertiaryLabel = "",
  variant = "default",
}) {
  dom.overlayCard.classList.remove("is-danger", "is-victory");
  if (variant === "danger") dom.overlayCard.classList.add("is-danger");
  if (variant === "victory") dom.overlayCard.classList.add("is-victory");

  dom.overlayKicker.textContent = kicker;
  dom.overlayTitle.textContent = title;
  dom.overlayMessage.textContent = message;
  dom.overlayBody.innerHTML = bodyHtml;
  dom.overlayMeta.textContent = metaText;
  dom.btnOverlayAction.textContent = primaryLabel;

  if (secondaryLabel) {
    dom.btnOverlaySecondary.textContent = secondaryLabel;
    dom.btnOverlaySecondary.hidden = false;
  } else {
    dom.btnOverlaySecondary.hidden = true;
  }

  if (tertiaryLabel) {
    dom.btnOverlayTertiary.textContent = tertiaryLabel;
    dom.btnOverlayTertiary.hidden = false;
  } else {
    dom.btnOverlayTertiary.hidden = true;
  }

  dom.overlay.hidden = false;
}

function hideOverlay() {
  dom.overlay.hidden = true;
}

function showMainMenu() {
  gameState.status = GAME_STATES.MENU;
  gameState.keys.clear();
  gameState.score = 0;
  gameState.levelStartScore = 0;
  gameState.totalElapsedSeconds = 0;
  loadLevel(1);

  configureOverlay({
    kicker: "GAME ID: G0165 • 2D SURVIVAL",
    title: "TOXIC ZONE",
    message:
      "Survive three contaminated research sectors. Collect Bio-Samples, manage your limited mask filter capacity, and reach the Extraction Airlock.",
    bodyHtml: `
      <div class="stats-summary">
        <div class="summary-cell"><span>SECTORS</span><strong>3 Levels</strong></div>
        <div class="summary-cell"><span>DIFFICULTY</span><strong>Easy</strong></div>
        <div class="summary-cell"><span>CONTROLS</span><strong>WASD / Arrows</strong></div>
      </div>
    `,
    metaText: "Press Enter or click Start Game to begin Sector 01.",
    primaryLabel: "Start Game",
    secondaryLabel: "Instructions",
  });
  updateHUD();
}

function showInstructions(returnState) {
  gameState.previousOverlayState = returnState;
  gameState.status = GAME_STATES.INSTRUCTIONS;

  configureOverlay({
    kicker: "FIELD MANUAL",
    title: "INSTRUCTIONS",
    message: "Survive contamination exposure and complete all objectives in each sector.",
    bodyHtml: `
      <div class="guide-grid">
        <div class="guide-item">
          <span class="guide-swatch" style="background:#7dff4d;"></span>
          <div><strong>Toxic Spills &amp; Vents</strong><br/>Drains filter capacity. Watch amber rings before vents erupt.</div>
        </div>
        <div class="guide-item">
          <span class="guide-swatch" style="background:#38d9a9;"></span>
          <div><strong>Safe Zones</strong><br/>Scrubs residual toxins and recharges mask filter capacity.</div>
        </div>
        <div class="guide-item">
          <span class="guide-swatch" style="background:#3ce0ff;"></span>
          <div><strong>Filter Supplies</strong><br/>Pick up spare canisters (+32% to +35% filter &amp; bonus points).</div>
        </div>
        <div class="guide-item">
          <span class="guide-swatch" style="background:#f5b82e;"></span>
          <div><strong>Bio-Samples &amp; Airlock</strong><br/>Collect all samples to unlock the green Extraction Airlock.</div>
        </div>
      </div>
    `,
    metaText: "Move: WASD / Arrow Keys • Pause: P / Esc • Mute: M • Restart: R",
    primaryLabel: "Back",
  });
  updateHUD();
}

function showLevelIntro(levelNumber) {
  loadLevel(levelNumber);
  gameState.levelStartScore = gameState.score;
  gameState.status = GAME_STATES.LEVEL_INTRO;
  gameState.keys.clear();

  const lvl = gameState.levelData;
  configureOverlay({
    kicker: `${lvl.subtitle.toUpperCase()}`,
    title: `LEVEL ${lvl.number}: ${lvl.shortTitle.toUpperCase()}`,
    message: lvl.briefing,
    bodyHtml: `
      <div class="stats-summary">
        <div class="summary-cell"><span>SAMPLES</span><strong>${lvl.objectives.length} Required</strong></div>
        <div class="summary-cell"><span>SUPPLIES</span><strong>${lvl.filterSupplies.length} Canisters</strong></div>
        <div class="summary-cell"><span>SAFE ZONES</span><strong>${lvl.safeZones.length} Active</strong></div>
      </div>
    `,
    metaText: "Press Enter or click Deploy to enter the sector.",
    primaryLabel: "Deploy",
    secondaryLabel: "Main Menu",
  });
  updateHUD();
}

function beginLevelPlay() {
  if (globalThis.ToxicAudio) {
    globalThis.ToxicAudio.unlock();
  }
  gameState.status = GAME_STATES.PLAYING;
  hideOverlay();
  updateHUD();
}

function togglePause() {
  if (gameState.status === GAME_STATES.PLAYING) {
    gameState.status = GAME_STATES.PAUSED;
    gameState.keys.clear();
    configureOverlay({
      kicker: "SIMULATION PAUSED",
      title: "PAUSED",
      message: "Take a breath inside quarantine hold. Your filter and hazards are frozen.",
      metaText: `${gameState.levelData.name} • Score ${gameState.score} • Time ${formatTime(gameState.totalElapsedSeconds)}`,
      primaryLabel: "Resume",
      secondaryLabel: "Instructions",
      tertiaryLabel: "Restart Run",
    });
    updateHUD();
  } else if (gameState.status === GAME_STATES.PAUSED) {
    beginLevelPlay();
  }
}

function showLevelComplete(summary) {
  gameState.status = GAME_STATES.LEVEL_COMPLETE;
  gameState.keys.clear();
  gameState.lastLevelSummary = summary;

  configureOverlay({
    kicker: `SECTOR 0${gameState.currentLevel} CLEARED`,
    title: "EXTRACTION COMPLETE",
    message: `You secured all samples and escaped ${gameState.levelData.shortTitle}.`,
    bodyHtml: `
      <div class="stats-summary">
        <div class="summary-cell"><span>LEVEL BONUS</span><strong>+${summary.totalBonus}</strong></div>
        <div class="summary-cell"><span>FILTER LEFT</span><strong>${summary.filterLeft}%</strong></div>
        <div class="summary-cell"><span>TOTAL SCORE</span><strong>${gameState.score}</strong></div>
      </div>
    `,
    metaText: `Sector Time: ${formatTime(summary.levelTime)} • Preparing Sector 0${gameState.currentLevel + 1}...`,
    primaryLabel: `Next: Level ${gameState.currentLevel + 1}`,
    secondaryLabel: "Main Menu",
  });
  updateHUD();
}

function showVictoryScreen(summary) {
  gameState.status = GAME_STATES.WON;
  gameState.keys.clear();

  configureOverlay({
    kicker: "MISSION ACCOMPLISHED • ALL 3 SECTORS CLEARED",
    title: "SURVIVAL VICTORY",
    message:
      "Outstanding work, Specialist! You contained the breach across all three sectors and survived the Toxic Zone.",
    bodyHtml: `
      <div class="stats-summary">
        <div class="summary-cell"><span>FINAL SCORE</span><strong>${gameState.score}</strong></div>
        <div class="summary-cell"><span>TOTAL TIME</span><strong>${formatTime(gameState.totalElapsedSeconds)}</strong></div>
        <div class="summary-cell"><span>FINAL FILTER</span><strong>${summary.filterLeft}%</strong></div>
      </div>
    `,
    metaText: "Press Enter or click Play Again to start a new survival run.",
    primaryLabel: "Play Again",
    secondaryLabel: "Main Menu",
    variant: "victory",
  });
  updateHUD();
}

function showGameOver(causeText) {
  gameState.status = GAME_STATES.LOST;
  gameState.keys.clear();

  configureOverlay({
    kicker: `CRITICAL FAILURE • LEVEL ${gameState.currentLevel}`,
    title: "FILTER DEPLETED",
    message: causeText,
    bodyHtml: `
      <div class="stats-summary">
        <div class="summary-cell"><span>LEVEL</span><strong>${gameState.currentLevel} / ${GAME_CONFIG.totalLevels}</strong></div>
        <div class="summary-cell"><span>SCORE</span><strong>${gameState.score}</strong></div>
        <div class="summary-cell"><span>TIME</span><strong>${formatTime(gameState.totalElapsedSeconds)}</strong></div>
      </div>
    `,
    metaText: "Retry this sector from its start or restart the full 3-level mission.",
    primaryLabel: "Retry Level",
    secondaryLabel: "Restart Run",
    tertiaryLabel: "Main Menu",
    variant: "danger",
  });
  updateHUD();
}

function restartFullRun() {
  gameState.score = 0;
  gameState.levelStartScore = 0;
  gameState.totalElapsedSeconds = 0;
  showLevelIntro(1);
}

function retryCurrentLevel() {
  gameState.score = gameState.levelStartScore;
  showLevelIntro(gameState.currentLevel);
}

function updateHUD() {
  const clampedFilter = clamp(gameState.filterCapacity, 0, GAME_CONFIG.maxFilterCapacity);
  const roundedFilter = Math.round(clampedFilter);
  const collected = getCollectedObjectiveCount();
  const totalObj = gameState.objectives.length;

  dom.hudLevel.textContent = `${gameState.currentLevel} / ${GAME_CONFIG.totalLevels}`;
  dom.hudLevelName.textContent = gameState.levelData.name;
  dom.hudObjectives.textContent = `${collected} / ${totalObj}`;
  dom.hudScore.textContent = String(gameState.score);
  dom.hudTimer.textContent = formatTime(gameState.totalElapsedSeconds);
  dom.hudFilterText.textContent = `${roundedFilter}%`;
  dom.hudFilterFill.style.width = `${clampedFilter}%`;
  dom.filterTrack.setAttribute("aria-valuenow", String(roundedFilter));

  dom.hudFilterFill.classList.remove("is-warn", "is-critical");
  if (clampedFilter <= 18) {
    dom.hudFilterFill.classList.add("is-critical");
  } else if (clampedFilter <= 38) {
    dom.hudFilterFill.classList.add("is-warn");
  }

  // Survival status pill
  dom.hudStatus.className = "status-pill";
  if (gameState.status === GAME_STATES.LOST || clampedFilter <= 0) {
    dom.hudStatus.textContent = "DEPLETED";
    dom.hudStatus.classList.add("status-critical");
  } else if (clampedFilter <= 18) {
    dom.hudStatus.textContent = "CRITICAL";
    dom.hudStatus.classList.add("status-critical");
  } else if (gameState.isExposed) {
    dom.hudStatus.textContent = "EXPOSED";
    dom.hudStatus.classList.add("status-exposed");
  } else if (gameState.inSafeZone) {
    dom.hudStatus.textContent = "SAFE ZONE";
    dom.hudStatus.classList.add("status-safe");
  } else if (clampedFilter <= 38) {
    dom.hudStatus.textContent = "LOW FILTER";
    dom.hudStatus.classList.add("status-warn");
  } else {
    dom.hudStatus.textContent = "NOMINAL";
    dom.hudStatus.classList.add("status-nominal");
  }

  const showDangerGlow =
    gameState.status === GAME_STATES.PLAYING && (clampedFilter <= 20 || gameState.isExposed);
  dom.stageWrapper.classList.toggle("danger-alert", showDangerGlow);

  if (gameState.status === GAME_STATES.PLAYING && gameState.levelData.tutorialHint) {
    dom.tutorialBanner.textContent = gameState.airlockUnlocked
      ? "AIRLOCK UNLOCKED — Proceed to the glowing Extraction Airlock!"
      : gameState.levelData.tutorialHint;
    dom.tutorialBanner.hidden = false;
  } else {
    dom.tutorialBanner.hidden = true;
  }

  dom.footerObjective.textContent = gameState.airlockUnlocked
    ? "Objective: Extraction Airlock UNLOCKED — Escape now!"
    : `Objective: Collect Bio-Samples (${collected}/${totalObj}) & Reach Airlock`;

  const canPause =
    gameState.status === GAME_STATES.PLAYING || gameState.status === GAME_STATES.PAUSED;
  dom.btnPause.disabled = !canPause;
  dom.btnPause.textContent = gameState.status === GAME_STATES.PAUSED ? "Resume" : "Pause";

  if (globalThis.ToxicAudio) {
    dom.btnSound.textContent = globalThis.ToxicAudio.isMuted() ? "Sound: Off" : "Sound: On";
  }
}

/* ===========================
 * COLLISION & GEOMETRY HELPERS
 * =========================== */

function resolveCircleRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) {
    return;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = circle.radius - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
    return;
  }

  const leftPen = circle.x - rect.x;
  const rightPen = rect.x + rect.w - circle.x;
  const topPen = circle.y - rect.y;
  const bottomPen = rect.y + rect.h - circle.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) circle.x = rect.x - circle.radius;
  else if (minPen === rightPen) circle.x = rect.x + rect.w + circle.radius;
  else if (minPen === topPen) circle.y = rect.y - circle.radius;
  else circle.y = rect.y + rect.h + circle.radius;
}

function resolveCircleCylinder(circle, cylinder) {
  const dx = circle.x - cylinder.x;
  const dy = circle.y - cylinder.y;
  const minDist = circle.radius + cylinder.r;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) {
    return;
  }

  const dist = Math.sqrt(distSq) || 0.001;
  const overlap = minDist - dist;
  circle.x += (dx / dist) * overlap;
  circle.y += (dy / dist) * overlap;
}

function isCircleInRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function isCircleInRotatedEllipse(circle, ellipse) {
  const dx = circle.x - ellipse.x;
  const dy = circle.y - ellipse.y;
  const cos = Math.cos(-ellipse.rot);
  const sin = Math.sin(-ellipse.rot);
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;
  const rx = ellipse.rx + circle.radius * 0.45;
  const ry = ellipse.ry + circle.radius * 0.45;
  return (localX * localX) / (rx * rx) + (localY * localY) / (ry * ry) <= 1;
}

/* ===========================
 * PARTICLES & FLOATING TEXT
 * =========================== */

function spawnParticle(x, y, vx, vy, radius, life, color) {
  if (gameState.particles.length > 180) return;
  gameState.particles.push({
    x,
    y,
    vx,
    vy,
    radius,
    life,
    maxLife: life,
    color,
  });
}

function spawnBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 35 + Math.random() * 65;
    spawnParticle(
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      2 + Math.random() * 2.5,
      0.45 + Math.random() * 0.25,
      color
    );
  }
}

function spawnFloatingText(x, y, text, color = "#e7f0f4") {
  gameState.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1.25,
    maxLife: 1.25,
  });
}

function spawnFootstepParticle() {
  const backOffset = -8;
  const spread = (Math.random() - 0.5) * 8;
  const px = player.x + Math.cos(player.facingAngle) * backOffset + spread;
  const py = player.y + Math.sin(player.facingAngle) * backOffset + spread;
  const color = gameState.isExposed ? "rgba(125, 255, 77, 0.7)" : "rgba(165, 210, 195, 0.55)";

  spawnParticle(
    px,
    py,
    (Math.random() - 0.5) * 14,
    (Math.random() - 0.5) * 14,
    2 + Math.random() * 1.8,
    0.34,
    color
  );
}

/* ===========================
 * UPDATE LOGIC
 * =========================== */

function getInputDirection() {
  let dx = 0;
  let dy = 0;

  if (gameState.keys.has("w") || gameState.keys.has("arrowup")) dy -= 1;
  if (gameState.keys.has("s") || gameState.keys.has("arrowdown")) dy += 1;
  if (gameState.keys.has("a") || gameState.keys.has("arrowleft")) dx -= 1;
  if (gameState.keys.has("d") || gameState.keys.has("arrowright")) dx += 1;

  if (dx !== 0 && dy !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    dx *= invSqrt2;
    dy *= invSqrt2;
  }

  return { dx, dy };
}

function updatePlayer(deltaSeconds) {
  const { dx, dy } = getInputDirection();
  player.isMoving = dx !== 0 || dy !== 0;

  const targetVx = dx * player.speed;
  const targetVy = dy * player.speed;
  const smoothing = Math.min(1, deltaSeconds * 16);

  player.vx += (targetVx - player.vx) * smoothing;
  player.vy += (targetVy - player.vy) * smoothing;

  if (!player.isMoving && Math.hypot(player.vx, player.vy) < 4) {
    player.vx = 0;
    player.vy = 0;
  }

  const level = gameState.levelData;

  player.x += player.vx * deltaSeconds;
  for (const wall of level.walls) resolveCircleRect(player, wall);
  for (const obs of level.obstacles) resolveCircleRect(player, obs);
  for (const cyl of level.cylinders) resolveCircleCylinder(player, cyl);

  player.y += player.vy * deltaSeconds;
  for (const wall of level.walls) resolveCircleRect(player, wall);
  for (const obs of level.obstacles) resolveCircleRect(player, obs);
  for (const cyl of level.cylinders) resolveCircleCylinder(player, cyl);

  const minX = GAME_CONFIG.wallThickness + player.radius;
  const maxX = GAME_CONFIG.canvasWidth - GAME_CONFIG.wallThickness - player.radius;
  const minY = GAME_CONFIG.wallThickness + player.radius;
  const maxY = GAME_CONFIG.canvasHeight - GAME_CONFIG.wallThickness - player.radius;
  player.x = clamp(player.x, minX, maxX);
  player.y = clamp(player.y, minY, maxY);

  if (player.isMoving) {
    const targetAngle = Math.atan2(dy, dx);
    let diff = targetAngle - player.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.facingAngle += diff * Math.min(1, deltaSeconds * 14);

    player.walkCycle += deltaSeconds * 12;
    player.stepTimer += deltaSeconds;
    if (player.stepTimer >= 0.16) {
      player.stepTimer = 0;
      spawnFootstepParticle();
    }
  } else {
    player.walkCycle *= 0.85;
  }
}

function updateVents(deltaSeconds) {
  for (const vent of gameState.vents) {
    const cycle = vent.idleDuration + vent.warningDuration + vent.activeDuration;
    vent.timer = (vent.timer + deltaSeconds) % cycle;

    if (vent.timer < vent.idleDuration) {
      vent.phase = "idle";
    } else if (vent.timer < vent.idleDuration + vent.warningDuration) {
      vent.phase = "warning";
    } else {
      vent.phase = "active";
      if (Math.random() < deltaSeconds * 18) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * (vent.radius * 0.7);
        spawnParticle(
          vent.x + Math.cos(angle) * dist,
          vent.y + Math.sin(angle) * dist,
          Math.cos(angle) * 24,
          Math.sin(angle) * 24 - 10,
          3 + Math.random() * 3.5,
          0.45,
          "rgba(125, 255, 77, 0.65)"
        );
      }
    }
  }
}

function updateDrones(deltaSeconds) {
  for (const drone of gameState.drones) {
    if (drone.waypoints.length < 2) continue;

    const target = drone.waypoints[drone.targetIndex];
    const dx = target.x - drone.x;
    const dy = target.y - drone.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 2) {
      if (drone.targetIndex === drone.waypoints.length - 1) {
        drone.direction = -1;
      } else if (drone.targetIndex === 0) {
        drone.direction = 1;
      }
      drone.targetIndex += drone.direction;
    } else {
      const step = Math.min(dist, drone.speed * deltaSeconds);
      drone.x += (dx / dist) * step;
      drone.y += (dy / dist) * step;
      drone.angle = Math.atan2(dy, dx);
    }

    drone.fumeTimer += deltaSeconds;
    if (drone.fumeTimer >= 0.14) {
      drone.fumeTimer = 0;
      spawnParticle(
        drone.x + (Math.random() - 0.5) * 10,
        drone.y + (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 18,
        -12 - Math.random() * 14,
        3.5 + Math.random() * 2.5,
        0.55,
        "rgba(125, 255, 77, 0.5)"
      );
    }
  }
}

function updateAmbientFumes(deltaSeconds) {
  gameState.ambientFumeTimer += deltaSeconds;
  if (gameState.ambientFumeTimer < 0.22) return;
  gameState.ambientFumeTimer = 0;

  for (const spill of gameState.levelData.spills) {
    if (Math.random() > 0.65) continue;
    const ox = (Math.random() - 0.5) * spill.rx * 1.1;
    const oy = (Math.random() - 0.5) * spill.ry * 1.1;
    spawnParticle(
      spill.x + ox,
      spill.y + oy,
      (Math.random() - 0.5) * 8,
      -10 - Math.random() * 12,
      2 + Math.random() * 2,
      0.7,
      "rgba(145, 255, 100, 0.4)"
    );
  }
}

function updateSurvivalInteractions(deltaSeconds) {
  const level = gameState.levelData;

  if (gameState.entryShockTimer > 0) {
    gameState.entryShockTimer = Math.max(0, gameState.entryShockTimer - deltaSeconds);
  }
  if (gameState.lockedAirlockNoticeCooldown > 0) {
    gameState.lockedAirlockNoticeCooldown = Math.max(
      0,
      gameState.lockedAirlockNoticeCooldown - deltaSeconds
    );
  }

  // 1. Check Safe Zones
  let activeSafeZone = null;
  for (const sz of level.safeZones) {
    if (isCircleInRect(player, sz)) {
      activeSafeZone = sz;
      break;
    }
  }
  gameState.inSafeZone = Boolean(activeSafeZone);

  // 2. Check Toxic Exposure (Spills, Active Vents, Patrolling Drones)
  let highestDrain = 0;
  let sourceLabel = "";

  for (const spill of level.spills) {
    if (isCircleInRotatedEllipse(player, spill)) {
      if (spill.drainRate > highestDrain) {
        highestDrain = spill.drainRate;
        sourceLabel = "TOXIC SPILL";
      }
    }
  }

  for (const vent of gameState.vents) {
    if (vent.phase === "active") {
      const dist = Math.hypot(player.x - vent.x, player.y - vent.y);
      if (dist <= vent.radius + player.radius * 0.5) {
        if (vent.drainRate > highestDrain) {
          highestDrain = vent.drainRate;
          sourceLabel = "GAS VENT";
        }
      }
    }
  }

  for (const drone of gameState.drones) {
    const dist = Math.hypot(player.x - drone.x, player.y - drone.y);
    if (dist <= drone.radius + player.radius + 8) {
      if (drone.drainRate > highestDrain) {
        highestDrain = drone.drainRate;
        sourceLabel = "TOXIC DRONE";
      }
    }
  }

  const wasExposed = gameState.isExposed;
  gameState.isExposed = highestDrain > 0;
  gameState.exposureSource = sourceLabel;

  // Apply filter consumption or safe-zone recovery
  if (gameState.isExposed) {
    if (!wasExposed && gameState.entryShockTimer <= 0) {
      gameState.filterCapacity -= GAME_CONFIG.entryShockDrain;
      gameState.entryShockTimer = GAME_CONFIG.entryShockCooldown;
      spawnFloatingText(player.x, player.y - 22, sourceLabel, "#ff7b7b");
    }
    gameState.residualExposure = GAME_CONFIG.residualDuration;
    gameState.filterCapacity -= highestDrain * deltaSeconds;
    if (globalThis.ToxicAudio) {
      globalThis.ToxicAudio.playDangerWarning();
    }
  } else if (activeSafeZone) {
    gameState.residualExposure = 0;
    if (gameState.filterCapacity < GAME_CONFIG.maxFilterCapacity) {
      gameState.filterCapacity = Math.min(
        GAME_CONFIG.maxFilterCapacity,
        gameState.filterCapacity + activeSafeZone.rechargeRate * deltaSeconds
      );
    }
  } else {
    if (gameState.residualExposure > 0) {
      gameState.residualExposure = Math.max(0, gameState.residualExposure - deltaSeconds);
      gameState.filterCapacity -= GAME_CONFIG.residualDrainRate * deltaSeconds;
    }
    if (level.ambientDrain > 0) {
      gameState.filterCapacity -= level.ambientDrain * deltaSeconds;
    }
  }

  if (gameState.filterCapacity <= 18 && gameState.filterCapacity > 0 && globalThis.ToxicAudio) {
    globalThis.ToxicAudio.playLowFilterBeep();
  }

  // Check filter depletion (lose condition)
  if (gameState.filterCapacity <= 0) {
    gameState.filterCapacity = 0;
    if (globalThis.ToxicAudio) {
      globalThis.ToxicAudio.playGameOver();
    }
    const reason = sourceLabel
      ? `Your mask filter failed due to prolonged ${sourceLabel.toLowerCase()} exposure.`
      : "Your mask filter capacity reached 0% inside the contaminated facility.";
    showGameOver(reason);
    return;
  }

  // 3. Collect Filter Supplies
  for (const supply of gameState.supplies) {
    if (supply.collected) continue;
    const dist = Math.hypot(player.x - supply.x, player.y - supply.y);
    if (dist <= player.radius + 14) {
      supply.collected = true;
      gameState.filterCapacity = Math.min(
        GAME_CONFIG.maxFilterCapacity,
        gameState.filterCapacity + supply.restoreAmount
      );
      gameState.residualExposure = 0;
      gameState.score += supply.points;
      spawnBurst(supply.x, supply.y, "rgba(60, 224, 255, 0.9)", 14);
      spawnFloatingText(
        supply.x,
        supply.y - 16,
        `+${supply.restoreAmount}% FILTER  +${supply.points}`,
        "#3ce0ff"
      );
      if (globalThis.ToxicAudio) {
        globalThis.ToxicAudio.playPickupFilter();
      }
    }
  }

  // 4. Collect Bio-Sample Objectives
  for (const obj of gameState.objectives) {
    if (obj.collected) continue;
    const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
    if (dist <= player.radius + 15) {
      obj.collected = true;
      gameState.score += obj.points;
      spawnBurst(obj.x, obj.y, "rgba(245, 184, 46, 0.95)", 16);
      spawnFloatingText(obj.x, obj.y - 18, `SAMPLE SECURED +${obj.points}`, "#ffd23f");

      if (getCollectedObjectiveCount() === gameState.objectives.length) {
        gameState.airlockUnlocked = true;
        spawnFloatingText(
          level.exitZone.x + level.exitZone.w / 2,
          level.exitZone.y - 14,
          "AIRLOCK UNLOCKED!",
          "#7dff4d"
        );
        if (globalThis.ToxicAudio) {
          globalThis.ToxicAudio.playAirlockUnlocked();
        }
      } else if (globalThis.ToxicAudio) {
        globalThis.ToxicAudio.playCollectSample();
      }
    }
  }

  // 5. Check Extraction Airlock
  if (level.exitZone && isCircleInRect(player, level.exitZone)) {
    if (!gameState.airlockUnlocked) {
      if (gameState.lockedAirlockNoticeCooldown <= 0) {
        gameState.lockedAirlockNoticeCooldown = 1.6;
        const remaining = gameState.objectives.length - getCollectedObjectiveCount();
        spawnFloatingText(
          level.exitZone.x + level.exitZone.w / 2,
          level.exitZone.y - 12,
          `LOCKED: ${remaining} SAMPLE${remaining > 1 ? "S" : ""} LEFT`,
          "#f5b82e"
        );
      }
      return;
    }

    const filterLeft = Math.round(gameState.filterCapacity);
    const filterBonus = filterLeft * 3;
    const levelClearBonus = level.number * 300;
    const speedBonus = Math.max(0, Math.round((85 - gameState.levelElapsedSeconds) * 4));
    const totalBonus = filterBonus + levelClearBonus + speedBonus;

    gameState.score += totalBonus;

    const summary = {
      levelTime: gameState.levelElapsedSeconds,
      filterLeft,
      totalBonus,
    };

    if (level.number < GAME_CONFIG.totalLevels) {
      if (globalThis.ToxicAudio) {
        globalThis.ToxicAudio.playLevelComplete();
      }
      showLevelComplete(summary);
    } else {
      if (globalThis.ToxicAudio) {
        globalThis.ToxicAudio.playVictory();
      }
      showVictoryScreen(summary);
    }
  }
}

function updateParticlesAndPopups(deltaSeconds) {
  for (let i = gameState.particles.length - 1; i >= 0; i -= 1) {
    const p = gameState.particles[i];
    p.x += p.vx * deltaSeconds;
    p.y += p.vy * deltaSeconds;
    p.life -= deltaSeconds;
    if (p.life <= 0) {
      gameState.particles.splice(i, 1);
    }
  }

  for (let i = gameState.floatingTexts.length - 1; i >= 0; i -= 1) {
    const ft = gameState.floatingTexts[i];
    ft.y -= 24 * deltaSeconds;
    ft.life -= deltaSeconds;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }
}

function update(deltaSeconds) {
  gameState.animationTime += deltaSeconds;

  if (gameState.status !== GAME_STATES.PLAYING) {
    return;
  }

  gameState.totalElapsedSeconds += deltaSeconds;
  gameState.levelElapsedSeconds += deltaSeconds;

  updatePlayer(deltaSeconds);
  updateVents(deltaSeconds);
  updateDrones(deltaSeconds);
  updateAmbientFumes(deltaSeconds);
  updateSurvivalInteractions(deltaSeconds);
  updateParticlesAndPopups(deltaSeconds);
}

/* ===========================
 * RENDERING HELPERS
 * =========================== */

function renderFloorAndZones(level) {
  const { width, height } = dom.canvas;

  ctx.fillStyle = level.theme.floorBase;
  ctx.fillRect(0, 0, width, height);

  for (const zone of level.zones) {
    if (zone.type === "airlock" || zone.type === "extraction") {
      ctx.fillStyle = "rgba(25, 38, 46, 0.45)";
    } else if (zone.type === "lab") {
      ctx.fillStyle = "rgba(30, 44, 54, 0.45)";
    } else if (zone.type === "storage") {
      ctx.fillStyle = "rgba(22, 32, 38, 0.45)";
    } else {
      ctx.fillStyle = "rgba(18, 26, 32, 0.45)";
    }
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

    if (zone.label) {
      const lx = zone.labelPos ? zone.labelPos.x : zone.x + 12;
      const ly = zone.labelPos ? zone.labelPos.y : zone.y + 10;
      ctx.save();
      ctx.fillStyle = "rgba(142, 163, 176, 0.14)";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(zone.label, lx, ly);
      ctx.restore();
    }
  }

  const tileSize = 40;
  ctx.strokeStyle = "rgba(160, 195, 210, 0.05)";
  ctx.lineWidth = 1;

  for (let x = 20; x <= width - 20; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, height - 20);
    ctx.stroke();
  }

  for (let y = 20; y <= height - 20; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(width - 20, y);
    ctx.stroke();
  }
}

function renderSafeZones(level) {
  const t = gameState.animationTime;

  for (const sz of level.safeZones) {
    const pulse = 0.55 + Math.sin(t * 2.5) * 0.15;
    ctx.save();
    ctx.fillStyle = `rgba(56, 217, 169, ${0.1 + pulse * 0.06})`;
    ctx.strokeStyle = `rgba(56, 217, 169, ${0.45 + pulse * 0.25})`;
    ctx.lineWidth = 2;
    ctx.fillRect(sz.x, sz.y, sz.w, sz.h);
    ctx.strokeRect(sz.x, sz.y, sz.w, sz.h);

    // Corner brackets
    const cx = sz.x + sz.w / 2;
    const cy = sz.y + sz.h / 2;

    // Spinning air scrubber fan icon
    ctx.save();
    ctx.translate(cx, cy - 6);
    ctx.rotate(t * 1.8);
    ctx.strokeStyle = "rgba(56, 217, 169, 0.45)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = "#5ef0c5";
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(sz.label || "SAFE ZONE", cx, sz.y + sz.h - 6);
    ctx.restore();
  }
}

function renderExitAirlock(level) {
  if (!level.exitZone) return;
  const ex = level.exitZone;
  const t = gameState.animationTime;
  const unlocked = gameState.airlockUnlocked;
  const pulse = 0.5 + Math.sin(t * 4) * 0.25;

  ctx.save();
  if (unlocked) {
    ctx.fillStyle = `rgba(125, 255, 77, ${0.14 + pulse * 0.12})`;
    ctx.strokeStyle = `rgba(125, 255, 77, ${0.65 + pulse * 0.3})`;
  } else {
    ctx.fillStyle = "rgba(245, 184, 46, 0.08)";
    ctx.strokeStyle = "rgba(245, 184, 46, 0.45)";
  }
  ctx.lineWidth = unlocked ? 2.5 : 2;
  ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
  ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);

  const cx = ex.x + ex.w / 2;
  const cy = ex.y + ex.h / 2;

  ctx.fillStyle = unlocked ? "#8eff66" : "#f5b82e";
  ctx.font = "700 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ex.label || "AIRLOCK", cx, cy - 8);

  ctx.font = "600 9px 'Segoe UI', sans-serif";
  ctx.fillStyle = unlocked ? "rgba(210, 255, 190, 0.9)" : "rgba(245, 184, 46, 0.75)";
  ctx.fillText(unlocked ? "ENTER TO EXIT" : "LOCKED", cx, cy + 9);
  ctx.restore();
}

function renderHazardStripes(level) {
  for (const stripe of level.stripes) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(stripe.x, stripe.y, stripe.w, stripe.h);
    ctx.clip();

    ctx.fillStyle = "rgba(245, 184, 46, 0.09)";
    ctx.fillRect(stripe.x, stripe.y, stripe.w, stripe.h);

    ctx.strokeStyle = "rgba(245, 184, 46, 0.34)";
    ctx.lineWidth = 6;
    const span = stripe.w + stripe.h;
    for (let offset = -span; offset < span; offset += 16) {
      ctx.beginPath();
      ctx.moveTo(stripe.x + offset, stripe.y);
      ctx.lineTo(stripe.x + offset + stripe.h, stripe.y + stripe.h);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderToxicSpills(level) {
  const t = gameState.animationTime;

  for (let i = 0; i < level.spills.length; i += 1) {
    const spill = level.spills[i];
    const pulse = 1 + Math.sin(t * 2.4 + i) * 0.04;

    ctx.save();
    ctx.translate(spill.x, spill.y);
    ctx.rotate(spill.rot);

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, spill.rx * pulse);
    grad.addColorStop(0, `rgba(125, 255, 77, ${0.42 * spill.intensity})`);
    grad.addColorStop(0.65, `rgba(74, 190, 45, ${0.26 * spill.intensity})`);
    grad.addColorStop(1, "rgba(74, 190, 45, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, spill.rx * pulse, spill.ry * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(125, 255, 77, ${0.32 * spill.intensity})`;
    ctx.strokeStyle = `rgba(145, 255, 100, ${0.55 * spill.intensity})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, spill.rx * 0.72, spill.ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bubbleOffset = Math.sin(t * 3 + i * 1.7) * 5;
    ctx.fillStyle = "rgba(220, 255, 200, 0.55)";
    ctx.beginPath();
    ctx.arc(bubbleOffset, -spill.ry * 0.2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function renderPeriodicVents() {
  const t = gameState.animationTime;

  for (const vent of gameState.vents) {
    ctx.save();
    ctx.translate(vent.x, vent.y);

    // Base metal floor grate
    ctx.fillStyle = "#1c262e";
    ctx.strokeStyle = "#485d6d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#334452";
    ctx.lineWidth = 2;
    for (let x = -7; x <= 7; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, -8);
      ctx.lineTo(x, 8);
      ctx.stroke();
    }

    if (vent.phase === "warning") {
      const warnProgress =
        (vent.timer - vent.idleDuration) / Math.max(0.1, vent.warningDuration);
      const pulse = 0.5 + Math.sin(t * 16) * 0.35;

      // Dashed hazard boundary ring
      ctx.strokeStyle = `rgba(245, 184, 46, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, vent.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Filling countdown arc
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * warnProgress);
      ctx.stroke();

      ctx.fillStyle = "#ffd166";
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", 0, 1);
    } else if (vent.phase === "active") {
      const pulse = 0.85 + Math.sin(t * 12) * 0.1;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, vent.radius * pulse);
      grad.addColorStop(0, "rgba(170, 255, 100, 0.72)");
      grad.addColorStop(0.6, "rgba(105, 225, 60, 0.42)");
      grad.addColorStop(1, "rgba(105, 225, 60, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, vent.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(155, 255, 95, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, vent.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Idle indicator ring
      ctx.strokeStyle = "rgba(142, 163, 176, 0.2)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, vent.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

function renderDrones() {
  const t = gameState.animationTime;

  for (const drone of gameState.drones) {
    ctx.save();
    ctx.translate(drone.x, drone.y);

    // Contamination aura ring
    const auraGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, drone.radius + 14);
    auraGrad.addColorStop(0, "rgba(125, 255, 77, 0.45)");
    auraGrad.addColorStop(1, "rgba(125, 255, 77, 0)");
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius + 14, 0, Math.PI * 2);
    ctx.fill();

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(2, 4, drone.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(drone.angle);

    // Drone hull
    ctx.fillStyle = "#2b3338";
    ctx.strokeStyle = "#ff6b4a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Leaking toxic canister core
    ctx.fillStyle = "#7dff4d";
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Rotating warning strobe
    const strobe = Math.sin(t * 10) > 0 ? "#ff4d4d" : "#f5b82e";
    ctx.fillStyle = strobe;
    ctx.beginPath();
    ctx.arc(7, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function renderPickups() {
  const t = gameState.animationTime;

  // Filter replacement supplies
  for (const supply of gameState.supplies) {
    if (supply.collected) continue;
    const bob = Math.sin(t * 3.5 + supply.x) * 2.5;

    ctx.save();
    ctx.translate(supply.x, supply.y + bob);

    // Glow halo
    const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 20);
    grad.addColorStop(0, "rgba(60, 224, 255, 0.4)");
    grad.addColorStop(1, "rgba(60, 224, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    // Canister body
    ctx.fillStyle = "#163542";
    ctx.strokeStyle = "#3ce0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-9, -11, 18, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Filter stripe & cross icon
    ctx.fillStyle = "#3ce0ff";
    ctx.fillRect(-5, -2, 10, 4);
    ctx.fillRect(-2, -5, 4, 10);

    ctx.fillStyle = "rgba(180, 245, 255, 0.85)";
    ctx.font = "700 8px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FILTER", 0, 20);

    ctx.restore();
  }

  // Objective Bio-Samples
  for (const obj of gameState.objectives) {
    if (obj.collected) continue;
    const pulse = 1 + Math.sin(t * 4 + obj.y) * 0.12;

    ctx.save();
    ctx.translate(obj.x, obj.y);

    // Pulsing beacon ring
    ctx.strokeStyle = "rgba(245, 184, 46, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Diamond sample pod
    ctx.fillStyle = "#3b2c0c";
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 225, 130, 0.9)";
    ctx.font = "700 8px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SAMPLE", 0, 21);

    ctx.restore();
  }
}

function renderWarningSigns(level) {
  for (const sign of level.signs) {
    ctx.save();
    ctx.translate(sign.x, sign.y);

    ctx.fillStyle =
      sign.kind === "exit" ? "rgba(56, 217, 169, 0.16)" : "rgba(245, 184, 46, 0.16)";
    ctx.strokeStyle =
      sign.kind === "exit" ? "rgba(56, 217, 169, 0.55)" : "rgba(245, 184, 46, 0.6)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sign.kind === "exit" ? "#38d9a9" : "#f5b82e";
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sign.kind === "exit" ? "→" : "!", 0, 1);

    ctx.fillStyle = "rgba(231, 240, 244, 0.55)";
    ctx.font = "600 9px 'Segoe UI', sans-serif";
    ctx.fillText(sign.label, 0, 21);

    ctx.restore();
  }
}

function renderPipes(level) {
  for (const pipe of level.pipes) {
    if (pipe.points.length < 2) continue;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = pipe.radius * 2 + 3;
    ctx.beginPath();
    ctx.moveTo(pipe.points[0].x, pipe.points[0].y + 2);
    for (let i = 1; i < pipe.points.length; i += 1) {
      ctx.lineTo(pipe.points[i].x, pipe.points[i].y + 2);
    }
    ctx.stroke();

    ctx.strokeStyle = "#394b57";
    ctx.lineWidth = pipe.radius * 2;
    ctx.beginPath();
    ctx.moveTo(pipe.points[0].x, pipe.points[0].y);
    for (let i = 1; i < pipe.points.length; i += 1) {
      ctx.lineTo(pipe.points[i].x, pipe.points[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = "#5c7585";
    ctx.lineWidth = Math.max(2, pipe.radius * 0.55);
    ctx.beginPath();
    ctx.moveTo(pipe.points[0].x, pipe.points[0].y - 1.5);
    for (let i = 1; i < pipe.points.length; i += 1) {
      ctx.lineTo(pipe.points[i].x, pipe.points[i].y - 1.5);
    }
    ctx.stroke();

    if (pipe.valve) {
      ctx.fillStyle = "#e05252";
      ctx.strokeStyle = "#1b242b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pipe.valve.x, pipe.valve.y, pipe.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffd1d1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pipe.valve.x - 5, pipe.valve.y);
      ctx.lineTo(pipe.valve.x + 5, pipe.valve.y);
      ctx.moveTo(pipe.valve.x, pipe.valve.y - 5);
      ctx.lineTo(pipe.valve.x, pipe.valve.y + 5);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function renderWalls(level) {
  for (const wall of level.walls) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(wall.x + 3, wall.y + 3, wall.w, wall.h);

    ctx.fillStyle = level.theme.wallTint;
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

    ctx.strokeStyle = level.theme.wallEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);

    ctx.fillStyle = "rgba(125, 255, 77, 0.16)";
    if (wall.w > wall.h) {
      ctx.fillRect(wall.x + 4, wall.y + wall.h / 2 - 1, Math.max(0, wall.w - 8), 2);
    } else {
      ctx.fillRect(wall.x + wall.w / 2 - 1, wall.y + 4, 2, Math.max(0, wall.h - 8));
    }
  }
}

function renderObstacles(level) {
  const t = gameState.animationTime;

  for (const obs of level.obstacles) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(obs.x + 3, obs.y + 4, obs.w, obs.h);

    if (obs.kind === "console") {
      ctx.fillStyle = "#1f2a33";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      ctx.strokeStyle = "#4d6475";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);

      const screenGlow = 0.7 + Math.sin(t * 4 + obs.x) * 0.2;
      ctx.fillStyle = `rgba(56, 217, 169, ${screenGlow})`;
      ctx.fillRect(obs.x + 10, obs.y + 8, obs.w - 40, 9);

      ctx.fillStyle = "#7dff4d";
      ctx.fillRect(obs.x + obs.w - 22, obs.y + 8, 5, 5);
      ctx.fillStyle = "#f5b82e";
      ctx.fillRect(obs.x + obs.w - 14, obs.y + 8, 5, 5);

      if (obs.label) {
        ctx.fillStyle = "rgba(231, 240, 244, 0.55)";
        ctx.font = "600 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(obs.label, obs.x + 10, obs.y + obs.h - 5);
      }
    } else if (obs.kind === "crate") {
      ctx.fillStyle = "#363c35";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = "#626d5c";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);

      ctx.strokeStyle = "#4a5446";
      ctx.beginPath();
      ctx.moveTo(obs.x + 4, obs.y + 4);
      ctx.lineTo(obs.x + obs.w - 4, obs.y + obs.h - 4);
      ctx.moveTo(obs.x + obs.w - 4, obs.y + 4);
      ctx.lineTo(obs.x + 4, obs.y + obs.h - 4);
      ctx.stroke();
    }
  }
}

function renderCylinders(level) {
  const t = gameState.animationTime;

  for (const cyl of level.cylinders) {
    ctx.save();
    ctx.translate(cyl.x, cyl.y);

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(3, 4, cyl.r, 0, Math.PI * 2);
    ctx.fill();

    if (cyl.kind === "pod") {
      ctx.fillStyle = "#22303a";
      ctx.strokeStyle = "#5c7689";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, cyl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const glow = 0.65 + Math.sin(t * 3 + cyl.x) * 0.2;
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, cyl.r - 5);
      grad.addColorStop(0, `rgba(170, 255, 130, ${glow})`);
      grad.addColorStop(1, "rgba(42, 145, 58, 0.85)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, cyl.r - 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, cyl.r - 9, -Math.PI * 0.8, -Math.PI * 0.3);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#2b372c";
      ctx.strokeStyle = "#f5b82e";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, cyl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7dff4d";
      ctx.beginPath();
      ctx.arc(0, 0, cyl.r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#162018";
      ctx.beginPath();
      ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function renderParticles() {
  for (const p of gameState.particles) {
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderPlayer() {
  const stride = player.isMoving ? Math.sin(player.walkCycle) * 4.5 : 0;
  const idleBreath = player.isMoving ? 0 : Math.sin(gameState.animationTime * 3) * 0.6;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Subtle aura when inside safe zone or exposed
  if (gameState.isExposed) {
    ctx.strokeStyle = "rgba(255, 90, 90, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (gameState.inSafeZone && gameState.filterCapacity < 100) {
    ctx.strokeStyle = "rgba(56, 217, 169, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(player.facingAngle);

  const beamGrad = ctx.createRadialGradient(8, 0, 2, 26, 0, 52);
  beamGrad.addColorStop(0, "rgba(120, 235, 255, 0.16)");
  beamGrad.addColorStop(1, "rgba(120, 235, 255, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.arc(6, 0, 56, -0.45, 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(-1, 3, player.radius + 1, player.radius - 1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1b242b";
  ctx.beginPath();
  ctx.ellipse(stride + 2, -7, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-stride + 2, 7, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Filter backpack
  ctx.fillStyle = "#2b3842";
  ctx.strokeStyle = "#11181e";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-14, -8, 8, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Dynamic filter gauge LED on backpack
  ctx.fillStyle =
    gameState.filterCapacity <= 18
      ? "#ff4d4d"
      : gameState.filterCapacity <= 38
        ? "#f5b82e"
        : "#7dff4d";
  ctx.fillRect(-13, -4, 3, 8);

  // Hazmat suit torso
  ctx.fillStyle = "#f2be22";
  ctx.strokeStyle = "#9c7008";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5 + idleBreath * 0.4, 12.5 + idleBreath * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Arms & gloves
  const armSwing = -stride * 0.7;
  ctx.fillStyle = "#e0a812";
  ctx.beginPath();
  ctx.arc(3 + armSwing, -11, 3.6, 0, Math.PI * 2);
  ctx.arc(3 - armSwing, 11, 3.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#25313a";
  ctx.beginPath();
  ctx.arc(5 + armSwing, -11, 2.5, 0, Math.PI * 2);
  ctx.arc(5 - armSwing, 11, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Helmet & visor
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#8c6506";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(2, 0, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#3ce0ff";
  ctx.strokeStyle = "#104c5c";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(6.5, 0, 3.6, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.arc(7, -2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderFloatingTexts() {
  for (const ft of gameState.floatingTexts) {
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ft.color;
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function renderDangerVignette() {
  if (gameState.status !== GAME_STATES.PLAYING) return;
  const lowFilter = gameState.filterCapacity <= 25;
  if (!lowFilter && !gameState.isExposed) return;

  const { width, height } = dom.canvas;
  const pulse = 0.5 + Math.sin(gameState.animationTime * 7) * 0.35;
  const strength = lowFilter ? 0.28 * pulse : 0.16;

  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.32,
    width / 2,
    height / 2,
    width * 0.6
  );
  grad.addColorStop(0, "rgba(255, 50, 50, 0)");
  grad.addColorStop(1, `rgba(255, 45, 45, ${strength})`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function renderArenaHudBanner(level) {
  ctx.save();
  ctx.fillStyle = "rgba(11, 15, 18, 0.88)";
  ctx.strokeStyle = "rgba(125, 255, 77, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(24, 1, 270, 18, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#7dff4d";
  ctx.font = "700 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(level.name.toUpperCase(), 34, 10);
  ctx.restore();
}

function render() {
  const { width, height } = dom.canvas;
  const level = gameState.levelData;

  ctx.clearRect(0, 0, width, height);

  renderFloorAndZones(level);
  renderSafeZones(level);
  renderExitAirlock(level);
  renderHazardStripes(level);
  renderToxicSpills(level);
  renderPeriodicVents();
  renderWarningSigns(level);
  renderPipes(level);
  renderWalls(level);
  renderObstacles(level);
  renderCylinders(level);
  renderPickups();
  renderDrones();
  renderParticles();
  renderPlayer();
  renderFloatingTexts();
  renderDangerVignette();
  renderArenaHudBanner(level);
}

function gameLoop(timestamp) {
  if (!gameState.lastTimestamp) {
    gameState.lastTimestamp = timestamp;
  }
  const deltaSeconds = Math.min(0.05, (timestamp - gameState.lastTimestamp) / 1000);
  gameState.lastTimestamp = timestamp;

  update(deltaSeconds);
  render();
  updateHUD();

  requestAnimationFrame(gameLoop);
}

/* ===========================
 * INPUT & BUTTON HANDLERS
 * =========================== */

function handleOverlayPrimaryAction() {
  switch (gameState.status) {
    case GAME_STATES.MENU:
      showLevelIntro(1);
      break;
    case GAME_STATES.INSTRUCTIONS:
      if (gameState.previousOverlayState === GAME_STATES.PAUSED) {
        gameState.status = GAME_STATES.PLAYING;
        togglePause();
      } else {
        showMainMenu();
      }
      break;
    case GAME_STATES.LEVEL_INTRO:
    case GAME_STATES.PAUSED:
      beginLevelPlay();
      break;
    case GAME_STATES.LEVEL_COMPLETE:
      showLevelIntro(gameState.currentLevel + 1);
      break;
    case GAME_STATES.LOST:
      retryCurrentLevel();
      break;
    case GAME_STATES.WON:
      restartFullRun();
      break;
    default:
      break;
  }
}

function handleOverlaySecondaryAction() {
  switch (gameState.status) {
    case GAME_STATES.MENU:
      showInstructions(GAME_STATES.MENU);
      break;
    case GAME_STATES.PAUSED:
      showInstructions(GAME_STATES.PAUSED);
      break;
    case GAME_STATES.LEVEL_INTRO:
    case GAME_STATES.LEVEL_COMPLETE:
    case GAME_STATES.WON:
      showMainMenu();
      break;
    case GAME_STATES.LOST:
      restartFullRun();
      break;
    default:
      break;
  }
}

function handleOverlayTertiaryAction() {
  switch (gameState.status) {
    case GAME_STATES.PAUSED:
      restartFullRun();
      break;
    case GAME_STATES.LOST:
      showMainMenu();
      break;
    default:
      break;
  }
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();

  if (MOVEMENT_KEYS.has(key)) {
    event.preventDefault();
    gameState.keys.add(key);
    return;
  }

  if (event.repeat) {
    return;
  }

  if (key === "r") {
    restartFullRun();
  } else if (key === "p" || key === "escape") {
    if (gameState.status === GAME_STATES.PLAYING || gameState.status === GAME_STATES.PAUSED) {
      togglePause();
    }
  } else if (key === "m") {
    if (globalThis.ToxicAudio) {
      globalThis.ToxicAudio.toggleMute();
      updateHUD();
    }
  } else if (key === "enter" || key === " ") {
    if (gameState.status !== GAME_STATES.PLAYING) {
      event.preventDefault();
      handleOverlayPrimaryAction();
    }
  }
}

function handleKeyUp(event) {
  gameState.keys.delete(event.key.toLowerCase());
}

function bindEvents() {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => {
    gameState.keys.clear();
  });

  dom.btnSound.addEventListener("click", () => {
    if (globalThis.ToxicAudio) {
      globalThis.ToxicAudio.unlock();
      globalThis.ToxicAudio.toggleMute();
      updateHUD();
    }
  });

  dom.btnPause.addEventListener("click", togglePause);
  dom.btnRestart.addEventListener("click", restartFullRun);

  dom.btnOverlayAction.addEventListener("click", handleOverlayPrimaryAction);
  dom.btnOverlaySecondary.addEventListener("click", handleOverlaySecondaryAction);
  dom.btnOverlayTertiary.addEventListener("click", handleOverlayTertiaryAction);
}

function init() {
  dom.canvas.width = GAME_CONFIG.canvasWidth;
  dom.canvas.height = GAME_CONFIG.canvasHeight;
  bindEvents();
  showMainMenu();
  requestAnimationFrame(gameLoop);
}

init();
