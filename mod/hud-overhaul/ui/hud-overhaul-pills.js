// Coloured pills behind the yields in the top bar: each yield-bar-entry gets
// a rounded plate tinted with its yield's colour.
//
// In game this module adds its stylesheet to <head>, where it outlives the
// HUD rebuilds. In the browser mock it adds nothing on import; `render` draws a fixture's
// captured top bar instead.
//
// The game colours each yield's text with a pale tint (text-yield-gold and
// so on). Those tints sit too close together to tell pills apart, so the
// pills use stronger versions of the same hues, and the text keeps the
// game's own colour.
//
// Sizes are rem (1rem = 18px at 1080p), so the pills scale with the UI.
//
// BZ Map Trix has an option for pills of its own, keyed on a class on
// <body>, whose rules outrank a plain one here. Each pill's rule names the
// harness and the bar's content, which outranks them, and sets the game's
// text colour back (core/ui/themes/default/default.css), which Map Trix
// turns grey.
//
// Chronicles & Myths' Legacy, Glory and Mythic, which hud-overhaul-rows.js
// moves into the bar's mods' slot, are drawn as pills too, tinted from their
// own text colours, with their own icons at 20px rather than 36px.

import { enabled, onTextSize, setStyle, textOffset } from "./hud-overhaul-settings.js";
import { FULL } from "./hud-overhaul-edition.js";

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

// [class, pill colour as r, g, b, the game's text colour]. The game's own
// classes come first, with their text colour. The
// rest are this mod's pills, each named for its script: trade routes are
// grey, as the settlement count is, and happiness levels take the happiness
// yield's colour.
export const PILLS = [
	["text-yield-gold", "212, 160, 23", "#d9c8ad"],
	["text-yield-science", "59, 143, 217", "#98b5d9"],
	["text-yield-culture", "155, 89, 208", "#bfa3d9"],
	["text-yield-happiness", "224, 138, 46", "#d9b198"],
	["text-yield-influence", "63, 179, 154", "#add9c1"],
	["text-secondary", "150, 140, 120", "#e5d2ac"],
	["hud-overhaul-yield-food", "96, 168, 56"],
	["hud-overhaul-yield-production", "184, 104, 52"],
	["hud-overhaul-treasure-entry", "196, 150, 60"],
	["hud-overhaul-trade-entry", "150, 140, 120"],
	["hud-overhaul-happiness-entry", "224, 138, 46"],
	["hud-overhaul-victories-entry", "170, 150, 100"],
	["hud-overhaul-resources-entry", "120, 150, 110"],
	["hud-overhaul-greatworks-entry", "150, 110, 170"],
	["hud-overhaul-religion-entry", "200, 185, 140"],
	["hud-overhaul-citystates-entry", "60, 160, 190"],
	["hud-overhaul-leaders-entry", "150, 125, 200"],
	["hud-overhaul-wars-entry", "190, 75, 65"],
	["hud-overhaul-units-entry", "225, 195, 150"],
];

// Chronicles & Myths' pills: [class, pill colour as r, g, b].
const CHRONICLES = [
	["cm-banner__entry--legacy", "200, 170, 110"],
	["cm-banner__entry--glory", "230, 180, 50"],
	["cm-banner__entry--mythic", "160, 120, 230"],
];

// Sizes that hold text grow by offset, the px the player's text size adds
// (textOffset in hud-overhaul-settings.js).
export function styles(offset = 0) {
	const grow = (px) => rem(px + offset);
	const pill = (cls) => `.harness panel-yield-banner .panel-yield__top-bar-content yield-bar-entry.${cls}`;
	return `
panel-yield-banner yield-bar-entry,
${PILLS.map(([cls]) => pill(cls)).join(",\n")} {
	height: ${grow(24)};
	/* Rounded ends leave room between pills, so 1px is gap enough. */
	margin: ${rem(4)} ${rem(0.5)};
	padding: 0 ${rem(7)} 0 ${rem(2)};
	border-radius: ${grow(12)};
	border: ${rem(1)} solid transparent;
}
/* The bar's content is named to outrank the game's size class. */
panel-yield-banner .panel-yield__top-bar-content yield-bar-entry img {
	width: ${grow(19)};
	height: ${grow(19)};
}
${PILLS.map(
	([cls, rgb, text]) => `${pill(cls)} {
	background-color: rgba(${rgb}, 0.22);
	border-color: rgba(${rgb}, 0.55);${text ? `\n\tcolor: ${text};` : ""}
}
${pill(cls)}:hover {
	background-color: rgba(${rgb}, 0.4);
}`,
).join("\n")}
/* Chronicles & Myths' pills, as tall as the yields' and with the same text
   size: 15px where HUD Overhaul sets the bar's text (hud-overhaul-layout.js),
   the game's 18px in the top bar mod. Their own spacing goes. */
.harness panel-yield-banner .panel-yield__top-bar-content #yield-banner-mod-slot .cm-banner__entry {
	height: ${grow(24)};
	margin: ${rem(4)} ${rem(0.5)};
	padding: 0 ${rem(8)} 0 ${rem(4)};
	border-radius: ${grow(12)};
	border: ${rem(1)} solid transparent;
	font-size: ${grow(FULL ? 15 : 18)};
}
.harness panel-yield-banner .panel-yield__top-bar-content #yield-banner-mod-slot .cm-banner__icon {
	width: ${grow(20)};
	height: ${grow(20)};
	margin: 0 ${rem(3)} 0 0;
}
${CHRONICLES.map(([cls, rgb]) => {
	const entry = `.harness panel-yield-banner .panel-yield__top-bar-content #yield-banner-mod-slot .${cls}`;
	return `${entry} {
	background-color: rgba(${rgb}, 0.22);
	border-color: rgba(${rgb}, 0.55);
}
${entry}:hover {
	background-color: rgba(${rgb}, 0.4);
}`;
}).join("\n")}
`;
}

// At Small, for the mock.
export const STYLES = styles();

// Mock only: a fixture is { label, html }, html being a top bar's
// .panel-yield__top-bar-content captured from the game.
export function render(fixture) {
	const frame = document.createElement("div");
	frame.className = "harness";
	const banner = document.createElement("panel-yield-banner");
	banner.className = "hud-overhaul-mock-bar";
	banner.innerHTML = fixture.html;
	frame.append(banner);
	return frame;
}

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "25";

function apply() {
	setStyle("hud-overhaul-pills", styles(textOffset()));
}

// The game's yield pills read their per-turn value with parseInt
// (yield-bar-entry in base-standard/ui/diplo-ribbon/panel-yield-banner.js),
// so +26.9 shows as +26 while the tooltips round it to +27. Each pill's value
// is rounded instead, while the mod is on. The stored amount, such as the
// influence balance, stays as the game has it: the game counts only whole
// points of it. The game defines the pills after this script loads, so it
// tries again every half second until they are defined, for a minute at
// most.
function roundValues(tries = 120) {
	const entry = Controls.getDefinition?.("yield-bar-entry")?.createInstance?.prototype;
	if (!entry?.onAttributeChanged) {
		if (tries > 0) setTimeout(() => roundValues(tries - 1), 500);
		else console.error(`${TAG} pills: yield-bar-entry not found, values not rounded`);
		return;
	}
	const original = entry.onAttributeChanged;
	entry.onAttributeChanged = function (name, oldValue, newValue) {
		original.call(this, name, oldValue, newValue);
		if (name != "data-value" || !enabled()) return;
		const value = Math.round(parseFloat(newValue));
		if (isNaN(value) || value == this.value) return;
		this.value = value;
		this.updateValueText();
	};
	// Pills already drawn round now; later ones as they get their values.
	for (const pill of document.querySelectorAll("yield-bar-entry[data-value]")) {
		const component = pill._component;
		if (component instanceof Object && "value" in component) entry.onAttributeChanged.call(component, "data-value", null, pill.dataset.value);
	}
}

if (typeof engine !== "undefined") {
	try {
		apply();
		onTextSize(apply);
		roundValues();
		console.error(`${TAG} pills loaded, civ7lab:build pills ${BUILD}`);
	} catch (error) {
		console.error(`${TAG} pills: ${error}`);
	}
}
