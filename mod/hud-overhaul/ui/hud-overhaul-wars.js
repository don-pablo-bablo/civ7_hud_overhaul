// Wars in the top bar: a pill with how many leaders you are at war with.
// Its tooltip, in hud-overhaul-tooltips.js, draws each of your wars with
// its war support, as a leader's diplomacy screen does, then the wars
// between the leaders you have met. The game shows a war one at a
// time, in the diplomacy screen of a leader in it.
//
// A war is a diplomacy event of type DIPLOMACY_ACTION_DECLARE_WAR, from its
// initialPlayer, who declared it, on its targetPlayer, started on
// gameTurnStart; getWarData names it. Its war support is the number of
// envoys each side has, as the diplomacy screen counts them
// (createWarInfoElement in panel-diplomacy-actions.js): the supporting
// players' list for the side that declared it and the opposing players'
// for the other, with a player once for each envoy.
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
const BUILD = "5";
const COMPONENT = "hud-overhaul-wars";
const ENTRY = "hud-overhaul-wars-entry";
const TEXT = "hud-overhaul-wars-text";
// The game's icon for a war (relationship-icons.xml).
export const WAR = "blp:icon_war";
// The pill's data-icon, which hud-overhaul-tooltips.js finds it by.
export const ICON = "HUD_OVERHAUL_WARS";

// { id, you, name, civ, portrait } for a leader, unnamed and without a
// portrait until you have met them; `you` when it is you.
function leaderOf(id, player) {
	const other = Players.get(id);
	const met = id == player.id || !!player.Diplomacy?.hasMet(id);
	const leader = met ? GameInfo.Leaders.lookup(other?.leaderType)?.LeaderType : null;
	return {
		id,
		you: id == player.id,
		name: met ? Locale.compose(other?.name ?? "") : Locale.compose("LOC_UI_UNMET_PLAYER_NAME"),
		civ: met && other ? Locale.compose(other.civilizationFullName) : "",
		portrait: leader ? UI.getIconURL(leader, "LEADER") : "",
	};
}

// The envoys in a list of supporting or opposing players, by player, most
// first: [{ ...leaderOf, envoys }].
function envoys(ids, player) {
	const counts = new Map();
	for (const id of ids ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
	return [...counts].map(([id, count]) => ({ ...leaderOf(id, player), envoys: count })).sort((a, b) => b.envoys - a.envoys);
}

// The city-states you have met that are at war with you because `enemy`
// is their suzerain: [{ id, name, icon }], `icon` their type's, as the
// city-states tooltip shows it.
function cityStatesOf(enemy, player) {
	const list = [];
	for (const other of Players.getAlive()) {
		if (!other.isMinor || other.Influence?.getSuzerain() != enemy || !player.Diplomacy.hasMet(other.id) || !player.Diplomacy.isAtWarWith(other.id)) continue;
		const type = GameInfo.CityStateTypes.lookup(other.getCityStateCityStateType?.())?.CityStateType;
		list.push({
			id: other.id,
			name: Locale.compose(other.Cities?.getCapital?.()?.name ?? other.civilizationFullName),
			icon: type ? UI.getIconURL(`CITY_STATE_${type}`) : "",
		});
	}
	return list;
}

// Every war going on, once each.
function allWars() {
	const seen = new Map();
	for (const other of Players.getAlive()) {
		if (!other.isMajor) continue;
		for (const event of Game.Diplomacy.getPlayerEvents(other.id)) {
			if (event.actionType == DiplomacyActionTypes.DIPLOMACY_ACTION_DECLARE_WAR && !seen.has(event.uniqueID)) seen.set(event.uniqueID, event);
		}
	}
	return [...seen.values()];
}

// Everything the pill and tooltip show, for `player`:
//   mine: your wars, the longest first.
//   others: the wars between other leaders, at least one you have met, the
//     longest first.
// Each war is { id, name, left, right, attacker, defender, turns, support,
// leftEnvoys, rightEnvoys, cityStates }, each side from leaderOf. In yours,
// you are on the left; in others', who declared it. `support` is the left
// side's envoys less the right's, `leftEnvoys` and `rightEnvoys` each
// side's by player, and `cityStates`, in yours only, those at war with you
// through the enemy, from cityStatesOf.
export function wars(player) {
	const diplomacy = player.Diplomacy;
	const mine = [];
	const others = [];
	for (const war of allWars()) {
		const sides = [war.initialPlayer, war.targetPlayer];
		const yours = sides.includes(player.id);
		if (!yours && !sides.some((id) => diplomacy.hasMet(id))) continue;
		// The side that declared it is backed by the supporting players.
		const flip = yours && war.targetPlayer == player.id;
		const supporting = envoys(Game.Diplomacy.getSupportingPlayersWithBonusEnvoys(war.uniqueID), player);
		const opposing = envoys(Game.Diplomacy.getOpposingPlayersWithBonusEnvoys(war.uniqueID), player);
		const leftEnvoys = flip ? opposing : supporting;
		const rightEnvoys = flip ? supporting : opposing;
		const total = (list) => list.reduce((sum, side) => sum + side.envoys, 0);
		const rightId = flip ? war.initialPlayer : war.targetPlayer;
		(yours ? mine : others).push({
			id: war.uniqueID,
			name: Locale.compose(Game.Diplomacy.getWarData(war.uniqueID, player.id)?.warName ?? ""),
			left: leaderOf(flip ? war.targetPlayer : war.initialPlayer, player),
			right: leaderOf(rightId, player),
			attacker: leaderOf(war.initialPlayer, player),
			defender: leaderOf(war.targetPlayer, player),
			turns: Math.max(0, Game.turn - war.gameTurnStart),
			support: total(leftEnvoys) - total(rightEnvoys),
			leftEnvoys,
			rightEnvoys,
			cityStates: yours ? cityStatesOf(rightId, player) : [],
		});
	}
	mine.sort((a, b) => b.turns - a.turns);
	others.sort((a, b) => b.turns - a.turns);
	return { mine, others };
}

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

// The icon grows with the player's text size.
const styles = () => `
${COMPONENT} { display: flex; }
${COMPONENT}.hud-overhaul-off { display: none; }
.${ENTRY} { color: rgb(232, 222, 190); }
.${ENTRY} > img { display: none; }
.${TEXT} { display: flex; flex-direction: row; align-items: center; white-space: nowrap; }
panel-yield-banner .panel-yield__top-bar-content .${TEXT} img {
	width: ${rem(20 + textOffset())};
	height: ${rem(20 + textOffset())};
	margin-right: ${rem(3)};
}
`;

// Each one on screen, for the option to update at once.
const attached = new Set();

const EVENTS = ["PlayerTurnActivated", "DiplomacyMeet", "DiplomacyDeclareWar", "DiplomacyMakePeace", "DiplomacyEventStarted", "DiplomacyEventEnded", "DiplomacyEventSupportChanged"];

class Wars extends Component {
	entry = null;
	text = null;
	count = null;
	onUpdate = () => {
		try {
			this.update();
		} catch (error) {
			console.error(`${TAG} wars: ${error}`);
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
			this.text = document.createElement("div");
			this.text.classList.add(TEXT);
			const symbol = document.createElement("img");
			symbol.src = WAR;
			this.count = document.createElement("span");
			this.text.append(symbol, this.count);
			this.entry.appendChild(this.text);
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
		// adds its text, so the text is moved back to the end.
		if (this.entry.lastChild !== this.text) this.entry.appendChild(this.text);
		const player = Players.get(GameContext.localObserverID);
		const on = enabled() && !!player?.Diplomacy;
		this.Root.classList.toggle("hud-overhaul-off", !on);
		if (!on) return;
		this.count.textContent = String(wars(player).mine.length);
		// Text the game's tooltip can fall back on; hud-overhaul-tooltips.js
		// draws the detailed one.
		this.entry.dataset.tooltipContent = Locale.compose("LOC_DIPLOMACY_WARS_HEADER");
	}
}

function enabled() {
	return readSettings().wars !== false;
}

function addOption() {
	return addOptions(OPTION_GROUPS.TOP_BAR, (OptionType) => [
		{
			type: OptionType.Checkbox,
			id: "hud-overhaul-option-wars",
			label: "LOC_DIPLOMACY_WARS_HEADER",
			description: "LOC_HUD_OVERHAUL_OPTION_WARS_DESCRIPTION",
			initListener: (info) => {
				info.currentValue = enabled();
			},
			updateListener: (info, value) => {
				info.currentValue = !!value;
				try {
					writeSetting("wars", !!value);
				} catch (error) {
					console.error(`${TAG} wars: cannot save setting: ${error}`);
				}
				for (const pill of attached) pill.onUpdate();
			},
		},
	], "wars");
}

try {
	const restyle = () => setStyle("hud-overhaul-wars", styles());
	restyle();
	onTextSize(restyle);
	Controls.define(COMPONENT, { createInstance: Wars });
	ModdingRegistry.add({ parentID: "panel-yield-banner", componentTag: COMPONENT, modSlot: "yield-banner-mod-slot" });
	// A top bar already on screen has asked for its mod elements before this
	// loaded, so it gets one now. Later ones ask for themselves.
	const slot = document.getElementById("yield-banner-mod-slot");
	if (slot && !slot.querySelector(COMPONENT)) slot.appendChild(document.createElement(COMPONENT));
	addOption().catch((error) => console.error(`${TAG} wars: option not added: ${error}`));
	console.error(`${TAG} wars loaded, civ7lab:build wars ${BUILD}`);
} catch (error) {
	console.error(`${TAG} wars: ${error}`);
}
