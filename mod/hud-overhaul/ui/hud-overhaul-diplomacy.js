// The diplomacy panel: a window over the map with a tab each for the
// city-states and independents, the relationships with the other leaders,
// and the wars. Each tab is the locked tooltip of its top bar pill, from
// hud-overhaul-tooltips.js, with the room to show it in two columns. A
// click on one of the three pills opens it on that pill's tab. Clicking a
// row closes it and opens that leader's or city-state's diplomacy screen;
// the close button, Escape or a click outside it closes it too.
//
// Each tab's groups have a column of their own (DIPLOMACY_TABS in
// hud-overhaul-tooltips.js), so closing one does not move the others. The
// content scrolls in the game's own scroll box, which takes the mouse wheel
// anywhere over it.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { enabled, ENABLED_EVENT, setStyle } from "./hud-overhaul-settings.js";
import { controllerOnBar, DIPLOMACY_TABS, onGroupToggle, onLeave, setDiplomacyPanel } from "./hud-overhaul-tooltips.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "4";
const PANEL = "hud-overhaul-diplomacy";

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

// px at 1080p.
const WIDTH = 1152;
const HEIGHT = 828;
const GUTTER = 36;

const styles = () => `
.${PANEL}-guard { position: absolute; top: 0; right: 0; bottom: 0; left: 0; z-index: 90; pointer-events: auto; background-color: rgba(0, 0, 0, 0.35); }
.${PANEL} {
	position: absolute;
	z-index: 91;
	left: 50%;
	top: 50%;
	width: ${rem(WIDTH)};
	height: ${rem(HEIGHT)};
	transform: translate(-50%, -50%);
	display: flex;
	flex-direction: column;
	background-color: rgba(18, 20, 26, 0.97);
	border: ${rem(1)} solid #8c7e62;
	border-radius: ${rem(4)};
	pointer-events: auto;
}
.${PANEL}-title { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: ${rem(9)} ${rem(14)} ${rem(4)}; }
.${PANEL}-close { cursor: pointer; padding: ${rem(2)} ${rem(9)}; border: ${rem(1)} solid #53565D; border-radius: ${rem(3)}; color: #e5e1d8; }
.${PANEL}-close:hover { background-color: rgba(255, 255, 255, 0.1); }
.${PANEL}-tabs { display: flex; flex-direction: row; padding: 0 ${rem(11)}; border-bottom: ${rem(1)} solid #53565D; }
.${PANEL}-tab { padding: ${rem(5)} ${rem(13)}; cursor: pointer; color: #8d97a6; border-bottom: ${rem(3)} solid transparent; }
.${PANEL}-tab:hover { color: #e5d2ac; }
.${PANEL}-tab.${PANEL}-on { color: #e5d2ac; border-bottom-color: #c8a85a; }
.${PANEL}-scroll { flex: 1 1 auto; min-height: 0; }
.${PANEL}-body { padding: ${rem(7)} ${rem(29)} ${rem(14)} ${rem(14)}; }
/* The tooltip's own widths give way to the panel's. */
.${PANEL}-body .hud-overhaul-tip { min-width: 0 !important; max-width: 100% !important; width: 100%; }
.${PANEL}-body .hud-overhaul-tip-head { display: none; }
.${PANEL}-cols { display: flex; flex-direction: row; align-items: flex-start; width: 100%; }
.${PANEL}-col { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
.${PANEL}-col + .${PANEL}-col { margin-left: ${rem(GUTTER)}; }
`;

// The panel while it is open, else null.
let open = null;

function div(className, text) {
	const el = document.createElement("div");
	if (className) el.className = className;
	if (text !== undefined) el.textContent = text;
	return el;
}

function close() {
	if (!open) return;
	open.guard.remove();
	open.root.remove();
	open = null;
}

// The current tab, its groups split between the two columns by
// DIPLOMACY_TABS: each group from its heading to the next.
function draw() {
	if (!open) return;
	const { tabs, body, tab } = open;
	tabs.innerHTML = "";
	DIPLOMACY_TABS.forEach(([icon, name], i) => {
		const el = div(`${PANEL}-tab font-title text-xs uppercase${i == tab ? ` ${PANEL}-on` : ""}`, Locale.compose(name));
		el.addEventListener("click", () => {
			open.tab = i;
			draw();
		});
		tabs.append(el);
	});
	body.innerHTML = "";
	const [, , panel, left] = DIPLOMACY_TABS[tab];
	const box = panel(true);
	const columns = div(`${PANEL}-cols`);
	const first = div(`${PANEL}-col`);
	const second = div(`${PANEL}-col`);
	columns.append(first, second);
	let into = first;
	for (const child of [...box.children]) {
		if (child.classList.contains("hud-overhaul-tip-head")) continue;
		// A group's heading names it; whatever comes before any heading,
		// such as a message, stays on the left.
		if (child.dataset.group) into = left.includes(child.dataset.group) ? first : second;
		into.append(child);
	}
	box.innerHTML = "";
	box.append(columns);
	body.append(box);
}

// Opens the panel on the tab for a pill's data-icon, or the first.
function show(icon) {
	if (!enabled()) return;
	const tab = Math.max(0, DIPLOMACY_TABS.findIndex(([each]) => each == icon));
	if (open) {
		open.tab = tab;
		draw();
		return;
	}
	const guard = div(`${PANEL}-guard`);
	guard.addEventListener("click", close);
	const root = div(PANEL);
	const title = div(`${PANEL}-title`);
	title.append(div("font-title text-sm uppercase text-gradient-secondary", Locale.compose("LOC_PEDIA_DIPLOMACY_TITLE")));
	const closeButton = div(`${PANEL}-close font-body text-sm`, "X");
	closeButton.addEventListener("click", close);
	title.append(closeButton);
	const tabs = div(`${PANEL}-tabs`);
	const scroll = document.createElement("fxs-scrollable");
	scroll.setAttribute("handle-gamepad-pan", "true");
	scroll.classList.add(`${PANEL}-scroll`);
	const body = div(`${PANEL}-body`);
	scroll.append(body);
	root.append(title, tabs, scroll);
	document.body.append(guard, root);
	open = { guard, root, tabs, body, tab };
	draw();
	// With a controller, the right stick scrolls it from the focused pill.
	const pill = document.activeElement?.closest?.("yield-bar-entry");
	if (pill) requestAnimationFrame(() => scroll.component?.setEngineInputProxy?.(pill));
}

// For a controller on the top bar (hud-overhaul-controller.js): whether the
// panel is open, closing it, and the tab before or after.
export const diplomacyOpen = () => !!open;
export const closeDiplomacy = close;
export function stepDiplomacy(by) {
	if (!open) return;
	open.tab = Math.max(0, Math.min(DIPLOMACY_TABS.length - 1, open.tab + by));
	draw();
}

// Escape closes it, or the controller's back when it is not on the top bar:
// hud-overhaul-controller.js has the buttons then.
function onInput(event) {
	try {
		if (!open || controllerOnBar() || event.detail.status != InputActionStatuses.FINISH || !event.isCancelInput?.()) return;
		event.preventDefault();
		event.stopPropagation();
		close();
	} catch (error) {
		console.error(`${TAG} diplomacy: ${error}`);
	}
}

try {
	setStyle(PANEL, styles());
	setDiplomacyPanel(show);
	onGroupToggle(draw);
	onLeave(close);
	window.addEventListener("engine-input", onInput, true);
	// The mod's switch closes it.
	window.addEventListener(ENABLED_EVENT, () => !enabled() && close());
	console.error(`${TAG} diplomacy loaded, civ7lab:build diplomacy ${BUILD}`);
} catch (error) {
	console.error(`${TAG} diplomacy: ${error}`);
}
