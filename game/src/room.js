// room.js — dressing the SVG study: book spines, safe-dial numerals and
// the invisible-but-generous click hotspots that make one frame playable.

// The room SVG's own namespace, read from the document: no URL string
// ever appears in the game, so nothing can be mistaken for a request.
const SVG_NS = document.getElementById("room").namespaceURI;

function svgEl(name, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text !== null) el.textContent = text;
  return el;
}

const BOOK_COLOURS = [
  "#7a2e3e", "#2e5e6e", "#8f7434", "#3e5e3a", "#5d3a6e",
  "#96422a", "#274b73", "#6e2e4a", "#4a6e2e", "#71563a",
];

/** Three shelves of leaning, gilt-spined books inside the glass case. */
export function drawBookcaseBooks() {
  const shelf = document.getElementById("books");
  const rows = [
    { y: 196, count: 9 },
    { y: 288, count: 8 },
    { y: 380, count: 9 },
  ];
  rows.forEach((row, rowIndex) => {
    let x = 818;
    for (let i = 0; i < row.count; i++) {
      const width = 13 + ((i * 7 + rowIndex * 5) % 9);
      const height = 58 + ((i * 11 + rowIndex * 7) % 20);
      const lean = i === row.count - 1 ? -9 : 0;
      const book = svgEl("g", {
        transform: `rotate(${lean} ${x + width / 2} ${row.y})`,
      });
      book.append(
        svgEl("rect", {
          x, y: row.y - height, width, height, rx: 2,
          fill: BOOK_COLOURS[(i + rowIndex * 3) % BOOK_COLOURS.length],
        }),
        svgEl("rect", {
          x: x + 2, y: row.y - height + 8, width: width - 4, height: 3,
          fill: "#e8c87e", opacity: ".8",
        }),
        svgEl("rect", {
          x: x + 2, y: row.y - 14, width: width - 4, height: 3,
          fill: "#e8c87e", opacity: ".55",
        }),
      );
      shelf.append(book);
      x += width + 3;
    }
  });
  // The astronomy book glows faintly on the middle shelf once reachable.
  const star = svgEl("text", {
    x: 890, y: 240, "text-anchor": "middle", "font-size": "26",
    fill: "#ffe3a1", id: "astronomy-star",
  }, "✦");
  shelf.append(star);
}

/** Numerals 0-9 around the safe's little dial, drawn in the room itself. */
export function drawSafeDialNumbers() {
  const group = document.getElementById("dial-numbers");
  for (let digit = 0; digit < 10; digit++) {
    const angle = (digit / 10) * Math.PI * 2 - Math.PI / 2;
    group.append(svgEl("text", {
      x: 894 + Math.cos(angle) * 27,
      y: 488 + Math.sin(angle) * 27 + 5,
    }, String(digit)));
  }
}

// Every clickable thing in the room, with the label shown on hover.
// Rectangles are generous: a clue you cannot click is a clue wasted.
export const HOTSPOTS = [
  { id: "clock", label: "Grandfather clock — 7:24", x: 54, y: 84, w: 144, h: 404 },
  { id: "window", label: "Moonlit window", x: 224, y: 48, w: 236, h: 342 },
  { id: "painting", label: "“Three Moons” painting", x: 480, y: 58, w: 264, h: 204 },
  { id: "desk", label: "Desk & padlocked drawer", x: 436, y: 300, w: 342, h: 262 },
  { id: "bookcase", label: "Glass bookcase", x: 786, y: 90, w: 208, h: 322 },
  { id: "safe", label: "Safe — rotary dial", x: 794, y: 414, w: 200, h: 162 },
  { id: "door", label: "Vault door — keypad & chain", x: 1018, y: 60, w: 218, h: 502 },
  { id: "rug", label: "Persian rug", x: 330, y: 522, w: 640, h: 88 },
  { id: "cat", label: "Cat statue", x: 922, y: 514, w: 116, h: 102 },
];

/** Build the hotspot layer and wire each rectangle to the game's handler. */
export function buildHotspots(onHotspot) {
  const layer = document.getElementById("hotspots");
  for (const spot of HOTSPOTS) {
    const group = svgEl("g", { class: "hotspot-group" });
    const rect = svgEl("rect", {
      class: "hotspot",
      x: spot.x, y: spot.y, width: spot.w, height: spot.h, rx: 14,
      tabindex: "0", role: "button", "aria-label": spot.label,
      "data-hotspot": spot.id,
    });
    const label = svgEl("text", {
      class: "hotspot-label",
      x: spot.x + spot.w / 2,
      y: Math.max(28, spot.y - 10),
      "text-anchor": "middle",
    }, spot.label);
    rect.addEventListener("click", () => onHotspot(spot.id));
    rect.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onHotspot(spot.id);
      }
    });
    group.append(rect, label);
    layer.append(group);
  }
}

/** A burst of golden sparkles at a point in room coordinates. */
export function sparkleAt(x, y, count = 14) {
  const layer = document.getElementById("sparkles");
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const distance = 26 + (i % 4) * 13;
    const star = svgEl("text", {
      class: "sparkle",
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      "font-size": String(13 + (i % 3) * 6),
      "text-anchor": "middle",
    }, "✦");
    layer.append(star);
    setTimeout(() => star.remove(), 850);
  }
}

/** Reflect lock states onto the room: open drawer, safe, door, UV paint. */
export function paintRoomState(state) {
  document.body.classList.toggle("drawer-open", state.drawerOpen);
  document.body.classList.toggle("safe-open", state.safeOpen);
  document.body.classList.toggle("escaped", state.escaped);
  document.getElementById("drawer-padlock").style.opacity = state.drawerOpen ? "0" : "1";
  document.getElementById("bookcase-lock").style.opacity = state.bookcaseOpen ? "0" : "1";
  document.getElementById("bookcase-glass").style.opacity = state.bookcaseOpen ? ".04" : ".14";
  document.getElementById("uv-reveal").style.opacity = state.uvRevealed ? "1" : "0";
  const star = document.getElementById("astronomy-star");
  if (star) star.style.opacity = state.bookcaseOpen && !state.safeOpen ? "1" : ".25";
  for (const [chipId, label, open] of [
    ["chip-drawer", "Drawer", state.drawerOpen],
    ["chip-safe", "Safe dial", state.safeOpen],
    ["chip-door", "Vault door", state.escaped],
  ]) {
    const chip = document.getElementById(chipId);
    chip.classList.toggle("open", open);
    chip.textContent = open ? `✓ ${label} open` : `🔒 ${label}`;
  }
  const display = document.getElementById("door-keypad-display");
  display.textContent = state.escaped
    ? "OPEN"
    : state.doorCodeAccepted
      ? "2 6 8 4 ✓"
      : "· · · ·";
}
