// Trade routes in the top bar: a pill with the routes in use against the
// limit, "2/5", as Civilization VI showed them. Its tooltip has each route
// with the resources it brings, each leader's routes against that leader's
// limit, the numbers the leader ribbon shows on hover, and the settlements
// a route could go to now, or why not. It shows from the start of the game,
// 0/0 until a leader is met.
//
// The routes themselves come from hud-overhaul-routes.js.
//
// The limit is per leader, so the total is the sum over the leaders met.
//
// It goes in the slot the top bar keeps for mods, through ModdingRegistry,
// as hud-overhaul-treasure.js does. It is the game's yield-bar-entry, so it is
// styled as the other pills, but its text is a span of its own: the entry
// writes a "+" before a single number.
//
// An option in Options > Add-ons turns it off.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { ModdingRegistry } from "../../core/ui/modding-registry-handler/modding-registry-handler.js";
import { COMMERCE_TABS, openCommerce, routesTo } from "./hud-overhaul-commerce.js";
import { portrait, ROUTE_EVENTS } from "./hud-overhaul-routes.js";
import { addOptions, onEngineEvents, OPTION_GROUPS, readSettings, setStyle, writeSetting } from "./hud-overhaul-settings.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "26";
const COMPONENT = "hud-overhaul-trade";
const ENTRY = "hud-overhaul-trade-entry";
const TEXT = "hud-overhaul-trade-text";

const STYLES = `
${COMPONENT} { display: flex; }
${COMPONENT}.hud-overhaul-off { display: none; }
.${ENTRY} { color: rgb(220, 212, 196); }
.${TEXT} { white-space: nowrap; }
`;

// The pill's data-icon, which hud-overhaul-tooltips.js finds it by.
export const ICON = "YIELD_TRADES";

// [name, routes to them, their limit, their icon, city-state] for each
// major leader and city-state met. A city-state goes by its settlement's
// name, as players know it, not its people's. The icon is a leader's portrait, or a
// city-state's type, as the diplomacy screen shows it. A city-state takes
// one route; an independent power, before it becomes a city-state, takes
// none. hud-overhaul-tooltips.js lists them too.
export function partners(player) {
	const list = [];
	for (const other of Players.getAlive()) {
		if (!(other.isMajor || other.isMinor) || other.id == player.id || !player.Diplomacy?.hasMet(other.id)) continue;
		const capital = other.isMinor ? other.Cities?.getCapital?.() : null;
		list.push([
			Locale.compose(capital ? capital.name : other.name),
			routesTo(player, other.id),
			player.Trade.getTradeCapacityFromPlayer(other.id),
			portrait(other),
			other.isMinor,
		]);
	}
	return list;
}

// Why a route cannot start, in words, for each of the reasons
// hud-overhaul-routes.js gives.
const REASONS = {
	AT_WAR: "LOC_HUD_OVERHAUL_TIP_TRADE_AT_WAR",
	NEED_MORE_FRIENDSHIP: "LOC_HUD_OVERHAUL_TIP_TRADE_AT_LIMIT",
	DISTANCE: "LOC_HUD_OVERHAUL_TIP_TRADE_TOO_FAR",
	NO_URBAN_SEA_ROUTE: "LOC_HUD_OVERHAUL_TIP_TRADE_NO_SEA_ROUTE",
	OVER_OCEAN: "LOC_HUD_OVERHAUL_TIP_TRADE_OVER_OCEAN",
};
export const routeReasons = (route) => route.reasons.map((name) => Locale.compose(REASONS[name])).join(", ");

// How many Merchants the player has, the units that start routes.
export function merchants(player) {
	const unit = GameInfo.Units.lookup("UNIT_MERCHANT");
	return unit && player.Units ? player.Units.getNumUnitsOfType(unit.$hash) : 0;
}

// Each one on screen, for the option to update at once.
const attached = new Set();

class Trade extends Component {
	entry = null;
	text = null;
	onUpdate = () => {
		try {
			this.update();
		} catch (error) {
			console.error(`${TAG} trade: ${error}`);
		}
	};

	onAttach() {
		super.onAttach();
		// hud-overhaul-rows.js moves the pill into its place, which attaches it
		// again; it keeps the entry it has.
		if (!this.entry) {
			this.entry = document.createElement("yield-bar-entry");
			this.entry.dataset.icon = ICON;
			this.entry.classList.add(ENTRY);
			// Clicked, it opens the commerce screen's trade routes tab.
			this.entry.addEventListener("action-activate", () => openCommerce(COMMERCE_TABS.trade));
			this.text = document.createElement("span");
			this.text.classList.add(TEXT);
			this.entry.appendChild(this.text);
			this.Root.appendChild(this.entry);
		}
		attached.add(this);
		this.onUpdate();
		// In case the game draws the entry after this frame.
		requestAnimationFrame(this.onUpdate);
		this.stopEvents = onEngineEvents(ROUTE_EVENTS, this.onUpdate, ["PlayerTurnActivated"]);
	}

	onDetach() {
		this.stopEvents?.();
		attached.delete(this);
		super.onDetach();
	}

	update() {
		// The game's entry adds its icon's colour class from a list that
		// lacks this one, so it adds the class "undefined".
		this.entry.classList.remove("undefined");
		// The game draws the entry's icon and its own empty text after this
		// adds its text, and the game's UI ignores CSS order, so the text is
		// moved back to the end.
		if (this.entry.lastChild !== this.text) this.entry.appendChild(this.text);
		const player = Players.get(GameContext.localObserverID);
		const on = enabled() && !!player?.Trade;
		this.Root.classList.toggle("hud-overhaul-off", !on);
		if (!on) return;
		const list = partners(player);
		const used = list.reduce((sum, [, routes]) => sum + routes, 0);
		const limit = list.reduce((sum, [, , cap]) => sum + cap, 0);
		this.text.textContent = Locale.compose("LOC_HUD_OVERHAUL_TRADE_COUNT", used, limit);
		const lines = list.map(([name, routes, cap]) => Locale.compose("LOC_HUD_OVERHAUL_TRADE_LINE", name, routes, cap));
		this.entry.dataset.tooltipContent = [Locale.compose("LOC_HUD_OVERHAUL_TRADE_TITLE"), ...lines].join("[N]");
	}
}

function enabled() {
	return readSettings().tradeRoutes !== false;
}

function addOption() {
	return addOptions(OPTION_GROUPS.TOP_BAR, (OptionType) => [
		{
			type: OptionType.Checkbox,
			id: "hud-overhaul-option-trade",
			label: "LOC_COMMERCE_TRADE_ROUTES_TITLE",
			description: "LOC_HUD_OVERHAUL_OPTION_TRADE_DESCRIPTION",
			initListener: (info) => {
				info.currentValue = enabled();
			},
			updateListener: (info, value) => {
				info.currentValue = !!value;
				try {
					writeSetting("tradeRoutes", !!value);
				} catch (error) {
					console.error(`${TAG} trade: cannot save setting: ${error}`);
				}
				for (const pill of attached) pill.onUpdate();
			},
		},
	], "trade");
}

try {
	setStyle("hud-overhaul-trade", STYLES);
	Controls.define(COMPONENT, { createInstance: Trade });
	ModdingRegistry.add({ parentID: "panel-yield-banner", componentTag: COMPONENT, modSlot: "yield-banner-mod-slot" });
	// A top bar already on screen has asked for its mod elements before this
	// loaded, so it gets one now. Later ones ask for themselves.
	const slot = document.getElementById("yield-banner-mod-slot");
	if (slot && !slot.querySelector(COMPONENT)) slot.appendChild(document.createElement(COMPONENT));
	addOption().catch((error) => console.error(`${TAG} trade: option not added: ${error}`));
	console.error(`${TAG} trade loaded, civ7lab:build trade ${BUILD}`);
} catch (error) {
	console.error(`${TAG} trade: ${error}`);
}
