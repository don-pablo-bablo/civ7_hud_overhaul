// Works out which unassigned resources go to which open slots for one or
// more yields, and what resources add: plain data in and out, no engine
// calls, so tools/mock can run it in a browser.
//
// What a settlement makes is { type: { base, percent } }: the game adds up
// everything it gets into `base`, then raises that by `percent`. So a
// resource worth 10% is worth 10% of the base, and one worth 4 is worth more
// where the percentage is high. What a resource adds is { type: { flat,
// percent } } in the same terms.

export const FOCUSES = ["YIELD_FOOD", "YIELD_PRODUCTION", "YIELD_GOLD", "YIELD_SCIENCE", "YIELD_CULTURE", "YIELD_HAPPINESS"];

// What the Economic Victory is won with. Not a yield, but a focus can go for it
// as for one: a resource earns it each turn while it is assigned to a city, and
// a factory's in any settlement.
export const GDP = "GDP";

// What each advisor asks for, after what the game's own advisors advise in each
// age (the LOC_ADVICE_ texts) and what scores for their victory.
//   Economic: gold, GDP or both, as the player picks. It starts on gold, and in
//     the Modern Age on both, as factories earn the most GDP. In Antiquity also
//     food, to grow early.
//   Science: techs and, for its projects, production. In Antiquity also food,
//     as cities get their specialists by growing.
//   Cultural: culture, and production for wonders and happiness for
//     celebrations, which both bring tourists in every age.
//   Military: production to train units and gold to buy them.
// The others still lift an unhappy settlement where that brings more of their
// own yields.
export function advisorsIn(age) {
	const early = age == "AGE_ANTIQUITY" ? ["YIELD_FOOD"] : [];
	return [
		["ADVISOR_ECONOMIC", early, { ids: ["YIELD_GOLD", GDP], start: age == "AGE_MODERN" ? ["YIELD_GOLD", GDP] : ["YIELD_GOLD"] }],
		["ADVISOR_SCIENCE", ["YIELD_SCIENCE", "YIELD_PRODUCTION", ...early]],
		["ADVISOR_CULTURE", ["YIELD_CULTURE", "YIELD_PRODUCTION", "YIELD_HAPPINESS"]],
		["ADVISOR_MILITARY", ["YIELD_PRODUCTION", "YIELD_GOLD"]],
	];
}

// Why each advisor asks for what it does in an age, a line for each yield, as
// [its icon, the text]. Each ends in what scores for the advisor's victory: GDP,
// Innovation, Tourism or Dominion.
export function reasonsIn(age) {
	const antiquity = age == "AGE_ANTIQUITY";
	return {
		ADVISOR_ECONOMIC: [
			["YIELD_GOLD", "LOC_TRADE_SCREEN_WHY_GOLD"],
			["ECONOMIC_VP", age == "AGE_MODERN" ? "LOC_TRADE_SCREEN_WHY_GDP_FACTORY" : "LOC_TRADE_SCREEN_WHY_GDP"],
			...(antiquity ? [["YIELD_FOOD", "LOC_TRADE_SCREEN_WHY_FOOD"]] : []),
		],
		ADVISOR_SCIENCE: [
			["YIELD_SCIENCE", "LOC_TRADE_SCREEN_WHY_SCIENCE"],
			["YIELD_PRODUCTION", "LOC_TRADE_SCREEN_WHY_PROJECTS"],
			...(antiquity ? [["YIELD_FOOD", "LOC_TRADE_SCREEN_WHY_SPECIALISTS"]] : []),
		],
		ADVISOR_CULTURE: [
			["YIELD_CULTURE", "LOC_TRADE_SCREEN_WHY_CULTURE"],
			["YIELD_PRODUCTION", "LOC_TRADE_SCREEN_WHY_WONDERS"],
			["YIELD_HAPPINESS", "LOC_TRADE_SCREEN_WHY_HAPPINESS"],
		],
		ADVISOR_MILITARY: [
			["YIELD_PRODUCTION", "LOC_TRADE_SCREEN_WHY_TRAIN"],
			["YIELD_GOLD", "LOC_TRADE_SCREEN_WHY_BUY"],
			["", "LOC_TRADE_SCREEN_WHY_DOMINION"],
		],
	};
}

// What a factory resource can do for units, to go for beside yields: train land
// or naval units faster, or heal them.
export const UNITS = ["UNITS_LAND", "UNITS_NAVAL", "UNITS_HEAL"];

const HAPPINESS = "YIELD_HAPPINESS";
const FOOD = "YIELD_FOOD";
// Spreading production evenly may give up this much of what a slot adds.
const EVEN = 0.9;

// What adding `gain` to what a settlement makes is worth, { type: amount }.
// A town's production is gold, since the game turns it into that before it
// raises gold by its percentage.
export function worth(makes, gain, town = false) {
	const found = {};
	for (const [type, { flat = 0, percent = 0 }] of Object.entries(gain ?? {})) {
		const now = makes[type] ?? { base: 0, percent: 0 };
		const amount = flat * (1 + (now.percent + percent) / 100) + (now.base * percent) / 100;
		const turns = town && type == "YIELD_PRODUCTION";
		const to = turns ? "YIELD_GOLD" : type;
		const raised = turns ? 1 + ((makes.YIELD_GOLD?.percent ?? 0) + (gain.YIELD_GOLD?.percent ?? 0)) / 100 : 1;
		found[to] = (found[to] ?? 0) + amount * raised;
	}
	return found;
}

// The same as the game's screens count it: a town's production shows as well
// as the gold it turns into.
export function shown(makes, gain, town = false) {
	const found = worth(makes, gain, town);
	const made = gain?.YIELD_PRODUCTION;
	if (town && made) found.YIELD_PRODUCTION = worth(makes, { YIELD_PRODUCTION: made }).YIELD_PRODUCTION;
	return found;
}

// Adds one { type: amount } to another, in place.
export function addSums(sum, more, count = 1) {
	for (const [type, amount] of Object.entries(more)) sum[type] = (sum[type] ?? 0) + count * amount;
	return sum;
}

// `count` of a gain added to a sum of them, in place.
export function addGain(sum, gain, count = 1) {
	for (const [type, { flat = 0, percent = 0 }] of Object.entries(gain ?? {})) {
		const now = sum[type] ?? { flat: 0, percent: 0 };
		sum[type] = { flat: now.flat + count * flat, percent: now.percent + count * percent };
	}
	return sum;
}

// What a settlement makes once `gain` is added.
export function raise(makes, gain) {
	const after = { ...makes };
	for (const [type, { flat = 0, percent = 0 }] of Object.entries(gain ?? {})) {
		const now = makes[type] ?? { base: 0, percent: 0 };
		after[type] = { base: now.base + flat, percent: now.percent + percent };
	}
	return after;
}

// An unhappy settlement loses `each` percent of its other yields, food aside,
// for each point below zero, 80% at most.
const penalty = (happiness, each) => Math.min(80, each * Math.max(0, -happiness));
const surplus = (happiness) => Math.max(0, happiness);

// A gain with what its happiness does for the other yields: the penalty it
// lifts, and what some policies, leaders and wonders give for each point of
// happiness above zero. `settlement` is { makes, happiness, rates, penalised },
// `rates` the latter as { type: amount }, `penalised` the percent each point
// below zero costs.
export function withHappiness({ makes, happiness, rates = {}, penalised = 5 }, gain) {
	const more = worth(makes, { [HAPPINESS]: gain?.[HAPPINESS] ?? {} })[HAPPINESS];
	const all = addGain({}, gain);
	if (!more) return all;
	const percent = penalty(happiness, penalised) - penalty(happiness + more, penalised);
	const points = surplus(happiness + more) - surplus(happiness);
	for (const type of Object.keys(makes)) if (type != HAPPINESS && type != GDP) addGain(all, { [type]: { flat: points * (rates[type] ?? 0), percent: type == FOOD ? 0 : percent } });
	return all;
}

// The moves, in order, as [resource's id, settlement's id].
//   focuses: the yields wanted
//   settlements: [{ id, free, first, happiness, rates, penalised, town,
//     makes, factory }],
//     `free` its open slots, `first` true if the player put it first,
//     `factory` the factory resource it holds or null, `sends` the ids of the
//     cities a town sends its food to, if it does
//   resources: [{ id, left, factory, gains, empire }], `gains` what one adds
//     by settlement's id, without the settlements that cannot take it,
//     `empire` what it adds to the whole empire, less what it gave it while
//     unassigned, `factory` true for one that
//     has a factory to itself
//     `also` true for a factory resource that helps a yield wanted in a way
//     that cannot be counted, such as coffee, for buildings
//     `slots` how many slots one opens where it goes, its own included, such
//     as camels; it fits a full settlement too
//     `kind` what tells two entries for one factory resource to be the same,
//     its id unless given
//   levels: the happiness each level above unhappy starts at, lowest first
//   empire: what the empire makes, as a settlement's `makes`
//   sofar: what has changed already, { type: amount }, such as by emptying
//     the slots first
// Leaving a resource unassigned is a choice too, for what it gives the empire
// then: one is assigned only if that does not leave a yield of the focus lower
// than it was.
// A resource that does nothing for the focus is left alone, so that a second
// focus can have the slots that remain.
const kindOf = (resource) => resource.kind ?? resource.id;

export function plan(focuses, settlements, resources, levels, empire, sofar = {}) {
	const totals = { ...sofar };
	const left = new Map(resources.map((each) => [each.id, each.left]));
	const state = settlements.map((each) => ({ ...each, gained: 0 }));
	const wanted = focuses.filter((type) => type != HAPPINESS && !UNITS.includes(type));
	let whole = empire;
	const moves = [];

	const fits = (resource, settlement) => left.get(resource.id) > 0 && (settlement.free > 0 || resource.slots > 0) && !!resource.gains[settlement.id] && (!resource.factory || !settlement.factory || settlement.factory == kindOf(resource));
	// What a town that sends its food away gives its cities, as [city, amount].
	const passedOn = ({ sends }, food) => (food && sends?.length ? state.filter(({ id }) => sends.includes(id)).map((city) => [city, food / sends.length]) : []);
	const adds = (resource, settlement) => {
		const found = worth(settlement.makes, withHappiness(settlement, resource.gains[settlement.id]), settlement.town);
		for (const [city, flat] of passedOn(settlement, found[FOOD])) found[FOOD] += worth(city.makes, { [FOOD]: { flat } })[FOOD];
		for (const [type, amount] of Object.entries(worth(whole, resource.empire))) found[type] = (found[type] ?? 0) + amount;
		return found;
	};
	// With several yields, each counts as a share of what the empire makes of
	// it. Counted one for one, production would crowd out science.
	const size = (type) => (wanted.length < 2 ? 1 : Math.max(1, ((empire[type]?.base ?? 0) * (100 + (empire[type]?.percent ?? 0))) / 100));
	const share = (found) => wanted.reduce((sum, type) => sum + (type == GDP ? 0 : (found[type] ?? 0) / size(type)), 0);
	// The most a resource would do where it earns no GDP, kept until the next
	// move as it is the same for every settlement.
	const elsewhere = new Map();
	const bestElsewhere = (resource) => {
		if (!elsewhere.has(resource)) {
			const others = state.filter((other) => fits(resource, other)).map((other) => adds(resource, other)).filter((other) => !other[GDP]);
			elsewhere.set(resource, Math.max(0, ...others.map(share)));
		}
		return elsewhere.get(resource);
	};
	// GDP comes before any yield. Of those that earn as much, the one that would
	// do the least elsewhere goes first.
	const score = (resource, settlement) => {
		const found = adds(resource, settlement);
		const gdp = wanted.includes(GDP) ? found[GDP] ?? 0 : 0;
		if (!gdp) return share(found);
		return 1000 * gdp + share(found) - bestElsewhere(resource);
	};
	const keeps = (resource, settlement) => {
		const found = adds(resource, settlement);
		return focuses.every((type) => (found[type] ?? 0) > -1e-6 || (totals[type] ?? 0) + found[type] > -1e-6);
	};
	const move = (resource, settlement, amount) => {
		for (const [type, change] of Object.entries(adds(resource, settlement))) totals[type] = (totals[type] ?? 0) + change;
		left.set(resource.id, left.get(resource.id) - 1);
		settlement.free += (resource.slots ?? 0) - 1;
		settlement.gained += amount;
		const gain = withHappiness(settlement, resource.gains[settlement.id]);
		settlement.happiness += worth(settlement.makes, gain)[HAPPINESS] ?? 0;
		for (const [city, flat] of passedOn(settlement, worth(settlement.makes, gain, settlement.town)[FOOD])) city.makes = raise(city.makes, { [FOOD]: { flat } });
		settlement.makes = raise(settlement.makes, gain);
		if (resource.factory) settlement.factory = kindOf(resource);
		whole = raise(whole, resource.empire);
		moves.push([resource.id, settlement.id]);
		elsewhere.clear();
	};

	// The unhappy before anything else, as unhappiness costs every yield; then
	// the other yields; then happiness with what is left, first where it
	// reaches a higher level, then wherever it adds the most, as every point
	// counts towards the next celebration.
	const happy = focuses.includes(HAPPINESS);
	if (happy) happiness(state, resources, left, fits, move, levels, true);
	const even = wanted.includes("YIELD_PRODUCTION") && !wanted.includes(GDP) ? EVEN : 1;
	const net = (resource, settlement) => adds(resource, settlement)[HAPPINESS] ?? 0;
	// `room` how many of a factory resource an empty factory would take.
	// Your own copies and imports are separate entries of one kind.
	const ofKind = (resource) => resources.filter((each) => kindOf(each) == kindOf(resource)).reduce((sum, each) => sum + left.get(each.id), 0);
	const room = (resource, settlement) => (resource.factory && !settlement.factory ? Math.min(ofKind(resource), settlement.free) : 0);
	const options = (amount, allowed) => state.flatMap((settlement) => resources.filter((resource) => fits(resource, settlement) && allowed(resource, settlement)).map((resource) => ({ resource, settlement, amount: amount(resource, settlement), room: room(resource, settlement) })));
	// What units need comes before the yields, or those would take the last slots
	// of a settlement with a factory. What it costs is not held against the rest.
	const forUnits = focuses.filter((type) => UNITS.includes(type));
	if (forUnits.length) {
		const before = { ...totals };
		const helps = (resource, settlement) => forUnits.filter((type) => resource.gains[settlement.id][type]).length;
		for (let best; (best = pick(options(helps, () => true), 1)); ) move(best.resource, best.settlement, 0);
		for (const type of Object.keys(totals)) totals[type] = before[type] ?? 0;
	}
	while (wanted.length) {
		const best = pick(options(score, keeps), even);
		if (best) {
			move(best.resource, best.settlement, best.amount);
			continue;
		}
		// What is left would cost too much happiness: some more of that first,
		// to make up for it.
		if (!happy || !pick(options(score, () => true), even)) break;
		const pays = pick(options(net, keeps), 1);
		if (!pays) break;
		move(pays.resource, pays.settlement, 0);
	}
	// What helps in a way that cannot be counted takes the factories with room.
	for (let best; (best = pick(options(({ also }) => (also ? 1 : 0), keeps), 1)); ) move(best.resource, best.settlement, 0);
	if (happy) {
		happiness(state, resources, left, (resource, settlement) => fits(resource, settlement) && keeps(resource, settlement), move, levels, false);
		for (let best; (best = pick(options(net, keeps), 1)); ) move(best.resource, best.settlement, 0);
	}
	return moves;
}

// Those put first come first; then where it adds the most, or within `even`
// of it; then whoever has been given the least, so that it spreads evenly. A
// factory resource goes where its kind is made already, to leave the other
// factories free, and an empty factory takes the kind that fills the most of
// it, so that no factory is held by one copy.
function pick(options, even) {
	const useful = options.filter(({ amount }) => amount > 1e-6);
	const first = useful.filter(({ settlement }) => settlement.first);
	const among = first.length ? first : useful;
	const most = among.reduce((max, { amount }) => Math.max(max, amount), 0);
	const made = ({ resource, settlement }) => (resource.factory && settlement.factory ? 1 : 0);
	const near = (a, b) => Math.abs(a - b) < 1e-6;
	return among
		.filter(({ amount }) => amount >= most * even - 1e-6)
		.sort((a, b) => made(b) - made(a) || (b.room ?? 0) - (a.room ?? 0) || (near(a.settlement.gained, b.settlement.gained) ? 0 : a.settlement.gained - b.settlement.gained) || (near(a.amount, b.amount) ? 0 : b.amount - a.amount) || b.settlement.free - a.settlement.free)[0];
}

// Lifts settlements to a higher level of happiness: the unhappy ones first, then whichever needs the least to reach its next
// level, for as long as any can. With `unhappy`, only the unhappy.
function happiness(state, resources, left, fits, move, levels, unhappy) {
	const next = ({ happiness }) => levels.find((level) => level > happiness || (level === 0 && happiness < 0));
	for (;;) {
		const lifts = [];
		for (const settlement of state) {
			if (unhappy && settlement.happiness >= 0) continue;
			const level = next(settlement);
			if (level === undefined) continue;
			const need = level - settlement.happiness;
			const gain = (resource) => worth(settlement.makes, resource.gains[settlement.id], settlement.town)[HAPPINESS] ?? 0;
			const copies = resources.filter((each) => !each.factory && fits(each, settlement) && gain(each) > 0).flatMap((each) => Array(Math.min(left.get(each.id), settlement.free)).fill({ resource: each, amount: gain(each) }));
			const picks = enough(copies, need, settlement.free);
			if (picks) lifts.push({ settlement, need, picks });
		}
		lifts.sort((a, b) => (b.settlement.happiness < 0) - (a.settlement.happiness < 0) || !!b.settlement.first - !!a.settlement.first || a.picks.length - b.picks.length || a.need - b.need);
		const [lift] = lifts;
		if (!lift) return;
		for (const { resource } of lift.picks) move(resource, lift.settlement, 0);
	}
}

// The fewest of `copies` that add `need` in `free` slots, with the last the
// smallest that will do, or null.
function enough(copies, need, free) {
	copies.sort((a, b) => b.amount - a.amount);
	const picks = [];
	let sum = 0;
	while (copies.length && picks.length < free) {
		// The game has no findLast.
		const small = [...copies].reverse().find(({ amount }) => sum + amount >= need - 1e-6);
		if (small) return [...picks, small];
		const big = copies.shift();
		picks.push(big);
		sum += big.amount;
	}
	return null;
}

// What `count` copies do together, from the game's words for one: every "+1"
// times the count, up to the "(Max +6)" that follows it, which is replaced by
// `reached` once it is. Every language of the game writes its amounts and
// limits so. Markup in [] is left alone.
export function together(words, count, reached) {
	const parts = [];
	let open = []; // the amounts no limit has followed yet
	let from = 0;
	for (const found of words.matchAll(/\[[^\]]*\]|[(（][^)）]*[)）]|\+\s?(\d+)/g)) {
		const [text, amount] = found;
		if (amount) {
			parts.push(words.slice(from, found.index), Number(amount) * count);
			open.push(parts.length - 1);
			from = found.index + text.length;
		} else if (/^[(（]/.test(text)) {
			const limit = text.match(/\+\s?(\d+)/);
			if (!limit) continue;
			if (open.some((i) => parts[i] >= Number(limit[1]))) {
				parts.push(words.slice(from, found.index), reached);
				from = found.index + text.length;
			}
			for (const i of open) parts[i] = Math.min(parts[i], Number(limit[1]));
			open = [];
		}
	}
	return parts.map((part) => (typeof part == "number" ? `+${part}` : part)).join("") + words.slice(from);
}
