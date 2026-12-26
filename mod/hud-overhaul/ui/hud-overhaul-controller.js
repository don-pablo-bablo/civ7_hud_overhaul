// The top bar with a controller.
//
// The game hangs its Radial Menu prompt from the middle of the top bar,
// where this mod has pills. It goes under the bar instead, and smaller.
//
// The game's button for the yields, D-pad right unless rebound, opens the
// Yields report and never reaches the pills. Here it goes to the first pill
// instead. The D-pad or left stick then moves between the pills, each
// showing its tooltip as under the mouse. Accept locks the tooltip or opens
// the diplomacy panel, as a click does, and so does the button the game's own
// tooltips inspect with (toggle-tooltip, L3), and shell-action-1 (X) opens the pill's
// screen, the Yields report for a yield.
//
// In a locked tooltip or the diplomacy panel, up and down move between the
// rows that a click works on, and accept clicks one. Left and right go to
// the next pill from a tooltip, and to the other column in the panel, where
// the shoulder buttons change tab. The right stick scrolls. Back or L3
// closes it, and Back from a pill returns to the map.
//
// While on the pills the input context is Shell, as in the game's screens:
// it has the D-pad, the right stick and X, and the map does not move.
//
// The World view answers the yields button before any listener on window
// hears it, and Detailed Map Tacks takes a quick L3 press in a listener of
// its own. So the buttons are read as they come into the game's
// ContextManager, before either.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { ContextManager } from "../../core/ui/context-manager/context-manager.js";
import { ActiveDeviceTypeChangedEventName } from "../../core/ui/input/input-events.js";
import NavTray from "../../core/ui/navigation-tray/model-navigation-tray.js";
import ViewManager from "../../core/ui/views/view-manager.js";
import { FocusManager } from "../../core/ui-next/services/focus-manager.js";
import { enabled, ENABLED_EVENT, setStyle } from "./hud-overhaul-settings.js";
import { closeTooltip, focusPill, pillActions } from "./hud-overhaul-tooltips.js";
import { closeDiplomacy, diplomacyOpen, stepDiplomacy } from "./hud-overhaul-diplomacy.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "2";
const FOCUSED = "hud-overhaul-pill-focused";
const PICKED = "hud-overhaul-row-picked";
// The locked tooltip or the diplomacy panel, and what a click works on in
// them: a group's arrow is part of its heading.
const OPEN = ".hud-overhaul-tip-pinned, .hud-overhaul-diplomacy";
const ROWS = ".hud-overhaul-tip-head-link, .hud-overhaul-tip-group, .hud-overhaul-tip-click, .hud-overhaul-tip-unit, .hud-overhaul-tip-toggle";

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

const STYLES = `
/* Its box is the top bar's, so 100% is the bar's bottom on one row or more. */
.harness .panel-radial-dock { top: 100%; transform: scale(0.7); transform-origin: 50% 0; }
.harness panel-yield-banner .panel-yield__top-bar-content yield-bar-entry.${FOCUSED} {
	background-color: rgba(229, 210, 172, 0.35) !important;
	border-color: #f2d48a !important;
	box-shadow: 0 0 ${rem(6)} ${rem(1)} rgba(242, 212, 138, 0.7);
}
.${PICKED} { background-color: rgba(229, 210, 172, 0.28) !important; border-radius: ${rem(3)}; }
`;

// The pill the controller is on, or null while it is on the map.
let current = null;

// What is open under it: its element, its scroll box, the row picked and its
// place, and what watches for a redraw. Null with nothing open.
let panel = null;

// The top bar's pills on screen, in the order they show.
function pills() {
	return [...document.querySelectorAll(".harness panel-yield-banner yield-bar-entry[tabindex]")].filter((pill) => pill.getBoundingClientRect().width > 0);
}

function go(pill) {
	current?.classList.remove(FOCUSED);
	current = pill;
	pill.classList.add(FOCUSED);
	focusPill(pill);
	FocusManager.get().setFocus(pill);
	prompts();
}

function prompts() {
	const { inspect, open } = pillActions(current);
	NavTray.clear();
	if (panel) {
		NavTray.addOrUpdateGenericClose();
		if (panel.row) NavTray.addOrUpdateGenericSelect();
	} else {
		NavTray.addOrUpdateGenericBack();
		NavTray.addOrUpdateAccept(inspect ? "LOC_INSPECT_TOOLTIP" : "LOC_GENERIC_SELECT");
	}
	if (open) NavTray.addOrUpdateShellAction1("LOC_UI_CONTENT_MGR_DETAILS_TITLE");
}

// The rows of what is open, in order. The game's engine gives the matches of
// each selector in turn, rather than in the page's order.
function rows() {
	return [...panel.root.querySelectorAll(ROWS)]
		.filter((row) => !row.classList.contains("hud-overhaul-tip-toggle") || !row.closest(".hud-overhaul-tip-group"))
		.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

function pick(row) {
	if (!panel) return;
	panel.row?.classList.remove(PICKED);
	panel.row = row ?? null;
	if (!row) return;
	panel.at = rows().indexOf(row);
	row.classList.add(PICKED);
	// Once laid out: a row just drawn has no size yet.
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			if (panel?.row == row && row.isConnected) panel.root.querySelector("fxs-scrollable")?.component?.scrollIntoView?.(row);
		}),
	);
}

// A redraw, such as a group closed or a new turn, replaces every row: the
// one in the same place is picked.
function repick() {
	if (!panel || panel.row?.isConnected) return;
	const all = rows();
	pick(all[Math.min(panel.at, all.length - 1)]);
}

// Locks the pill's tooltip or opens its panel, as a click on it does, on the
// first row under the head. Without this mod's tooltips it opens the pill's
// screen, as the game has it.
function openPanel() {
	current.dispatchEvent(new CustomEvent("action-activate", { bubbles: false, cancelable: true, detail: { x: 0, y: 0 } }));
	const root = current && document.querySelector(OPEN);
	if (!root) return;
	const watcher = new MutationObserver(() => {
		try {
			repick();
		} catch (error) {
			console.error(`${TAG} controller: ${error}`);
		}
	});
	watcher.observe(root, { childList: true, subtree: true });
	panel = { root, row: null, at: 0, watcher };
	const all = rows();
	pick(all.find((row) => !row.classList.contains("hud-overhaul-tip-head-link")) ?? all[0]);
	prompts();
}

function closePanel() {
	panel?.watcher.disconnect();
	panel = null;
	closeDiplomacy();
	closeTooltip();
}

// Closes it and stays on the pill, whose short tooltip shows again.
function backToPill() {
	closePanel();
	focusPill(current);
	prompts();
}

// Clicks the picked row. One that opens a screen or selects a unit takes the
// controller with it, so it leaves the top bar first.
function click() {
	const { row } = panel;
	if (!row) return;
	if (row.classList.contains("hud-overhaul-tip-head-link")) return openScreen();
	const press = () => row.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
	if (!row.dataset.away) return press();
	release();
	ViewManager.handleReceiveFocus();
	press();
	closePanel();
	focusPill(null);
}

function openScreen() {
	const { open } = pillActions(current);
	if (!open) return;
	leave();
	open();
}

// The row in a direction, among those in the picked one's column for up and
// down, or the nearest in the other column.
function nextRow(direction) {
	const all = rows();
	const { row } = panel;
	if (!row?.isConnected) return all[0];
	const from = row.getBoundingClientRect();
	const boxes = all.map((each) => [each, each.getBoundingClientRect()]);
	const beside = ([, box]) => box.left >= from.right || box.right <= from.left;
	if (direction == InputNavigationAction.UP || direction == InputNavigationAction.DOWN) {
		const column = boxes.filter((each) => !beside(each)).map(([each]) => each);
		return column[column.indexOf(row) + (direction == InputNavigationAction.DOWN ? 1 : -1)];
	}
	const way = direction == InputNavigationAction.RIGHT ? 1 : -1;
	const across = boxes.filter((each) => beside(each) && (each[1].left - from.left) * way > 0);
	return across.sort((a, b) => Math.abs(a[1].top - from.top) - Math.abs(b[1].top - from.top))[0]?.[0];
}

function release() {
	current.classList.remove(FOCUSED);
	current = null;
}

// Off the pills, leaving input to whatever has taken it.
function drop() {
	if (!current) return;
	release();
	closePanel();
	focusPill(null);
}

// Back to the map.
function leave() {
	if (!current) return;
	drop();
	ViewManager.handleReceiveFocus();
}

function enter() {
	const first = pills()[0];
	if (!first) return false;
	ViewManager.handleLoseFocus();
	Input.setActiveContext(InputContext.Shell);
	go(first);
	return true;
}

const middle = (pill) => {
	const box = pill.getBoundingClientRect();
	return [box.left + box.width / 2, box.top + box.height / 2, box.height];
};

// The pill in a direction: along the bar for left and right, running on to
// the next row, and the nearest on the row above or below for up and down.
function neighbour(direction) {
	const all = pills();
	const at = all.indexOf(current);
	if (at < 0) return all[0];
	if (direction == InputNavigationAction.LEFT) return all[at - 1];
	if (direction == InputNavigationAction.RIGHT) return all[at + 1];
	const way = direction == InputNavigationAction.DOWN ? 1 : direction == InputNavigationAction.UP ? -1 : 0;
	if (!way) return undefined;
	const [x, y, height] = middle(current);
	const placed = all.map((pill) => [pill, ...middle(pill)]).filter(([, , top]) => (top - y) * way > height / 2);
	const nearest = Math.min(...placed.map(([, , top]) => Math.abs(top - y)));
	const row = placed.filter(([, , top]) => Math.abs(top - y) < nearest + height / 2);
	return row.sort((a, b) => Math.abs(a[1] - x) - Math.abs(b[1] - x))[0]?.[0];
}

function consume(event) {
	event.preventDefault();
	event.stopPropagation();
}

function onNavigate(event) {
	try {
		if (!current) return;
		consume(event);
		if (event.detail.status != InputActionStatuses.FINISH) return;
		const direction = event.detail.navigation;
		const tab = [InputNavigationAction.PREVIOUS, InputNavigationAction.NEXT].indexOf(direction);
		if (diplomacyOpen() && tab >= 0) {
			stepDiplomacy(tab ? 1 : -1);
			pick(rows()[0]);
			prompts();
			return;
		}
		const upDown = direction == InputNavigationAction.UP || direction == InputNavigationAction.DOWN;
		if (panel && (upDown || diplomacyOpen())) {
			const row = nextRow(direction);
			if (row) pick(row);
			return;
		}
		const next = neighbour(direction);
		if (!next) return;
		closePanel();
		go(next);
	} catch (error) {
		console.error(`${TAG} controller: ${error}`);
	}
}

// The game's older tooltips turn off and on with each toggle-tooltip, in a
// listener on the engine that cannot be stopped (tooltip-controller.js). A
// second one, kept from everything else, turns them back on.
let echo = false;
function undoToggle() {
	setTimeout(() => {
		echo = true;
		engine.trigger("InputAction", "toggle-tooltip", InputActionStatuses.FINISH, 0, 0);
		echo = false;
	}, 0);
}

// Reads a button before the rest of the game. Returns whether it is used up.
function onButton(event) {
	const { name, status } = event.detail;
	const done = status == InputActionStatuses.FINISH;
	if (name == "toggle-tooltip" && echo) return true;
	if (!current) {
		if (name != "navigate-yields" || !done) return false;
		if (!enabled() || !ContextManager.isEmpty || ViewManager.current.getName() != "World") return false;
		return enter();
	}
	switch (name) {
		case "toggle-tooltip":
			if (!done) return true;
			undoToggle();
			if (panel) backToPill();
			else openPanel();
			return true;
		case "accept":
			// The press goes on to the pill, for its sound.
			if (!done) return !!panel;
			if (panel) click();
			else openPanel();
			return true;
		case "cancel":
			if (!done) return true;
			if (panel) backToPill();
			else leave();
			return true;
		case "shell-action-1":
			if (done) openScreen();
			return true;
		case "sys-menu":
			// The pause menu opens over the map.
			if (done) leave();
			return false;
	}
	return false;
}

function readButtons() {
	const handleInput = ContextManager.handleInput;
	ContextManager.handleInput = function (event) {
		try {
			if (event?.type == "engine-input" && onButton(event)) return false;
		} catch (error) {
			console.error(`${TAG} controller: ${error}`);
		}
		return handleInput.call(this, event);
	};
}

// Something else has changed the input context, such as a unit selected: the
// focus goes, as when the map gets it back, but the context stays.
function onContext(data) {
	if (!current || data.newContext == InputContext.Shell) return;
	drop();
	if (!ContextManager.isEmpty) return;
	FocusManager.get().clearFocus();
	ViewManager.getHarness()?.classList.add("trigger-nav-help");
	window.dispatchEvent(new CustomEvent("ui-show-plot-vfx", { bubbles: false }));
}

try {
	setStyle("hud-overhaul-controller", STYLES);
	readButtons();
	window.addEventListener("navigate-input", onNavigate, true);
	// The mouse taken up, or the mod turned off.
	window.addEventListener(ActiveDeviceTypeChangedEventName, (event) => !event.detail.gamepadActive && leave());
	window.addEventListener(ENABLED_EVENT, () => !enabled() && leave());
	// A screen opened over the map, or the HUD rebuilt for another view.
	window.addEventListener("focus", () => current && !ContextManager.isEmpty && drop(), true);
	window.addEventListener("view-changed", drop);
	engine.on("InputContextChanged", onContext);
	console.error(`${TAG} controller loaded, civ7lab:build controller ${BUILD}`);
} catch (error) {
	console.error(`${TAG} controller: ${error}`);
}
