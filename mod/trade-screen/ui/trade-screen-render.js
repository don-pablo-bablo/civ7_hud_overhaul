// Draws the trade screen's tabs: plain data in, DOM out, no engine
// calls, so tools/mock can draw them in a browser. The game side is
// trade-screen.js.
//
// The game's UI lays out with flex only: no tables, grids or gaps. Sizes
// are px at 1080p, as rem; text uses the game's classes, which follow its
// text size.

import { STOP } from "./trade-screen-cursor.js";

const C = "trade-screen";
const rem = (px) => `${(px / 18).toFixed(4)}rem`;

// The columns of each list, in px. 0 takes what is left.
const OVERVIEW = { name: 215, total: 64, own: 64, from: 250, left: 110, lost: 150, effect: 0 };
const FOCUS = { name: 240, slots: 56, holds: 0, gains: 250, first: 125 };
const EMPIRE = { name: 215, total: 64, does: 0, from: 520 };
const ASSIGN = { name: 240, slots: 56, holds: 0, gains: 220, adds: 150, clear: 46 };
const ROUTES = { city: 230, owner: 290, count: 130, brings: 0, to: 380 };

// The yields' colours, as the top bar's pills have them
// (hud-overhaul-pills.js, in the other mod).
const TINTS = {
	YIELD_FOOD: "96, 168, 56",
	YIELD_PRODUCTION: "184, 104, 52",
	YIELD_GOLD: "212, 160, 23",
	YIELD_SCIENCE: "59, 143, 217",
	YIELD_CULTURE: "155, 89, 208",
	YIELD_HAPPINESS: "224, 138, 46",
	YIELD_DIPLOMACY: "63, 179, 154",
	GDP: "170, 150, 100",
};

const columns = (list, sizes) =>
	Object.entries(sizes)
		.map(([name, px]) => `.${C}-${list}-${name} { ${px ? `width: ${rem(px)}; flex: none;` : "flex: 1 1 0; min-width: 0;"} }`)
		.join("\n");

export const STYLES = `
.${C} { display: flex; flex-direction: row; flex: 1 1 0; min-height: 0; width: 100%; padding: ${rem(12)} ${rem(8)} ${rem(8)}; pointer-events: auto; color: #e5e1d8; }
.${C}-main { display: flex; flex-direction: column; flex: 1 1 0; min-width: 0; min-height: 0; }
.${C}-side { display: flex; flex-direction: column; flex: none; min-height: 0; width: ${rem(350)}; }
.${C}-side-left { margin-right: ${rem(22)}; }
.${C}-side-right { margin-left: ${rem(22)}; width: ${rem(380)}; }
.${C}-head { display: flex; flex-direction: row; align-items: center; flex: none; min-height: ${rem(46)}; border-bottom: ${rem(1)} solid #53565d; }
.${C}-head > * { margin-right: ${rem(10)}; }
.${C}-push { flex: 1 1 0; }
.${C}-scroll { flex: 1 1 0; min-height: 0; width: 100%; }
.${C}-body { display: flex; flex-direction: column; width: 100%; padding-right: ${rem(16)}; }
.${C}-row { display: flex; flex-direction: row; align-items: center; flex: none; width: 100%; padding: ${rem(3)} ${rem(6)}; border-bottom: ${rem(1)} solid #262c37; }
.${C}-labels { color: #a9b3c1; padding-right: ${rem(22)}; }
.${C}-group { display: flex; flex-direction: row; align-items: center; color: #e5d2ac; padding: ${rem(6)} ${rem(6)} ${rem(3)}; border-bottom: ${rem(1)} solid #53565d; }
.${C}-cell { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; padding-right: ${rem(8)}; }
.${C}-whole { flex-wrap: nowrap; }
.${C}-center { justify-content: center; text-align: center; }
.${C}-name { color: #ffffff; }
.${C}-quiet { color: #a9b3c1; }
.${C}-bad { color: #ff9a88; }
.${C}-good { color: #8fdc7c; }
.${C}-lost { background-color: rgba(150, 40, 30, 0.22); }
.${C}-link { cursor: pointer; }
.${C}-link:hover { background-color: rgba(255, 255, 255, 0.07); }
.${C}-held { display: flex; flex-direction: row; align-items: center; margin: ${rem(2)} ${rem(11)} ${rem(2)} 0; }
.${C}-held > * { margin-right: ${rem(4)}; }
.${C}-match { border: ${rem(2)} solid #c8a85a; border-radius: ${rem(4)}; padding: 0 ${rem(3)}; }
.${C}-imported { color: #ffbf6b; border: ${rem(1)} solid #8a6428; border-radius: ${rem(9)}; padding: 0 ${rem(7)}; margin: ${rem(1)} ${rem(4)} ${rem(1)} 0; }
.${C}-button { display: flex; flex-direction: row; align-items: center; justify-content: center; min-width: ${rem(32)}; min-height: ${rem(29)}; padding: 0 ${rem(10)}; margin-right: ${rem(6)}; border: ${rem(1)} solid #66728a; border-radius: ${rem(4)}; background-color: #262e3c; color: #ffffff; cursor: pointer; }
.${C}-button:hover { background-color: #3a4660; }
.${C}-button.${C}-on { background-color: #c8a85a; border-color: #c8a85a; color: #15120c; }
.${C}-button.${C}-primary { border-color: #8fdc7c; background-color: #2f5a35; }
.${C}-button.${C}-primary:hover { background-color: #3d7445; }
.${C}-button.${C}-off { opacity: 0.3; pointer-events: none; }
.${C}-total { font-size: ${rem(19)}; line-height: 1.3; }
.${C}-tabs { width: ${rem(1560)}; max-width: 100%; }
.${C}-held.${C}-link { border-radius: ${rem(4)}; padding: ${rem(1)} ${rem(3)}; }
.${C}-count { width: ${rem(32)}; text-align: center; color: #ffffff; margin-right: ${rem(6)}; }
.${C}-stack { display: flex; flex-direction: row; align-items: center; flex: none; min-height: ${rem(35)}; padding: 0 ${rem(7)}; border: ${rem(1)} solid transparent; border-radius: ${rem(5)}; cursor: pointer; }
.${C}-stack:hover { background-color: rgba(255, 255, 255, 0.07); }
.${C}-stack.${C}-on { border-color: #c8a85a; background-color: rgba(200, 168, 90, 0.15); }
.${C}-stack.${C}-none { opacity: 0.5; }
.${C}-stack > .${C}-name { margin-left: ${rem(9)}; }
.${C}-source { display: flex; flex-direction: column; flex: none; border: ${rem(1)} solid #2d3441; border-radius: ${rem(4)}; background-color: rgba(23, 27, 36, 0.9); padding: ${rem(9)} ${rem(12)}; margin-top: ${rem(9)}; cursor: pointer; }
.${C}-source:hover { border-color: #66728a; }
.${C}-source.${C}-on { border-color: #ff9a88; }
.${C}-line { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; }
.${C}-locked { flex: none; color: #ff9a88; border: ${rem(1)} solid #7a3a30; border-radius: ${rem(4)}; background-color: rgba(122, 40, 30, 0.25); padding: ${rem(5)} ${rem(11)}; margin-top: ${rem(8)}; }
${columns("overview", OVERVIEW)}
${columns("empire", EMPIRE)}
${columns("assign", ASSIGN)}
${columns("focus", FOCUS)}
${columns("routes", ROUTES)}
.${C}-slots { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; flex: 1 1 0; min-width: 0; }
.${C}-slot { display: flex; align-items: center; justify-content: center; flex: none; width: ${rem(42)}; height: ${rem(42)}; margin: ${rem(2)} ${rem(5)} ${rem(2)} 0; border: ${rem(1)} solid #53565d; border-radius: ${rem(5)}; background-color: rgba(0, 0, 0, 0.3); }
.${C}-slot > * { margin-right: 0 !important; }
.${C}-slot-foreign { border-color: #ffbf6b; }
.${C}-slot.${C}-link:hover { border-color: #ff9a88; }
.${C}-waits { display: flex; flex-direction: column; flex: none; min-height: ${rem(118)}; margin-top: ${rem(8)}; padding: ${rem(8)} ${rem(10)}; border: ${rem(1)} solid #2d3441; border-radius: ${rem(4)}; background-color: rgba(23, 27, 36, 0.9); }
.${C}-waits .${C}-held { margin-right: ${rem(14)}; }
.${C}-box { width: ${rem(46)}; height: ${rem(46)}; margin: ${rem(1)} ${rem(4)} ${rem(1)} 0; }
.${C}-box-new { position: relative; border: ${rem(3)} solid #a4ff8a; background-color: rgba(143, 220, 124, 0.45); }
.${C}-box-plus { position: absolute; top: ${rem(-7)}; right: ${rem(-7)}; display: flex; align-items: center; justify-content: center; width: ${rem(18)}; height: ${rem(18)}; border-radius: ${rem(9)}; background-color: #a4ff8a; color: #10240a; }
.${C}-box-free.${C}-box-fits { border-color: #8fdc7c; background-color: rgba(143, 220, 124, 0.14); color: #ffffff; cursor: pointer; }
.${C}-box-free.${C}-box-fits.${C}-box-aim { border: ${rem(3)} solid #a4ff8a; background-color: rgba(143, 220, 124, 0.45); }
.${C}-place.${C}-link:hover { background-color: rgba(38, 46, 60, 0.9); }
.${C}-place.${C}-lost { background-color: rgba(150, 40, 30, 0.22); }
.${C}-place.${C}-on { border-color: #c8a85a; background-color: rgba(200, 168, 90, 0.12); }
.${C}-tall { min-height: ${rem(40)}; }
.${C}-offer { margin: ${rem(3)} 0 ${rem(3)} ${rem(6)}; }
.${C}-planned .${C}-place .${C}-box-old { opacity: 0.45; }
.${C}-place { margin-top: ${rem(7)}; padding: ${rem(6)} ${rem(6)}; border: ${rem(1)} solid #343c4b; border-radius: ${rem(4)}; background-color: rgba(23, 27, 36, 0.9); }
.${C}-box-free { border-color: #a9b3c1; background-color: rgba(0, 0, 0, 0.45); }
.${C}-gap { width: ${rem(18)}; flex: none; }
.${C}-amounts { display: flex; flex-direction: row; align-items: center; flex-wrap: wrap; }
.${C}-amounts.${C}-whole { flex-wrap: nowrap; flex: none; }
.${C}-amount { display: flex; flex-direction: row; align-items: center; flex: none; }
.${C}-amount > .${C}-change { margin-left: ${rem(4)}; }
.${C}-pill { min-height: ${rem(28)}; margin: ${rem(2)} ${rem(6)} ${rem(2)} 0; padding: 0 ${rem(11)} 0 ${rem(3)}; border: ${rem(1)} solid rgba(150, 140, 120, 0.55); border-radius: ${rem(14)}; background-color: rgba(150, 140, 120, 0.22); }
.${C}-pill.${C}-slim { min-height: ${rem(24)}; margin: ${rem(3)} ${rem(4)} ${rem(1)} 0; padding: 0 ${rem(7)} 0 ${rem(2)}; border-radius: ${rem(12)}; }
.${C}-slim > * { margin-right: ${rem(3)}; }
.${C}-slim > .${C}-change { margin-right: 0; }
${Object.entries(TINTS).map(([id, rgb]) => `.${C}-pill-${id} { background-color: rgba(${rgb}, 0.22); border-color: rgba(${rgb}, 0.55); }`).join("\n")}
.${C}-check { flex: none; width: ${rem(18)}; height: ${rem(18)}; border: ${rem(2)} solid #66728a; border-radius: ${rem(3)}; }
.${C}-check.${C}-on { border-color: #c8a85a; background-color: #c8a85a; }
.${C}-advisor { display: flex; flex-direction: row; align-items: center; flex: none; padding: ${rem(6)} ${rem(7)}; margin-top: ${rem(5)}; border: ${rem(1)} solid #2d3441; border-radius: ${rem(5)}; background-color: rgba(23, 27, 36, 0.9); cursor: pointer; }
.${C}-chips { display: flex; flex-direction: row; flex-wrap: wrap; margin-top: ${rem(5)}; }
.${C}-chip { flex: none; margin: 0 ${rem(3)} ${rem(3)} 0; padding: ${rem(3)} ${rem(4)}; border: ${rem(1)} solid #66728a; border-radius: ${rem(12)}; color: #a9b3c1; }
.${C}-chip.${C}-on { border-color: #c98bea; background-color: rgba(150, 90, 190, 0.35); color: #ffffff; }
.${C}-advisor:hover { border-color: #66728a; }
.${C}-place > .${C}-cell[${STOP}] { align-self: stretch; }
.trade-screen-cursor { box-shadow: inset 0 0 0 ${rem(3)} #ffffff; }
.${C}-place > .${C}-cell.trade-screen-cursor { box-shadow: 0 0 0 ${rem(3)} #ffffff; }
.${C}-factory { display: flex; flex-direction: row; align-items: center; flex: none; min-height: ${rem(36)}; margin-left: ${rem(8)}; padding: 0 ${rem(10)} 0 ${rem(3)}; border: ${rem(1)} solid rgba(201, 139, 234, 0.65); border-radius: ${rem(18)}; background-color: rgba(150, 90, 190, 0.25); color: #ffffff; }
.${C}-factory > * { margin-right: ${rem(3)}; }
.${C}-factory-empty { border-style: dashed; background-color: rgba(0, 0, 0, 0.3); color: #a9b3c1; }
.${C}-dim { opacity: 0.45; }
.${C}-factories { display: flex; flex-direction: row; align-items: stretch; flex-wrap: wrap; flex: none; padding: ${rem(4)} 0; }
.${C}-beside { margin-left: ${rem(8)}; }
.${C}-factories-name { flex: none; }
.${C}-factories > .${C}-factories-name { align-self: center; margin-right: ${rem(14)}; }
.${C}-card { display: flex; flex-direction: row; align-items: flex-start; flex: none; width: ${rem(234)}; margin: ${rem(4)} ${rem(6)} ${rem(4)} 0; padding: ${rem(7)} ${rem(8)}; border: ${rem(1)} solid rgba(201, 139, 234, 0.45); border-radius: ${rem(5)}; background-color: rgba(23, 27, 36, 0.9); }
.${C}-card-big { display: flex; align-items: center; justify-content: center; flex: none; width: ${rem(52)}; height: ${rem(52)}; margin-right: ${rem(9)}; }
.${C}-card-big > * { margin-right: 0 !important; }
.${C}-card-empty .${C}-card-big { border: ${rem(1)} dashed #a9b3c1; border-radius: ${rem(5)}; background-color: rgba(0, 0, 0, 0.45); }
.${C}-picker { display: flex; flex-direction: column; flex: none; padding: ${rem(4)} ${rem(8)}; margin-bottom: ${rem(4)}; border: ${rem(1)} solid #c98bea; border-radius: ${rem(5)}; background-color: rgba(150, 90, 190, 0.28); }
.${C}-picker-title { display: flex; flex-direction: row; align-items: center; flex: none; }
.${C}-picker-title > * { margin-right: ${rem(8)}; }
.${C}-header { display: flex; flex-direction: column; flex: none; }
.${C}-picks { display: flex; flex-direction: row; align-items: stretch; flex-wrap: wrap; flex: none; }
.${C}-pick { display: flex; flex-direction: row; align-items: center; flex: none; width: ${rem(300)}; margin: ${rem(3)} ${rem(8)} ${rem(3)} 0; padding: ${rem(4)} ${rem(8)} ${rem(4)} ${rem(4)}; border: ${rem(1)} solid #66728a; border-radius: ${rem(5)}; background-color: #1c222d; cursor: pointer; }
.${C}-pick:hover { border-color: #8fdc7c; background-color: rgba(143, 220, 124, 0.14); }
.${C}-pick.${C}-off { opacity: 0.4; pointer-events: none; }
.${C}-factories-end { border-bottom: ${rem(1)} solid #53565d; }
.${C}-card.${C}-link:hover { background-color: rgba(38, 46, 60, 0.9); }
.${C}-card.${C}-on { border-color: #c98bea; background-color: rgba(150, 90, 190, 0.28); }
.${C}-card-empty { border-style: dashed; }
.${C}-card-act { margin-top: ${rem(5)}; }
.${C}-card-fits { border-color: #8fdc7c; background-color: rgba(143, 220, 124, 0.14); }
.${C}-advisor.${C}-on { border-color: #c8a85a; background-color: rgba(200, 168, 90, 0.15); }
`;

const SMALL = "font-body text-xs";
const TEXT = "font-body text-sm";

function div(className, ...children) {
	const el = document.createElement("div");
	if (className) el.className = className;
	el.append(...children.filter((child) => child !== null && child !== undefined && child !== "").map((child) => (typeof child == "object" ? child : String(child))));
	return el;
}

// One tab. `kit` is what the two sides differ in:
//   t(key, ...args)      a key's text
//   icon(url, px)        an icon; badged(resource, px) one with its class's
//   searchBox(get, set)  a text box
//   read()               what trade-screen-data.js's snapshot returns
//   spots(id, place)     its spots, or only the one in a settlement, routes() its routes
//   openTab(name)        shows another tab
//   focuses   [{ id, name, icon }], the yields to choose from
//   advisors  [{ id, name, icon, why, yields, choices }], `yields` the ids each asks
//     for, `choices` { ids, start } those the player picks from, if any, and
//     which it starts on
//   units                          what factories can do for units:
//     [{ id, name, words, and the icons of the resource that does it }], empty
//     outside the Modern Age
//   preview(focuses, first, reset)  what those yields would do: { rows,
//     empire, waits, sums, moves }. `rows` are the settlements as they would
//     be, with `added` in their holds, `change` in their yields, `gains` all
//     that what they hold brings and `others` what that does besides.
//     `empire` is [{ id, name, icon, amount, change }], the empire's yields,
//     and GDP, without an amount, where it changes.
//     `waits` is { count, holds, each, earns }, the resources left unassigned
//     and what they earn, one and (as `empire`) all. `sums` is all that
//     changes for the empire, the yields chosen first, without the production
//     of towns, which becomes gold. `each`, `gains`, `others` and `sums` are
//     HTML.
//   act: { more, less, spread, empty, clear, undo }, `more` with how
//     many, else one, `less` with whether to take back an import, `empty` for one
//     settlement and `clear` for all, canUndo()
// `ui` is what the player has picked, kept from tab to tab:
//   { picked, enemy, search, show }, `search` for the trade routes and `find`
//   for the overview
//   for the assign tab also `by` and `place`, see assign
//   and for the focus tab `focuses`, the ids of the yields chosen, `reset`
//   and `first`, a Set of the settlements to fill first
// Returns { root, draw }; call draw when anything has changed.
export function tab(name, kit, ui) {
	return { overview, empire, assign, focus, routes }[name](kit, ui);
}

// The game's own scroll box, which takes the mouse wheel anywhere over it.
function scroller() {
	const box = document.createElement("fxs-scrollable");
	box.setAttribute("handle-gamepad-pan", "true");
	box.classList.add(`${C}-scroll`);
	const body = div(`${C}-body`);
	box.append(body);
	return { box, body };
}

// Lets a controller's cursor stop at something. `key` finds it again once it
// is drawn anew.
function stop(el, key = "") {
	el.setAttribute(STOP, key);
	return el;
}

function button(text, click, { off = false, on = false, primary = false, tip = "" } = {}) {
	const el = div(`${C}-button ${TEXT}${off ? ` ${C}-off` : ""}${on ? ` ${C}-on` : ""}${primary ? ` ${C}-primary` : ""}`, text);
	if (tip) el.dataset.tooltipContent = tip;
	if (!off) el.addEventListener("click", click);
	return stop(el, `button ${text}`);
}

function cell(list, column, className, ...children) {
	return div(`${C}-cell ${C}-${list}-${column} ${className}`, ...children);
}

function labels(list, entries) {
	return div(`${C}-row ${C}-labels ${SMALL}`, ...entries.map(([column, text, center]) => cell(list, column, center ? `${C}-center` : "", text)));
}

const counted = (text, count) => `${text}: ${count}`;
const heading = (text) => div("font-title text-sm uppercase text-secondary", text);
const imported = (text) => div(`${C}-imported ${SMALL}`, text);

function html(className, text) {
	const el = div(className);
	el.innerHTML = text;
	return el;
}

// The resources by class, in the order read() gives them: [class's name,
// its resources].
function byClass(resources) {
	const groups = new Map();
	for (const each of resources) {
		if (!groups.has(each.className)) groups.set(each.className, []);
		groups.get(each.className).push(each);
	}
	return [...groups];
}

function overview(kit, ui) {
	const { t } = kit;
	const list = scroller();
	const sources = scroller();
	const top = div("");
	const search = kit.searchBox(
		() => ui.find ?? "",
		(text) => {
			ui.find = text;
			draw();
		},
		t("LOC_OPTIONS_SEARCH"),
	);
	stop(search, "search");
	const beside = div(`${C}-line`);
	const root = div(C, div(`${C}-main`, div(`${C}-head`, search, beside), top, list.box), div(`${C}-side ${C}-side-right`, div(`${C}-head`, heading(t("LOC_TRADE_SCREEN_IMPORTS"))), sources.box));

	function draw() {
		const { resources, partners } = kit.read();
		const from = partners.filter((partner) => resources.some((each) => each.imports[partner.id]));
		// Whoever likes you least is the likeliest to go to war.
		if (!from.some((partner) => partner.id == ui.enemy)) ui.enemy = from[0]?.id;
		const enemy = from.find((partner) => partner.id == ui.enemy);

		top.innerHTML = "";
		top.append(
			labels("overview", [
				["name", t("LOC_PLOT_TOOLTIP_RESOURCE")],
				["total", t("LOC_PROFILE_CHALLENGE_COMPLETION_TOTAL"), true],
				["own", t("LOC_TRADE_SCREEN_OWN"), true],
				["from", t("LOC_COMMERCE_EMPIRE_RESOURCES_ORIGIN_TITLE")],
				["left", t("LOC_RESOURCE_UNASSIGNED"), true],
				["lost", enemy ? t("LOC_DIPLOMACY_ACTION_DECLARE_WAR_WITH", enemy.name) : "", true],
				["effect", t("LOC_POLICIES_BONUSES_TITLE")],
			]),
		);

		// By name, where it comes from or what it does.
		const words = (ui.find ?? "").trim().toLowerCase();
		const match = (text) => text.toLowerCase().includes(words);
		const shown = resources.filter((each) => !words || match(each.name) || match(html("", each.effect).textContent) || partners.some((partner) => each.imports[partner.id] && match(partner.name)));
		beside.innerHTML = "";
		if (ui.find) {
			const clear = () => {
				ui.find = "";
				search.refresh?.();
				draw();
			};
			beside.append(button(t("LOC_UI_CLEAR"), clear));
		}

		list.body.innerHTML = "";
		for (const [className, group] of byClass(shown)) {
			list.body.append(div(`${C}-group ${SMALL}`, className));
			for (const each of group) {
				const lost = each.imports[ui.enemy] ?? 0;
				const row = div(
					`${C}-row ${C}-place ${C}-link${lost ? ` ${C}-lost` : ""}`,
					stop(cell("overview", "name", `${C}-whole`, boxed(kit, each), div(`${C}-name ${TEXT}`, each.name)), each.id),
					cell("overview", "total", `${C}-center ${C}-name ${TEXT}`, each.total),
					cell("overview", "own", `${C}-center ${TEXT}${each.own ? "" : ` ${C}-quiet`}`, each.own),
					cell("overview", "from", "", ...partners.filter((partner) => each.imports[partner.id]).map((partner) => imported(`${partner.name}${each.imports[partner.id] > 1 ? ` x${each.imports[partner.id]}` : ""}`))),
					cell("overview", "left", `${C}-center ${TEXT}`, each.assignable ? each.left : ""),
					cell("overview", "lost", `${C}-center ${C}-bad ${TEXT}`, lost ? `-${lost}` : ""),
					html(`${C}-overview-effect ${C}-quiet ${SMALL}`, each.effect),
				);
				row.addEventListener("click", () => {
					ui.search = each.name;
					ui.show = "all";
					kit.openTab("routes");
				});
				list.body.append(row);
			}
		}
		if (resources.length && !shown.length) list.body.append(div(`${C}-group ${TEXT}`, t("LOC_UI_SEARCH_NO_RESULTS")));
		if (!resources.length) list.body.append(div(`${C}-group ${TEXT}`, t("LOC_COMMERCE_NO_UNASSIGNED_CONNECTED_RESOURCES_NO_RESOURCES")));

		sources.body.innerHTML = "";
		for (const partner of from) {
			const brought = resources.filter((each) => each.imports[partner.id]);
			const el = div(
				`${C}-source${partner == enemy ? ` ${C}-on` : ""}`,
				div(`${C}-line`, kit.icon(partner.portrait, 50), div(`${C}-name ${TEXT}`, partner.name), div(`${C}-push`), div(`${partner.hostile ? `${C}-bad` : `${C}-quiet`} ${SMALL}`, partner.standing)),
				div(`${C}-line`, ...brought.map((each) => div(`${C}-held`, boxed(kit, each), each.imports[partner.id] > 1 ? div(TEXT, `x${each.imports[partner.id]}`) : null))),
			);
			el.addEventListener("click", () => {
				ui.enemy = partner.id;
				draw();
			});
			sources.body.append(stop(el, `from ${partner.id}`));
		}
		if (!from.length) sources.body.append(div(`${C}-group ${TEXT}`, t("LOC_TERM_NONE")));
	}
	return { root, draw };
}

// A resource's icon and how many, and how many of those are imported.
function held(kit, resource, count, importedCount = 0) {
	const el = div(`${C}-held`, kit.badged(resource, 26), count > 1 ? div(SMALL, `x${count}`) : null, importedCount ? imported(importedCount) : null);
	el.dataset.tooltipContent = importedCount ? `${resource.name}[N]${kit.t("LOC_TRADE_SCREEN_COUNT_IMPORTED", importedCount)}` : resource.name;
	return el;
}

// One entry of a list on the left.
function entry(on, click, icon, name, ...rest) {
	const el = div(`${C}-stack${on ? ` ${C}-on` : ""}`, icon, div(`${C}-name ${TEXT}`, name), div(`${C}-push`), ...rest);
	el.addEventListener("click", click);
	return stop(el, `entry ${name}`);
}

const slotsOf = (each) => div(`${C}-cell ${C}-center ${TEXT}${each.slots > each.used ? ` ${C}-good` : ""}`, `${each.used}/${each.slots}`);

const lockedNote = (kit) => div(`${C}-locked ${TEXT}`, kit.t("LOC_UI_RESOURCE_ALLOCATION_RESOURCE_SLOT_REQUIRED"));

// Takes everything back from one settlement; `before` runs first.
const emptyButton = (kit, locked, settlement, text, before) =>
	button(text, () => (before?.(), kit.act.empty(settlement.id)), { off: locked || !settlement.holds.length, tip: kit.t("LOC_COMMERCE_UNASSIGN_RESOURCES", settlement.name) });

const undoButton = (kit, locked) => button(kit.t("LOC_SEARCH_NAVTRAY_UNDO"), kit.act.undo, { off: locked || !kit.canUndo() });

const clearButton = (kit, locked, settlements, before) =>
	button(kit.t("LOC_COMMERCE_UNASSIGN_ALL_RESOURCES_LABEL"), () => (before?.(), kit.act.clear()), { off: locked || !settlements.some((each) => each.holds.length), tip: kit.t("LOC_COMMERCE_UNASSIGN_ALL_RESOURCES_TOOLTIP") });

// How much is waiting to be assigned, and how many slots are open.
function waitingOf(kit, assignable, settlements) {
	const waiting = assignable.reduce((sum, each) => sum + each.left, 0);
	const open = settlements.reduce((sum, each) => sum + Math.max(0, each.slots - each.used), 0);
	return div("", heading(counted(kit.t("LOC_RESOURCE_UNASSIGNED"), waiting)), div(`${C}-quiet ${SMALL}`, counted(kit.t("LOC_COMMERCE_RESOURCE_SETTLEMENT_SORT_OPEN_SLOTS"), open)));
}

function resourceEntry(kit, each, on, click) {
	const el = entry(on, click, kit.badged(each, 26), each.name, each.leftImported ? imported(kit.t("LOC_TRADE_SCREEN_COUNT_IMPORTED", each.leftImported)) : null, div(`${C}-count ${TEXT}`, each.left));
	if (!each.left) el.classList.add(`${C}-none`);
	return el;
}

// The resources that work for the whole empire by themselves, assigned to no
// settlement: what all copies of each do together, and where they come from.
function empire(kit) {
	const { t } = kit;
	const list = scroller();
	const root = div(
		C,
		div(
			`${C}-main`,
			div(`${C}-head`, heading(t("LOC_COMMERCE_EMPIRE_RESOURCE_TITLE")), div(`${C}-quiet ${TEXT}`, t("LOC_COMMERCE_EMPIRE_RESOURCES_DESCRIPTION"))),
			labels("empire", [
				["name", t("LOC_PLOT_TOOLTIP_RESOURCE")],
				["total", t("LOC_PROFILE_CHALLENGE_COMPLETION_TOTAL"), true],
				["does", t("LOC_TRADE_SCREEN_TOTAL_BONUS")],
				["from", t("LOC_COMMERCE_EMPIRE_RESOURCES_ORIGIN_TITLE")],
			]),
			list.box,
		),
	);

	function draw() {
		const { resources, partners } = kit.read();
		const shown = resources.filter((each) => !each.assignable).sort((a, b) => b.total - a.total);
		list.body.innerHTML = "";
		if (!shown.length) list.body.append(div(`${C}-group ${TEXT}`, t("LOC_COMMERCE_NO_EMPIRE_RESOURCES_DESCRIPTION")));
		for (const each of shown) {
			const origins = each.origins.map(({ city, icon, owner, count }) => {
				// Your own settlement's icon, or else the leader's or city-state's.
				const shows = owner === null ? icon : partners.find(({ id }) => id === owner)?.portrait;
				const text = count > 1 ? `${city} x${count}` : city;
				return div(`${C}-held`, shows ? kit.icon(shows, 50) : null, owner === null ? div(TEXT, text) : imported(text));
			});
			list.body.append(
				div(
					`${C}-row ${C}-place`,
					stop(cell("empire", "name", `${C}-whole`, boxed(kit, each), div(`${C}-name ${TEXT}`, each.name)), each.id),
					cell("empire", "total", `${C}-center ${C}-name ${TEXT}`, each.total),
					html(`${C}-cell ${C}-empire-does ${C}-good ${C}-total`, `<div>${each.together}</div>`),
					cell("empire", "from", "", ...origins),
				),
			);
		}
	}
	return { root, draw };
}

// Cities before towns, and in each those with a factory first; sort keeps
// the order they come in.
const ordered = (list) => [...list].sort((a, b) => !!a.town - !!b.town || !!b.factory - !!a.factory);

// What a settlement's factory makes, as a badge by its name: the factory's
// icon and the resource, or "Empty". `factory` is { icon, makes, count,
// added }, `added` how many a focus would add.
function factoryBadge(kit, factory, resources) {
	const made = factory.makes && resources.find(({ id }) => id == factory.makes);
	const el = div(`${C}-factory${made ? "" : ` ${C}-factory-empty`} ${TEXT}`, kit.icon(factory.icon, 30), made ? kit.badged(made, 30) : null, div("", made ? `x${factory.count}` : kit.t("LOC_UI_CREATE_GAME_EMPTY")), factory.added ? div(`${C}-good`, `+${factory.added}`) : null);
	el.dataset.tooltipContent = made ? kit.t("LOC_COMMERCE_FACTORY_RESOURCES_LABEL", made.name) : kit.t("LOC_COMMERCE_FACTORY_RESOURCES_LABEL_NO_PRODUCTION");
	return el;
}

// A settlement's factory as a card: the resource it makes, large, or the
// factory's icon in an empty box, then what it makes and what that does.
// `click` is set when a click on it does something, and `unmake`, a button
// to take its resource back, while it is picked.
function factoryCard(kit, settlement, resources, { fits, on, click, unmake }) {
	const { factory } = settlement;
	const made = factory.makes && resources.find(({ id }) => id == factory.makes);
	const el = div(
		`${C}-card${made ? "" : ` ${C}-card-empty`}${fits ? ` ${C}-card-fits` : ""}${on ? ` ${C}-on` : ""}${click ? ` ${C}-link` : ""}`,
		div(`${C}-card-big`, made ? kit.badged(made, 50) : kit.icon(factory.icon, 34)),
		div(
			`${C}-main`,
			div(`${C}-line`, made ? kit.icon(factory.icon, 24) : null, div(`${C}-name ${TEXT}`, settlement.name)),
			div(`${made ? `${C}-name` : `${C}-quiet`} ${TEXT}`, made ? `${made.name} x${factory.count}` : kit.t("LOC_UI_CREATE_GAME_EMPTY")),
			made ? html(`${C}-good ${SMALL}`, `<div>${factory.bonus}</div>`) : null,
			made && unmake ? div(`${C}-line ${C}-card-act`, unmake) : null,
		),
	);
	el.dataset.tooltipContent = made ? kit.t("LOC_COMMERCE_FACTORY_RESOURCES_LABEL", made.name) : kit.t("LOC_COMMERCE_FACTORY_RESOURCES_LABEL_NO_PRODUCTION");
	if (click) el.addEventListener("click", click);
	return stop(el, `factory ${settlement.id}`);
}

// The resources on the left and every settlement with its slots on the
// right. One side stays picked while the other is clicked, so nothing is
// dragged and nothing picked twice:
//   ui.by "resource": a resource is picked, and each click on a settlement
//     assigns one there, or on an open slot fills every one up to it.
//   ui.by "settlement": a settlement is picked, and each click on a resource
//     assigns one to it.
// A click on a resource in a slot takes it back.
function assign(kit, ui) {
	const { t, act } = kit;
	const side = scroller();
	const main = scroller();
	const top = div("");
	const head = div(`${C}-header`);
	const root = div(C, div(`${C}-side ${C}-side-left`, top, side.box), div(`${C}-main`, head, main.box));
	ui.by ??= "settlement";

	const set = (change) => {
		Object.assign(ui, change);
		draw();
	};
	// A click here is not one on the row around it.
	const only = (el) => {
		el.addEventListener("click", (event) => event.stopPropagation());
		return el;
	};

	function taken(resource, imports, settlement, locked) {
		const el = stop(boxed(kit, resource, false), `held ${settlement.id}`);
		if (imports) el.classList.add(`${C}-slot-foreign`);
		el.dataset.tooltipContent = [resource.name, imports ? t("LOC_TRADE_SCREEN_COUNT_IMPORTED", 1) : "", resource.words, wide(kit, resource), locked ? "" : t("LOC_UI_RESOURCE_ALLOCATION_UNASSIGN")].filter(Boolean).join("[N]");
		if (locked) return el;
		el.classList.add(`${C}-link`);
		el.addEventListener("click", () => act.less(resource.id, settlement.id, imports));
		return only(el);
	}

	// The open slots. Those the picked resource can fill light up, and those a
	// click would fill, up to the pointer, more so.
	function open(id, count, fills, click) {
		const slots = Array.from({ length: count }, () => div(`${C}-slot ${C}-box ${C}-box-free`));
		slots.slice(0, fills).forEach((el, i) => {
			const mark = (on) => {
				slots.slice(0, i + 1).forEach((each) => each.classList.toggle(`${C}-box-aim`, on));
				el.textContent = on ? `+${i + 1}` : "";
			};
			el.classList.add(`${C}-box-fits`, TEXT.split(" ")[1]);
			for (const enter of ["mouseenter", "focus"]) el.addEventListener(enter, () => mark(true));
			for (const leave of ["mouseleave", "blur"]) el.addEventListener(leave, () => mark(false));
			stop(el, `open ${id}`);
			el.addEventListener("click", () => click(i + 1));
			only(el);
		});
		return slots;
	}

	function draw() {
		const { locked, resources, settlements } = kit.read();
		const assignable = resources.filter((each) => each.assignable);
		const byPlace = ui.by == "settlement";
		// Once the last of one is assigned, the next that waits is picked.
		const at = assignable.findIndex((each) => each.id == ui.picked);
		const used = at < 0 || (ui.waited == ui.picked && !assignable[at].left);
		const picked = (used && [...assignable.slice(at + 1), ...assignable.slice(0, at + 1)].find((each) => each.left)) || assignable[Math.max(0, at)];
		const place = settlements.find((each) => each.id == ui.place) ?? settlements[0];
		ui.picked = picked?.id;
		ui.waited = picked?.left ? picked.id : null;
		ui.place = place?.id;

		top.innerHTML = "";
		const ways = [["settlement", "LOC_GENERIC_SETTLEMENT"], ["resource", "LOC_PLOT_TOOLTIP_RESOURCE"]];
		top.append(
			div(`${C}-head`, div(`${C}-quiet ${TEXT}`, t("LOC_TRADE_SCREEN_ASSIGN_BY")), ...ways.map(([by, key]) => button(t(key), () => set({ by }), { on: ui.by == by }))),
			div(`${C}-group ${SMALL}`, t(byPlace ? "LOC_TRADE_SCREEN_HOW_SETTLEMENT" : "LOC_TRADE_SCREEN_HOW_RESOURCE")),
		);
		top.append(div(`${C}-head`, waitingOf(kit, assignable, settlements)));

		head.innerHTML = "";
		side.body.innerHTML = "";
		main.body.innerHTML = "";
		if (!picked || !place) {
			main.body.append(div(`${C}-group ${TEXT}`, t("LOC_COMMERCE_NO_UNASSIGNED_CONNECTED_RESOURCES_NO_RESOURCES")));
			return;
		}
		for (const [className, group] of byClass(assignable)) {
			side.body.append(div(`${C}-group ${SMALL}`, className));
			for (const each of group) side.body.append(byPlace ? offer(each, place) : choice(each, each == picked));
		}

		const spots = kit.spots(picked.id);
		if (locked) head.append(lockedNote(kit));
		head.append(
			div(
				`${C}-head`,
				...(byPlace
					? [kit.icon(place.icon, 34), heading(place.name), slotsOf(place), div(`${C}-push`)]
					: [
							kit.badged(picked, 34),
							heading(picked.name),
							div(`${C}-quiet ${TEXT}`, counted(t("LOC_RESOURCE_UNASSIGNED"), picked.left)),
							// Factories take one kind each, so those are filled one by one.
							button(t(picked.factory ? "LOC_TRADE_SCREEN_FILL" : "LOC_TRADE_SCREEN_SPREAD"), () => act.spread(picked.id), { off: !spots.some((spot) => spot.canAdd) }),
							html(`${C}-push ${C}-quiet ${SMALL}`, picked.effect),
						]),
				undoButton(kit, locked),
				clearButton(kit, locked, settlements),
			),
			div(`${C}-head`, heading(t("LOC_UI_MINI_MAP_EMPIRE")), div(`${C}-gap`), amounts(kit, kit.preview([], [], false).empire)),
		);
		const factories = settlements.filter((each) => each.factory);
		if (factories.length) {
			// A click on a factory picks it and its settlement, assigning by
			// settlement, or lets it go again. Picked, an empty one shows what it
			// can make below, and one that makes something a button to take
			// that back.
			const open = factories.find((each) => each.id == ui.factory);
			head.append(
				div(
					`${C}-factories${open && !open.factory.makes ? "" : ` ${C}-factories-end`}`,
					div(`${C}-factories-name`, heading(t("LOC_TUTORIAL_FACTORY_TITLE")), div(`${C}-quiet ${SMALL}`, t("LOC_TRADE_SCREEN_EMPIRE_WIDE"))),
					...factories.map((settlement) => {
						const fits = !open && !byPlace && picked.factory && spots.find(({ id }) => id == settlement.id)?.canAdd;
						const on = settlement == open;
						return factoryCard(kit, settlement, resources, { fits, on, click: () => set({ factory: on ? null : settlement.id, place: settlement.id, by: "settlement" }), unmake: on ? unmakeButton(settlement, resources, locked) : null });
					}),
				),
			);
			if (open && !open.factory.makes) head.append(factoryPicker(open, resources));
		}
		head.append(
			labels("assign", [
				["name", t("LOC_GENERIC_SETTLEMENT")],
				["slots", ""],
				["holds", t("LOC_PEDIA_CONCEPTS_PAGE_RESOURCE_SLOT_1_TITLE")],
				["gains", t("LOC_POLICIES_BONUSES_TITLE")],
				["adds", byPlace ? "" : picked.name],
				["clear", ""],
			]),
		);

		const { rows } = kit.preview([], [], false);
		const drawRow = (settlement) => {
			const row = rows.find(({ id }) => id == settlement.id);
			const spot = spots.find(({ id }) => id == settlement.id);
			const free = Math.max(0, settlement.slots - settlement.used);
			const filled = settlement.holds.flatMap((each) => {
				const resource = resources.find(({ id }) => id == each.id);
				return Array.from({ length: each.count }, (_, n) => taken(resource, n >= each.count - each.imported, settlement, locked));
			});
			const fits = !byPlace && spot.canAdd;
			const el = div(
				`${C}-row ${C}-place${fits || byPlace ? ` ${C}-link` : ""}${byPlace && settlement == place ? ` ${C}-on` : ""}`,
				stop(cell("assign", "name", `${C}-whole`, kit.icon(settlement.icon, 34), div(`${C}-main`, div(`${C}-line`, div(`${C}-name ${TEXT}`, settlement.name), settlement.factory ? factoryBadge(kit, settlement.factory, resources) : null), div(`${C}-quiet ${SMALL}`, settlement.note))), `place ${settlement.id}`),
				cell("assign", "slots", `${C}-center`, slotsOf(settlement)),
				div(`${C}-assign-holds`, div(`${C}-line`, ...filled, ...open(settlement.id, free, fits ? Math.min(free, picked.left) : 0, (count) => act.more(picked.id, settlement.id, count))), amounts(kit, settlement.yields, { slim: true })),
				div(`${C}-cell ${C}-assign-gains ${SMALL}`, div("", html(`${C}-good`, `<div>${row.gains}</div>`), html(`${C}-quiet`, row.others))),
				byPlace || (apart && !settlement.factory) ? cell("assign", "adds", "", "") : spot.why ? cell("assign", "adds", `${C}-quiet ${SMALL}`, spot.why) : html(`${C}-cell ${C}-assign-adds ${C}-good ${SMALL}`, `<div>${spot.adds}</div>`),
				cell("assign", "clear", `${C}-whole`, only(emptyButton(kit, locked, settlement, "x"))),
			);
			if (apart && !settlement.factory) el.classList.add(`${C}-dim`);
			if (byPlace) el.addEventListener("click", () => set({ place: settlement.id }));
			else if (fits) el.addEventListener("click", () => act.more(picked.id, settlement.id, 1));
			main.body.append(el);
		};
		// With a factory resource picked, those that cannot take it are dimmed.
		const apart = !byPlace && picked.factory && factories.length > 0;
		for (const [title, town] of [["LOC_UI_SETTLEMENT_TAB_BAR_CITIES", false], ["LOC_UI_SETTLEMENT_TAB_BAR_TOWNS", true]]) {
			const group = ordered(settlements.filter((each) => !!each.town == town));
			if (group.length) main.body.append(div(`${C}-group ${SMALL}`, t(title)));
			group.forEach(drawRow);
		}
	}

	// What an empty factory can make: each factory resource there is, with
	// what one adds. A click fills its open slots.
	function factoryPicker(settlement, resources) {
		const free = Math.max(0, settlement.slots - settlement.used);
		const picks = resources
			.filter((each) => each.factory && each.left)
			.map((each) => {
				const [spot] = kit.spots(each.id, settlement.id);
				const count = Math.min(free, each.left);
				const el = div(
					`${C}-pick${spot.canAdd && count ? "" : ` ${C}-off`}`,
					kit.badged(each, 40),
					div(`${C}-main ${C}-offer`, div(`${C}-name ${TEXT}`, `${each.name} x${each.left}`), spot.why ? div(`${C}-quiet ${SMALL}`, spot.why) : html(`${C}-good ${SMALL}`, `<div>${t("LOC_TRADE_SCREEN_EACH", spot.adds)}</div>`)),
				);
				el.dataset.tooltipContent = aboutOf(kit, each);
				if (spot.canAdd && count) el.addEventListener("click", () => act.more(each.id, settlement.id, count));
				return stop(el, `pick ${each.id}`);
			});
		// The choices wrap in a column of their own: a wrapping row inside
		// another one is drawn taller than the game measures it.
		return div(`${C}-picker ${C}-factories-end`, div(`${C}-picker-title`, kit.icon(settlement.factory.icon, 30), heading(settlement.name), div(`${C}-quiet ${TEXT}`, counted(t("LOC_COMMERCE_RESOURCE_SETTLEMENT_SORT_OPEN_SLOTS"), free))), picks.length ? div(`${C}-picks`, ...picks) : null);
	}

	// Takes a factory's resource back. The click goes no further, or it would
	// also let the factory go.
	function unmakeButton(settlement, resources, locked) {
		const made = resources.find(({ id }) => id == settlement.factory.makes);
		if (!made) return null;
		const el = button(t("LOC_TRADE_SCREEN_UNASSIGN"), () => act.unfactory(settlement.id), { off: locked, tip: t("LOC_COMMERCE_UNASSIGN_FACTORY_RESOURCES", made.name, settlement.name) });
		el.addEventListener("click", (event) => event.stopPropagation());
		return el;
	}

	// One to pick, and then assign by clicking slots.
	function choice(each, on) {
		const el = entry(on, () => set({ picked: each.id }), kit.badged(each, 30), each.name, each.leftImported ? imported(t("LOC_TRADE_SCREEN_COUNT_IMPORTED", each.leftImported)) : null, div(`${C}-count ${TEXT}`, each.left));
		el.classList.add(`${C}-tall`);
		if (!each.left) el.classList.add(`${C}-none`);
		el.dataset.tooltipContent = aboutOf(kit, each);
		return el;
	}

	// One to assign to the settlement picked, with what it would bring there.
	function offer(each, place) {
		const [spot] = kit.spots(each.id, place.id);
		const brings = spot.why ? div(`${C}-quiet ${SMALL}`, spot.why) : html(`${C}-good ${SMALL}`, `<div>${spot.adds}</div>`);
		const el = div(`${C}-stack ${C}-tall${spot.canAdd ? "" : ` ${C}-none`}`, kit.badged(each, 34), div(`${C}-main ${C}-offer`, div(`${C}-name ${TEXT}`, each.name), brings), div(`${C}-count ${TEXT}`, each.left));
		if (spot.canAdd) el.addEventListener("click", () => act.more(each.id, place.id, 1));
		el.dataset.tooltipContent = aboutOf(kit, each);
		return stop(el, `entry ${each.name}`);
	}

	return { root, draw };
}

// Yields as the game's own screen has them: icon, amount and, in colour, what
// changes, each on a plate of its yield's colour. `slim` is for a settlement's
// row, where they may take a second line.
function amounts(kit, yields, { sign = "", slim = false } = {}) {
	return div(
		`${C}-amounts${slim ? "" : ` ${C}-whole`} ${TEXT}`,
		...yields.map(({ id, icon, name, amount, change }) => {
			const el = div(`${C}-amount ${C}-pill ${C}-pill-${id}${slim ? ` ${C}-slim` : ""}${amount < 0 ? ` ${C}-bad` : ""}`, kit.icon(icon, slim ? 19 : 21), amount === undefined ? name : `${sign}${amount}`, change ? div(`${C}-change ${change < 0 ? `${C}-bad` : `${C}-good`}`, `${change < 0 ? "" : "+"}${change}`) : null);
			el.dataset.tooltipContent = name;
			return el;
		}),
	);
}

// What a factory makes counts for the whole empire, whichever settlement it is
// in, and the game's words for a resource do not say so.
const wide = (kit, resource) => (resource.factory ? kit.t("LOC_TRADE_SCREEN_EMPIRE_WIDE") : "");
const aboutOf = (kit, resource) => [resource.name, resource.words, wide(kit, resource)].filter(Boolean).join("[N]");

// A resource in a box like a slot, green with a plus if it is new there.
function boxed(kit, resource, fresh) {
	const el = div(`${C}-slot ${C}-box${fresh ? ` ${C}-box-new` : ` ${C}-box-old`}`, kit.badged(resource, fresh ? 36 : 38), fresh ? div(`${C}-box-plus ${SMALL}`, "+") : null);
	el.dataset.tooltipContent = aboutOf(kit, resource);
	return stop(el);
}

// The yields to go for on the left, any number of them or as an advisor asks,
// and on the right what that would change, before it is done.
function focus(kit, ui) {
	const { t, act } = kit;
	const side = scroller();
	const main = scroller();
	const waiting = div(`${C}-waits`);
	const head = div(`${C}-header`);
	const root = div(C, div(`${C}-side ${C}-side-left`, side.box), div(`${C}-main`, head, main.box, waiting));
	ui.first ??= new Set();
	ui.focuses ??= [];

	const set = (change) => {
		Object.assign(ui, change);
		draw();
	};
	const same = (yields) => yields.length == ui.focuses.length && yields.every((id) => ui.focuses.includes(id));
	const toggle = (id) => set({ focuses: ui.focuses.includes(id) ? ui.focuses.filter((each) => each != id) : [...ui.focuses, id] });

	// Emptied slots would at once show what the focus puts back in them, so
	// unassigning drops it.
	const drop = () => set({ focuses: [], reset: false });

	// What an advisor lets the player pick on its buttons: gold or GDP for the
	// Economic one, `choices`, of which one stays on, and with a factory the
	// kinds of units for the Military one, land units until one is picked.
	// `only` is what it goes for whatever is picked.
	function withButtons(each) {
		const named = (id) => kit.focuses.find((focus) => focus.id == id);
		let buttons = (each.choices?.ids ?? []).map(named);
		let start = each.choices?.start ?? [];
		if (each.id == "ADVISOR_MILITARY" && kit.units.length && kit.read().settlements.some(({ factory }) => factory)) {
			buttons = kit.units;
			start = [kit.units[0].id];
		}
		if (!buttons.length) return each;
		const picked = buttons.map(({ id }) => id).filter((id) => ui.focuses.includes(id));
		const on = same([...each.yields, ...picked]) && (!each.choices || picked.length > 0);
		return { ...each, on, only: each.yields, yields: [...each.yields, ...(on ? picked : start)], buttons, one: !!each.choices };
	}

	function advisorButton({ id, name, words }, { on, one, only, buttons }) {
		const has = ui.focuses.includes(id) && (on || !one);
		const el = div(`${C}-chip${has ? ` ${C}-on` : ""}`, name);
		if (words) el.dataset.tooltipContent = `${words}[N]${t("LOC_TRADE_SCREEN_EMPIRE_WIDE")}`;
		el.addEventListener("click", (event) => {
			event.stopPropagation();
			// The last of a choice switches the advisor off.
			if (one && has && buttons.every((each) => each.id == id || !ui.focuses.includes(each.id))) set({ focuses: [] });
			else if (on || has) toggle(id);
			else set({ focuses: [...only, id] });
		});
		return stop(el, `choice ${id}`);
	}

	function advisorEntry(each) {
		const on = each.on ?? same(each.yields);
		const { sums } = kit.preview(each.yields, [...ui.first], !!ui.reset);
		const el = div(
			`${C}-advisor${on ? ` ${C}-on` : ""}`,
			kit.icon(each.icon, 50),
			div(`${C}-main`, div(`${C}-name ${TEXT}`, each.name), html(`${C}-good ${SMALL}`, `<div>${sums || t("LOC_TRADE_SCREEN_NO_CHANGE")}</div>`), each.buttons ? div(`${C}-chips ${SMALL}`, ...each.buttons.map((choice) => advisorButton(choice, each))) : null),
		);
		el.dataset.tooltipContent = each.why;
		el.addEventListener("click", () => set({ focuses: on ? [] : [...each.yields] }));
		return stop(el, `advisor ${each.id}`);
	}

	// A row's factory as the focus would leave it.
	const planned = (row, resources) => {
		const hold = row.holds.find(({ id }) => resources.find((each) => each.id == id)?.factory);
		return { icon: row.factory.icon, makes: hold?.id ?? null, count: hold?.count ?? 0, added: hold?.added ?? 0 };
	};

	function draw() {
		const { locked, resources, settlements } = kit.read();
		const { rows, empire, waits, moves } = kit.preview(ui.focuses, [...ui.first], !!ui.reset);
		const resourceOf = (id) => resources.find((each) => each.id == id);
		side.body.innerHTML = "";
		side.body.append(div(`${C}-group ${SMALL}`, t("LOC_UI_MINI_MAP_YIELDS")));
		for (const each of kit.focuses) {
			const on = ui.focuses.includes(each.id);
			const box = div(`${C}-check${on ? ` ${C}-on` : ""}`);
			side.body.append(entry(on, () => toggle(each.id), kit.icon(each.icon, 30), each.name, box));
		}
		if (kit.units.length && settlements.some(({ factory }) => factory)) {
			side.body.append(div(`${C}-group ${SMALL}`, t("LOC_UI_PRODUCTION_UNITS"), div(`${C}-quiet ${C}-beside`, t("LOC_TRADE_SCREEN_EMPIRE_WIDE"))));
			for (const unit of kit.units) {
				const on = ui.focuses.includes(unit.id);
				const el = entry(on, () => toggle(unit.id), kit.badged(unit, 30), unit.name, div(`${C}-check${on ? ` ${C}-on` : ""}`));
				el.dataset.tooltipContent = `${unit.words}[N]${t("LOC_TRADE_SCREEN_EMPIRE_WIDE")}`;
				side.body.append(el);
			}
		}
		side.body.append(div(`${C}-group ${SMALL}`, t("LOC_OPTIONS_GROUP_ADVISORS")), ...kit.advisors.map(withButtons).map(advisorEntry));

		head.innerHTML = "";
		if (locked) head.append(lockedNote(kit));
		head.append(
			div(
				`${C}-head`,
				button(t("LOC_TRADE_SCREEN_FILL"), () => set({ reset: false }), { on: !ui.reset }),
				button(t("LOC_TRADE_SCREEN_REASSIGN"), () => set({ reset: true }), { on: !!ui.reset }),
				div(`${C}-push`),
				undoButton(kit, locked),
				clearButton(kit, locked, settlements, drop),
				button(t("LOC_UI_RESOURCE_ALLOCATION_CONFIRM"), () => act.fill([...ui.focuses], [...ui.first], !!ui.reset), { off: locked || !moves, primary: true }),
			),
			div(`${C}-head`, heading(t("LOC_UI_MINI_MAP_EMPIRE")), div(`${C}-gap`), amounts(kit, empire)),
			labels("focus", [
				["name", t("LOC_GENERIC_SETTLEMENT")],
				["slots", ""],
				["holds", t("LOC_PEDIA_CONCEPTS_PAGE_RESOURCE_SLOT_1_TITLE")],
				["gains", t("LOC_POLICIES_BONUSES_TITLE")],
				["first", ""],
			]),
		);
		main.body.innerHTML = "";
		// What is there already steps back while something new is shown.
		root.classList.toggle(`${C}-planned`, moves > 0);
		for (const row of ordered(rows)) {
			const first = ui.first.has(row.id);
			const fillFirst = () => {
				if (first) ui.first.delete(row.id);
				else ui.first.add(row.id);
				draw();
			};
			main.body.append(
				div(
					`${C}-row ${C}-place`,
					cell("focus", "name", `${C}-whole`, kit.icon(row.icon, 34), div(`${C}-main`, div(`${C}-line`, div(`${C}-name ${TEXT}`, row.name), row.factory ? factoryBadge(kit, planned(row, resources), resources) : null), div(`${C}-quiet ${SMALL}`, row.note))),
					cell("focus", "slots", `${C}-center`, slotsOf(row)),
					div(
						`${C}-focus-holds`,
						div(
							`${C}-line`,
							...row.holds.flatMap((each) => Array.from({ length: each.count }, (_, i) => boxed(kit, resourceOf(each.id), i >= each.count - each.added))),
							...Array.from({ length: Math.max(0, row.slots - row.used) }, () => div(`${C}-slot ${C}-box ${C}-box-free`)),
						),
						amounts(kit, row.yields, { slim: true }),
					),
					div(`${C}-cell ${C}-focus-gains ${SMALL}`, div("", html(`${C}-good`, `<div>${row.gains}</div>`), html(`${C}-quiet`, row.others))),
					cell("focus", "first", `${C}-whole`, button(t("LOC_TRADE_SCREEN_FIRST"), fillFirst, { on: first }), emptyButton(kit, locked, settlements.find(({ id }) => id == row.id), "x", drop)),
				),
			);
		}
		// Those left unassigned earn too.
		waiting.innerHTML = "";
		waiting.append(
			div(`${C}-line`, heading(counted(t("LOC_RESOURCE_UNASSIGNED"), waits.count)), div(`${C}-gap`), amounts(kit, waits.earns, { sign: "+" }), html(`${C}-quiet ${SMALL}`, waits.count ? `<div>${waits.each}</div>` : "")),
			div(`${C}-line`, ...waits.holds.map((each) => div(`${C}-held`, boxed(kit, resourceOf(each.id), each.added), div(TEXT, `x${each.count}`)))),
		);
	}
	return { root, draw };
}

function routes(kit, ui) {
	const { t } = kit;
	const list = scroller();
	const search = kit.searchBox(
		() => ui.search,
		(text) => {
			ui.search = text;
			draw();
		},
		t("LOC_OPTIONS_SEARCH"),
	);
	stop(search, "search");
	const beside = div(`${C}-line ${C}-quiet ${TEXT}`);
	const filters = div(`${C}-line`);
	const root = div(
		C,
		div(
			`${C}-main`,
			div(`${C}-head`, search, beside, div(`${C}-push`), filters),
			labels("routes", [
				["city", t("LOC_GENERIC_SETTLEMENT")],
				["owner", t("LOC_PLOT_TOOLTIP_OWNER")],
				["count", t("LOC_ADVICE_ANTIQUITY_ECONOMIC_TRADE_ROUTES_TITLE"), true],
				["brings", t("LOC_UI_RESOURCE_ALLOCATION_RESOURCES")],
				["to", ""],
			]),
			list.box,
		),
	);
	const GROUPS = [
		["free", t("LOC_COMMERCE_AVAILABLE_TRADE_ROUTES_TITLE")],
		["on", t("LOC_COMMERCE_ACTIVE_TRADE_ROUTES_TITLE")],
		["no", t("LOC_COMMERCE_UNAVAILABLE_TRADE_ROUTES_TITLE")],
	];

	function draw() {
		const { resources, partners } = kit.read();
		const words = ui.search.trim().toLowerCase();
		const match = (text) => !!words && text.toLowerCase().includes(words);

		beside.innerHTML = "";
		const found = words ? resources.filter((each) => match(each.name)) : [];
		if (ui.search) {
			const clear = button(t("LOC_UI_CLEAR"), () => {
				ui.search = "";
				search.refresh?.();
				draw();
			});
			beside.append(clear);
		}
		if (found.length == 1) {
			const [each] = found;
			const count = each.total - each.own;
			beside.append(div(`${C}-held`, kit.badged(each, 34), div("", counted(t("LOC_PROFILE_CHALLENGE_COMPLETION_TOTAL"), each.total)), count ? imported(t("LOC_TRADE_SCREEN_COUNT_IMPORTED", count)) : null));
		}
		filters.innerHTML = "";
		for (const [show, text] of [["all", t("LOC_UI_SETTLEMENT_TAB_BAR_ALL")], ...GROUPS]) {
			const pick = () => {
				ui.show = show;
				draw();
			};
			filters.append(button(text, pick, { on: ui.show == show }));
		}

		list.body.innerHTML = "";
		const shown = kit.routes().filter((route) => !words || match(route.city) || match(route.leader) || route.resources.some((each) => match(each.name)));
		let any = false;
		for (const [state, title] of GROUPS) {
			const group = shown.filter((route) => route.state == state);
			if (!group.length || (ui.show != "all" && ui.show != state)) continue;
			any = true;
			list.body.append(div(`${C}-group ${SMALL}`, title));
			for (const route of group) {
				const partner = partners.find((each) => each.id == route.owner);
				list.body.append(
					div(
						`${C}-row ${C}-place`,
						stop(cell("routes", "city", `${C}-whole`, kit.icon(route.icon, 34), div(`${C}-name ${TEXT}`, route.city))),
						cell("routes", "owner", `${C}-whole`, kit.icon(route.portrait, 50), div(`${C}-main`, div(TEXT, route.leader), div(`${partner?.hostile ? `${C}-bad` : `${C}-quiet`} ${SMALL}`, partner && partner.standing != route.leader ? partner.standing : ""))),
						cell("routes", "count", `${C}-center ${TEXT}`, partner ? `${partner.routes}/${partner.limit}` : ""),
						cell("routes", "brings", "", ...route.resources.map((each) => div(`${C}-held${match(each.name) ? ` ${C}-match` : ""}`, boxed(kit, each), div(TEXT, each.count > 1 ? `${each.name} x${each.count}` : each.name)))),
						// Where it arrives, or why it cannot start.
						cell("routes", "to", `${route.why ? `${C}-bad` : `${C}-quiet`} ${SMALL}`, route.why || route.to),
					),
				);
			}
		}
		if (!any) list.body.append(div(`${C}-group ${TEXT}`, t("LOC_UI_SEARCH_NO_RESULTS")));
	}
	return { root, draw };
}
