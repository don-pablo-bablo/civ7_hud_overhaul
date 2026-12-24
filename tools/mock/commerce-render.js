// The trade screen's mock: the mod's own drawing (trade-screen-render.js)
// over a made-up empire, with assigning that works, for
// `civ7lab mock serve`. Letters stand in for the game's icons.

import { FOCUSES, GDP, addGain, addSums, advisorsIn, plan, raise, reasonsIn, shown as countedAs, together, withHappiness, worth } from "../../mod/trade-screen/ui/trade-screen-focus.js";
import { createCursor } from "../../mod/trade-screen/ui/trade-screen-cursor.js";
import { STYLES, tab } from "../../mod/trade-screen/ui/trade-screen-render.js";

// The arrow keys and Enter stand in for a controller, on the case the mouse
// was last over, or the first.
let hovered = null;
let steered = null;
window.addEventListener("keydown", (event) => {
	if (!/^(Arrow|Enter$)/.test(event.key) || event.target.tagName == "INPUT") return;
	const stage = hovered?.isConnected ? hovered : document.querySelector(".mock-stage");
	if (!stage) return;
	event.preventDefault();
	// The first press only shows the cursor.
	if (steered == stage) stage.steer(event.key);
	steered = stage;
});

const CLASS_NAMES = { city: "City Resources", bonus: "Bonus Resources", factory: "Factory Resources", empire: "Empire Resources" };
const CLASS_COLOURS = { city: "#4e9be6", bonus: "#74c93c", factory: "#c98bea", empire: "#f09a2c" };
const TITLES = { assign: "Assign", routes: "Trade Routes", empire: "Empire", overview: "Resources", focus: "Focus" };

// The game's words the screen uses; the mod's own come from its text file.
const GAME_TEXT = {
	LOC_PLOT_TOOLTIP_RESOURCE: "Resource",
	LOC_PROFILE_CHALLENGE_COMPLETION_TOTAL: "Total",
	LOC_RESOURCE_UNASSIGNED: "Unassigned",
	LOC_SEARCH_NAVTRAY_UNDO: "Undo",
	LOC_COMMERCE_UNASSIGN_ALL_RESOURCES_LABEL: "Unassign All",
	LOC_UI_RESOURCE_ALLOCATION_RESOURCE_SLOT_REQUIRED: "Resource assignment unlocks upon gaining a new assignable Resource or Resource Slot.",
	LOC_GENERIC_SETTLEMENT: "Settlement",
	LOC_COMMERCE_EMPIRE_RESOURCE_TITLE: "Empire Resources",
	LOC_COMMERCE_EMPIRE_RESOURCES_DESCRIPTION: "Empire Resources provide passive buffs to your empire for each copy of a Resource you have access to.",
	LOC_PLOT_TOOLTIP_OWNER: "Owner",
	LOC_COMMERCE_EMPIRE_RESOURCES_ORIGIN_TITLE: "Origin",
	LOC_DIPLOMACY_ACTION_DECLARE_WAR_WITH: "War With {1_leaderName}",
	LOC_POLICIES_BONUSES_TITLE: "Bonuses",
	LOC_TERM_NONE: "None",
	LOC_TRADE_SCREEN_NO_CHANGE: "No change",
	LOC_PEDIA_CONCEPTS_PAGE_RESOURCE_SLOT_1_TITLE: "Resource Slots",
	LOC_ATTR_NUM_ASSIGNED_RESOURCES: "Assigned Resources",
	LOC_COMMERCE_RESOURCE_SETTLEMENT_SORT_OPEN_SLOTS: "Available Resource Slots",
	LOC_COMMERCE_FACTORY_RESOURCES_LABEL: "Factory is currently producing {1_resourceType}",
	LOC_COMMERCE_FACTORY_RESOURCES_LABEL_NO_PRODUCTION: "No factory resources are being produced",
	LOC_TUTORIAL_FACTORY_TITLE: "Factories",
	LOC_COMMERCE_UNASSIGN_FACTORY_RESOURCES: "Unassign {1_resourceType} from {2_cityName}",
	LOC_COMMERCE_TRADE_DELIVERED_TO: "Delivered to {1_settlementName} by {2_domainName}",
	LOC_COMMERCE_UNASSIGN_ALL_RESOURCES_TOOLTIP: "Unassign Resources from all settlements",
	LOC_COMMERCE_UNASSIGN_RESOURCES: "Unassign All Resources from {1_cityName}",
	LOC_UI_RESOURCE_ALLOCATION_UNASSIGN: "Unassign Resource",
	LOC_UI_SETTLEMENT_TAB_BAR_CITIES: "Cities",
	LOC_UI_SETTLEMENT_TAB_BAR_TOWNS: "Towns",
	LOC_TRADE_SCREEN_ASSIGN_BY: "Assign by",
	LOC_TRADE_SCREEN_TOTAL_BONUS: "Total bonus",
	LOC_TRADE_SCREEN_MAX_REACHED: "Max reached",
	LOC_TRADE_SCREEN_HOW_SETTLEMENT: "Pick a settlement, then click resources",
	LOC_TRADE_SCREEN_HOW_RESOURCE: "Pick a resource, then click settlements",
	LOC_UI_MINI_MAP_YIELDS: "Yields",
	LOC_UI_PRODUCTION_UNITS: "Units",
	LOC_UI_MINI_MAP_EMPIRE: "Empire",
	LOC_OPTIONS_GROUP_ADVISORS: "Advisors",
	LOC_COMMERCE_SETTLEMENTS_TITLE: "Settlements",
	LOC_UI_RESOURCE_ALLOCATION_CONFIRM: "Confirm",
	LOC_OPTIONS_SEARCH: "Search",
	LOC_ADVICE_ANTIQUITY_ECONOMIC_TRADE_ROUTES_TITLE: "Trade Routes",
	LOC_UI_RESOURCE_ALLOCATION_RESOURCES: "Resources",
	LOC_COMMERCE_AVAILABLE_TRADE_ROUTES_TITLE: "Available Trade Routes",
	LOC_COMMERCE_ACTIVE_TRADE_ROUTES_TITLE: "Active Trade Routes",
	LOC_COMMERCE_UNAVAILABLE_TRADE_ROUTES_TITLE: "Unavailable Trade Routes",
	LOC_UI_CLEAR: "Clear",
	LOC_UI_SETTLEMENT_TAB_BAR_ALL: "All",
	LOC_UI_SEARCH_NO_RESULTS: "No Results",
	LOC_UI_CREATE_GAME_EMPTY: "Empty",
};
const file = await (await fetch("/mod/trade-screen/text/en_us/TradeScreenText.xml", { cache: "no-store" })).text();
const TEXT = { ...GAME_TEXT, ...Object.fromEntries([...file.matchAll(/Tag="(\w+)"[^>]*>\s*<Text>([^<]*)</g)].map((m) => m.slice(1))) };

function t(key, ...args) {
	return (TEXT[key] ?? key)
		.replace(/\{(\d)_\w+\s*:\s*plural 1\?([^;]*);other\?([^;]*);\}/g, (_, n, one, other) => (args[n - 1] == 1 ? one : other))
		.replace(/\{(\d)_\w+\}/g, (_, n) => args[n - 1]);
}

const CSS = `
html { font-size: 18px !important; }
html, body { overflow: auto !important; height: auto !important; background: #14100c; }
.mock-stage { zoom: var(--mock-fit, 1); position: relative; width: 1760px; height: 960px; display: flex; flex-direction: column; background: #12151c; border: 1px solid #8c7e62; padding: 10px 16px; box-sizing: border-box; }
.mock-stage * { box-sizing: border-box; }
.mock-stage .trade-screen-cursor { outline: none; }
.mock-stage fxs-scrollable { display: block; overflow-y: auto; }
.mock-top { display: flex; flex-direction: row; align-items: center; justify-content: center; min-height: 52px; }
.mock-tab { padding: 10px 22px; cursor: pointer; text-transform: uppercase; color: #a9b3c1; border-bottom: 3px solid transparent; }
.mock-tab.on { color: #e5d2ac; border-color: #c8a85a; }
.mock-icon { display: flex; align-items: center; justify-content: center; flex: none; margin-right: 6px; border-radius: 4px; background: #39404f; color: #fff; font-size: 12px; }
.mock-input { font: inherit; width: 330px; height: 34px; padding: 0 10px; color: #fff; background: #0c0f15; border: 1px solid #8c7e62; }
`;
if (!document.getElementById("mock-trade-screen")) {
	const sheet = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/reference/Base/modules/core/ui/themes/default/default.css" });
	document.head.append(sheet, Object.assign(document.createElement("style"), { id: "mock-trade-screen", textContent: STYLES + CSS }));
}

// The screen is drawn at the game's 1080p size and shrunk to fit the window.
const fit = () => document.documentElement.style.setProperty("--mock-fit", Math.min(1, (document.documentElement.clientWidth - 70) / 1760, (innerHeight - 60) / 960).toFixed(4));
addEventListener("resize", fit);
fit();

// What each unassigned resource gives the empire in the Modern Age.
const UNASSIGNED = { YIELD_GOLD: { flat: 3 }, YIELD_HAPPINESS: { flat: 3 } };

const sum = (map) => Object.values(map).reduce((total, n) => total + n, 0);

function tile(text, px, colour) {
	const el = Object.assign(document.createElement("div"), { className: "mock-icon", textContent: text });
	el.style.width = el.style.height = `${px}px`;
	if (colour) el.style.borderBottom = `4px solid ${colour}`;
	return el;
}

export function render(fixture) {
	const { RESOURCES, SETTLEMENTS, PARTNERS, ROUTES } = fixture.state;
	const names = Object.keys(RESOURCES);
	const kind = (name) => RESOURCES[name][1];
	const total = (name) => RESOURCES[name][3] + sum(RESOURCES[name][4]);
	const ui = { picked: fixture.picked ?? null, place: fixture.place, enemy: null, search: fixture.search ?? "", show: "all", focuses: fixture.focuses, by: fixture.by, find: fixture.find, factory: fixture.factory };
	const held = SETTLEMENTS.map((each) => ({ ...each[4] }));
	const undo = [];
	// What each settlement makes before any resource, made up: some are
	// unhappy, others just short of a level, and cities have percentages.
	const happyBase = [104, 96, 113, -6, 52, 110, 41, 117, -3, 58, 112, 30, 119, 64];
	const start = SETTLEMENTS.map(([, type], i) =>
		Object.fromEntries([...FOCUSES, "YIELD_DIPLOMACY"].map((id, k) => [id, id == "YIELD_HAPPINESS" ? { base: happyBase[i % happyBase.length], percent: 0 } : { base: ((i * 7 + k * 13) % 60) + (type == "Town" ? 5 : 35), percent: type == "Town" ? 0 : ((i * 5 + k * 5) % 4) * 5 }])),
	);
	const total100 = ({ base, percent }) => (base * (100 + percent)) / 100;
	const tenths = (n) => Math.round(n * 10) / 10;
	// The unhappy start with the penalty in their percentages, as in the game.
	for (const made of start) for (const id of FOCUSES) if (id != "YIELD_HAPPINESS") made[id].percent -= Math.min(80, 5 * Math.max(0, -made.YIELD_HAPPINESS.base));
	const makes = (i) => raise(start[i], withHappiness({ makes: start[i], happiness: start[i].YIELD_HAPPINESS.base }, names.reduce((all, name) => addGain(all, gains(name, i), held[i][name] ?? 0), {})));
	const happy = (i) => total100(makes(i).YIELD_HAPPINESS);
	const empire = () => Object.fromEntries(FOCUSES.map((id) => [id, { base: SETTLEMENTS.reduce((n, _, i) => n + total100(makes(i)[id]), 0), percent: names.reduce((n, name) => n + (everywhere(name)[id]?.percent ?? 0) * held.reduce((m, map) => m + (map[name] ?? 0), 0), 0) }]));

	// What one adds, read from its words: to the settlement, or for a factory
	// resource to the whole empire.
	const read = (words) => [...words.matchAll(/\+(\d+)(%?) (food|production|gold|science|culture|happiness)(?! towards)/g)].reduce((all, [, amount, percent, type]) => addGain(all, { [`YIELD_${type.toUpperCase()}`]: percent ? { percent: Number(amount) } : { flat: Number(amount) } }), {});
	const everywhere = (name) => (kind(name) == "factory" ? read(RESOURCES[name][2]) : {});
	const gains = (name, i) => (kind(name) == "factory" ? {} : read(adds(name, i)));

	// GDP: one for each in a city, one more if imported, three in a factory.
	const gdpOf = (name, i) => (kind(name) == "factory" ? 3 : SETTLEMENTS[i][1] == "Town" ? 0 : 1);
	const gdpAt = (i) => names.reduce((n, name) => n + (held[i][name] ?? 0) * gdpOf(name, i) + (SETTLEMENTS[i][1] == "Town" ? 0 : importsAt(name, i)), 0);
	// What factory resources do for units.
	const FOR_UNITS = { Cotton: "UNITS_LAND", Citrus: "UNITS_NAVAL", Quinine: "UNITS_HEAL" };
	// And for yields, in a way that cannot be counted.
	const ALSO = { Coffee: "YIELD_PRODUCTION", Tin: "YIELD_FOOD" };
	const withGdp = (focuses, name, i) => (focuses.includes(GDP) ? addGain(gains(name, i), { [GDP]: { flat: gdpOf(name, i) } }) : gains(name, i));

	const free = (i) => SETTLEMENTS[i][2] - sum(held[i]);
	const left = (name) => total(name) - held.reduce((n, map) => n + (map[name] ?? 0), 0);
	// Your own copies go out first, so an import is assigned last.
	function importsAt(name, index) {
		let own = RESOURCES[name][3];
		for (let i = 0; i < index; i++) own -= Math.min(own, held[i][name] ?? 0);
		return Math.max(0, (held[index][name] ?? 0) - own);
	}
	function blocked(name, i) {
		const [, type, , built] = SETTLEMENTS[i];
		if (kind(name) == "city" && type == "Town") return "Cities Only";
		if (kind(name) != "factory") return "";
		if (!built.includes("factory")) return t("LOC_TRADE_SCREEN_NO_FACTORY");
		const other = names.find((each) => held[i][each] && each != name && kind(each) == "factory");
		return other ? t("LOC_COMMERCE_FACTORY_RESOURCES_LABEL", other) : "";
	}
	function adds(name, i) {
		const [, type, , built] = SETTLEMENTS[i];
		const or = (big) => (big ? 8 : 4);
		return (
			{
				Pearls: `+${or(type == "Capital")} happiness`,
				Silk: `+${or(type == "Capital")} culture`,
				Tobacco: `+${or(built.includes("rail"))} production`,
				Furs: `+${or(built.includes("rail"))} happiness`,
				Fish: `+${or(built.includes("port"))} food`,
			}[name] ?? RESOURCES[name][2]
		);
	}
	// Your own from the capital, the others by the routes that bring them.
	const originsOf = (name) => [
		...(RESOURCES[name][3] ? [{ city: SETTLEMENTS[0][0], icon: SETTLEMENTS[0][1].slice(0, 2), owner: null, count: RESOURCES[name][3] }] : []),
		...Object.entries(RESOURCES[name][4]).map(([owner, count]) => ({ city: ROUTES.find(([, leader, brings, , status]) => leader == owner && status == "on" && brings.includes(name))?.[0] ?? owner, owner, count })),
	];
	const entry = (name) => ({ id: name, name, classId: kind(name), className: CLASS_NAMES[kind(name)], letters: RESOURCES[name][0] });
	const canAdd = (name, i) => !fixture.locked && left(name) > 0 && free(i) > 0 && !blocked(name, i);
	const add = (name, i) => (held[i][name] = (held[i][name] ?? 0) + 1);
	const at = (id) => SETTLEMENTS.findIndex(([name]) => name == id);
	const act = (edit) => {
		undo.push(held.map((map) => ({ ...map })));
		edit();
		draw();
	};
	const put = (maps) => maps.forEach((map, i) => (held[i] = map));

	// Carries out a focus. Returns how many of each resource each settlement
	// gained or gave up, [name, i, count].
	function follow(focuses, first, reset) {
		const before = held.map((map) => ({ ...map }));
		const useful = (name) => focuses.some((id) => everywhere(name)[id]?.percent);
		const made = SETTLEMENTS.map((_, i) => makes(i));
		const whole = empire();
		const wants = (name) => useful(name) || focuses.includes(FOR_UNITS[name]) || focuses.includes(ALSO[name]);
		const swaps = !focuses.includes(GDP) && names.some((name) => left(name) && wants(name));
		const givesWay = (name) => swaps && !wants(name);
		if (reset) put(held.map((map) => Object.fromEntries(Object.entries(map).filter(([name]) => kind(name) == "factory" && !useful(name) && !givesWay(name)))));
		const settlements = SETTLEMENTS.map(([id, type], i) => ({ id, free: free(i), first: first.includes(id), happiness: happy(i), town: type == "Town", makes: makes(i), factory: names.find((name) => held[i][name] && kind(name) == "factory") ?? null }));
		const resources = names
			.filter((name) => kind(name) != "empire")
			.map((name) => ({ id: name, left: left(name), factory: kind(name) == "factory", also: focuses.includes(ALSO[name]), empire: addGain(everywhere(name), UNASSIGNED, -1), gains: Object.fromEntries(SETTLEMENTS.flatMap(([id], i) => (blocked(name, i) ? [] : [[id, addGain(addGain({}, withGdp(focuses, name, i)), focuses.includes(FOR_UNITS[name]) ? { [FOR_UNITS[name]]: { flat: 1 } } : {})]]))) }));
		const sofar = {};
		const note = (sums) => Object.entries(sums).forEach(([type, n]) => (sofar[type] = (sofar[type] ?? 0) + n));
		const everything = {};
		held.forEach((map, i) => {
			const lost = {};
			for (const name of names) {
				const n = (map[name] ?? 0) - (before[i][name] ?? 0);
				addGain(lost, withGdp(focuses, name, i), n);
				addGain(addGain(everything, everywhere(name), n), UNASSIGNED, -n);
			}
			note(worth(made[i], withHappiness({ makes: made[i], happiness: total100(made[i].YIELD_HAPPINESS) }, lost), SETTLEMENTS[i][1] == "Town"));
		});
		note(worth(whole, everything));
		for (const [name, id] of plan(focuses, settlements, resources, [0, 60, 120], empire(), sofar)) add(name, at(id));
		return names.flatMap((name) => held.map((map, i) => [name, i, (map[name] ?? 0) - (before[i][name] ?? 0)])).filter(([, , n]) => n);
	}
	// What a focus would do, by doing it and putting everything back.
	function preview(focuses, first, reset) {
		const before = held.map((map) => ({ ...map }));
		const made = SETTLEMENTS.map((_, i) => makes(i));
		const whole = empire();
		const gdpWas = SETTLEMENTS.map((_, i) => gdpAt(i));
		const moves = follow(focuses, first, reset);
		const after = kit.read().settlements;
		const words = (sums) =>
			Object.entries(sums)
				.filter(([, n]) => tenths(n))
				.sort(([a], [b]) => focuses.includes(b) - focuses.includes(a))
				.map(([type, n]) => `<span${n < 0 ? ' style="color:#ff9a88"' : ""}>${n < 0 ? "" : "+"}${tenths(n)} ${type == GDP ? GDP : type.slice(6).toLowerCase()}</span>`)
				.join(", ");
		const total = {};
		let turned = 0;
		const rows = after.map((each, i) => {
			const mine = moves.filter(([, where]) => where == i);
			const brings = (list) => {
				const gain = (of) => list.reduce((all, [name, n]) => addGain(all, of(name, i), n), {});
				return [countedAs(made[i], withHappiness({ makes: made[i], happiness: total100(made[i].YIELD_HAPPINESS) }, gain(gains)), each.town), worth(whole, gain(everywhere))];
			};
			const [here, all] = brings(mine.map(([name, , n]) => [name, n]));
			here[GDP] = gdpAt(i) - gdpWas[i];
			addSums(addSums(total, here), all);
			const bonuses = addSums(addSums({}, here), all);
			for (const part of brings(Object.entries(before[i]).map(([name, n]) => [name, -n]))) addSums(bonuses, part, -1);
			bonuses[GDP] = gdpAt(i);
			if (each.town) {
				delete bonuses.YIELD_PRODUCTION;
				turned += here.YIELD_PRODUCTION ?? 0;
			}
			const uncounted = each.holds.filter(({ id }) => !Object.keys({ ...gains(id, i), ...everywhere(id) }).length);
			return {
				...each,
				yields: each.yields.map((of) => ({ ...of, amount: tenths(total100(made[i][of.id])), change: tenths(here[of.id] ?? 0) })),
				holds: each.holds.map((hold) => ({ ...hold, added: Math.max(0, mine.find(([name]) => name == hold.id)?.[2] ?? 0) })),
				gains: [words(bonuses), ...uncounted.filter(({ id }) => kind(id) == "factory").map(({ id, count }) => factoryWords(id, count))].filter(Boolean).join(", "),
				others: uncounted.filter(({ id }) => kind(id) != "factory").map(({ id, count }) => `<div>${id}${count > 1 ? ` x${count}` : ""}: ${RESOURCES[id][2]}</div>`).join(""),
			};
		});
		const waiting = names.filter((name) => kind(name) != "empire");
		const then = waiting.map(left);
		put(before);
		const supply = waiting.map((name, i) => ({ id: name, count: then[i], was: left(name), added: Math.max(0, then[i] - left(name)) }));
		const count = sum(then);
		const was = sum(supply.map((each) => each.was));
		const earns = (n) => worth(whole, addGain({}, UNASSIGNED, n));
		addSums(total, earns(count - was));
		const list = (types, amountOf, change = {}) => types.map((id) => ({ id, name: id, icon: id[6], amount: tenths(amountOf(id)), change: tenths(change[id] ?? 0) }));
		const all = earns(count);
		return {
			rows,
			empire: list([...FOCUSES, "YIELD_DIPLOMACY"], (id) => sum(made.map((each) => total100(each[id]))), total).concat(total[GDP] ? [{ id: GDP, name: GDP, icon: "$", change: total[GDP] }] : []),
			waits: { count, holds: supply.filter((each) => each.count), each: t("LOC_TRADE_SCREEN_EACH", words(earns(1))), earns: list(Object.keys(all), (id) => all[id]) },
			sums: words({ ...total, YIELD_PRODUCTION: (total.YIELD_PRODUCTION ?? 0) - turned }),
			moves: moves.length,
		};
	}
	// What one really adds, in words, as trade-screen-data.js has it.
	function addsWords(name, i) {
		const from = kind(name) == "factory" ? empire() : makes(i);
		return adds(name, i).replace(/\+(\d+)(%?) (food|production|gold|science|culture|happiness)(?! towards)/g, (text, n, percent, word) => {
			const type = `YIELD_${word.toUpperCase()}`;
			const real = tenths(worth(from, { [type]: percent ? { percent: Number(n) } : { flat: Number(n) } })[type]);
			return percent ? `${text} (+${real})` : `+${real} ${word}`;
		});
	}

	// A factory as trade-screen-data.js has it.
	function factoryAt(i) {
		const makes = names.find((name) => held[i][name] && kind(name) == "factory") ?? null;
		const count = makes ? held[i][makes] : 0;
		return { icon: "Fa", makes, count, bonus: makes ? factoryWords(makes, count) : "" };
	}

	// What `count` copies of a factory resource do together.
	function factoryWords(name, count) {
		return together(RESOURCES[name][2], count, `<span style="color:#e5d2ac">(${t("LOC_TRADE_SCREEN_MAX_REACHED")})</span>`);
	}

	const kit = {
		preview,
		t,
		icon: (text, px) => tile(text, px),
		badged: (resource, px) => tile(resource.letters, px, CLASS_COLOURS[resource.classId]),
		read: () => ({
			locked: !!fixture.locked,
			resources: names.map((name) => {
				const own = RESOURCES[name][3];
				const waiting = left(name);
				return { ...entry(name), assignable: kind(name) != "empire", factory: kind(name) == "factory", effect: RESOURCES[name][2], words: RESOURCES[name][2], together: together(RESOURCES[name][2], total(name), `<span style="color:#e5d2ac">(${t("LOC_TRADE_SCREEN_MAX_REACHED")})</span>`), origins: originsOf(name), total: total(name), own, imports: RESOURCES[name][4], left: waiting, leftImported: Math.min(waiting, total(name) - own) };
			}),
			settlements: SETTLEMENTS.map(([name, type, slots, built], i) => ({
				id: name,
				name,
				icon: type.slice(0, 2),
				town: type == "Town",
				note: [type, ...built.filter((each) => each != "factory")].join(", "),
				factory: built.includes("factory") ? factoryAt(i) : null,
				yields: [...FOCUSES, "YIELD_DIPLOMACY"].map((id) => ({ id, name: id, icon: id[6], amount: tenths(total100(makes(i)[id])) })),
				used: sum(held[i]),
				slots,
				holds: names.filter((each) => held[i][each]).map((each) => ({ id: each, count: held[i][each], imported: importsAt(each, i) })),
			})),
			partners: PARTNERS.map(([name, standing, routes, limit]) => ({ id: name, name, portrait: name[0], standing, hostile: /Hostile|Unfriendly|At war/.test(standing), routes, limit })),
		}),
		spots: (name, place) => SETTLEMENTS.map(([id], i) => ({ id, here: held[i][name] ?? 0, free: free(i), canAdd: canAdd(name, i), why: held[i][name] || canAdd(name, i) ? "" : blocked(name, i), adds: addsWords(name, i) })).filter(({ id }) => !place || id == place),
		routes: () => ROUTES.map(([city, leader, brings, to, status]) => ({ state: status == "on" || status == "free" ? status : "no", city, icon: "Ci", owner: leader, leader, portrait: leader[0], resources: brings.map((each) => ({ ...entry(each), factory: kind(each) == "factory", words: RESOURCES[each][2] })), to: t("LOC_COMMERCE_TRADE_DELIVERED_TO", to, "Land"), why: status == "on" || status == "free" ? "" : status })),
		openTab: (name) => show(name),
		canUndo: () => undo.length > 0,
		focuses: [...FOCUSES.map((id) => ({ id, name: id[6] + id.slice(7).toLowerCase(), icon: id[6] })), { id: GDP, name: GDP, icon: "$" }],
		units: Object.entries(FOR_UNITS).filter(([name]) => RESOURCES[name]).map(([name, id]) => ({ id, letters: RESOURCES[name][0], classId: "factory", name: { UNITS_LAND: t("LOC_TRADE_SCREEN_LAND_UNITS"), UNITS_NAVAL: "Naval Units", UNITS_HEAL: "Healing" }[id], words: `${name}: ${RESOURCES[name][2]}` })),
		advisors: advisorsIn(fixture.age ?? "AGE_MODERN").map(([id, yields, choices]) => ({ id, yields, choices, why: reasonsIn(fixture.age ?? "AGE_MODERN")[id].map(([, text]) => t(text)).join("[N]"), name: { ECONOMIC: "Economic", SCIENCE: "Science", CULTURE: "Cultural", MILITARY: "Military" }[id.slice(8)] + " Advisor", icon: id[8] })),
		act: {
			fill: (focuses, first, reset) => act(() => void follow(focuses, first, reset)),
			more: (name, id, count = 1) => act(() => { for (let i = 0; i < count && canAdd(name, at(id)); i++) add(name, at(id)); }),
			less: (name, id) => act(() => held[at(id)][name]--),
			spread: (name) =>
				act(() => {
					for (;;) {
						const [best] = kit.spots(name).filter((spot) => spot.canAdd).sort((a, b) => (kind(name) == "factory" ? b.here - a.here || b.free - a.free : a.here - b.here || b.free - a.free));
						if (!best) return;
						add(name, at(best.id));
					}
				}),
			empty: (id) => act(() => (held[at(id)] = {})),
			unfactory: (id) => act(() => (held[at(id)] = Object.fromEntries(Object.entries(held[at(id)]).filter(([name]) => kind(name) != "factory")))),
			clear: () => act(() => put(held.map(() => ({})))),
			undo: () => {
				put(undo.pop());
				draw();
			},
		},
		searchBox(get, set, label) {
			const input = document.createElement("input");
			input.className = "mock-input";
			input.placeholder = label;
			input.value = get();
			input.addEventListener("input", () => set(input.value));
			input.addEventListener("click", () => input.focus());
			const box = document.createElement("div");
			box.append(input);
			box.refresh = () => (input.value = get());
			return box;
		},
	};

	const stage = document.createElement("div");
	stage.className = "mock-stage font-body";
	const top = document.createElement("div");
	top.className = "mock-top";
	stage.append(top);
	let shown = null;
	let current = null;
	let cursor = null;
	function draw() {
		top.innerHTML = "";
		for (const name of fixture.tabs ?? ["assign", "routes", "empire", "overview", "focus"]) {
			const el = Object.assign(document.createElement("div"), { className: `mock-tab font-title text-sm${name == current ? " on" : ""}`, textContent: TITLES[name] });
			el.addEventListener("click", () => show(name));
			top.append(el);
		}
		shown.draw();
	}
	function show(name) {
		shown?.root.remove();
		current = name;
		shown = tab(name, kit, ui);
		stage.append(shown.root);
		draw();
		cursor?.close();
		cursor = createCursor(shown.root, {
			active: () => steered == stage,
			focus(el) {
				el.tabIndex = -1;
				el.focus({ preventScroll: true });
				el.scrollIntoView({ block: "nearest" });
			},
		});
	}
	stage.addEventListener("mouseenter", () => (hovered = stage));
	stage.addEventListener("mousemove", (event) => {
		if (event.movementX || event.movementY) steered = null;
	});
	stage.steer = (key) => (key == "Enter" ? cursor.press() : cursor.move(key.slice(5).toLowerCase()));
	show(fixture.tab);
	return stage;
}
