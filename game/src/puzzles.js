// puzzles.js — the vault's puzzle chain, item catalogue and hint ladder.
// The chain is deliberately readable: every lock's answer is written
// somewhere in plain sight, and each opened lock hands you the next tool.
//
//   1. The grandfather clock stopped at 7:24  ->  drawer code 724
//   2. The drawer holds a brass key           ->  opens the glass bookcase
//   3. The astronomy book lists comet/moon/star numbers -> safe dial 4-1-9
//   4. The safe holds a UV torch + silver key ->  torch reveals 2684
//      painted over the Three Moons           ->  vault-door keypad
//   5. Keypad code + silver key in the chain lock -> the door opens

export const CODES = Object.freeze({
  drawer: "724",
  safe: "419",
  door: "2684",
});

export const ITEMS = Object.freeze({
  brassKey: {
    id: "brassKey",
    icon: "🗝️",
    name: "Brass Key",
    blurb: "A small brass key, warm from the drawer. Its bow is stamped with an open book.",
  },
  astronomyBook: {
    id: "astronomyBook",
    icon: "📖",
    name: "Astronomy Book",
    blurb: "“A Field Guide to Patient Skies.” Someone underlined three numbers in pencil.",
  },
  uvTorch: {
    id: "uvTorch",
    icon: "🔦",
    name: "UV Torch",
    blurb: "A violet torch. Paintings, banknotes and secrets all confess under it.",
  },
  silverKey: {
    id: "silverKey",
    icon: "🔑",
    name: "Silver Key",
    blurb: "A heavy silver key with a red enamel bow — the chain lock's other half.",
  },
  pocketWatch: {
    id: "pocketWatch",
    icon: "⏱️",
    name: "Pocket Watch",
    blurb: "Found under the rug. It ticks backwards, politely, and tells no useful time.",
  },
});

/** Fresh state for a new attempt at the room. */
export function createGameState() {
  return {
    startedAt: null,
    finishedAt: null,
    clicks: 0,
    hintsUsed: 0,
    inventory: [],
    selectedItem: null,
    drawerOpen: false,
    bookcaseOpen: false,
    safeOpen: false,
    uvRevealed: false,
    doorCodeAccepted: false,
    doorKeyTurned: false,
    escaped: false,
    foundWatch: false,
    hintStep: 0,
  };
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function giveItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
  return ITEMS[itemId];
}

/** Which stage of the chain the player is on, 0 (start) to 5 (out). */
export function currentStage(state) {
  if (state.escaped) return 5;
  if (state.safeOpen) return 4;
  if (state.bookcaseOpen) return 3;
  if (state.drawerOpen) return 2;
  return state.inventory.length ? 1 : 0;
}

const OBJECTIVES = [
  "Look around. The clock stopped at a telling time.",
  "Something in this room is locked with three digits.",
  "A brass key! What in this room wears a book on its lock?",
  "The astronomy book knows the safe's three numbers.",
  "Shine violet light where three moons hang, then face the door.",
  "Moonlight. You are out.",
];

export function objectiveFor(state) {
  if (state.uvRevealed && !state.escaped) {
    return "2684 glows on the painting. Face the vault door: code, then silver key.";
  }
  if (state.doorCodeAccepted && !state.escaped) {
    return "The keypad accepted 2684. Turn the silver key in the chain lock.";
  }
  return OBJECTIVES[currentStage(state)];
}

// Each stage has three hints: a nudge, a pointer, and the plain answer.
// A hint is only offered when asked for, and the ladder resets per stage.
const HINTS = [
  [
    "Examine the grandfather clock. It stopped on purpose.",
    "The clock reads 7:24. Three digits, one padlock in the room.",
    "Click the desk drawer and enter 7-2-4 on its keypad.",
  ],
  [
    "The desk drawer is the room's only three-digit lock.",
    "The clock's stopped time is the combination.",
    "Drawer keypad: 7, then 2, then 4.",
  ],
  [
    "The brass key's bow is stamped with an open book.",
    "Select the Brass Key in your inventory, then click the glass bookcase.",
    "Unlock the bookcase and take the astronomy book inside.",
  ],
  [
    "Open the astronomy book from your inventory and read its table.",
    "Comet, moon and star each carry a number — in that order.",
    "Turn the safe dial to 4, then 1, then 9, and press OPEN.",
  ],
  [
    "The safe gave you two things. One of them makes paintings confess.",
    "Select the UV Torch and click the Three Moons painting.",
    "The painting hides 2684. Enter it on the door keypad, use the Silver Key on the chain lock, then open the door.",
  ],
  ["You are already out. The moon approves."],
];

export function nextHint(state) {
  const stage = Math.min(currentStage(state), HINTS.length - 1);
  const ladder = HINTS[stage];
  const hint = ladder[Math.min(state.hintStep, ladder.length - 1)];
  state.hintStep += 1;
  state.hintsUsed += 1;
  return hint;
}

export function resetHintLadder(state) {
  state.hintStep = 0;
}

/** True when a typed code matches, with a friendly near-miss verdict. */
export function checkCode(kind, attempt) {
  const wanted = CODES[kind];
  if (attempt === wanted) return { ok: true, message: "The lock clicks open." };
  if (attempt.length < wanted.length) {
    return { ok: false, message: `The lock wants ${wanted.length} digits.` };
  }
  const rightPlaces = [...attempt].filter((digit, i) => digit === wanted[i]).length;
  return {
    ok: false,
    message: rightPlaces
      ? `A dull clunk. ${rightPlaces} digit${rightPlaces > 1 ? "s sit" : " sits"} in the right place.`
      : "A dull clunk. Nothing about that code is right.",
  };
}

export function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function elapsedSeconds(state, now = Date.now()) {
  if (!state.startedAt) return 0;
  const end = state.finishedAt ?? now;
  return Math.max(0, (end - state.startedAt) / 1000);
}
