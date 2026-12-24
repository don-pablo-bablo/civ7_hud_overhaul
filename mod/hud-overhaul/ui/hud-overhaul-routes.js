// The trade routes the game projects from your settlements, for the top
// bar's trade pill and tooltip, and for Pablo's Trade Screen.
//
// The routes are the commerce screen's (populateTradeRoutes in
// commerce-screen-model.js), sorted by status into active, available and not.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { routesTo } from "./hud-overhaul-commerce.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "1";

// A leader's portrait, or a city-state's type, as the diplomacy screen
// shows it, or "" if neither is found.
export function portrait(other) {
	if (other.isMinor) {
		const type = GameInfo.CityStateTypes.lookup(other.getCityStateCityStateType?.())?.CityStateType;
		return type ? UI.getIconURL(`CITY_STATE_${type}`) : "";
	}
	const leader = GameInfo.Leaders.lookup(other.leaderType)?.LeaderType;
	return leader ? UI.getIconURL(leader, "LEADER") : "";
}

// Why a route cannot start, for each status that stops one, in the order
// shown. The capacity status shows only once the limit is reached, as the
// commerce screen has it.
const REASONS = ["AT_WAR", "NEED_MORE_FRIENDSHIP", "DISTANCE", "NO_URBAN_SEA_ROUTE", "OVER_OCEAN"];

// { active, available, unavailable }, each a list of routes: { city, town,
// capital, owner, leader, portrait, cityState, sea, from, resources:
// [{ type, name, icon }], gold, reasons, location }, `reasons` from REASONS. For a city-state,
// `portrait` is its type's icon. `from` is your settlement nearest it, `location` where the
// other settlement is, `gold` what the route pays its owner.
// Routes that would bring no resources are left out, as the commerce screen
// leaves them out.
//
// The game takes about half a second to project the routes on a big map, so
// the lists are kept until one of STALE happens. The lists are shared: read
// them, never change them.
export function tradeRoutes(player) {
	if (kept?.player !== player.id) kept = { player: player.id, lists: projectRoutes(player) };
	return kept.lists;
}

// The lists tradeRoutes last made, and whose they are, or null.
let kept = null;

function projectRoutes(player) {
	const lists = { active: [], available: [], unavailable: [] };
	const trade = player.Trade;
	if (!trade) return lists;
	const status = TradeRouteStatus;
	const options = TradeRouteSearchOptions.INCLUDE_FAILED + TradeRouteSearchOptions.EXTENDED_STATUS;
	// Your routes to each owner, counted once per owner, not once per route.
	const counts = new Map();
	for (const route of trade.projectPossibleTradeRoutes(options) ?? []) {
		const has = (name) => route.status?.includes(status[name]) ?? false;
		if (has("NO_RESOURCES")) continue;
		const city = Cities.get(route.targetCityId);
		const from = Cities.get(route.nearestCityId);
		const owner = city ? Players.get(city.owner) : null;
		if (!city || !owner) continue;
		const resources = [];
		for (const payload of route.importPayloads ?? []) {
			const info = GameInfo.Resources.lookup(payload.uniqueResource?.resource);
			if (info) resources.push({ type: info.ResourceType, name: Locale.compose(info.Name), icon: UI.getIconURL(info.ResourceType) });
		}
		const gold = (route.exportYields ?? []).filter((y) => y.yieldType == YieldTypes.YIELD_GOLD).reduce((sum, y) => sum + y.amount, 0);
		if (!counts.has(city.owner)) counts.set(city.owner, routesTo(player, city.owner));
		const atLimit = counts.get(city.owner) >= trade.getTradeCapacityFromPlayer(city.owner);
		const reasons = REASONS.filter((name) => has(name) && (name != "NEED_MORE_FRIENDSHIP" || atLimit));
		const entry = {
			city: Locale.compose(city.name),
			town: city.isTown,
			capital: city.isCapital,
			owner: city.owner,
			leader: Locale.compose(owner.name),
			portrait: portrait(owner),
			cityState: owner.isMinor,
			sea: route.domain != DomainType.DOMAIN_LAND,
			from: from ? Locale.compose(from.name) : "",
			location: city.location,
			resources,
			gold,
			reasons,
		};
		if (has("ALREADY_EXISTS")) lists.active.push(entry);
		else if (has("SUCCESS")) lists.available.push(entry);
		else lists.unavailable.push(entry);
	}
	const order = (a, b) => b.resources.length - a.resources.length || a.city.localeCompare(b.city);
	for (const list of Object.values(lists)) list.sort(order);
	return lists;
}

// What changes the routes or their limits: routes starting and ending,
// meeting a leader or a city-state, relationships, war and peace, and
// diplomatic actions such as a rival's sabotage, which cuts the limit.
// Techs, civics and age changes come in at the turn's start.
export const ROUTE_EVENTS = [
	"PlayerTurnActivated",
	"TradeRouteAddedToMap",
	"TradeRouteRemovedFromMap",
	"TradeRouteChanged",
	"DiplomacyMeet",
	"DiplomacyMeetMajors",
	"DiplomacyRelationshipChanged",
	"DiplomacyRelationshipLevelChanged",
	"DiplomacyDeclareWar",
	"DiplomacyMakePeace",
	"DiplomacyEventStarted",
	"DiplomacyEventEnded",
];

// What makes the kept routes stale: all of ROUTE_EVENTS, and settlements
// founded, lost or traded, which add or take away routes' ends.
const STALE = [...ROUTE_EVENTS, "CityAddedToMap", "CityRemovedFromMap", "CityTransfered"];

try {
	for (const event of STALE) engine.on(event, () => (kept = null));
	console.error(`${TAG} routes loaded, civ7lab:build routes ${BUILD}`);
} catch (error) {
	console.error(`${TAG} routes: ${error}`);
}
