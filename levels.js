/**
 * Toxic Zone (G0165)
 * Level definitions for the 3 playable survival stages.
 */

const LEVELS = [
  {
    number: 1,
    name: "Sector 01: Containment Training",
    shortTitle: "Containment Training",
    subtitle: "Level 1 — Survival Basics",
    briefing:
      "Learn facility navigation and filter management. Collect 2 Bio-Samples, avoid green toxic spills, recharge at teal Safe Zones, and reach the Extraction Airlock.",
    tutorialHint:
      "TUTORIAL: Collect 2 Bio-Samples • Avoid green toxic spills • Recharge at teal Safe Zones",
    ambientDrain: 0,
    theme: {
      floorBase: "#10171c",
      accent: "#7dff4d",
      wallTint: "#26333d",
      wallEdge: "#485d6d",
    },
    spawn: { x: 95, y: 270, angle: 0 },
    exitZone: { x: 825, y: 220, w: 90, h: 100, label: "AIRLOCK" },
    safeZones: [
      { x: 42, y: 215, w: 106, h: 110, label: "SAFE ZONE", rechargeRate: 18 },
      { x: 252, y: 245, w: 76, h: 66, label: "SCRUBBER", rechargeRate: 15 },
    ],
    zones: [
      { x: 20, y: 20, w: 200, h: 500, type: "airlock", label: "DECON BAY", labelPos: { x: 32, y: 28 } },
      { x: 238, y: 20, w: 452, h: 195, type: "lab", label: "BIO-LAB A", labelPos: { x: 375, y: 42 } },
      { x: 238, y: 233, w: 452, h: 152, type: "corridor", label: "CENTRAL HALL", labelPos: { x: 250, y: 360 } },
      { x: 238, y: 403, w: 452, h: 117, type: "storage", label: "STORAGE", labelPos: { x: 250, y: 414 } },
      { x: 708, y: 20, w: 232, h: 500, type: "extraction", label: "EAST WING", labelPos: { x: 720, y: 28 } },
    ],
    walls: [
      // Outer facility perimeter
      { x: 0, y: 0, w: 960, h: 20 },
      { x: 0, y: 520, w: 960, h: 20 },
      { x: 0, y: 20, w: 20, h: 500 },
      { x: 940, y: 20, w: 20, h: 500 },

      // West bay partition (x: 220..238)
      { x: 220, y: 20, w: 18, h: 165 },
      { x: 220, y: 285, w: 18, h: 90 },
      { x: 220, y: 465, w: 18, h: 55 },

      // North lab partition (y: 215..233)
      { x: 238, y: 215, w: 112, h: 18 },
      { x: 455, y: 215, w: 120, h: 18 },

      // South storage partition (y: 385..403)
      { x: 238, y: 385, w: 162, h: 18 },
      { x: 520, y: 385, w: 170, h: 18 },

      // East wing partition (x: 690..708)
      { x: 690, y: 20, w: 18, h: 120 },
      { x: 690, y: 235, w: 18, h: 168 },
      { x: 690, y: 485, w: 18, h: 35 },
    ],
    obstacles: [
      { kind: "console", x: 48, y: 54, w: 110, h: 36, label: "TERMINAL" },
      { kind: "console", x: 525, y: 52, w: 120, h: 38, label: "ANALYZER" },
      { kind: "console", x: 410, y: 288, w: 105, h: 42, label: "SPECIMEN" },
      { kind: "console", x: 750, y: 52, w: 130, h: 34, label: "CONTROL" },
      { kind: "crate", x: 264, y: 452, w: 46, h: 42 },
    ],
    cylinders: [
      { kind: "pod", x: 335, y: 105, r: 24 },
      { kind: "pod", x: 430, y: 105, r: 24 },
      { kind: "pod", x: 648, y: 452, r: 22 },
      { kind: "pod", x: 765, y: 325, r: 22 },
      { kind: "barrel", x: 66, y: 462, r: 16 },
      { kind: "barrel", x: 102, y: 472, r: 16 },
      { kind: "barrel", x: 278, y: 64, r: 15 },
      { kind: "barrel", x: 345, y: 346, r: 15 },
      { kind: "barrel", x: 565, y: 468, r: 16 },
      { kind: "barrel", x: 602, y: 472, r: 16 },
      { kind: "barrel", x: 750, y: 475, r: 15 },
    ],
    pipes: [
      { points: [{ x: 20, y: 130 }, { x: 220, y: 130 }], radius: 7, valve: { x: 135, y: 130 } },
      { points: [{ x: 238, y: 30 }, { x: 690, y: 30 }], radius: 8, valve: { x: 480, y: 30 } },
      { points: [{ x: 708, y: 120 }, { x: 920, y: 120 }, { x: 920, y: 205 }], radius: 7, valve: { x: 840, y: 120 } },
      { points: [{ x: 238, y: 508 }, { x: 525, y: 508 }], radius: 6, valve: { x: 380, y: 508 } },
    ],
    spills: [
      { x: 165, y: 395, rx: 38, ry: 22, rot: -0.25, intensity: 0.75, drainRate: 11 },
      { x: 382, y: 168, rx: 46, ry: 26, rot: 0.2, intensity: 0.85, drainRate: 12 },
      { x: 605, y: 295, rx: 52, ry: 30, rot: -0.15, intensity: 0.9, drainRate: 13 },
      { x: 395, y: 462, rx: 40, ry: 24, rot: 0.1, intensity: 0.8, drainRate: 12 },
      { x: 825, y: 420, rx: 48, ry: 28, rot: 0.35, intensity: 0.85, drainRate: 12 },
    ],
    vents: [],
    drones: [],
    filterSupplies: [
      { id: "l1_f1", x: 285, y: 165, restoreAmount: 35, points: 100 },
      { id: "l1_f2", x: 340, y: 424, restoreAmount: 35, points: 100 },
      { id: "l1_f3", x: 785, y: 148, restoreAmount: 35, points: 100 },
    ],
    objectives: [
      { id: "l1_o1", x: 590, y: 140, label: "SAMPLE ALPHA", points: 200 },
      { id: "l1_o2", x: 506, y: 462, label: "SAMPLE BETA", points: 200 },
    ],
    stripes: [
      { x: 215, y: 185, w: 28, h: 100 },
      { x: 215, y: 375, w: 28, h: 90 },
      { x: 350, y: 210, w: 105, h: 28 },
      { x: 575, y: 210, w: 115, h: 28 },
      { x: 400, y: 380, w: 120, h: 28 },
      { x: 685, y: 140, w: 28, h: 95 },
      { x: 685, y: 403, w: 28, h: 82 },
    ],
    signs: [
      { x: 95, y: 185, kind: "biohazard", label: "HAZMAT ZONE" },
      { x: 462, y: 256, kind: "caution", label: "CONTAMINATED" },
      { x: 870, y: 180, kind: "exit", label: "EXTRACTION" },
    ],
  },

  {
    number: 2,
    name: "Sector 02: Contamination Control",
    shortTitle: "Contamination Control",
    subtitle: "Level 2 — Periodic Vents & Patrols",
    briefing:
      "Periodic gas vents and patrolling toxic drones now sweep the conduits. Watch amber vent warnings, collect 3 Bio-Samples, manage filter supplies, and extract.",
    tutorialHint:
      "HAZARDS: Watch amber vent warnings before bursts • Evade patrolling toxic drones",
    ambientDrain: 0,
    theme: {
      floorBase: "#0f161b",
      accent: "#7dff4d",
      wallTint: "#28353f",
      wallEdge: "#51697a",
    },
    spawn: { x: 82, y: 270, angle: 0 },
    exitZone: { x: 825, y: 220, w: 90, h: 100, label: "AIRLOCK" },
    safeZones: [
      { x: 38, y: 215, w: 92, h: 110, label: "SAFE ZONE", rechargeRate: 16 },
    ],
    zones: [
      { x: 20, y: 20, w: 145, h: 500, type: "airlock", label: "WEST BAY", labelPos: { x: 30, y: 28 } },
      { x: 183, y: 20, w: 572, h: 165, type: "lab", label: "NORTH CONDUIT", labelPos: { x: 200, y: 30 } },
      { x: 183, y: 203, w: 572, h: 134, type: "corridor", label: "CORE CHAMBER", labelPos: { x: 200, y: 214 } },
      { x: 183, y: 355, w: 572, h: 165, type: "storage", label: "SOUTH CONDUIT", labelPos: { x: 200, y: 365 } },
      { x: 773, y: 20, w: 167, h: 500, type: "extraction", label: "EXTRACTION", labelPos: { x: 785, y: 28 } },
    ],
    walls: [
      // Outer perimeter
      { x: 0, y: 0, w: 960, h: 20 },
      { x: 0, y: 520, w: 960, h: 20 },
      { x: 0, y: 20, w: 20, h: 500 },
      { x: 940, y: 20, w: 20, h: 500 },

      // West partition (x: 165..183)
      { x: 165, y: 20, w: 18, h: 105 },
      { x: 165, y: 220, w: 18, h: 100 },
      { x: 165, y: 415, w: 18, h: 105 },

      // North horizontal divider (y: 185..203)
      { x: 183, y: 185, w: 132, h: 18 },
      { x: 420, y: 185, w: 120, h: 18 },
      { x: 645, y: 185, w: 110, h: 18 },

      // South horizontal divider (y: 337..355)
      { x: 183, y: 337, w: 132, h: 18 },
      { x: 420, y: 337, w: 120, h: 18 },
      { x: 645, y: 337, w: 110, h: 18 },

      // East partition (x: 755..773)
      { x: 755, y: 20, w: 18, h: 100 },
      { x: 755, y: 215, w: 18, h: 110 },
      { x: 755, y: 420, w: 18, h: 100 },
    ],
    obstacles: [
      { kind: "console", x: 38, y: 54, w: 102, h: 34, label: "SENSOR" },
      { kind: "console", x: 435, y: 252, w: 90, h: 36, label: "REACTOR" },
      { kind: "console", x: 560, y: 48, w: 110, h: 34, label: "VALVE CTRL" },
      { kind: "crate", x: 345, y: 454, w: 46, h: 42 },
      { kind: "crate", x: 798, y: 452, w: 48, h: 42 },
    ],
    cylinders: [
      { kind: "pod", x: 225, y: 65, r: 21 },
      { kind: "pod", x: 710, y: 270, r: 22 },
      { kind: "pod", x: 230, y: 472, r: 21 },
      { kind: "barrel", x: 64, y: 465, r: 16 },
      { kind: "barrel", x: 102, y: 472, r: 16 },
      { kind: "barrel", x: 480, y: 42, r: 15 },
      { kind: "barrel", x: 715, y: 68, r: 15 },
      { kind: "barrel", x: 705, y: 475, r: 16 },
    ],
    pipes: [
      { points: [{ x: 20, y: 120 }, { x: 165, y: 120 }], radius: 7, valve: { x: 90, y: 120 } },
      { points: [{ x: 183, y: 30 }, { x: 755, y: 30 }], radius: 7, valve: { x: 370, y: 30 } },
      { points: [{ x: 183, y: 508 }, { x: 755, y: 508 }], radius: 7, valve: { x: 520, y: 508 } },
      { points: [{ x: 773, y: 112 }, { x: 922, y: 112 }], radius: 7, valve: { x: 848, y: 112 } },
    ],
    spills: [
      { x: 265, y: 105, rx: 40, ry: 24, rot: 0.15, intensity: 0.95, drainRate: 14 },
      { x: 650, y: 112, rx: 44, ry: 25, rot: -0.2, intensity: 1.0, drainRate: 15 },
      { x: 270, y: 432, rx: 42, ry: 24, rot: -0.15, intensity: 0.95, drainRate: 14 },
      { x: 655, y: 432, rx: 44, ry: 25, rot: 0.2, intensity: 1.05, drainRate: 15 },
    ],
    vents: [
      { x: 368, y: 270, radius: 42, idleDuration: 2.2, warningDuration: 1.4, activeDuration: 2.0, phaseOffset: 0.0, drainRate: 26 },
      { x: 592, y: 270, radius: 42, idleDuration: 2.2, warningDuration: 1.4, activeDuration: 2.0, phaseOffset: 2.0, drainRate: 26 },
      { x: 800, y: 372, radius: 40, idleDuration: 2.4, warningDuration: 1.4, activeDuration: 1.9, phaseOffset: 1.0, drainRate: 26 },
    ],
    drones: [
      {
        radius: 17,
        speed: 115,
        drainRate: 30,
        waypoints: [
          { x: 235, y: 142 },
          { x: 700, y: 142 },
        ],
      },
      {
        radius: 17,
        speed: 115,
        drainRate: 30,
        waypoints: [
          { x: 700, y: 398 },
          { x: 235, y: 398 },
        ],
      },
    ],
    filterSupplies: [
      { id: "l2_f1", x: 368, y: 74, restoreAmount: 35, points: 120 },
      { id: "l2_f2", x: 592, y: 465, restoreAmount: 35, points: 120 },
      { id: "l2_f3", x: 855, y: 72, restoreAmount: 35, points: 120 },
    ],
    objectives: [
      { id: "l2_o1", x: 480, y: 92, label: "CORE SAMPLE 01", points: 250 },
      { id: "l2_o2", x: 278, y: 270, label: "CORE SAMPLE 02", points: 250 },
      { id: "l2_o3", x: 480, y: 450, label: "CORE SAMPLE 03", points: 250 },
    ],
    stripes: [
      { x: 160, y: 125, w: 28, h: 95 },
      { x: 160, y: 320, w: 28, h: 95 },
      { x: 315, y: 180, w: 105, h: 28 },
      { x: 540, y: 180, w: 105, h: 28 },
      { x: 315, y: 332, w: 105, h: 28 },
      { x: 540, y: 332, w: 105, h: 28 },
      { x: 750, y: 120, w: 28, h: 95 },
      { x: 750, y: 325, w: 28, h: 95 },
    ],
    signs: [
      { x: 84, y: 175, kind: "biohazard", label: "CONDUITS" },
      { x: 480, y: 226, kind: "caution", label: "GAS VENTS" },
      { x: 870, y: 180, kind: "exit", label: "EXTRACTION" },
    ],
  },

  {
    number: 3,
    name: "Sector 03: Final Survival Protocol",
    shortTitle: "Final Survival Protocol",
    subtitle: "Level 3 — Full Containment Breach",
    briefing:
      "Ambient toxic spores slowly degrade your filter outside Safe Zones. Navigate dense hazards, collect 3 Containment Cores using limited supplies, and escape through the Final Airlock.",
    tutorialHint:
      "BREACH ALERT: Ambient spores drain filter slowly • Combine vents & drone timing",
    ambientDrain: 0.65,
    theme: {
      floorBase: "#141117",
      accent: "#9bff4d",
      wallTint: "#2d2633",
      wallEdge: "#665573",
    },
    spawn: { x: 78, y: 270, angle: 0 },
    exitZone: { x: 832, y: 220, w: 90, h: 100, label: "FINAL EXIT" },
    safeZones: [
      { x: 36, y: 215, w: 86, h: 110, label: "SAFE ZONE", rechargeRate: 16 },
    ],
    zones: [
      { x: 20, y: 20, w: 135, h: 500, type: "airlock", label: "QUARANTINE", labelPos: { x: 28, y: 28 } },
      { x: 173, y: 20, w: 287, h: 175, type: "lab", label: "NW LAB", labelPos: { x: 188, y: 28 } },
      { x: 478, y: 20, w: 287, h: 175, type: "lab", label: "NE LAB", labelPos: { x: 492, y: 28 } },
      { x: 173, y: 213, w: 592, h: 114, type: "corridor", label: "BREACH SPINE", labelPos: { x: 188, y: 220 } },
      { x: 173, y: 345, w: 287, h: 175, type: "storage", label: "SW VAULT", labelPos: { x: 188, y: 355 } },
      { x: 478, y: 345, w: 287, h: 175, type: "storage", label: "SE VAULT", labelPos: { x: 492, y: 355 } },
      { x: 783, y: 20, w: 157, h: 500, type: "extraction", label: "FINAL BAY", labelPos: { x: 794, y: 28 } },
    ],
    walls: [
      // Outer perimeter
      { x: 0, y: 0, w: 960, h: 20 },
      { x: 0, y: 520, w: 960, h: 20 },
      { x: 0, y: 20, w: 20, h: 500 },
      { x: 940, y: 20, w: 20, h: 500 },

      // West partition (x: 155..173)
      { x: 155, y: 20, w: 18, h: 75 },
      { x: 155, y: 185, w: 18, h: 170 },
      { x: 155, y: 445, w: 18, h: 75 },

      // Central vertical spine (x: 460..478)
      { x: 460, y: 20, w: 18, h: 60 },
      { x: 460, y: 175, w: 18, h: 60 },
      { x: 460, y: 315, w: 18, h: 60 },
      { x: 460, y: 465, w: 18, h: 55 },

      // Left upper horizontal (y: 195..213)
      { x: 173, y: 195, w: 102, h: 18 },
      { x: 365, y: 195, w: 95, h: 18 },

      // Left lower horizontal (y: 327..345)
      { x: 173, y: 327, w: 102, h: 18 },
      { x: 365, y: 327, w: 95, h: 18 },

      // Right upper horizontal (y: 195..213)
      { x: 478, y: 195, w: 97, h: 18 },
      { x: 665, y: 195, w: 100, h: 18 },

      // Right lower horizontal (y: 327..345)
      { x: 478, y: 327, w: 97, h: 18 },
      { x: 665, y: 327, w: 100, h: 18 },

      // East partition (x: 765..783)
      { x: 765, y: 20, w: 18, h: 95 },
      { x: 765, y: 205, w: 18, h: 130 },
      { x: 765, y: 425, w: 18, h: 95 },
    ],
    obstacles: [
      { kind: "console", x: 198, y: 48, w: 96, h: 32, label: "LOCKDOWN" },
      { kind: "console", x: 545, y: 48, w: 96, h: 32, label: "PURGE" },
      { kind: "crate", x: 202, y: 458, w: 42, h: 40 },
      { kind: "crate", x: 702, y: 458, w: 42, h: 40 },
    ],
    cylinders: [
      { kind: "pod", x: 412, y: 66, r: 20 },
      { kind: "pod", x: 718, y: 66, r: 20 },
      { kind: "pod", x: 215, y: 270, r: 19 },
      { kind: "pod", x: 722, y: 270, r: 19 },
      { kind: "barrel", x: 58, y: 466, r: 15 },
      { kind: "barrel", x: 94, y: 474, r: 15 },
      { kind: "barrel", x: 410, y: 476, r: 15 },
      { kind: "barrel", x: 528, y: 476, r: 15 },
      { kind: "barrel", x: 890, y: 68, r: 15 },
      { kind: "barrel", x: 890, y: 474, r: 15 },
    ],
    pipes: [
      { points: [{ x: 20, y: 120 }, { x: 155, y: 120 }], radius: 7, valve: { x: 88, y: 120 } },
      { points: [{ x: 173, y: 30 }, { x: 765, y: 30 }], radius: 7, valve: { x: 469, y: 30 } },
      { points: [{ x: 173, y: 508 }, { x: 765, y: 508 }], radius: 7, valve: { x: 340, y: 508 } },
      { points: [{ x: 783, y: 508 }, { x: 925, y: 508 }], radius: 7, valve: { x: 850, y: 508 } },
    ],
    spills: [
      { x: 245, y: 138, rx: 40, ry: 22, rot: 0.2, intensity: 1.05, drainRate: 16 },
      { x: 545, y: 138, rx: 40, ry: 22, rot: -0.2, intensity: 1.1, drainRate: 17 },
      { x: 325, y: 270, rx: 42, ry: 24, rot: 0.0, intensity: 1.1, drainRate: 17 },
      { x: 615, y: 270, rx: 42, ry: 24, rot: 0.0, intensity: 1.15, drainRate: 18 },
      { x: 320, y: 446, rx: 44, ry: 24, rot: 0.15, intensity: 1.1, drainRate: 17 },
    ],
    vents: [
      { x: 320, y: 140, radius: 40, idleDuration: 2.0, warningDuration: 1.25, activeDuration: 2.0, phaseOffset: 0.0, drainRate: 28 },
      { x: 525, y: 270, radius: 40, idleDuration: 2.0, warningDuration: 1.25, activeDuration: 2.0, phaseOffset: 1.4, drainRate: 28 },
      { x: 620, y: 396, radius: 40, idleDuration: 2.0, warningDuration: 1.25, activeDuration: 2.0, phaseOffset: 2.6, drainRate: 28 },
      { x: 805, y: 160, radius: 38, idleDuration: 2.1, warningDuration: 1.25, activeDuration: 1.9, phaseOffset: 0.7, drainRate: 28 },
    ],
    drones: [
      {
        radius: 16,
        speed: 130,
        drainRate: 32,
        waypoints: [
          { x: 265, y: 270 },
          { x: 425, y: 270 },
        ],
      },
      {
        radius: 16,
        speed: 135,
        drainRate: 32,
        waypoints: [
          { x: 685, y: 270 },
          { x: 515, y: 270 },
        ],
      },
      {
        radius: 16,
        speed: 140,
        drainRate: 34,
        waypoints: [
          { x: 808, y: 92 },
          { x: 808, y: 448 },
        ],
      },
    ],
    filterSupplies: [
      { id: "l3_f1", x: 365, y: 108, restoreAmount: 32, points: 150 },
      { id: "l3_f2", x: 222, y: 405, restoreAmount: 32, points: 150 },
      { id: "l3_f3", x: 632, y: 108, restoreAmount: 32, points: 150 },
      { id: "l3_f4", x: 715, y: 405, restoreAmount: 32, points: 150 },
    ],
    objectives: [
      { id: "l3_o1", x: 325, y: 66, label: "CORE UNIT 01", points: 300 },
      { id: "l3_o2", x: 620, y: 472, label: "CORE UNIT 02", points: 300 },
      { id: "l3_o3", x: 675, y: 140, label: "CORE UNIT 03", points: 300 },
    ],
    stripes: [
      { x: 150, y: 95, w: 28, h: 90 },
      { x: 150, y: 355, w: 28, h: 90 },
      { x: 455, y: 80, w: 28, h: 95 },
      { x: 455, y: 235, w: 28, h: 80 },
      { x: 455, y: 375, w: 28, h: 90 },
      { x: 275, y: 190, w: 90, h: 28 },
      { x: 575, y: 190, w: 90, h: 28 },
      { x: 275, y: 322, w: 90, h: 28 },
      { x: 575, y: 322, w: 90, h: 28 },
      { x: 760, y: 115, w: 28, h: 90 },
      { x: 760, y: 335, w: 28, h: 90 },
    ],
    signs: [
      { x: 78, y: 175, kind: "biohazard", label: "BREACH" },
      { x: 469, y: 270, kind: "caution", label: "SPINE" },
      { x: 877, y: 180, kind: "exit", label: "EXTRACTION" },
    ],
  },
];
