// main.js — the vault's conductor: hotspot routing, close-up panels
// (keypads, the rotary dial, the book, the painting), inventory use,
// hints, the timer and the escape itself.

import {
  CODES, ITEMS, checkCode, createGameState, elapsedSeconds, formatClock,
  giveItem, hasItem, nextHint, objectiveFor, resetHintLadder,
} from "./puzzles.js";
import { buildHotspots, drawBookcaseBooks, drawSafeDialNumbers, paintRoomState, sparkleAt } from "./room.js";
import {
  isMuted, playDialClick, playDoorCreak, playEscapeChime, playExamine,
  playKeypadDigit, playPickup, playTickTock, playUnlock, playWrong, setMuted,
} from "./audio.js";

let state = createGameState();
let openPanel = null; // which close-up is showing, for keyboard routing
let codeBuffer = ""; // digits typed into the current keypad / dial
let timerHandle = null;

const $ = (id) => document.getElementById(id);
const messageEl = $("message");
const toastEl = $("toast");
let toastHandle = null;

function say(html) {
  messageEl.innerHTML = html;
}

function toast(text, bad = false) {
  toastEl.textContent = text;
  toastEl.classList.toggle("bad", bad);
  toastEl.classList.add("show");
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function refresh() {
  paintRoomState(state);
  $("objective-text").textContent = objectiveFor(state);
  renderInventory();
}

function advanceStage() {
  resetHintLadder(state);
  refresh();
}

function collect(itemId, x, y) {
  const item = giveItem(state, itemId);
  playPickup();
  sparkleAt(x, y);
  toast(`🎒 Got the ${item.name}!`);
  say(`<b>${item.icon} ${item.name}</b> — ${item.blurb}`);
  refresh();
  return item;
}

/* ---------------- inventory ---------------- */

const SLOT_COUNT = 5;

function renderInventory() {
  const wrap = $("inventory-slots");
  wrap.innerHTML = "";
  for (let i = 0; i < SLOT_COUNT; i++) {
    const itemId = state.inventory[i];
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot";
    if (!itemId) {
      slot.disabled = true;
      slot.innerHTML = `<span class="slot-icon" style="opacity:.25">·</span>`;
      slot.setAttribute("aria-label", "Empty inventory slot");
    } else {
      const item = ITEMS[itemId];
      slot.classList.add("filled");
      if (state.selectedItem === itemId) slot.classList.add("selected");
      slot.dataset.item = itemId;
      slot.innerHTML = `<span class="slot-icon">${item.icon}</span>
                        <span class="slot-name">${item.name}</span>`;
      slot.setAttribute("aria-label", `${item.name}. ${item.blurb}`);
      slot.addEventListener("click", () => onInventoryClick(itemId));
    }
    wrap.append(slot);
  }
}

function onInventoryClick(itemId) {
  const item = ITEMS[itemId];
  if (itemId === "astronomyBook") {
    openBookPanel();
    return;
  }
  if (itemId === "pocketWatch") {
    playTickTock();
    say(`<b>${item.icon} ${item.name}</b> — ${item.blurb}`);
    return;
  }
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  playExamine();
  say(state.selectedItem
    ? `<b>${item.icon} ${item.name}</b> selected. Now click where it belongs.`
    : `<b>${item.icon} ${item.name}</b> put away.`);
  renderInventory();
}

/* ---------------- close-up panels ---------------- */

function showPanel(name, title, artHtml, textHtml) {
  openPanel = { name, keypad: null, display: null };
  codeBuffer = "";
  $("closeup-title").textContent = title;
  $("closeup-art").innerHTML = artHtml;
  $("closeup-text").innerHTML = textHtml;
  $("closeup-controls").innerHTML = "";
  $("closeup").hidden = false;
  return $("closeup-controls");
}

function closePanel() {
  openPanel = null;
  codeBuffer = "";
  $("closeup").hidden = true;
}

function controlButton(label, onClick, id = null) {
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = label;
  if (id) button.id = id;
  button.addEventListener("click", onClick);
  return button;
}

function codeDisplay(length) {
  const display = document.createElement("div");
  display.className = "code-display";
  display.id = "code-display";
  const paint = () => {
    const shown = [...codeBuffer.padEnd(length, "·")].join(" ");
    display.textContent = shown;
  };
  display.paint = paint;
  paint();
  return display;
}

function rejectCode(display, verdict) {
  playWrong();
  display.classList.add("bad");
  display.classList.remove("shake");
  void display.offsetWidth; // restart the shake animation
  display.classList.add("shake");
  say(verdict.message);
  toast("✗ Wrong code", true);
  setTimeout(() => {
    codeBuffer = "";
    display.classList.remove("bad");
    display.paint();
  }, 650);
}

/** A 3x4 digit keypad wired to codeBuffer, shared by drawer and door. */
function buildKeypad(length, onSubmit) {
  const wrap = document.createElement("div");
  const display = codeDisplay(length);
  const pad = document.createElement("div");
  pad.className = "keypad";
  const press = (digit) => {
    if (codeBuffer.length >= length) return;
    codeBuffer += digit;
    playKeypadDigit(digit);
    display.paint();
    if (codeBuffer.length === length) setTimeout(() => onSubmit(display), 220);
  };
  for (const digit of "123456789") {
    pad.append(controlButton(digit, () => press(digit)));
  }
  pad.append(controlButton("⌫", () => {
    codeBuffer = codeBuffer.slice(0, -1);
    playExamine();
    display.paint();
  }));
  pad.append(controlButton("0", () => press("0")));
  pad.append(controlButton("⏎", () => onSubmit(display)));
  wrap.append(display, pad);
  wrap.pressDigit = press;
  wrap.display = display;
  return wrap;
}

/* ---------------- the panels, one per puzzle ---------------- */

function openClockPanel() {
  playExamine();
  const controls = showPanel(
    "clock", "The grandfather clock", "🕢",
    `The pendulum still swings, but the hands have not moved in years.
     They stopped at <b>7:24</b> — and someone has polished the glass
     exactly where the numbers show. A time, kept like a secret.`,
  );
  controls.append(controlButton("Step back", closePanel));
  say("The clock stopped at <b>7:24</b>. Three digits, polished bright.");
}

function openDrawerPanel() {
  if (state.drawerOpen) {
    const controls = showPanel(
      "drawer", "The desk drawer", "🗄️",
      `Open and empty now, except for a smell of cedar and a ring
       where a key lay for a very long time.`,
    );
    controls.append(controlButton("Step back", closePanel));
    return;
  }
  playExamine();
  const controls = showPanel(
    "drawer", "Padlocked drawer", "🔐",
    `A brass padlock with a <b>three-digit</b> keypad guards the drawer.
     The clockmaker trusted numbers he could see from his chair.`,
  );
  const keypad = buildKeypad(3, (display) => {
    const verdict = checkCode("drawer", codeBuffer);
    if (!verdict.ok) return rejectCode(display, verdict);
    state.drawerOpen = true;
    playUnlock();
    closePanel();
    advanceStage();
    collect("brassKey", 667, 455);
    toast("🔓 Drawer open — 7·2·4");
    say("The padlock springs open. Inside: a <b>🗝️ Brass Key</b>, its bow stamped with an open book.");
  });
  controls.append(keypad);
  openPanel.keypad = keypad;
}

function openBookcasePanel() {
  if (state.bookcaseOpen) {
    const controls = showPanel(
      "bookcase", "The glass bookcase", "📚",
      hasItem(state, "astronomyBook")
        ? `Rows of patient books. The astronomy shelf has a gap shaped
           exactly like the book in your bag.`
        : `The glass swings wide. One spine glints: <b>“A Field Guide
           to Patient Skies.”</b>`,
    );
    if (!hasItem(state, "astronomyBook")) {
      controls.append(controlButton("📖 Take the astronomy book", () => {
        closePanel();
        collect("astronomyBook", 890, 240);
        say("You take <b>📖 A Field Guide to Patient Skies</b>. Click it in your inventory to read.");
      }, "take-book-btn"));
    }
    controls.append(controlButton("Step back", closePanel));
    return;
  }
  playExamine();
  const controls = showPanel(
    "bookcase", "Locked bookcase", "🗄️🔒",
    `A glass-fronted bookcase. The little lock's escutcheon is shaped
     like an <b>open book</b> — the clockmaker's idea of a label.`,
  );
  if (hasItem(state, "brassKey")) {
    controls.append(controlButton("🗝️ Unlock with the Brass Key", unlockBookcase, "unlock-bookcase-btn"));
  } else {
    controls.append(controlButton("Rattle the glass", () => {
      playWrong();
      say("Locked. The escutcheon is shaped like an open book — a key somewhere matches it.");
    }));
  }
  controls.append(controlButton("Step back", closePanel));
}

function unlockBookcase() {
  state.bookcaseOpen = true;
  state.selectedItem = null;
  playUnlock();
  advanceStage();
  sparkleAt(890, 252);
  toast("🔓 Bookcase open");
  openBookcasePanel();
}

function openBookPanel() {
  playExamine();
  const controls = showPanel(
    "book", "A Field Guide to Patient Skies", "",
    `Pencil underlines, in a careful hand. The safe in the corner
     was built by the same person who read this page.`,
  );
  $("closeup-art").innerHTML = `
    <div class="book-page">
      <h3>✦ PATIENT SKIES ✦</h3>
      <p>Three travellers cross the winter sky, and the careful
         keeper counts them in this order:</p>
      <table>
        <tr><td>☄️ The Comet</td><td>4</td></tr>
        <tr><td>🌕 The Moon</td><td>1</td></tr>
        <tr><td>⭐ The Star</td><td>9</td></tr>
      </table>
      <p style="text-align:center"><i>“Turn, and turn, and turn again.”</i></p>
    </div>`;
  controls.append(controlButton("Close the book", closePanel));
  say("Comet <b>4</b>, Moon <b>1</b>, Star <b>9</b> — in that order. A dial would love these.");
}

function openSafePanel() {
  if (state.safeOpen) {
    const controls = showPanel(
      "safe", "Safe No. 9", "🔓",
      `Open. Velvet lining, two pale outlines where a torch and a
       silver key waited, and a smell of machine oil.`,
    );
    controls.append(controlButton("Step back", closePanel));
    return;
  }
  playExamine();
  const controls = showPanel(
    "safe", "Safe — rotary dial", "⚙️🔢",
    `A heavy safe with a <b>rotary dial</b>. Three numbers, turned in
     order, the way the astronomy book counts its travellers.`,
  );
  const display = codeDisplay(3);
  const dialWrap = document.createElement("div");
  dialWrap.className = "dial-wrap";
  dialWrap.innerHTML = `<div class="dial-pointer">▼</div><div class="dial-face" id="dial-face"></div>`;
  for (let digit = 0; digit < 10; digit++) {
    const angle = (digit / 10) * Math.PI * 2 - Math.PI / 2;
    const button = controlButton(String(digit), () => turnDial(digit, button, display));
    button.className = "dial-num";
    button.dataset.digit = String(digit);
    button.style.left = `${88 + Math.cos(angle) * 64 - 21}px`;
    button.style.top = `${88 + Math.sin(angle) * 64 - 21}px`;
    dialWrap.append(button);
  }
  const row = document.createElement("div");
  row.className = "row";
  row.append(
    controlButton("⌫ Clear", () => {
      codeBuffer = "";
      display.paint();
      dialWrap.querySelectorAll(".dial-num").forEach((b) => b.classList.remove("picked"));
      playExamine();
    }),
    controlButton("🔓 OPEN", () => submitSafe(display), "safe-open-btn"),
  );
  controls.append(display, dialWrap, row);
  openPanel.display = display;
}

function turnDial(digit, button, display) {
  if (codeBuffer.length >= 3) {
    say("Three numbers are set. Press <b>OPEN</b>, or clear the dial.");
    return;
  }
  codeBuffer += String(digit);
  playDialClick();
  const face = $("dial-face");
  if (face) face.style.transform = `rotate(${digit * 36}deg)`;
  button.classList.add("picked");
  display.paint();
  if (codeBuffer.length === 3) say("Three numbers set. The safe holds its breath — press <b>OPEN</b>.");
}

function submitSafe(display) {
  const verdict = checkCode("safe", codeBuffer);
  if (!verdict.ok) {
    rejectCode(display, verdict);
    document.querySelectorAll(".dial-num").forEach((b) => b.classList.remove("picked"));
    return;
  }
  state.safeOpen = true;
  playUnlock();
  closePanel();
  advanceStage();
  collect("uvTorch", 894, 488);
  giveItem(state, "silverKey");
  refresh();
  toast("🔓 Safe open — UV torch & silver key!");
  say(`Inside the safe: a <b>🔦 UV Torch</b> and a heavy <b>🔑 Silver Key</b>
       with a red enamel bow. The painting across the room suddenly looks guilty.`);
}

function openPaintingPanel() {
  playExamine();
  const controls = showPanel(
    "painting", "“Three Moons”", "🖼️🌙",
    state.uvRevealed
      ? `Under violet light the painting confesses: four glowing digits
         ride the moons — <span class="uv-code">2684</span>`
      : `Three moons over a dark hill: crescent, full, crescent. The paint
         is oddly thick in four places, as if something were written
         underneath and then politely covered.`,
  );
  if (hasItem(state, "uvTorch") && !state.uvRevealed) {
    controls.append(controlButton("🔦 Shine the UV torch", revealPainting, "uv-btn"));
  }
  controls.append(controlButton("Step back", closePanel));
  if (!state.uvRevealed) say("Three moons, thick paint. Something is hidden in plain sight here.");
}

function revealPainting() {
  state.uvRevealed = true;
  state.selectedItem = null;
  playPickup();
  sparkleAt(612, 150, 18);
  refresh();
  toast("✨ Hidden digits: 2·6·8·4");
  openPaintingPanel();
  say("Violet light, and the moons confess: <b>2 6 8 4</b>. The vault door's keypad is waiting.");
}

function openDoorPanel() {
  if (state.escaped) return;
  playExamine();
  const controls = showPanel(
    "door", "The vault door", "🚪⛓️",
    `Chained, keypad-locked, and smug about it. It wants
     <b>two</b> things: the four-digit code, and the silver key
     turned in the red chain lock.
     ${state.doorCodeAccepted ? "<br>✓ Code accepted — the bolt has retracted." : ""}
     ${state.doorKeyTurned ? "<br>✓ Silver key turned — the chain hangs loose." : ""}`,
  );
  if (!state.doorCodeAccepted) {
    const keypad = buildKeypad(4, (display) => {
      const verdict = checkCode("door", codeBuffer);
      if (!verdict.ok) return rejectCode(display, verdict);
      state.doorCodeAccepted = true;
      playUnlock();
      toast("✓ Keypad code accepted");
      advanceStage();
      openDoorPanel();
      say("The keypad sighs green: <b>2 6 8 4 ✓</b>. One lock remains — the chain wants its silver key.");
    });
    controls.append(keypad);
    openPanel.keypad = keypad;
  }
  const row = document.createElement("div");
  row.className = "row";
  if (!state.doorKeyTurned && hasItem(state, "silverKey")) {
    row.append(controlButton("🔑 Turn the Silver Key", turnSilverKey, "silver-key-btn"));
  }
  if (state.doorCodeAccepted && state.doorKeyTurned) {
    row.append(controlButton("🌕 Open the door", escapeRoom, "open-door-btn"));
  }
  row.append(controlButton("Step back", closePanel));
  controls.append(row);
}

function turnSilverKey() {
  state.doorKeyTurned = true;
  state.selectedItem = null;
  playUnlock();
  sparkleAt(1127, 384);
  toast("🔓 Chain lock open");
  advanceStage();
  openDoorPanel();
  say(state.doorCodeAccepted
    ? "The chain falls slack. Code accepted, key turned — <b>open the door</b>."
    : "The chain lock opens with a clunk. The keypad still wants its four digits.");
}

function escapeRoom() {
  state.escaped = true;
  state.finishedAt = Date.now();
  closePanel();
  playDoorCreak();
  playEscapeChime();
  sparkleAt(1127, 300, 26);
  advanceStage();
  const seconds = Math.round(elapsedSeconds(state));
  $("win-stats").innerHTML = `
    <div><dt>TIME</dt><dd>${formatClock(seconds)}</dd></div>
    <div><dt>HINTS</dt><dd>${state.hintsUsed}</dd></div>
    <div><dt>CLICKS</dt><dd>${state.clicks}</dd></div>`;
  setTimeout(() => { $("win-screen").hidden = false; }, 900);
  say("🌕 Moonlight. You escaped the Clockmaker's Vault.");
}

/* ---------------- flavour hotspots ---------------- */

function examineFlavour(id) {
  playExamine();
  const lines = {
    window: "The moon is full and unhelpful. The window is painted shut — the door is the only way out.",
    rug: null, // handled below: the pocket watch lives here
    cat: "A stone cat with amber eyes. It has seen every code in this room and will tell none of them.",
  };
  if (id === "rug") {
    if (!state.foundWatch) {
      state.foundWatch = true;
      collect("pocketWatch", 930, 566);
      say("Under the rug's curled corner: a <b>⏱️ Pocket Watch</b> that ticks backwards. A keepsake, not a clue.");
    } else {
      say("Just floorboards now. The rug keeps no more secrets.");
    }
    return;
  }
  say(lines[id] ?? "Nothing but dust and good intentions.");
}

/* ---------------- hotspot routing ---------------- */

function onHotspot(id) {
  if (state.escaped) return;
  state.clicks += 1;
  // Using a selected item on the room beats merely examining it.
  if (state.selectedItem === "brassKey" && id === "bookcase" && !state.bookcaseOpen) {
    return unlockBookcase();
  }
  if (state.selectedItem === "uvTorch" && id === "painting" && !state.uvRevealed) {
    return revealPainting();
  }
  if (state.selectedItem === "silverKey" && id === "door" && !state.doorKeyTurned) {
    turnSilverKey();
    return;
  }
  if (state.selectedItem) {
    const item = ITEMS[state.selectedItem];
    say(`The <b>${item.icon} ${item.name}</b> does nothing there. Think about what it was made for.`);
    playWrong();
    state.selectedItem = null;
    renderInventory();
    return;
  }
  switch (id) {
    case "clock": return openClockPanel();
    case "desk": return openDrawerPanel();
    case "bookcase": return openBookcasePanel();
    case "safe": return openSafePanel();
    case "painting": return openPaintingPanel();
    case "door": return openDoorPanel();
    default: return examineFlavour(id);
  }
}

/* ---------------- chrome: timer, hints, restart ---------------- */

function startTimer() {
  clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    $("timer").textContent = formatClock(elapsedSeconds(state));
  }, 250);
}

function beginGame() {
  state = createGameState();
  state.startedAt = Date.now();
  closePanel();
  $("intro").hidden = true;
  $("win-screen").hidden = true;
  $("timer").textContent = "00:00";
  startTimer();
  refresh();
  say("You wake in the clockmaker's study. Click the clock, the painting, the desk — everything answers.");
}

function showHint() {
  if (!state.startedAt || state.escaped) return;
  const hint = nextHint(state);
  playExamine();
  say(`💡 <b>Hint:</b> ${hint}`);
  toast("💡 Hint noted");
}

function onKeydown(event) {
  if (event.key === "Escape") {
    closePanel();
    return;
  }
  if (event.key.toLowerCase() === "h" && !event.metaKey && !event.ctrlKey) {
    showHint();
    return;
  }
  if (!openPanel) return;
  if (/^[0-9]$/.test(event.key)) {
    if (openPanel.keypad) openPanel.keypad.pressDigit(event.key);
    else if (openPanel.name === "safe") {
      const button = document.querySelector(`.dial-num[data-digit="${event.key}"]`);
      if (button) turnDial(Number(event.key), button, openPanel.display);
    }
  } else if (event.key === "Backspace") {
    codeBuffer = codeBuffer.slice(0, -1);
    const display = $("code-display");
    if (display) display.paint();
  } else if (event.key === "Enter" && openPanel.name === "safe") {
    submitSafe(openPanel.display);
  }
}

function initVault() {
  drawBookcaseBooks();
  drawSafeDialNumbers();
  buildHotspots(onHotspot);
  $("start-btn").addEventListener("click", beginGame);
  $("play-again-btn").addEventListener("click", beginGame);
  $("restart-btn").addEventListener("click", beginGame);
  $("hint-btn").addEventListener("click", showHint);
  $("closeup-close").addEventListener("click", closePanel);
  $("sound-btn").addEventListener("click", () => {
    const nowMuted = setMuted(!isMuted());
    $("sound-btn").textContent = nowMuted ? "🔇 Muted" : "🔊 Sound";
    $("sound-btn").setAttribute("aria-pressed", String(!nowMuted));
  });
  document.addEventListener("keydown", onKeydown);
  refresh();
  // Exposed for the maker's own play-tests; harmless in the browser.
  window.__vault = { get state() { return state; }, codes: CODES };
}

initVault();
