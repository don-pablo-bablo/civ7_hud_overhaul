// City-states in the top bar: a pill with the game's city-state symbol and
// how many you are suzerain of. Its tooltip, in hud-overhaul-tooltips.js,
// lists your city-states with their bonus, the independents you are
// befriending with the turns left and who leads, the other city-states with
// their suzerain, and the other independents you have met. Each is marked
// when it is in Distant Lands, across Ocean from your capital, which bonuses
// such as Tonga's depend on. The game shows this only in the diplomacy
// screen's list, one entry at a time.
//
// A player is a city-state when isMinor, an independent when isIndependent.
// An independent's type, the one it takes as a city-state, comes from
// getCityStateCityStateType, as the trade tooltip's city-states do. Its
// village is its first district. A befriend action is a diplomacy event of
// type DIPLOMACY_ACTION_GIVE_INFLUENCE_TOKEN on the independent; the
// leading one has the fewest turns left (panel-player-diplomacy.js).
// Its progress is the event's progressScore of the completion data's
// requiredProgress, gaining progressPerTurn each turn.
//
// An independent is Friendly, Neutral or Hostile to you
// (Game.IndependentPowers, as its banner shows it). A city-state follows its
// suzerain's war and peace, so its relationship is yours with the suzerain,
// as the game's banner has it too. Leaders you have not met stay unnamed,
// and places you have not seen are not given away.
//
// It goes in the slot the top bar keeps for mods, through ModdingRegistry,
// as hud-overhaul-greatworks.js does, and is styled the same way.
//
// An option in Options > Add-ons turns it off.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { ModdingRegistry } from "../../core/ui/modding-registry-handler/modding-registry-handler.js";
import { addOptions, onEngineEvents, onTextSize, OPTION_GROUPS, readSettings, setStyle, textOffset, writeSetting } from "./hud-overhaul-settings.js";
import { routesTo } from "./hud-overhaul-commerce.js";

const TAG = "[hud-overhaul]";
// Bump on every edit to this file. UI.log then shows which build ran.
const BUILD = "7";
const COMPONENT = "hud-overhaul-citystates";
const ENTRY = "hud-overhaul-citystates-entry";
const TEXT = "hud-overhaul-citystates-text";
// The game's city-state symbol, as its diplomacy screen heads its list.
export const SYMBOL = "blp:fi_citystate_gold_64";
// The symbol in the pill, a plain shape tinted like the influence pill's
// icon, as the settlements pill tints its icons.
const PILL_SYMBOL = "blp:fonticon_citystate";
const PILL_TINT = "#9fd6e0";
// The pill's data-icon, which hud-overhaul-tooltips.js finds it by.
export const ICON = "HUD_OVERHAUL_CITYSTATES";

// A leader's name if you have met them, the game's "An unmet Player"
// otherwise.
function leaderName(id, player) {
	if (id == player.id) return Locale.compose("LOC_PLOT_TOOLTIP_YOU");
	if (!player.Diplomacy?.hasMet(id)) return Locale.compose("LOC_UI_UNMET_PLAYER_NAME");
	return Locale.compose(Configuration.getPlayer(id)?.leaderName ?? "LOC_UI_UNMET_PLAYER_NAME");
}

// A leader's portrait, as the trade tooltip shows it, once you have met
// them; "" otherwise.
function portraitOf(id, player) {
	if (id != player.id && !player.Diplomacy?.hasMet(id)) return "";
	const leader = GameInfo.Leaders.lookup(Players.get(id)?.leaderType)?.LeaderType;
	return leader ? UI.getIconURL(leader, "LEADER") : "";
}

// { icon, name } for an independent's or a city-state's type, or null.
function typeOf(other) {
	const info = GameInfo.CityStateTypes.lookup(other.getCityStateCityStateType?.());
	if (!info) return null;
	return { icon: UI.getIconURL(`CITY_STATE_${info.CityStateType}`), name: Locale.compose(info.Name) };
}

// Where its village or city is, if you have seen it.
function locationOf(other, player) {
	const location = other.Districts?.getDistricts()?.[0]?.location;
	if (!location) return null;
	return GameplayMap.getRevealedState(player.id, location.x, location.y) == RevealedStates.HIDDEN ? null : location;
}

// Each befriend action on `other`, the leading one first:
// [{ id, name, turns, you, progress, required, perTurn }].
function befriendActions(other, player) {
	const actions = [];
	for (const event of Game.Diplomacy.getPlayerEvents(other.id)) {
		if (event.actionType != DiplomacyActionTypes.DIPLOMACY_ACTION_GIVE_INFLUENCE_TOKEN) continue;
		const completion = Game.Diplomacy.getCompletionData(event.uniqueID);
		actions.push({
			id: event.initialPlayer,
			name: leaderName(event.initialPlayer, player),
			turns: completion.turnsToCompletion,
			you: event.initialPlayer == player.id,
			progress: event.progressScore ?? 0,
			required: completion.requiredProgress || event.completionScore || 0,
			perTurn: completion.progressPerTurn ?? 0,
		});
	}
	return actions.sort((a, b) => a.turns - b.turns);
}

// { name, tone } for how `other` stands with you, tone "good", "bad" or ""
// for neutral, or null for one of yours. A city-state at war with you, by
// its suzerain, is "At War".
const GOOD = ["PLAYER_RELATIONSHIP_FRIENDLY", "PLAYER_RELATIONSHIP_HELPFUL", "PLAYER_RELATIONSHIP_ALLIANCE"];
const BAD = ["PLAYER_RELATIONSHIP_UNFRIENDLY", "PLAYER_RELATIONSHIP_HOSTILE"];
function relationshipOf(other, suzerainId, player) {
	const diplomacy = player.Diplomacy;
	if (suzerainId == player.id) return null;
	if (diplomacy.isAtWarWith(other.id) || (suzerainId != -1 && diplomacy.isAtWarWith(suzerainId))) return { name: Locale.compose("LOC_PLAYER_RELATIONSHIP_AT_WAR"), tone: "bad" };
	if (suzerainId != -1) {
		const level = diplomacy.getRelationshipEnum(suzerainId);
		const is = (names) => names.some((name) => DiplomacyPlayerRelationships[name] == level);
		return { name: Locale.compose(diplomacy.getRelationshipLevelName(suzerainId) ?? "LOC_PLAYER_RELATIONSHIP_NEUTRAL"), tone: is(GOOD) ? "good" : is(BAD) ? "bad" : "" };
	}
	const level = Game.IndependentPowers.getIndependentRelationship(other.id, player.id);
	if (level == IndependentRelationship.NOT_APPLICABLE) return null;
	const name = level == IndependentRelationship.FRIENDLY ? "LOC_PLAYER_RELATIONSHIP_FRIENDLY" : level == IndependentRelationship.HOSTILE ? "LOC_PLAYER_RELATIONSHIP_HOSTILE" : "LOC_PLAYER_RELATIONSHIP_NEUTRAL";
	return { name: Locale.compose(name), tone: level == IndependentRelationship.FRIENDLY ? "good" : level == IndependentRelationship.HOSTILE ? "bad" : "" };
}

// Everything the pill and tooltip show, for `player`, each list nearest your
// capital first:
//   mine: the city-states you are suzerain of.
//   befriending: the independents you are befriending.
//   others: the city-states someone else, or no one, is suzerain of.
//   independents: the other independents you have met and not dispersed.
// Each entry is { id, isIndependent, name, type, distant, location, relationship, suzerain, suzerainIcon,
// bonus: { name, text } or null, actions, tradeRoutes }, `suzerain` the
// leader's name or "" for none, `location` null where you have not seen it.
//   influence: { balance, perTurn }.
export function cityStates(player) {
	const lists = { mine: [], befriending: [], others: [], independents: [] };
	const diplomacy = player.Diplomacy;
	const capital = player.Cities?.getCapital?.()?.location;
	for (const other of Players.getAlive()) {
		if (!(other.isMinor || other.isIndependent) || !diplomacy?.hasMet(other.id)) continue;
		if (other.isIndependent && other.Diplomacy?.hasBeenDispersed()) continue;
		const village = other.Districts?.getDistricts()?.[0]?.location;
		const location = locationOf(other, player);
		const suzerainId = other.isMinor ? (other.Influence?.getSuzerain() ?? -1) : -1;
		let bonus = null;
		if (other.isMinor) {
			const info = GameInfo.CityStateBonuses.find((row) => row.$hash == Game.CityStates.getBonusType(other.id));
			if (info) bonus = { name: Locale.compose(info.Name), text: Locale.stylize(info.Description) };
		}
		const capitalCity = other.isMinor ? other.Cities?.getCapital?.() : null;
		const entry = {
			id: other.id,
			isIndependent: !!other.isIndependent,
			name: Locale.compose(capitalCity ? capitalCity.name : other.civilizationFullName),
			type: typeOf(other),
			distant: !!(village && player.isDistantLands?.(village)),
			location,
			relationship: relationshipOf(other, suzerainId, player),
			suzerain: suzerainId == -1 ? "" : leaderName(suzerainId, player),
			suzerainIcon: suzerainId == -1 ? "" : portraitOf(suzerainId, player),
			bonus,
			actions: other.isIndependent ? befriendActions(other, player) : [],
			tradeRoutes: other.isMinor ? routesTo(player, other.id) : 0,
			// Only to sort by; the far side of the map when unseen.
			distance: location && capital ? GameplayMap.getPlotDistance(capital.x, capital.y, location.x, location.y) : Infinity,
		};
		if (other.isMinor) (suzerainId == player.id ? lists.mine : lists.others).push(entry);
		else (entry.actions.some((action) => action.you) ? lists.befriending : lists.independents).push(entry);
	}
	for (const list of Object.values(lists)) list.sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name));
	const treasury = player.DiplomacyTreasury;
	lists.influence = {
		balance: Math.floor(treasury?.diplomacyBalance ?? 0),
		perTurn: player.Stats?.getNetYield(YieldTypes.YIELD_DIPLOMACY) ?? 0,
	};
	return lists;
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
	margin-right: ${rem(4)};
	filter: fxs-color-mask(${PILL_TINT});
}
`;

// Each one on screen, for the option to update at once.
const attached = new Set();

const EVENTS = ["PlayerTurnActivated", "SuzerainChanged", "DiplomacyEventStarted", "DiplomacyEventEnded", "DiplomacyEventCanceled", "DiplomacyMeet", "CityStateBonusChosen"];

class CityStates extends Component {
	entry = null;
	text = null;
	count = null;
	onUpdate = () => {
		try {
			this.update();
		} catch (error) {
			console.error(`${TAG} city-states: ${error}`);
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
			symbol.src = PILL_SYMBOL;
			this.count = document.createElement("span");
			this.text.append(symbol, this.count);
			this.entry.appendChild(this.text);
			this.Root.appendChild(this.entry);
		}
		attached.add(this);
		this.onUpdate();
		// In case the game draws the entry after this frame.
		requestAnimationFrame(this.onUpdate);
		this.stopEvents = onEngineEvents(EVENTS, this.onUpdate, ["PlayerTurnActivated"]);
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
		// adds its text, so the text is moved back to the end.
		if (this.entry.lastChild !== this.text) this.entry.appendChild(this.text);
		const player = Players.get(GameContext.localObserverID);
		const on = enabled() && !!player?.Diplomacy;
		this.Root.classList.toggle("hud-overhaul-off", !on);
		if (!on) return;
		this.count.textContent = String(cityStates(player).mine.length);
		// Text the game's tooltip can fall back on; hud-overhaul-tooltips.js
		// draws the detailed one.
		this.entry.dataset.tooltipContent = Locale.compose("LOC_UI_CITYSTATE_BONUS_CHOOSER_SUBTITLE");
	}
}

function enabled() {
	return readSettings().cityStates !== false;
}

function addOption() {
	return addOptions(OPTION_GROUPS.TOP_BAR, (OptionType) => [
		{
			type: OptionType.Checkbox,
			id: "hud-overhaul-option-citystates",
			label: "LOC_UI_CITYSTATE_BONUS_CHOOSER_SUBTITLE",
			description: "LOC_HUD_OVERHAUL_OPTION_CITYSTATES_DESCRIPTION",
			initListener: (info) => {
				info.currentValue = enabled();
			},
			updateListener: (info, value) => {
				info.currentValue = !!value;
				try {
					writeSetting("cityStates", !!value);
				} catch (error) {
					console.error(`${TAG} city-states: cannot save setting: ${error}`);
				}
				for (const pill of attached) pill.onUpdate();
			},
		},
	], "citystates");
}

try {
	const restyle = () => setStyle("hud-overhaul-citystates", styles());
	restyle();
	onTextSize(restyle);
	Controls.define(COMPONENT, { createInstance: CityStates });
	ModdingRegistry.add({ parentID: "panel-yield-banner", componentTag: COMPONENT, modSlot: "yield-banner-mod-slot" });
	// A top bar already on screen has asked for its mod elements before this
	// loaded, so it gets one now. Later ones ask for themselves.
	const slot = document.getElementById("yield-banner-mod-slot");
	if (slot && !slot.querySelector(COMPONENT)) slot.appendChild(document.createElement(COMPONENT));
	addOption().catch((error) => console.error(`${TAG} city-states: option not added: ${error}`));
	console.error(`${TAG} city-states loaded, civ7lab:build citystates ${BUILD}`);
} catch (error) {
	console.error(`${TAG} city-states: ${error}`);
}
