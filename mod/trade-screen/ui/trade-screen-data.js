// What the trade screen shows, read from the game as plain data for
// trade-screen-render.js, and the orders that assign a resource and take it
// back, as the game's own commerce screen sends them
// (commerce-screen-model.js).
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root.

import { routesTo } from "./hud-overhaul-commerce.js";
import { portrait, tradeRoutes } from "./hud-overhaul-routes.js";
import { FOCUSES, GDP, UNITS, addGain, addSums, advisorsIn, plan, raise, reasonsIn, shown, together, withHappiness, worth } from "./trade-screen-focus.js";

const NO_OFF_MAP = -1;
const EVERYWHERE = ["RESOURCECLASS_EMPIRE", "RESOURCECLASS_TREASURE"];
// The order the classes show in; any other goes before the empire's.
const CLASS_ORDER = ["RESOURCECLASS_CITY", "RESOURCECLASS_BONUS", "RESOURCECLASS_FACTORY", null, "RESOURCECLASS_TREASURE", "RESOURCECLASS_EMPIRE"];
// A factory shows on its own, see factoryOf.
const BUILT = ["BUILDING_RAIL_STATION", "BUILDING_PORT"];

const me = () => Players.get(GameContext.localPlayerID);
const keyOf = (copy) => `${copy.isOffMap ? "off" : "map"}${copy.value}`;
const classRank = (type) => {
	const at = CLASS_ORDER.indexOf(type);
	return at < 0 ? CLASS_ORDER.indexOf(null) : at;
};

export const isLocked = () => me()?.Resources?.isResourceAssignmentLocked() ?? true;

// Your settlements, the capital first, then cities, then towns.
function cities() {
	const rank = (city) => (city.isCapital ? 0 : city.isTown ? 2 : 1);
	return [...(me()?.Cities?.getCities() ?? [])]
		.filter((city) => city.Resources)
		.sort((a, b) => rank(a) - rank(b) || Locale.compare(Locale.compose(a.name), Locale.compose(b.name)));
}

const cityOf = (id) => cities().find((city) => city.id.id == id);

// Every copy of a resource you have: { key, value, isOffMap, type, owner,
// city }, `owner` the player it is imported from or null, `city` the id of
// the settlement it is assigned to or null.
export function copies() {
	const player = me();
	const list = new Map();
	const add = (copy, city) => {
		const key = keyOf(copy);
		const known = list.get(key);
		if (known) {
			known.city ??= city;
			return;
		}
		const resource = copy.isOffMap ? player.Resources.getOffMapUniqueResourceFromId(copy.value)?.uniqueResource : copy.uniqueResource;
		const definition = GameInfo.Resources.lookup((resource ?? copy.uniqueResource)?.resource);
		if (!definition) return;
		const originId = copy.isOffMap ? player.Resources.getOffMapResourceOriginCity(copy.value) : Game.Resources.getOriginCity(copy.value);
		const origin = originId ? Cities.get(originId) : null;
		const owner = origin && origin.owner != player.id ? origin.owner : null;
		list.set(key, { key, value: copy.value, isOffMap: copy.isOffMap ?? false, type: definition.ResourceType, owner, from: origin?.name ?? "LOC_UI_ORIGIN_OFF_MAP", icon: origin && owner === null ? cityIcon(origin) : "", city });
	};
	for (const city of cities()) for (const copy of city.Resources.getAssignedResources()) add(copy, city.id.id);
	for (const copy of player?.Resources?.getResources() ?? []) add(copy, null);
	return [...list.values()];
}

// Copies of a resource in the order to hand out: your own first, so that an
// import, which a war can take away, is the last to be relied on.
const waiting = (type, all = copies()) => all.filter((copy) => copy.type == type && copy.city === null).sort((a, b) => (a.owner !== null) - (b.owner !== null));

// { locked, resources, settlements, partners }, as trade-screen-render.js
// draws them.
export function snapshot() {
	const all = copies();
	const resources = new Map();
	for (const copy of all) {
		if (!resources.has(copy.type)) {
			const definition = GameInfo.Resources.lookup(copy.type);
			resources.set(copy.type, {
				id: copy.type,
				name: Locale.compose(definition.Name),
				classId: definition.ResourceClassType,
				className: Locale.compose(`LOC_${definition.ResourceClassType}_NAME`),
				assignable: !EVERYWHERE.includes(definition.ResourceClassType),
				factory: definition.ResourceClassType == "RESOURCECLASS_FACTORY",
				words: wordsOf(definition),
				effect: definition.Tooltip ? Locale.stylize(definition.Tooltip) : "",
				...icons(definition),
				total: 0,
				own: 0,
				imports: {},
				origins: [],
				left: 0,
				leftImported: 0,
			});
		}
		const entry = resources.get(copy.type);
		entry.total++;
		if (copy.owner === null) entry.own++;
		else entry.imports[copy.owner] = (entry.imports[copy.owner] ?? 0) + 1;
		const origin = entry.origins.find((each) => each.from === copy.from && each.owner === copy.owner);
		if (origin) origin.count++;
		else entry.origins.push({ from: copy.from, city: Locale.compose(copy.from), icon: copy.icon, owner: copy.owner, count: 1 });
		if (copy.city === null) {
			entry.left++;
			if (copy.owner !== null) entry.leftImported++;
		}
	}
	const reached = `[STYLE:text-secondary](${Locale.compose("LOC_TRADE_SCREEN_MAX_REACHED")})[/S]`;
	for (const entry of resources.values()) entry.together = Locale.stylize(together(entry.words, entry.total, reached));
	const sorted = [...resources.values()].sort((a, b) => classRank(a.classId) - classRank(b.classId) || Locale.compare(a.name, b.name));
	return { locked: isLocked(), resources: sorted, settlements: cities().map((city) => settlement(city, all, sorted)), partners: partners() };
}

const wordsOf = (definition) => (definition.Tooltip ? Locale.compose(definition.Tooltip) : "");

function icons(definition) {
	return { icon: UI.getIconURL(definition.ResourceType), badge: UI.getIconURL(definition.ResourceClassType) };
}

function settlement(city, all, resources) {
	const here = all.filter((copy) => copy.city === city.id.id);
	const type = city.isCapital ? "LOC_CAPITAL_SELECT_PROMOTION_CAPITAL" : city.isTown ? "LOC_CAPITAL_SELECT_PROMOTION_NONE" : "LOC_CAPITAL_SELECT_PROMOTION_CITY";
	const built = BUILT.filter((building) => GameInfo.Constructibles.lookup(building) && city.Constructibles?.hasConstructible(building, false));
	const holds = resources
		.map(({ id }) => {
			const list = here.filter((copy) => copy.type == id);
			return { id, count: list.length, imported: list.filter((copy) => copy.owner !== null).length };
		})
		.filter(({ count }) => count);
	return {
		id: city.id.id,
		town: city.isTown,
		name: Locale.compose(city.name),
		icon: cityIcon(city),
		yields: YIELDS.map((id) => ({ id, name: plainName(id), icon: UI.getIconURL(id, "YIELD"), amount: Math.round((city.Yields?.getNetYield(YieldTypes[id]) ?? 0) * 10) / 10 })),
		note: [Locale.compose(type), ...about(city), ...built.map((building) => Locale.compose(GameInfo.Constructibles.lookup(building).Name))].join(", "),
		used: city.Resources.getAssignedResources().length,
		slots: city.Resources.getAssignedResourcesCap(),
		holds,
		factory: factoryOf(city),
	};
}

// A settlement's factory, or null: { icon, makes, count, bonus }, `makes` the
// resource it makes or null while empty, `bonus` what its copies do together,
// as HTML.
function factoryOf(city) {
	if (Game.age != Game.getHash("AGE_MODERN") || !city.Resources.isTreasureConstructiblePrereqMet()) return null;
	const count = city.Resources.getNumFactoryResources();
	const definition = count > 0 ? GameInfo.Resources.lookup(city.Resources.getFactoryResource()) : null;
	return { icon: "blp:restype_factory_v2.png", makes: definition?.ResourceType ?? null, count: definition ? count : 0, bonus: definition ? factoryWords(definition, count) : "" };
}

// What `count` copies of a factory resource do together, as HTML.
function factoryWords(definition, count) {
	return Locale.stylize(factoryText(definition, count));
}

function factoryText(definition, count) {
	const reached = `[STYLE:text-secondary](${Locale.compose("LOC_TRADE_SCREEN_MAX_REACHED")})[/S]`;
	return together(wordsOf(definition), count, reached);
}

const YIELDS = [...FOCUSES, "YIELD_DIPLOMACY"];

// A town's focus, and what sets a settlement apart for resources.
function about(city) {
	const list = [];
	if (city.isTown) {
		const project = GameInfo.Projects.lookup(city.Growth?.projectType);
		list.push(project?.Name ?? "LOC_UI_FOOD_CHOOSER_FOCUS_GROWTH");
	}
	if (city.isDistantLands) list.push("LOC_PLOT_TOOLTIP_HEMISPHERE_WEST");
	if (city.Trade?.isInTradeNetwork() === false) list.push("LOC_COMMERCE_DISCONNECTED_TITLE");
	return list.map((key) => Locale.compose(key));
}

const cityIcon = (city) => (city.isCapital ? "blp:res_capital" : city.isTown ? "blp:Yield_Towns" : "blp:Yield_Cities");

// The leaders and city-states you have met, those who like you least first.
function partners() {
	const player = me();
	const diplomacy = player?.Diplomacy;
	const list = [];
	for (const other of Players.getAlive()) {
		if (!(other.isMajor || other.isMinor) || other.id == player.id || !diplomacy?.hasMet(other.id)) continue;
		const war = diplomacy.isAtWarWith(other.id);
		const ally = diplomacy.hasAllied(other.id);
		const level = diplomacy.getRelationshipEnum(other.id);
		const levels = DiplomacyPlayerRelationships;
		const standing = war
			? "LOC_PLAYER_RELATIONSHIP_AT_WAR"
			: other.isMinor
				? "LOC_CIVILIZATION_CITY_STATE_NAME"
				: ally
					? "LOC_PLAYER_RELATIONSHIP_ALLIANCE"
					: diplomacy.getRelationshipLevelName(other.id);
		const capital = other.isMinor ? other.Cities?.getCapital?.() : null;
		list.push({
			id: other.id,
			name: Locale.compose(capital ? capital.name : other.name),
			portrait: portrait(other),
			standing: Locale.compose(standing),
			hostile: war || (other.isMajor && !ally && (level == levels.PLAYER_RELATIONSHIP_HOSTILE || level == levels.PLAYER_RELATIONSHIP_UNFRIENDLY)),
			routes: routesTo(player, other.id),
			limit: player.Trade?.getTradeCapacityFromPlayer(other.id) ?? 0,
			// An ally is the last to go to war, a city-state after every leader.
			rank: war ? -Infinity : ally ? 1e6 : other.isMinor ? 1e7 : diplomacy.getRelationshipLevel(other.id),
		});
	}
	return list.sort((a, b) => a.rank - b.rank || Locale.compare(a.name, b.name));
}

const REASONS = {
	AT_WAR: "LOC_TRADE_LENS_ROUTE_TYPE_WAR",
	NEED_MORE_FRIENDSHIP: "LOC_TRADE_LENS_ROUTE_TYPE_ALLIANCE",
	DISTANCE: "LOC_TRADE_LENS_ROUTE_TYPE_OUT_OF_RANGE",
	NO_URBAN_SEA_ROUTE: "LOC_TRADE_LENS_ROUTE_TYPE_NO_URBAN_SEA_ROUTE",
	OVER_OCEAN: "LOC_TRADE_SCREEN_OVER_OCEAN",
};

// A route's resources, each once with how many it brings.
function counted(resources) {
	const list = new Map();
	for (const { type, name } of resources) {
		const definition = GameInfo.Resources.lookup(type);
		if (!list.has(type)) list.set(type, { name, count: 0, factory: definition.ResourceClassType == "RESOURCECLASS_FACTORY", words: wordsOf(definition), ...icons(definition) });
		list.get(type).count++;
	}
	return [...list.values()];
}

// Every route, `state` "free" to start, "on" or "no".
export function routes() {
	const player = me();
	if (!player?.Trade) return [];
	const { available, active, unavailable } = tradeRoutes(player);
	const entry = (state) => (route) => ({
		state,
		city: route.city,
		icon: route.capital ? "blp:res_capital" : route.town ? "blp:Yield_Towns" : "blp:Yield_Cities",
		owner: route.owner,
		leader: route.cityState ? Locale.compose("LOC_CIVILIZATION_CITY_STATE_NAME") : route.leader,
		portrait: route.portrait,
		resources: counted(route.resources),
		to: Locale.compose("LOC_COMMERCE_TRADE_DELIVERED_TO", route.from, route.sea ? "LOC_COMMERCE_TRADE_DOMAIN_SEA" : "LOC_COMMERCE_TRADE_DOMAIN_LAND"),
		why: route.reasons.map((name) => Locale.compose(REASONS[name])).join(", "),
	});
	return [...available.map(entry("free")), ...active.map(entry("on")), ...unavailable.map(entry("no"))];
}

// For each settlement, in snapshot's order, how a resource stands there:
// { id, here, free, canAdd, why, adds }. `why` is set when it can never take
// one as things are, other than for want of a copy; `adds` is what one more
// would bring, as HTML.
// With `only`, a settlement's id, just that one.
export function spots(type, only = null, all = copies()) {
	const definition = GameInfo.Resources.lookup(type);
	const locked = isLocked();
	const next = waiting(type, all);
	return cities().filter((city) => only === null || city.id.id === only).map((city) => {
		const here = all.filter((copy) => copy.type == type && copy.city === city.id.id).length;
		const free = city.Resources.getAssignedResourcesCap() - city.Resources.getAssignedResources().length;
		const canAdd = !locked && !!takes(next, city);
		return { id: city.id.id, here, free, canAdd, why: here || canAdd ? "" : blocked(definition, city), adds: adds(definition, city) };
	});
}

function blocked(definition, city) {
	if (definition.ResourceClassType == "RESOURCECLASS_CITY" && city.isTown) return Locale.compose("LOC_RESOURCE_FILTER_CITIES_ONLY");
	if (definition.ResourceClassType != "RESOURCECLASS_FACTORY") return "";
	if (!city.Resources.isTreasureConstructiblePrereqMet()) return Locale.compose("LOC_TRADE_SCREEN_NO_FACTORY");
	const made = city.Resources.getNumFactoryResources() > 0 ? GameInfo.Resources.lookup(city.Resources.getFactoryResource()) : null;
	return made && made.ResourceType != definition.ResourceType ? Locale.compose("LOC_COMMERCE_FACTORY_RESOURCES_LABEL", made.Name) : "";
}

// The first of `list` the game lets this settlement take, or undefined.
// Copies of one owner stand or fall together, except those cut off from the
// trade network, so a few tries are enough.
function takes(list, city) {
	const tried = new Set();
	for (const copy of list) {
		const origin = copy.isOffMap ? null : Game.Resources.getOriginCity(copy.value);
		const kind = `${copy.owner}/${origin?.id}`;
		if (tried.has(kind)) continue;
		if (canStart(assignArgs(copy, city.id.id))) return copy;
		tried.add(kind);
	}
	return undefined;
}

// --- What one more copy adds ---

// The game's modifiers that give a settlement yields for a resource it
// holds, by resource: [{ kind, needs, ... }], `kind` one of
//   "yield"   { yield, amount, percent, perBuilding, tag, building }
//   "toward"  { percent, building }, production towards something, the one
//             building if it is for one
//   "empire"  { yield, amount, percent }, for the whole empire, while it is
//             in a factory
//   "other"   anything else
let gains = null;
const PER_COPY = "EFFECT_CITY_ADJUST_YIELD_PER_RESOURCE";
const PER_BUILDING = "EFFECT_CITY_ADJUST_CONSTRUCTIBLE_YIELD_PER_RESOURCE";
const PER_SLOTTED = "EFFECT_ADJUST_PLAYER_YIELD_PER_SLOTTED_RESOURCE";

// What a factory resource does for units, one of UNITS.
const UNIT_EFFECTS = {
	EFFECT_CITY_ADJUST_UNIT_PRODUCTION_PER_SLOTTED_RESOURCE: ({ Domain }) => ({ DOMAIN_LAND: "UNITS_LAND", DOMAIN_SEA: "UNITS_NAVAL" })[Domain],
	EFFECT_UNIT_ADJUST_HEAL_PER_RESOURCE: () => "UNITS_HEAL",
};

// The yield a factory resource helps in a way a focus cannot count: coffee
// speeds up buildings and wonders, and tin growth.
const ALSO_EFFECTS = {
	EFFECT_CITY_ADJUST_CONSTRUCTIBLE_PRODUCTION_PER_SLOTTED_RESOURCE: "YIELD_PRODUCTION",
	EFFECT_CITY_ADJUST_GROWTH_PER_RESOURCE: "YIELD_FOOD",
};

function rowsBy(key, table) {
	const map = new Map();
	for (const row of table ?? []) {
		if (!map.has(row[key])) map.set(row[key], []);
		map.get(row[key]).push(row);
	}
	return map;
}

function readGains() {
	const args = rowsBy("ModifierId", GameInfo.ModifierArguments);
	const named = (rows) => Object.fromEntries((rows ?? []).map((row) => [row.Name, row.Value]));
	const dynamic = new Map([...GameInfo.DynamicModifiers].map((row) => [row.ModifierType, row]));
	const modifiers = new Map([...GameInfo.Modifiers].map((row) => [row.ModifierId, row]));
	const inSet = rowsBy("RequirementSetId", GameInfo.RequirementSetRequirements);
	const requirements = new Map([...GameInfo.Requirements].map((row) => [row.RequirementId, row]));
	const requirementArgs = rowsBy("RequirementId", GameInfo.RequirementArguments);
	const found = new Map();
	for (const [id, rows] of args) {
		const value = named(rows);
		if (!value.ResourceType || !GameInfo.Resources.lookup(value.ResourceType)) continue;
		const modifier = modifiers.get(id);
		const kind = dynamic.get(modifier?.ModifierType);
		// Only the resources' own modifiers are named for them: a policy or a
		// leader's bonus for a resource applies to some players only.
		if (!modifier || !kind || !id.startsWith("MOD_")) continue;
		const needs = (inSet.get(modifier.SubjectRequirementSetId) ?? []).map(({ RequirementId }) => {
			const row = requirements.get(RequirementId);
			return { type: row?.RequirementType, inverse: !!row?.Inverse, args: named(requirementArgs.get(RequirementId)) };
		});
		if (kind.CollectionType == "COLLECTION_ALL_CAPITAL_CITIES") needs.push({ type: "REQUIREMENT_CITY_IS_CAPITAL", inverse: false, args: {} });
		const perBuilding = kind.EffectType == PER_BUILDING;
		const percent = /^(true|1)$/i.test(value.PercentMultiplier ?? "");
		let entry = { kind: "other", needs };
		// The game counts these as a percentage whether or not they say so:
		// each cocoa adds 3% to the empire's happiness.
		if (kind.EffectType == PER_SLOTTED) entry = { kind: "empire", yield: value.YieldType, amount: Number(value.Amount), percent: true, needs };
		else if (perBuilding || kind.EffectType == PER_COPY) entry = { kind: "yield", yield: value.YieldType, amount: Number(value.Amount), percent, perBuilding, tag: value.Tag, building: value.ConstructibleType, needs };
		else if (/^EFFECT_(CITY_)?ADJUST_\w*PRODUCTION\w*_PER_RESOURCE/.test(kind.EffectType)) entry = { kind: "toward", percent: Number(value.Percent ?? value.Amount), building: value.BuildingType, needs };
		const units = UNIT_EFFECTS[kind.EffectType]?.(value);
		if (units) entry.units = units;
		if (ALSO_EFFECTS[kind.EffectType]) entry.also = ALSO_EFFECTS[kind.EffectType];
		found.set(value.ResourceType, [...(found.get(value.ResourceType) ?? []), entry]);
	}
	return found;
}

const CHECKS = {
	REQUIREMENT_CITY_IS_CAPITAL: (city) => city.isCapital,
	REQUIREMENT_CITY_IS_CITY: (city) => !city.isTown,
	REQUIREMENT_CITY_IS_TOWN: (city) => city.isTown,
	REQUIREMENT_CITY_HAS_BUILD_QUEUE: (city) => !city.isTown,
	REQUIREMENT_CITY_IS_DISTANT_LANDS: (city) => !!city.isDistantLands,
	REQUIREMENT_CITY_HAS_BUILDING: (city, args) => !!city.Constructibles?.hasConstructible(args.BuildingType, false),
};

const known = ({ kind, perBuilding, tag, building, needs }) =>
	kind != "other" && (!perBuilding || !!(tag || building)) && needs.every(({ type, args }) => CHECKS[type] && (type != "REQUIREMENT_CITY_HAS_BUILDING" || args.BuildingType));
const applies = ({ needs }, city) => needs.every(({ type, inverse, args }) => CHECKS[type](city, args) != inverse);
const has = (city, building) => !!city.Constructibles?.hasConstructible(building, false);

function allGains() {
	try {
		gains ??= readGains();
	} catch (error) {
		console.error(`[trade-screen] data: cannot read what resources add: ${error}`);
		gains = new Map();
	}
	return gains;
}

const factoryGain = (type, key) => (isFactory(type) ? allGains().get(type)?.find((gain) => gain[key])?.[key] ?? null : null);
const unitsOf = (type) => factoryGain(type, "units");
const alsoOf = (type) => factoryGain(type, "also");

// What one more adds in a settlement as it is now: { yields: [{ type,
// amount, percent }], empire, towards: [effect], other }. `empire` is like
// `yields` for the whole empire, `towards` what it speeds up there, `other`
// true if it does something else too. Null if unknown.
function gainsOf(definition, city) {
	const list = allGains().get(definition.ResourceType);
	if (!list?.length) return null;
	const sums = new Map();
	const empire = [];
	const towards = [];
	let other = false;
	for (const gain of list) {
		if (!known(gain)) {
			other = true;
			continue;
		}
		if (!applies(gain, city)) continue;
		if (gain.kind == "empire") {
			empire.push({ type: gain.yield, amount: gain.amount, percent: gain.percent });
			continue;
		}
		if (gain.kind == "toward") {
			// Towns build nothing, and a building that stands is done.
			if (!city.isTown && !(gain.building && has(city, gain.building))) towards.push(gain);
			continue;
		}
		const times = !gain.perBuilding ? 1 : gain.tag ? countTagged(city, gain.tag) : Number(has(city, gain.building));
		const key = `${gain.yield}/${gain.percent}`;
		const sum = sums.get(key) ?? { type: gain.yield, amount: 0, percent: gain.percent };
		sum.amount += gain.amount * times;
		sums.set(key, sum);
	}
	return { yields: [...sums.values()].filter((each) => each.amount), empire, towards, other };
}

// Yields as trade-screen-focus.js counts them, { type: { flat, percent } }.
const asGain = (list) => list.reduce((sum, { type, amount, percent }) => addGain(sum, { [type]: percent ? { percent: amount } : { flat: amount } }), {});

// What a settlement makes, { type: { base, percent } }: its income before
// the game's percentages, and their sum, as the city details screen reads
// them. Upkeep is not in it, as no percentage changes that.
function makes(city) {
	const found = {};
	GameInfo.Yields.forEach(({ YieldType: type }, index) => {
		const income = city.Yields?.getYieldSummaryForNode?.(index, [CityYieldNodes.INCOME]);
		found[type] = income?.base ? { base: income.base.value, percent: income.modifier?.value ?? 0 } : { base: income?.value ?? Math.max(0, city.Yields?.getNetYield(YieldTypes[type]) ?? 0), percent: 0 };
	});
	return found;
}

// What a settlement gets for each resource it holds, whichever it is, as
// { type: { flat } }: some leaders, policies and attributes give this. It is
// read from what the settlement gets now, so with nothing assigned it is what
// was last seen there, or in another settlement of its kind.
const seenPerCopy = new Map();
const ASSIGNED = "LOC_ATTR_NUM_ASSIGNED_RESOURCES";

function readPerCopy(city) {
	const label = Locale.compose(ASSIGNED);
	const found = {};
	const look = (type, node) => {
		const steps = [...(node.base?.steps ?? []), ...(node.modifier?.steps ?? [])];
		const count = steps.find(({ description }) => description && Locale.compose(description) == label)?.value;
		if (count) addGain(found, { [type]: { flat: node.value / count } });
		else for (const step of steps) look(type, step);
	};
	const tree = city.Yields.getYields() ?? [];
	GameInfo.Yields.forEach(({ YieldType: type }, index) => {
		if (tree[index]) look(type, tree[index]);
	});
	return found;
}

function perCopy(list) {
	try {
		for (const city of list) if (city.Resources.getAssignedResources().length) seenPerCopy.set(city.id.id, readPerCopy(city));
	} catch (error) {
		console.error(`[trade-screen] data: cannot read what each resource brings: ${error}`);
	}
	const known = (test) => seenPerCopy.get(list.find((city) => seenPerCopy.has(city.id.id) && test(city))?.id.id);
	return (city) => known((other) => other === city) ?? known((other) => other.isTown == city.isTown && !other.isCapital) ?? known((other) => other.isTown == city.isTown) ?? {};
}

// What each point of happiness above zero gives a settlement, { type: amount },
// from what it gets now; null when it has none to tell by.
function happinessRates(city) {
	const surplus = city.Yields.getNetYield(YieldTypes.YIELD_HAPPINESS);
	if (surplus <= 0) return null;
	const found = {};
	GameInfo.Yields.forEach(({ YieldType: type }, index) => {
		const value = city.Yields.getYieldSummaryForNode?.(index, [CityYieldNodes.INCOME, CityYieldNodes.YIELD_FROM_SURPLUS_HAPPINESS])?.value;
		if (value) found[type] = value / surplus;
	});
	return found;
}

// The percent of its yields each point of happiness below zero costs a
// settlement. Some governments make it less.
function penaltyEach() {
	const amount = (rows, name) => Number(rows?.find((row) => row.Name == name)?.Value ?? 0);
	const usual = Math.abs(amount(GameInfo.GlobalParameters, "CITY_YIELD_PENALTY_PERCENT_PER_HAPPINESS_DEFICIT")) || 5;
	const government = GameInfo.Governments.lookup(me().Culture?.getGovernmentType?.())?.GovernmentType;
	const less = [...(GameInfo.GovernmentModifiers ?? [])]
		.filter((row) => row.GovernmentType == government)
		.map((row) => GameInfo.Modifiers.find(({ ModifierId }) => ModifierId == row.ModifierId))
		.filter((modifier) => GameInfo.DynamicModifiers.find(({ ModifierType }) => ModifierType == modifier?.ModifierType)?.EffectType == "EFFECT_PLAYER_ADJUST_YIELDS_PENALTY_PER_HAPPINESS_DEFICIT")
		.reduce((sum, { ModifierId }) => sum + amount(GameInfo.ModifierArguments.filter((row) => row.ModifierId == ModifierId), "Amount"), 0);
	return Math.max(0, usual - less);
}

// What the whole empire makes, the same way. The game has no such summary
// for it, so this is the income step of its breakdown, the one with both.
function empireMakes() {
	const found = {};
	const { Stats } = me();
	const tree = Stats.getYields() ?? [];
	GameInfo.Yields.forEach(({ YieldType: type }, index) => {
		const income = tree[index]?.base?.steps?.find((step) => step.base && step.modifier);
		found[type] = income?.base ? { base: income.base.value, percent: income.modifier?.value ?? 0 } : { base: Math.max(0, Stats.getNetYield(YieldTypes[type])), percent: 0 };
	});
	return found;
}

const gdpName = () => Locale.compose("LOC_GDP_FLOATER", 0).replace(/[+\d\s]/g, "");
const yieldName = (type) => (type == GDP ? gdpName() : Locale.compose(GameInfo.Yields.lookup(type).Name));
const yieldText = ({ type, amount, percent }) => `${amount < 0 ? "" : "+"}${amount}${percent ? "%" : ""} ${yieldName(type)}`;

// What it really adds where `from` is made: 8 is 8.8 with a 10% bonus there,
// and a percentage gets what it comes to, such as "+10% Science (+3.4)".
function realText(each, from) {
	const amount = tenths(worth(from, asGain([each]))[each.type] ?? 0);
	return each.percent ? `${yieldText(each)} (${amount < 0 ? "" : "+"}${amount})` : yieldText({ ...each, amount });
}

const faint = (html) => `<div class="trade-screen-faint">${html}</div>`;

// The same in words, as HTML. What it speeds up is faint until the city is
// building it.
function adds(definition, city) {
	const words = definition.Tooltip ? Locale.stylize(definition.Tooltip) : "";
	const found = gainsOf(definition, city);
	if (!found || found.other) return words;
	const from = found.yields.length ? makes(city) : null;
	const lines = found.yields.map((each) => Locale.stylize(realText(each, from)));
	if (found.empire.some(({ percent }) => !percent)) return words;
	if (found.empire.length) {
		const whole = empireMakes();
		for (const each of found.empire) lines.push(Locale.stylize(realText(each, whole)));
	}
	for (const { building, percent } of found.towards) {
		if (!building) return lines.length ? words : faint(words);
		const { Name, $hash } = GameInfo.Constructibles.lookup(building);
		const text = Locale.stylize(`${yieldText({ type: "YIELD_PRODUCTION", amount: percent, percent: true })}: ${Locale.compose(Name)}`);
		lines.push(city.BuildQueue?.currentProductionTypeHash == $hash ? text : faint(text));
	}
	return lines.join("") || Locale.compose("LOC_TERM_NONE");
}

// How many of a settlement's buildings have a tag, such as WAREHOUSE.
function countTagged(city, tag) {
	let count = 0;
	for (const id of city.Constructibles?.getIds() ?? []) {
		const building = Constructibles.getByComponentID(id);
		const type = building && GameInfo.Constructibles.lookup(building.type)?.ConstructibleType;
		if (type && tagged(tag).has(type)) count++;
	}
	return count;
}

const tags = new Map();
function tagged(tag) {
	if (!tags.has(tag)) tags.set(tag, new Set(GameInfo.TypeTags.filter((row) => row.Tag == tag).map((row) => row.Type)));
	return tags.get(tag);
}

// --- Orders ---

const canStart = (args) => Game.PlayerOperations.canStart(GameContext.localPlayerID, PlayerOperationTypes.ASSIGN_RESOURCE, args, false).Success;
const assignArgs = (copy, city) => ({ Location: GameplayMap.getLocationFromIndex(copy.value), City: city, Flags: copy.isOffMap, ID: copy.isOffMap ? copy.value : NO_OFF_MAP });
const removeArgs = (copy, city) => ({ Location: GameplayMap.getLocationFromIndex(copy.value), City: city, ID: copy.isOffMap ? copy.value : NO_OFF_MAP, Action: PlayerOperationParameters.Deactivate });

const heldBy = (city, key) => cityOf(city)?.Resources.getAssignedResources().some((copy) => keyOf(copy) == key) ?? false;

// Sends orders, [{ args, done }], and waits until each is `done`, as the
// game carries them out a moment later. Returns how many were.
async function send(orders) {
	const sent = orders.filter(({ args }) => canStart(args));
	for (const { args } of sent) Game.PlayerOperations.sendRequest(GameContext.localPlayerID, PlayerOperationTypes.ASSIGN_RESOURCE, args);
	for (let frames = 120; frames > 0 && sent.some(({ done }) => !done()); frames--) await new Promise((resolve) => requestAnimationFrame(resolve));
	return sent.filter(({ done }) => done()).length;
}

const assignOrder = ([copy, city]) => ({ args: assignArgs(copy, city), done: () => heldBy(city, copy.key) });
const removeOrder = ([copy, city]) => ({ args: removeArgs(copy, city), done: () => !heldBy(city, copy.key) });

// Several at once, as [copy, settlement's id].
export const assignCopies = (pairs) => send(pairs.map(assignOrder));
export const removeCopies = (pairs) => send(pairs.map(removeOrder));
const assignCopy = async (copy, city) => (await assignCopies([[copy, city]])) > 0;
const removeCopy = async (copy, city) => (await removeCopies([[copy, city]])) > 0;

// Assigns one more of a resource to a settlement.
export function addOne(type, city) {
	const target = cityOf(city);
	const copy = target && takes(waiting(type), target);
	return copy ? assignCopy(copy, city) : Promise.resolve(false);
}

// Takes one back: an import if `imported`, else one of your own, or the other
// kind if there is none.
export function removeOne(type, city, imported) {
	const wanted = (copy) => (copy.owner !== null) == imported;
	const [copy] = copies()
		.filter((each) => each.type == type && each.city === city)
		.sort((a, b) => wanted(b) - wanted(a));
	return copy ? removeCopy(copy, city) : Promise.resolve(false);
}

// Takes everything back from a settlement.
export async function removeFrom(id) {
	const holds = () => cityOf(id)?.Resources.getAssignedResources().length;
	if (!holds()) return;
	await send([{ args: { ResourceType: ResourceTypes.NO_RESOURCE, City: id, Action: PlayerOperationParameters.Clear }, done: () => !holds() }]);
}

// Takes every factory resource back from a settlement.
export function removeFactory(id) {
	return removeCopies(copies().filter((copy) => copy.city === id && isFactory(copy.type)).map((copy) => [copy, id]));
}

export async function removeAll() {
	for (const city of cities()) await removeFrom(city.id.id);
}

// --- Focus ---

// What each unassigned resource gives the empire, which it stops giving once
// assigned.
function unassigned() {
	const found = {};
	for (const { YieldType: type } of GameInfo.Yields) {
		const flat = me().Resources.getUnassignedResourceYieldBonus?.(YieldTypes[type]);
		if (flat) found[type] = { flat };
	}
	return found;
}

// What a focus counts for one copy, { here, everywhere, empire }, each
// { type: { flat, percent } }, `empire` being `everywhere` less what the copy
// gives unassigned. Null for what a focus leaves alone: any resource with another
// effect, such as camels, which give slots. What speeds up production towards
// something is not counted, but the yields beside it are, as with gypsum.
function counts(definition, city, each) {
	const gain = gainsOf(definition, city);
	const all = allGains().get(definition.ResourceType);
	if (!gain || gain.other || all.some(({ kind, percent }) => kind == "empire" && !percent) || all.every(({ kind }) => kind == "toward")) return null;
	const empire = asGain(gain.empire);
	return { here: addGain(asGain(gain.yields), each), everywhere: empire, empire: addGain(addGain({}, empire), unassigned(), -1) };
}

// --- GDP ---

const ECONOMIC = "VICTORY_ECONOMIC_MODERN";
let scorings = null;

// What an assigned resource earns each turn now, { city, bonus, factory,
// imported }: the first two and `imported`, which comes on top, only in cities.
// Techs, civics and triumphs unlock them, and the game only tells of those that
// have earned something, so the usual ones count from when they unlock.
function gdpRates() {
	scorings ??= [...(Database.query("gameplay", `select ScoringId, TrackerType, Points, Data from VictoryScorings where VictoryType = '${ECONOMIC}'`) ?? [])];
	const player = me();
	const earned = new Set((player.Victories?.getScoringForVictoryType(Database.makeHash(ECONOMIC)) ?? []).map(({ id }) => id));
	const antiquity = GameInfo.Ages.lookup(Game.age)?.AgeType == "AGE_ANTIQUITY";
	const usual = {
		VICTORY_TRACKER_SLOTTED_BONUS: () => !antiquity || player.Techs?.isNodeUnlocked("NODE_TECH_AQ_WHEEL"),
		VICTORY_TRACKER_SLOTTED_CITY: () => !antiquity || player.Techs?.isNodeUnlocked("NODE_TECH_AQ_WHEEL"),
		VICTORY_TRACKER_SLOTTED_FACTORY: () => true,
		VICTORY_TRACKER_IMPORTED_RESOURCES: () => !antiquity,
	};
	const rates = { RESOURCECLASS_CITY: 0, RESOURCECLASS_BONUS: 0, RESOURCECLASS_FACTORY: 0, imported: 0 };
	for (const { ScoringId, TrackerType, Points, Data } of scorings) {
		if (!earned.has(Database.makeHash(ScoringId)) && !usual[ScoringId]?.()) continue;
		if (TrackerType == "VICTORY_TRACKER_IMPORTED_SLOTTED_RESOURCE") rates.imported += Points;
		else if (/^VICTORY_TRACKER_SLOTTED_RESOURCE_(CITY_)?CLASS$/.test(TrackerType) && Data in rates) rates[Data] += Points;
	}
	return rates;
}

function readGdp() {
	try {
		return gdpRates();
	} catch (error) {
		console.error(`[trade-screen] data: cannot read GDP: ${error}`);
		return {};
	}
}

const gdpOf = (rates, definition, city) => (city.isTown && definition.ResourceClassType != "RESOURCECLASS_FACTORY" ? 0 : rates[definition.ResourceClassType] ?? 0);

const tenths = (amount) => Math.round(amount * 10) / 10;

// The yields of { yield: amount } in a line, those of the focus first,
// losses in the game's colour for them.
const yieldLine = (sums, focuses) =>
	Object.entries(sums)
		.map(([type, amount]) => ({ type, amount: tenths(amount), percent: false }))
		.filter(({ amount }) => amount)
		.sort((a, b) => focuses.includes(b.type) - focuses.includes(a.type) || YIELDS.indexOf(a.type) - YIELDS.indexOf(b.type))
		.map((each) => (each.amount < 0 ? `[STYLE:text-negative]${yieldText(each)}[/S]` : yieldText(each)))
		.join(", ");

// The cities a town sends its food to, by id: every town with a focus other
// than growing splits all of it evenly among the cities it is connected to.
// The game counts that food in the town and again in the cities.
function foodGoesTo(city) {
	if (!city.isTown || city.Growth?.growthType !== GrowthTypes.PROJECT) return [];
	const own = new Set(cities().filter((each) => !each.isTown).map((each) => each.id.id));
	return (city.getConnectedCities?.() ?? []).filter(({ owner, id }) => owner === city.owner && own.has(id)).map(({ id }) => id);
}

// The game as a focus starts from. Read once for each snapshot, as the
// advisors' suggestions need it several times over.
const scenes = new WeakMap();

function readScene() {
	const all = copies();
	const rates = readGdp();
	const types = [...new Set(all.map((copy) => copy.type))].map((type) => GameInfo.Resources.lookup(type)).filter((definition) => !EVERYWHERE.includes(definition.ResourceClassType));
	const list = cities();
	const eachOf = perCopy(list);
	const penalised = penaltyEach();
	const places = list.map((city) => {
		const before = new Map();
		const each = eachOf(city);
		for (const copy of all) if (copy.city === city.id.id) before.set(copy.type, (before.get(copy.type) ?? 0) + 1);
		return {
			city,
			id: city.id.id,
			value: new Map(types.map((definition) => [definition.ResourceType, counts(definition, city, each)])),
			gdp: new Map(types.map((definition) => [definition.ResourceType, gdpOf(rates, definition, city)])),
			each,
			before,
			makes: makes(city),
			happiness: city.Yields.getNetYield(YieldTypes.YIELD_HAPPINESS),
			rates: happinessRates(city),
			penalised,
			slots: city.Resources.getAssignedResourcesCap(),
			factory: city.Resources.isTreasureConstructiblePrereqMet(),
			connected: city.Trade?.isInTradeNetwork() !== false,
			sends: foodGoesTo(city),
		};
	});
	// Most such bonuses go to every city or every town, so one too unhappy to
	// tell is taken to have another's, but not the capital's, which has its own.
	for (const place of places) place.rates ??= places.find(({ city, rates }) => rates && !city.isCapital && city.isTown == place.city.isTown)?.rates ?? {};
	const levels = [...GameInfo.HappinessStages].map((stage) => stage.StageMinThreshold).filter((level) => level !== null && level >= 0).sort((a, b) => a - b);
	return { all, types, places, levels, imported: rates.imported ?? 0, empire: empireMakes() };
}

function sceneOf(snapshot) {
	if (!snapshot) return readScene();
	if (!scenes.has(snapshot)) scenes.set(snapshot, readScene());
	return scenes.get(snapshot);
}

const isFactory = (type) => GameInfo.Resources.lookup(type).ResourceClassType == "RESOURCECLASS_FACTORY";

// How many slots one opens in the city it goes to, its own included. Camels
// even go into a full city.
function slotsFrom(type) {
	const more = GameInfo.Resources.lookup(type)?.BonusResourceSlots ?? 0;
	return more > 0 ? more + 1 : 0;
}

const IMPORTED = "|imported";
// Your own copies go out first, but for GDP cities take imports first.
const importsFirst = (focuses, city) => focuses.includes(GDP) && !city.isTown;

// What a focus would leave each settlement with: for each, how many of each
// resource it gains or, when starting again from empty, gives up. A factory
// is only emptied of what the focus may use elsewhere, or to make that. With
// `passOn` it chooses by what towns send to cities too.
function planFrom(focuses, first, reset, passOn, { all, types, places, levels, imported, empire }) {
	// Going for GDP, for units or for what a resource also helps, even one a
	// focus cannot count is worth assigning.
	const uncounted = { everywhere: {}, empire: addGain({}, unassigned(), -1) };
	const valueOf = (place, type) => {
		const value = place.value.get(type);
		const more = {};
		if (focuses.includes(GDP) && place.gdp.get(type)) more[GDP] = { flat: place.gdp.get(type) };
		if (focuses.includes(unitsOf(type))) more[unitsOf(type)] = { flat: 1 };
		if (!Object.keys(more).length && !focuses.includes(alsoOf(type))) return value;
		return { ...(value ?? uncounted), here: addGain(addGain({}, value?.here ?? place.each), more) };
	};
	const useful = (type) => places.some(({ value }) => focuses.some((yields) => value.get(type)?.empire[yields]?.percent));
	// Starting again, a factory that makes something else gives way to what the
	// focus wants made, if any of that is waiting.
	const wants = (type) => isFactory(type) && (useful(type) || focuses.includes(unitsOf(type)) || focuses.includes(alsoOf(type)));
	const swaps = reset && !focuses.includes(GDP) && all.some((copy) => copy.city === null && wants(copy.type));
	const givesWay = (type) => swaps && isFactory(type) && !wants(type);
	let whole = empire;
	const sofar = {};
	const now = places.map((place) => {
		const after = new Map([...place.before].filter(([type]) => !givesWay(type) && (!reset || !place.value.get(type) || (isFactory(type) && !useful(type)))));
		const lost = {};
		const everywhere = {};
		for (const [type, count] of place.before) {
			if (after.has(type)) continue;
			addGain(lost, valueOf(place, type)?.here ?? place.each, -count);
			addGain(everywhere, (place.value.get(type) ?? uncounted).empire, -count);
		}
		const without = withHappiness(place, lost);
		for (const part of [worth(place.makes, without, place.city.isTown), worth(empire, everywhere)]) for (const [type, amount] of Object.entries(part)) sofar[type] = (sofar[type] ?? 0) + amount;
		whole = raise(whole, everywhere);
		return {
			...place,
			after,
			foodLost: worth(place.makes, without, place.city.isTown).YIELD_FOOD ?? 0,
			free: place.slots - [...after.values()].reduce((sum, count) => sum + count, 0),
			left: raise(place.makes, without),
			calm: place.happiness + (worth(place.makes, without).YIELD_HAPPINESS ?? 0),
		};
	});
	for (const { sends, foodLost } of now) {
		for (const city of foodLost ? now.filter(({ id }) => sends.includes(id)) : []) {
			const share = { YIELD_FOOD: { flat: foodLost / sends.length } };
			sofar.YIELD_FOOD = (sofar.YIELD_FOOD ?? 0) + worth(city.left, share).YIELD_FOOD;
			city.left = raise(city.left, share);
		}
	}
	const held = (type) => now.reduce((sum, place) => sum + (place.after.get(type) ?? 0), 0);
	const supply = types.flatMap((definition) => {
		const type = definition.ResourceType;
		const factory = isFactory(type);
		const takers = now.filter((place) => valueOf(place, type) && place.connected && (!factory || place.factory) && !(definition.ResourceClassType == "RESOURCECLASS_CITY" && place.city.isTown));
		const entry = {
			id: type,
			kind: type,
			factory,
			also: focuses.includes(alsoOf(type)),
			slots: slotsFrom(type),
			left: all.filter((copy) => copy.type == type).length - held(type),
			gains: Object.fromEntries(takers.map((place) => [place.id, valueOf(place, type).here])),
			empire: takers[0] && valueOf(takers[0], type).empire,
		};
		if (!focuses.includes(GDP) || !imported) return [entry];
		// Imports earn more GDP in cities, so they are planned on their own.
		const foreign = all.filter((copy) => copy.type == type && copy.owner !== null && !now.some((place) => place.id === copy.city && place.after.has(type))).length;
		const gains = Object.fromEntries(takers.map((place) => [place.id, place.city.isTown ? entry.gains[place.id] : addGain(addGain({}, entry.gains[place.id]), { [GDP]: { flat: imported } })]));
		return [{ ...entry, left: entry.left - foreign }, { ...entry, id: `${type}${IMPORTED}`, left: foreign, gains }];
	});
	const settlements = now.map(({ id, city, free, calm, rates, penalised, left, after, sends }) => ({ id, free, sends: passOn ? sends : [], happiness: calm, rates, penalised, town: city.isTown, makes: left, factory: [...after.keys()].find(isFactory) ?? null, first: first.includes(id) }));
	for (const [entry, id] of plan(focuses, settlements, supply, levels, whole, sofar)) {
		const type = entry.replace(IMPORTED, "");
		const { after } = now.find((place) => place.id === id);
		after.set(type, (after.get(type) ?? 0) + 1);
	}
	for (const place of now) place.changes = types.map(({ ResourceType: type }) => [type, (place.after.get(type) ?? 0) - (place.before.get(type) ?? 0)]).filter(([, count]) => count);
	const imports = importsThen(all, now, focuses);
	// What a number of each adds from how things are: { here, everywhere },
	// with `food` more from towns.
	const brings = (place, list, sign, food = 0) => {
		const here = addGain({}, food ? { YIELD_FOOD: { flat: food } } : {});
		const everywhere = {};
		for (const [type, count] of list) {
			addGain(here, place.value.get(type)?.here ?? place.each, sign * count);
			addGain(everywhere, place.value.get(type)?.everywhere, sign * count);
		}
		return { here: shown(place.makes, withHappiness(place, here), place.city.isTown), everywhere };
	};
	for (const place of now) place.own = brings(place, place.changes, 1);
	for (const place of now) {
		const food = now.reduce((sum, { sends, own }) => sum + (sends.includes(place.id) ? (own.here.YIELD_FOOD ?? 0) / sends.length : 0), 0);
		place.change = brings(place, place.changes, 1, food);
		const gdp = (held, foreign) => [...held].reduce((sum, [type, count]) => sum + count * place.gdp.get(type), 0) + (place.city.isTown ? 0 : imported * foreign);
		const gdpThen = gdp(place.after, imports.get(place.id));
		place.change.here[GDP] = gdpThen - gdp(place.before, all.filter((copy) => copy.city === place.id && copy.owner !== null).length);
		// All it holds then: what changes there, and what it would lose without
		// what it holds now.
		const lost = brings(place, [...place.before], -1);
		place.bonuses = {};
		addSums(place.bonuses, place.own.here);
		addSums(place.bonuses, lost.here, -1);
		place.bonuses[GDP] = gdpThen;
		// The game turns a town's production into gold, which is in there already.
		if (place.city.isTown) delete place.bonuses.YIELD_PRODUCTION;
	}
	// What a factory gives the empire is a share of all it makes by then.
	const then = raise(empire, empireGain(now));
	for (const { after, value, bonuses } of now) {
		for (const [type, count] of after) for (const [id, { percent }] of Object.entries(value.get(type)?.everywhere ?? {})) addSums(bonuses, { [id]: ((then[id]?.base ?? 0) * percent * count) / 100 });
	}
	return now;
}

// What a plan adds to the empire, { type: { flat, percent } }. The game adds
// up what the settlements make and what unassigned resources give, then raises
// all of it by what factories make.
function empireGain(places) {
	const gain = {};
	let moved = 0;
	for (const { change, changes, happiness } of places) {
		for (const [type, flat] of Object.entries(change.here)) addGain(gain, { [type]: { flat } });
		// The game leaves a settlement out of the empire's happiness while its
		// own is below 0.
		const more = change.here.YIELD_HAPPINESS ?? 0;
		addGain(gain, { YIELD_HAPPINESS: { flat: Math.max(0, happiness + more) - Math.max(0, happiness) - more } });
		addGain(gain, change.everywhere);
		for (const [, count] of changes) moved += count;
	}
	return addGain(gain, unassigned(), -moved);
}

// The best plan for the focus. One is made a resource at a time, so it can end
// up with less than there is: starting again only counts if that does more than
// filling the open slots, and with towns that send food away, choosing with and
// without that food are both tried.
function work(focuses, first, reset, scene) {
	const ways = reset && focuses.length ? [false, true] : [false];
	const sending = scene.places.some(({ sends }) => sends.length) ? [true, false] : [false];
	const plans = ways.flatMap((again) => sending.map((passOn) => planFrom(focuses, first, again, passOn, scene)));
	const worths = plans.map((places) => merits(places, focuses, scene));
	let best = 0;
	for (let i = 1; i < plans.length; i++) {
		const at = worths[i].findIndex((merit, k) => Math.abs(merit - worths[best][k]) > 0.01);
		if (at >= 0 && worths[i][at] > worths[best][at]) best = i;
	}
	return plans[best];
}

// How good a plan is for a focus, in the order that counts: what it does for
// units, its GDP, its yields as shares of what the empire makes, and what
// helps those in a way that cannot be counted.
function merits(places, focuses, { empire }) {
	const total = worth(empire, empireGain(places));
	let units = 0;
	let also = 0;
	for (const { after } of places) {
		for (const [type, count] of after) {
			if (focuses.includes(unitsOf(type))) units += count;
			if (focuses.includes(alsoOf(type))) also += count;
		}
	}
	const yields = focuses.filter((id) => FOCUSES.includes(id));
	const size = (id) => (yields.length < 2 ? 1 : Math.max(1, ((empire[id]?.base ?? 0) * (100 + (empire[id]?.percent ?? 0))) / 100) / 100);
	return [units, focuses.includes(GDP) ? total[GDP] ?? 0 : 0, yields.reduce((sum, id) => sum + (total[id] ?? 0) / size(id), 0), also];
}

// How many imports each settlement would hold, by id, with the copies moved as
// `follow` moves them.
function importsThen(all, places, focuses) {
	const where = all.map((copy) => ({ ...copy }));
	const each = (sign, pick) => {
		for (const { id, city, changes } of places) for (const [type, count] of changes) if (sign * count > 0) pick(id, type, Math.abs(count), city);
	};
	const byOwner = (list, order) => list.sort((a, b) => order * ((a.owner !== null) - (b.owner !== null)));
	each(-1, (id, type, count) => byOwner(where.filter((copy) => copy.type == type && copy.city === id), -1).slice(0, count).forEach((copy) => (copy.city = null)));
	each(1, (id, type, count, city) => byOwner(where.filter((copy) => copy.type == type && copy.city === null), importsFirst(focuses, city) ? -1 : 1).slice(0, count).forEach((copy) => (copy.city = id)));
	return new Map(places.map(({ id }) => [id, where.filter((copy) => copy.city === id && copy.owner !== null).length]));
}

const plainName = (type) => Locale.compose(GameInfo.Yields.lookup(type).Name).replace(/\[icon:\w+\]/gi, "").trim();

const GDP_ICON = "blp:victory_economic";
export const focuses = () => [...FOCUSES.map((id) => ({ id, name: plainName(id), icon: UI.getIconURL(id, "YIELD") })), { id: GDP, name: gdpName(), icon: GDP_ICON }];

// What factories can do for units, with the words of the resource that does it.
const UNIT_NAMES = { UNITS_LAND: "LOC_TRADE_SCREEN_LAND_UNITS", UNITS_NAVAL: "LOC_ADVICE_EXPLORATION_MILITARY_NAVAL_UNITS_TITLE", UNITS_HEAL: "LOC_PLUNDER_HEAL_NAME" };
export const units = () =>
	UNITS.flatMap((id) => {
		const definition = GameInfo.Resources.find(({ ResourceType }) => unitsOf(ResourceType) == id);
		return definition ? [{ id, name: Locale.compose(UNIT_NAMES[id]), words: `${Locale.compose(definition.Name)}[N]${wordsOf(definition)}`, ...icons(definition) }] : [];
	});

export function advisors() {
	const age = GameInfo.Ages.lookup(Game.age)?.AgeType;
	const reasons = reasonsIn(age);
	const why = (id) => reasons[id].map(([icon, text]) => `${icon ? `[icon:${icon}] ` : ""}${Locale.compose(text)}`).join("[N]");
	return advisorsIn(age).map(([id, yields, choices]) => ({ id, yields, choices, why: why(id), name: Locale.compose(`LOC_${id}_NAME`), icon: UI.getIconURL(id) }));
}

// The yields of { type: amount } as trade-screen-render.js draws them, with
// what changes: [{ id, name, icon, amount, change }].
const yieldList = (types, amountOf, change = {}) => types.map((id) => ({ id, name: plainName(id), icon: UI.getIconURL(id, "YIELD"), amount: tenths(amountOf(id)), change: tenths(change[id] ?? 0) }));

// What a resource a focus cannot count does, in the game's words.
function otherWords(id, count) {
	const { Name, Tooltip } = GameInfo.Resources.lookup(id);
	return `<div>${Locale.compose(Name)}${count > 1 ? ` x${count}` : ""}: ${Tooltip ? Locale.stylize(Tooltip) : ""}</div>`;
}

// What a focus on these yields would do, for trade-screen-render.js to show.
export function preview(wanted, first, reset, snapshot) {
	const { resources, settlements } = snapshot;
	const scene = sceneOf(snapshot);
	const places = work(wanted, first, reset, scene);
	const total = worth(scene.empire, empireGain(places));
	// Production that only becomes gold, in towns.
	const turned = places.reduce((sum, { city, change }) => sum + (city.isTown ? change.here.YIELD_PRODUCTION ?? 0 : 0), 0);
	const rows = places.map(({ id, value, after, changes, change, bonuses }) => {
		const was = settlements.find((each) => each.id === id);
		const changed = new Map(changes);
		const holds = resources.filter((each) => after.get(each.id)).map((each) => ({ id: each.id, count: after.get(each.id), added: Math.max(0, changed.get(each.id) ?? 0) }));
		const uncounted = holds.filter((each) => !value.get(each.id));
		return {
			...was,
			yields: was.yields.map((each) => ({ ...each, change: tenths(change.here[each.id] ?? 0) })),
			slots: was.slots + changes.reduce((sum, [type, count]) => sum + count * slotsFrom(type), 0),
			used: holds.reduce((sum, { count }) => sum + count, 0),
			holds,
			// A factory resource a focus cannot count joins the yields, its
			// copies added together, as its factory card has them.
			gains: Locale.stylize([yieldLine(bonuses, wanted), ...uncounted.filter((each) => isFactory(each.id)).map((each) => factoryText(GameInfo.Resources.lookup(each.id), each.count).replace(/\.\s*$/, ""))].filter(Boolean).join(", ")),
			others: uncounted.filter((each) => !isFactory(each.id)).map((each) => otherWords(each.id, each.count)).join(""),
		};
	});
	// Those left unassigned, and what they earn the empire.
	const supply = resources
		.filter((each) => each.assignable)
		.map(({ id, left }) => {
			const added = -places.reduce((sum, { changes }) => sum + (changes.find(([type]) => type == id)?.[1] ?? 0), 0);
			return { id, count: left + added, added: Math.max(0, added), was: left };
		});
	const count = supply.reduce((sum, each) => sum + each.count, 0);
	const earns = (n) => worth(scene.empire, addGain({}, unassigned(), n));
	const all = earns(count);
	const { Stats } = me();
	return {
		rows,
		empire: [...yieldList(YIELDS, (id) => Stats.getNetYield(YieldTypes[id]), total), ...(total[GDP] ? [{ id: GDP, name: gdpName(), icon: GDP_ICON, change: total[GDP] }] : [])],
		waits: {
			count,
			holds: supply.filter((each) => each.count),
			each: Locale.stylize(Locale.compose("LOC_TRADE_SCREEN_EACH", yieldLine(earns(1), wanted))),
			earns: yieldList(Object.keys(all), (id) => all[id]),
		},
		sums: Locale.stylize(yieldLine({ ...total, YIELD_PRODUCTION: (total.YIELD_PRODUCTION ?? 0) - turned }, wanted)),
		moves: places.reduce((sum, { changes }) => sum + changes.length, 0),
	};
}

// Carries out a focus: only what differs moves, all that comes off first.
export async function follow(wanted, first, reset) {
	const places = work(wanted, first, reset, sceneOf(null));
	const all = copies();
	const off = [];
	for (const { id, changes } of places) {
		for (const [type, count] of changes) {
			if (count >= 0) continue;
			const here = all.filter((copy) => copy.type == type && copy.city === id).sort((a, b) => (b.owner !== null) - (a.owner !== null));
			off.push(...here.slice(0, -count).map((copy) => [copy, id]));
		}
	}
	if (off.length) await removeCopies(off);
	// Those that open slots go on first, as the others may need them.
	const parts = [await putOn(places, wanted, (type) => slotsFrom(type) > 0), await putOn(places, wanted, (type) => !slotsFrom(type))];
	const [done, asked] = [0, 1].map((i) => parts[0][i] + parts[1][i]);
	if (done < asked) console.error(`[trade-screen] data: focus ${wanted} placed ${done} of ${asked}`);
}

// Assigns what a focus adds of the types that pass, and gives how many went
// on, of how many.
async function putOn(places, wanted, passes) {
	const pool = copies().filter((copy) => copy.city === null);
	const on = [];
	let refused = 0;
	for (const { id, city, changes } of places) {
		for (const [type, count] of changes) {
			if (!passes(type)) continue;
			for (let n = 0; n < count; n++) {
				const list = waiting(type, pool);
				const copy = takes(importsFirst(wanted, city) ? list.reverse() : list, city);
				if (!copy) {
					refused++;
					continue;
				}
				pool.splice(pool.indexOf(copy), 1);
				on.push([copy, id]);
			}
		}
	}
	return [on.length ? await assignCopies(on) : 0, on.length + refused];
}

// Tells the game you have looked at your resources, so that it stops asking
// you to assign them this turn.
export function considered() {
	const operation = PlayerOperationTypes.CONSIDER_ASSIGN_RESOURCE;
	if (Game.PlayerOperations.canStart(GameContext.localPlayerID, operation, {}, false).Success) Game.PlayerOperations.sendRequest(GameContext.localPlayerID, operation, {});
}
