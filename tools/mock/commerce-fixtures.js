// Cases for the trade screen mock. Serve from the repo root:
//   civ7lab mock serve --root . --renderer tools/mock/commerce-render.js \
//     --fixtures tools/mock/commerce-fixtures.js --open
//
// An invented Modern Age empire, large enough to show how the screen holds
// up. The resources' classes and effects are the game's.

// name: [letters, class, effect, your own copies, copies imported by source]
const RESOURCES = {
	Pearls: ["Pe", "city", "+8 happiness in the capital, +4 in other cities", 2, { Xerxes: 1 }],
	Silk: ["Sk", "city", "+8 culture in the capital, +4 in other cities", 1, { Himiko: 3 }],
	Tobacco: ["To", "city", "+8 production with a rail station, else +4", 3, {}],
	Furs: ["Fu", "city", "+8 happiness with a rail station, else +4", 0, { Catherine: 2 }],
	Fish: ["Fi", "bonus", "+8 food with a port, else +4", 7, { Himiko: 2 }],
	Wine: ["Wn", "bonus", "+4 food, +4 production", 3, { Lafayette: 2 }],
	Horses: ["Ho", "bonus", "+8 happiness", 5, { Xerxes: 1 }],
	Ivory: ["Iv", "bonus", "+4 happiness, +4 production", 4, {}],
	Spices: ["Sp", "bonus", "+4 food, +4 happiness", 2, { Xerxes: 3 }],
	Sugar: ["Su", "bonus", "+8 food", 4, {}],
	Nickel: ["Nk", "city", "+10% science, +10% gold", 2, { Ashoka: 1 }],
	Whales: ["Wh", "bonus", "+8 production", 2, { Himiko: 1 }],
	Rice: ["Ri", "bonus", "+2 food", 3, {}],
	Cotton: ["Ct", "factory", "+5% production towards land units", 5, {}],
	Kaolin: ["Ka", "factory", "+3% culture", 1, { Himiko: 2 }],
	Cocoa: ["Cc", "factory", "+3% happiness", 4, {}],
	Tea: ["Te", "factory", "+3% science", 3, { Himiko: 2, "Zanzibar": 1 }],
	Coffee: ["Cf", "factory", "+5% production towards buildings and wonders", 2, { Lafayette: 2 }],
	Quinine: ["Qu", "factory", "Units heal +1 HP", 0, { Xerxes: 2 }],
	Coal: ["Co", "empire", "+1 strength for light naval units (max +6), +10% production towards rail stations and ports", 3, {}],
	Oil: ["Oi", "empire", "+1 strength for cavalry and heavy naval units (max +6), +10% production towards factories", 1, { Xerxes: 3 }],
	Rubber: ["Ru", "empire", "+1 strength for infantry and air units (max +6)", 0, { Lafayette: 2 }],
	Niter: ["Ni", "empire", "+1 strength for siege, ranged and heavy naval units (max +6)", 7, {}],
	Marble: ["Ma", "empire", "+10% production towards wonders", 1, { "Zanzibar": 1 }],
};

// name, type, slots, what it has built, resources assigned
const SETTLEMENTS = [
	["Lapaha", "Capital", 9, ["rail", "port", "factory"], { Fish: 2, Pearls: 1, Silk: 1, Tea: 3 }],
	["Nukuleka", "City", 8, ["rail", "factory"], { Tobacco: 2, Wine: 2, Cocoa: 2 }],
	["Mele Havea", "City", 7, ["rail", "port", "factory"], { Whales: 1, Horses: 1, Cotton: 3 }],
	["Heketā", "City", 6, ["rail", "port"], { Silk: 1, Ivory: 1 }],
	["Falevai", "City", 6, ["port"], { Pearls: 1, Spices: 1 }],
	["Neiafu", "City", 5, ["rail", "factory"], { Furs: 1, Sugar: 1 }],
	["Pangai", "City", 4, [], { Silk: 1 }],
	["Haʻafeva", "Town", 3, ["port"], { Fish: 1, Rice: 1 }],
	["Muʻa", "Town", 3, [], { Horses: 1 }],
	["Nomuka", "Town", 3, ["rail", "factory"], { Sugar: 1 }],
	["Vainī", "Town", 2, ["port"], {}],
	["Hihifo", "Town", 2, [], { Rice: 1 }],
	["ʻOhonua", "Town", 2, [], {}],
	["Foa", "Town", 2, ["port"], { Fish: 1 }],
];

// name, how they stand with you, routes to them, their limit
const PARTNERS = [
	["Himiko", "Helpful", 3, 4],
	["Xerxes", "Hostile", 4, 4],
	["Lafayette", "Friendly", 2, 3],
	["Catherine", "Unfriendly", 1, 2],
	["Zanzibar", "City-state", 1, 1],
	["Ashoka", "Neutral", 0, 2],
	["Pachacuti", "At war", 0, 0],
];

// settlement, owner, resources it brings, where they arrive, status: "on",
// "free", or why it cannot start
const ROUTES = [
	["Kyoto", "Himiko", ["Silk", "Tea", "Fish"], "Lapaha", "on"],
	["Nara", "Himiko", ["Silk", "Kaolin", "Whales", "Fish"], "Falevai", "on"],
	["Ise", "Himiko", ["Silk", "Tea", "Kaolin"], "Heketā", "on"],
	["Osaka", "Himiko", ["Oil", "Cotton"], "Heketā", "free"],
	["Susa", "Xerxes", ["Oil", "Spices", "Quinine"], "Mele Havea", "on"],
	["Pasargadae", "Xerxes", ["Oil", "Spices"], "Mele Havea", "on"],
	["Ecbatana", "Xerxes", ["Oil", "Horses", "Quinine"], "Nukuleka", "on"],
	["Sardis", "Xerxes", ["Spices", "Pearls"], "Falevai", "on"],
	["Babylon", "Xerxes", ["Rubber", "Coal"], "Nukuleka", "Route limit reached"],
	["Lyon", "Lafayette", ["Wine", "Rubber", "Coffee"], "Lapaha", "on"],
	["Nantes", "Lafayette", ["Wine", "Rubber", "Coffee"], "Pangai", "on"],
	["Bordeaux", "Lafayette", ["Wine", "Coal", "Rubber"], "Lapaha", "free"],
	["Kazan", "Catherine", ["Furs", "Furs"], "Neiafu", "on"],
	["Pskov", "Catherine", ["Oil", "Niter"], "Neiafu", "free"],
	["Zanzibar", "Zanzibar", ["Tea", "Marble"], "Lapaha", "on"],
	["Pataliputra", "Ashoka", ["Cotton", "Ivory", "Tobacco"], "Nukuleka", "free"],
	["Ujjain", "Ashoka", ["Rubber", "Tea"], "", "Out of range"],
	["Cusco", "Pachacuti", ["Coal", "Niter"], "", "At war"],
];

const STATE = { RESOURCES, SETTLEMENTS, PARTNERS, ROUTES };
// Seven factories: Heketā makes Coffee, Falevai's is empty.
const SEVEN = { ...STATE, SETTLEMENTS: SETTLEMENTS.map((row) => (row[0] == "Heketā" ? [row[0], row[1], row[2], [...row[3], "factory"], { ...row[4], Coffee: 2 }] : row[0] == "Falevai" ? [row[0], row[1], row[2], [...row[3], "factory"], row[4]] : row)) };
// As a save with little Cotton, more Citrus and nothing in the factories.
const UNITS = {
	...STATE,
	RESOURCES: { ...RESOURCES, Cotton: ["Ct", "factory", "+5% production towards land units", 1, {}], Citrus: ["Ci", "factory", "+5% production towards naval units", 3, {}], Tin: ["Ti", "factory", "+3% growth rate", 2, {}] },
	SETTLEMENTS: SETTLEMENTS.map((row) => [...row.slice(0, 4), Object.fromEntries(Object.entries(row[4]).filter(([name]) => RESOURCES[name][1] != "factory"))]),
};

export const FIXTURES = [
	{ label: "Empire Resources", tab: "empire", state: STATE },
	{ label: "Resources", tab: "overview", state: STATE },
	{ label: "Resources, searching for food", tab: "overview", find: "food", state: STATE },
	{ label: "Assign by settlement", tab: "assign", place: "Falevai", state: STATE },
	{ label: "Assign by resource", tab: "assign", by: "resource", picked: "Wine", state: STATE },
	{ label: "Factories, Coffee picked", tab: "assign", by: "resource", picked: "Coffee", state: STATE },
	{ label: "Factories, Neiafu's factory open", tab: "assign", place: "Neiafu", factory: "Neiafu", state: STATE },
	{ label: "Factories, Lapaha's factory open", tab: "assign", place: "Lapaha", factory: "Lapaha", state: STATE },
	{ label: "Seven factories, Heketā's picked", tab: "assign", place: "Heketā", factory: "Heketā", state: SEVEN },
	{ label: "Seven factories, Falevai's open", tab: "assign", place: "Falevai", factory: "Falevai", state: SEVEN },
	{ label: "Focus, science and production", tab: "focus", focuses: ["YIELD_SCIENCE", "YIELD_PRODUCTION"], state: STATE },
	{ label: "Focus, the Military Advisor for land and naval units", tab: "focus", focuses: ["YIELD_PRODUCTION", "YIELD_GOLD", "UNITS_LAND", "UNITS_NAVAL"], state: UNITS },
	{ label: "Focus, science and naval units", tab: "focus", focuses: ["YIELD_SCIENCE", "UNITS_NAVAL"], state: UNITS },
	{ label: "Focus, food and production", tab: "focus", focuses: ["YIELD_FOOD", "YIELD_PRODUCTION"], state: UNITS },
	{ label: "Focus, the advisors in Antiquity", tab: "focus", focuses: ["GDP", "YIELD_GOLD", "YIELD_FOOD"], age: "AGE_ANTIQUITY", state: STATE },
	{ label: "Assign, while the game has it locked", tab: "assign", locked: true, state: STATE },
	{ label: "Trade routes, searching for oil", tab: "routes", search: "oil", state: STATE },
];
