// Opens the commerce screen on one of its tabs, for the resources, trade
// and treasure pills and their tooltips. The screen takes no tab to open on,
// so its tab button is sent the left click the game's own input sends. Also
// counts your trade routes to a leader or city-state, for the trade and
// city-states pills.
//
// It is its own file so that no pill script imports another: a pill
// registers when its script first runs, and the top bar shows the mod pills
// in that order, which is the modinfo's.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root.

import { ContextManager } from "../../core/ui/context-manager/context-manager.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "3";
const SCREEN = "screen-resource-allocation";

// The commerce screen's tabs, by their title.
export const COMMERCE_TABS = {
	resources: "LOC_UI_RESOURCE_ALLOCATION_TITLE",
	trade: "LOC_COMMERCE_TRADE_ROUTE_TAB",
	treasure: "LOC_RESOURCECLASS_TREASURE_NAME",
};

// Opens the commerce screen on a tab from COMMERCE_TABS. The screen draws
// its tabs a few frames after it opens, so this looks for them each frame
// for up to half a second.
export function openCommerce(tab) {
	ContextManager.push(SCREEN, { singleton: true, createMouseGuard: true });
	if (!tab || tab == COMMERCE_TABS.resources) return;
	const title = Locale.compose(tab);
	let frames = 30;
	const find = () => {
		try {
			const screen = document.querySelector(SCREEN);
			const button = [...(screen?.querySelectorAll('[data-activatable][name="TabListItem"]') ?? [])].find(
				(el) => el.textContent.includes(tab) || el.textContent.includes(title),
			);
			if (button) {
				const detail = { name: "mousebutton-left", status: InputActionStatuses.FINISH, x: 0, y: 0 };
				button.dispatchEvent(new CustomEvent("engine-input", { bubbles: true, cancelable: true, detail }));
				return;
			}
			if (--frames > 0) requestAnimationFrame(find);
		} catch (error) {
			console.error(`${TAG} commerce: cannot open the ${tab} tab: ${error}`);
		}
	};
	requestAnimationFrame(find);
}

// How many of your routes go to a leader or city-state. The game's count
// leaves out routes no Merchant started, such as the free route Tonga gets
// from a new city-state on becoming its suzerain, yet those fill the slot
// too: no Merchant can start one there. Your routes list has every route of
// yours, each with your settlement as its target and theirs as its nearest
// city. Routes other leaders start to you are theirs, so not in it.
//
// A pill asks this for every leader and city-state it lists, so the list
// is read once and its counts kept until the code running now is done.
export function routesTo(player, id) {
	const trade = player.Trade;
	if (!trade) return 0;
	return Math.max(trade.countPlayerTradeRoutesTo(id), ownersOf(player).get(id) ?? 0);
}

// Your routes to each owner, and whose they are, or null.
let counted = null;

function ownersOf(player) {
	if (counted?.player === player.id) return counted.owners;
	const owners = new Map();
	for (const route of player.Trade.getCurrentTradeRoutes?.() ?? []) {
		const owner = route.nearestCityId?.owner;
		if (owner != null) owners.set(owner, (owners.get(owner) ?? 0) + 1);
	}
	counted = { player: player.id, owners };
	Promise.resolve().then(() => (counted = null));
	return owners;
}

console.error(`${TAG} commerce loaded, civ7lab:build commerce ${BUILD}`);
