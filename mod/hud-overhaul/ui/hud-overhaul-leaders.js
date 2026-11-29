// Leaders in the top bar: a pill with how many leaders you have met stand
// with you at each level, from allied to hostile, each after the level's
// icon, as the happiness pill counts settlements. Its tooltip, in
// hud-overhaul-tooltips.js, lists every leader you have met by level, with
// the number behind it, and, locked, what made it: the breakdown the game's
// diplomacy screen shows one leader at a time.
//
// The relationship is player.Diplomacy's getRelationshipLevel, a number such
// as +64, and getRelationshipLevelName, its level's name. Two leaders both
// Neutral can be far apart: one at -15 and one at +27. The breakdown is
// getPlayerRelationshipHistory, each event added up by its type and who
// caused it, as relationship-breakdown.js adds it, and named by
// getFavorGrievanceEventTypeName.
//
// It goes in the slot the top bar keeps for mods, through ModdingRegistry,
// as hud-overhaul-citystates.js does, and is styled the same way.
//
// An option in Options > Add-ons turns it off.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { ModdingRegistry } from "../../core/ui/modding-registry-handler/modding-registry-handler.js";
import { addOptions, onTextSize, OPTION_GROUPS, readSettings, setStyle, textOffset, writeSetting } from "./hud-overhaul-settings.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "4";
const COMPONENT = "hud-overhaul-leaders";
const ENTRY = "hud-overhaul-leaders-entry";
const LEVELS = "hud-overhaul-leaders-levels";
const LEVEL = "hud-overhaul-leaders-level";
// The game's icon for an alliance (relationship-icons.xml).
export const ALLIANCE = "blp:dip_alliance";
// The pill's data-icon, which hud-overhaul-tooltips.js finds it by.
export const ICON = "HUD_OVERHAUL_LEADERS";

// The levels a leader can be at, best first: [key, the game's name for it,
// its icon (relationship-icons.xml)]. An ally counts as allied, whatever
// the level; any other by its level. Wars are left to a pill of their own.
export const STANDINGS = [
	["ALLIANCE", "LOC_PLAYER_RELATIONSHIP_ALLIANCE", ALLIANCE],
	["HELPFUL", "LOC_PLAYER_RELATIONSHIP_HELPFUL", "blp:dip_helpful"],
	["FRIENDLY", "LOC_PLAYER_RELATIONSHIP_FRIENDLY", "blp:dip_friendly"],
	["NEUTRAL", "LOC_PLAYER_RELATIONSHIP_NEUTRAL", "blp:dip_neutral"],
	["UNFRIENDLY", "LOC_PLAYER_RELATIONSHIP_UNFRIENDLY", "blp:dip_unfriendly"],
	["HOSTILE", "LOC_PLAYER_RELATIONSHIP_HOSTILE", "blp:dip_hostile"],
];

// The standing's key for `other`, from STANDINGS.
function standingOf(other, diplomacy) {
	if (diplomacy.hasAllied(other.id)) return "ALLIANCE";
	const level = diplomacy.getRelationshipEnum(other.id);
	for (const [key] of STANDINGS) if (DiplomacyPlayerRelationships[`PLAYER_RELATIONSHIP_${key}`] == level) return key;
	return "NEUTRAL";
}

// What made the relationship, biggest first: [{ name, amount }], each
// event type and who caused it added up, as the diplomacy screen adds them.
// Those that came to nothing are left out.
function reasonsOf(other, diplomacy) {
	const sums = new Map();
	for (const event of diplomacy.getPlayerRelationshipHistory(other.id) ?? []) {
		const key = `${event.eventType}/${event.triggeredBy}`;
		const sum = sums.get(key) ?? { type: event.eventType, by: event.triggeredBy, amount: 0 };
		sum.amount += event.amount;
		sums.set(key, sum);
	}
	return [...sums.values()]
		.map(({ type, by, amount }) => ({ name: Locale.stylize(diplomacy.getFavorGrievanceEventTypeName(type, by)), amount: Math.round(amount * 10) / 10 }))
		.filter((reason) => reason.amount)
		.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

// Everything the pill and tooltip show, for `player`:
//   met: [{ id, name, civ, portrait, standing, level, reasons }], the
//     friendliest first, `standing` a key of STANDINGS.
//   unmet: how many leaders you have not met.
export function leaders(player) {
	const diplomacy = player.Diplomacy;
	const met = [];
	let unmet = 0;
	for (const other of Players.getAlive()) {
		if (!other.isMajor || other.id == player.id) continue;
		if (!diplomacy?.hasMet(other.id)) {
			unmet++;
			continue;
		}
		const leader = GameInfo.Leaders.lookup(other.leaderType)?.LeaderType;
		met.push({
			id: other.id,
			name: Locale.compose(other.name),
			civ: Locale.compose(other.civilizationFullName),
			portrait: leader ? UI.getIconURL(leader, "LEADER") : "",
			standing: standingOf(other, diplomacy),
			level: diplomacy.getRelationshipLevel(other.id),
			reasons: reasonsOf(other, diplomacy),
		});
	}
	met.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
	return {
		met,
		unmet,
	};
}

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

// The level icons grow with the player's text size, as the happiness
// pill's do.
const styles = () => `
${COMPONENT} { display: flex; }
${COMPONENT}.hud-overhaul-off { display: none; }
.${ENTRY} { color: rgb(232, 222, 190); }
.${ENTRY} > img { display: none; }
.${LEVELS} { display: flex; flex-direction: row; align-items: center; white-space: nowrap; }
.${LEVEL} { display: flex; flex-direction: row; align-items: center; margin-right: ${rem(5)}; }
.${LEVEL}:last-child { margin-right: 0; }
panel-yield-banner .panel-yield__top-bar-content .${LEVEL} img { width: ${rem(20 + textOffset())}; height: ${rem(20 + textOffset())}; margin-right: ${rem(2)}; }
`;

// Each one on screen, for the option to update at once.
const attached = new Set();

const EVENTS = ["PlayerTurnActivated", "DiplomacyMeet", "DiplomacyRelationshipChanged", "DiplomacyRelationshipStatusChanged", "DiplomacyEventEnded"];

class Leaders extends Component {
	entry = null;
	levels = null;
	counts = [];
	onUpdate = () => {
		try {
			this.update();
		} catch (error) {
			console.error(`${TAG} leaders: ${error}`);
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
			this.levels = document.createElement("div");
			this.levels.classList.add(LEVELS);
			for (const [, , icon] of STANDINGS) {
				const level = document.createElement("div");
				level.classList.add(LEVEL);
				const img = document.createElement("img");
				img.src = icon;
				const count = document.createElement("span");
				level.append(img, count);
				this.levels.appendChild(level);
				this.counts.push(count);
			}
			this.entry.appendChild(this.levels);
			this.Root.appendChild(this.entry);
		}
		attached.add(this);
		this.onUpdate();
		// In case the game draws the entry after this frame.
		requestAnimationFrame(this.onUpdate);
		for (const name of EVENTS) engine.on(name, this.onUpdate);
	}

	onDetach() {
		for (const name of EVENTS) engine.off(name, this.onUpdate);
		attached.delete(this);
		super.onDetach();
	}

	update() {
		// The game's entry adds its icon's colour class from a list that
		// lacks this one, so it adds the class "undefined".
		this.entry.classList.remove("undefined");
		// The game draws the entry's icon and its own empty text after this
		// adds the levels, so the levels are moved back to the end.
		if (this.entry.lastChild !== this.levels) this.entry.appendChild(this.levels);
		const player = Players.get(GameContext.localObserverID);
		const on = enabled() && !!player?.Diplomacy;
		this.Root.classList.toggle("hud-overhaul-off", !on);
		if (!on) return;
		const { met } = leaders(player);
		STANDINGS.forEach(([key], i) => (this.counts[i].textContent = String(met.filter((leader) => leader.standing == key).length)));
		// Text the game's tooltip can fall back on; hud-overhaul-tooltips.js
		// draws the detailed one.
		this.entry.dataset.tooltipContent = Locale.compose("LOC_DIPLOMACY_ACTIONS_RELATIONSHIPS_HEADER");
	}
}

function enabled() {
	return readSettings().leaders !== false;
}

function addOption() {
	return addOptions(OPTION_GROUPS.TOP_BAR, (OptionType) => [
		{
			type: OptionType.Checkbox,
			id: "hud-overhaul-option-leaders",
			label: "LOC_DIPLOMACY_ACTIONS_RELATIONSHIPS_HEADER",
			description: "LOC_HUD_OVERHAUL_OPTION_LEADERS_DESCRIPTION",
			initListener: (info) => {
				info.currentValue = enabled();
			},
			updateListener: (info, value) => {
				info.currentValue = !!value;
				try {
					writeSetting("leaders", !!value);
				} catch (error) {
					console.error(`${TAG} leaders: cannot save setting: ${error}`);
				}
				for (const pill of attached) pill.onUpdate();
			},
		},
	], "leaders");
}

try {
	const restyle = () => setStyle("hud-overhaul-leaders", styles());
	restyle();
	onTextSize(restyle);
	Controls.define(COMPONENT, { createInstance: Leaders });
	ModdingRegistry.add({ parentID: "panel-yield-banner", componentTag: COMPONENT, modSlot: "yield-banner-mod-slot" });
	// A top bar already on screen has asked for its mod elements before this
	// loaded, so it gets one now. Later ones ask for themselves.
	const slot = document.getElementById("yield-banner-mod-slot");
	if (slot && !slot.querySelector(COMPONENT)) slot.appendChild(document.createElement(COMPONENT));
	addOption().catch((error) => console.error(`${TAG} leaders: option not added: ${error}`));
	console.error(`${TAG} leaders loaded, civ7lab:build leaders ${BUILD}`);
} catch (error) {
	console.error(`${TAG} leaders: ${error}`);
}
