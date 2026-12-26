// Pablo's Trade Screen: replaces the game's commerce screen with tabs
// for the overview of your resources, assigning them, assigning them by
// yield, and trade routes. In the Exploration Age the game's own treasure
// tab stays as the last.
//
// The game builds the screen from a component called CommerceScreen in its
// ComponentRegistry, which takes the one registered with the highest
// priority. So the game's files stay as they are, and if this screen fails
// to build, the game's own opens instead.
//
// trade-screen-data.js reads the game and gives the orders,
// trade-screen-render.js draws, trade-screen-cursor.js moves a controller's
// cursor.
//
// Its imports are relative (../../core/...), so it must stay one folder
// below the mod root. Log and bail, never throw.

import { insert } from "../../core/vendor/solid-js/web/dist/web.js";
import { createComponent, createSignal, mergeProps, onCleanup } from "../../core/vendor/solid-js/dist/solid.js";
import { ContextManager } from "../../core/ui/context-manager/context-manager.js";
import { Icon } from "../../core/ui/utilities/utilities-image.js";
import { SearchBar } from "../../core/ui-next/components/search-bar.js";
import { Tab } from "../../core/ui-next/components/tab.js";
import { useAudio } from "../../core/ui-next/services/audio-support.js";
import { ComponentRegistry } from "../../core/ui-next/services/component-registry.js";
import { FocusContextProvider, useFocusContext } from "../../core/ui-next/services/focus.js";
import { registerNavTray } from "../../core/ui-next/services/hotkey.js";
import { IsControllerActive } from "../../core/ui-next/services/input.js";
import { isMobile } from "../../core/ui-next/services/view-experience.js";
import { ScreenFrame } from "../../base-standard/ui-next/components/screen-frame.js";
import { CommerceScreen } from "../../base-standard/ui-next/screens/commerce/commerce-screen.js";
import { CommerceScreenContext, createCommerceScreenModel } from "../../base-standard/ui-next/screens/commerce/commerce-screen-model.js";
import { TreasureResourceContainer } from "../../base-standard/ui-next/screens/commerce/commerce-screen-treasure-tab.js";
import { ROUTE_EVENTS } from "./hud-overhaul-routes.js";
import { createCursor } from "./trade-screen-cursor.js";
import * as data from "./trade-screen-data.js";
import { STYLES, tab } from "./trade-screen-render.js";

const TAG = "[trade-screen]";
// Bump on every edit to the mod's scripts. UI.log then shows which build ran.
const BUILD = "79";
const SCREEN = "screen-resource-allocation";
const COMPONENT = "CommerceScreen";
const FRAME = "Commerce-Screen";
const STYLE_ID = "trade-screen-styles";
const PRIORITY = 10; // over the game's, which is 0

const TITLES = {
	assign: "LOC_TRADE_SCREEN_ASSIGN",
	routes: "LOC_COMMERCE_TRADE_ROUTE_TAB",
	empire: "LOC_RESOURCECLASS_EMPIRE_NAME",
	treasure: "LOC_RESOURCECLASS_TREASURE_NAME",
	overview: "LOC_UI_RESOURCE_ALLOCATION_TITLE",
	focus: "LOC_UI_FOOD_CHOOSER_EXPANSION_CONTROLS",
};

// What changes what the screen shows, besides the routes.
const EVENTS = [...ROUTE_EVENTS, "ResourceCapChanged", "ResourceAssigned", "ResourceUnassigned", "ResourceCreated", "ResourceDestroyed", "CityAddedToMap", "CityRemovedFromMap"];

// What the player has picked, kept until the game closes.
const ui = { picked: null, enemy: null, search: "", show: "all" };

const rem = (px) => `${(px / 18).toFixed(4)}rem`;

function icon(url, px) {
	const el = document.createElement("div");
	el.style.flex = "none";
	el.style.width = rem(px);
	el.style.height = rem(px);
	el.style.marginRight = rem(6);
	el.style.backgroundImage = `url("${url}")`;
	el.style.backgroundSize = "contain";
	el.style.backgroundRepeat = "no-repeat";
	el.style.backgroundPosition = "center";
	return el;
}

// A resource's icon with its class's badge at half its size, centred on its
// bottom edge, as the game draws it.
function badged(resource, px) {
	const el = icon(resource.icon, px);
	el.style.position = "relative";
	const mark = icon(resource.badge, px / 2);
	mark.style.position = "absolute";
	mark.style.left = rem(px / 4);
	mark.style.bottom = rem(-px / 8);
	mark.style.marginRight = "0";
	el.append(mark);
	return el;
}

// The screen's frame: your civilization's symbol, colours and picture, as
// the game's commerce screen has them.
function frameData() {
	const frame = { topIconSrc: "", topIconTint: "", topIconBackgroundTint: "", backgroundImageSrc: "", name: FRAME, id: "commerce-screen", isFullscreen: isMobile() };
	const player = Players.get(GameContext.localPlayerID);
	const civilization = player && GameInfo.Civilizations.lookup(player.civilizationType);
	if (civilization) {
		frame.topIconSrc = Icon.getCivSymbolCSSFromCivilizationType(civilization.CivilizationType);
		const image = GameInfo.LoadingInfo_Civilizations.lookup(civilization.CivilizationType)?.BackgroundImageHigh;
		frame.backgroundImageSrc = image ? `url(${image})` : "";
	}
	const colours = UI.Color.getPlayerColors(GameContext.localPlayerID);
	if (colours) {
		const variants = UI.Color.createPlayerColorVariants(colours);
		frame.topIconBackgroundTint = variants.primaryColor.tintColor;
		frame.topIconTint = variants.secondaryColor.mainColor;
	}
	return frame;
}

// Lets a controller steer a tab: its cursor is the one thing the screen's
// panel can focus, so the panel passes every direction on to it.
function steer(root) {
	const panel = useFocusContext();
	const focusable = (el) => {
		el.setAttribute("tabindex", "-1");
		el.setAttribute("data-focus-context-name", FRAME);
	};
	focusable(root);
	const cursor = createCursor(root, {
		active: IsControllerActive,
		focus(el) {
			focusable(el);
			// The game's search box cannot be focused unless told so.
			const input = el.querySelector("input");
			if (input) focusable(input);
			// Another screen on top keeps its focus.
			if (ContextManager.getCurrentTarget()?.contains(root)) panel.focusChild(tabFocus);
		},
	});
	const ways = new Map([
		[InputNavigationAction.UP, "up"],
		[InputNavigationAction.DOWN, "down"],
		[InputNavigationAction.LEFT, "left"],
		[InputNavigationAction.RIGHT, "right"],
	]);
	const navigate = (_context, action) => {
		if (!ways.has(action)) return false;
		if (IsControllerActive()) cursor.move(ways.get(action));
		return true;
	};
	// It registers itself with the panel, and takes itself off at cleanup.
	const tabFocus = new FocusContextProvider(() => cursor.element() ?? root, navigate, "trade-screen-tab");
	root.addEventListener("engine-input", (event) => {
		if (event.detail.name != "accept" || !IsControllerActive()) return;
		event.stopPropagation();
		event.preventDefault();
		if (event.detail.status == InputActionStatuses.FINISH) cursor.press();
	});
	// Typing is over: back from the text box. Its event does not bubble.
	root.addEventListener(
		"text-edit-stop",
		() => {
			if (IsControllerActive()) panel.focusChild(tabFocus);
		},
		true,
	);
	registerNavTray(root, () => ["accept", () => true, "LOC_GENERIC_SELECT"]);
	onCleanup(() => cursor.close());
}

// One opening of the screen: what it has read, the tab on show, and the
// orders given since, for Undo.
function createSession(openTab) {
	let kept = null; // the last snapshot, until something changes
	let shown = null; // the tab on show, from tab()
	let closed = false;
	let scheduled = false;
	let running = 0; // orders waiting or being carried out
	let queue = Promise.resolve();
	const history = []; // where every copy was before each action

	// Drawing replaces what is under the pointer, and a press on something
	// replaced before its release is no click. So drawing waits for the
	// release, or a second, should that never be seen.
	let pressed = 0; // the timer of a press under way
	let owed = false;
	function press() {
		clearTimeout(pressed);
		pressed = setTimeout(release, 1000);
	}
	function release() {
		clearTimeout(pressed);
		pressed = 0;
		if (owed) draw();
	}
	// The click itself comes after the release.
	const released = () => setTimeout(release, 0);

	function draw() {
		if (closed) return;
		owed = !!pressed;
		if (owed) return;
		try {
			kept = null;
			shown?.draw();
		} catch (error) {
			console.error(`${TAG} cannot draw: ${error}\n${error?.stack}`);
		}
	}

	// The game sends many events at once, and some while an action is under
	// way: one drawing at the next frame, or when the action ends, does.
	function changed() {
		kept = null;
		if (scheduled || running) return;
		scheduled = true;
		requestAnimationFrame(() => {
			scheduled = false;
			if (!running) draw();
		});
	}

	// Actions run one after another, so quick clicks are all carried out, even
	// once the screen is closed.
	function run(action, undoable = true) {
		running++;
		queue = queue.then(async () => {
			try {
				if (!data.isLocked()) {
					const before = undoable ? places() : null;
					await action();
					const after = places();
					if (before && [...before].some(([key, city]) => after.get(key) !== city)) history.push(before);
				}
			} catch (error) {
				console.error(`${TAG} action failed: ${error}`);
			}
			running--;
			draw();
		});
	}

	const places = () => new Map(data.copies().map((copy) => [copy.key, copy.city]));

	// Puts every copy back where it was: those that moved come off first, to
	// free their slots.
	async function restore(before) {
		const moved = data.copies().filter((copy) => before.has(copy.key) && before.get(copy.key) !== copy.city);
		await data.removeCopies(moved.filter((copy) => copy.city !== null).map((copy) => [copy, copy.city]));
		let left = moved.filter((copy) => before.get(copy.key) !== null).map((copy) => [copy, before.get(copy.key)]);
		// Those that give slots, such as camels, go on first, or the others
		// would fill the slots they need. What the game refuses is tried again
		// after the rest.
		const givesSlots = ([copy]) => GameInfo.Resources.lookup(copy.type)?.BonusResourceSlots > 0;
		const givers = left.filter(givesSlots);
		const waiting = () => {
			const now = places();
			return left.filter(([copy, city]) => now.get(copy.key) !== city);
		};
		if (givers.length) {
			await data.assignCopies(givers);
			left = waiting();
		}
		while (left.length && (await data.assignCopies(left))) left = waiting();
	}

	// One at a time to the settlement with the fewest, the one with the most
	// open slots first, until there are none left or nowhere takes them. A
	// factory takes one kind only, so a factory resource fills those already
	// making it, then the one with the most open slots, and leaves the others
	// free for another kind.
	async function spread(type) {
		const refused = new Set();
		const factory = GameInfo.Resources.lookup(type)?.ResourceClassType == "RESOURCECLASS_FACTORY";
		for (;;) {
			const [best] = data
				.spots(type)
				.filter((spot) => spot.canAdd && !refused.has(spot.id))
				.sort((a, b) => (factory ? b.here - a.here || b.free - a.free : a.here - b.here || b.free - a.free));
			if (!best) return;
			if (!(await data.addOne(type, best.id))) refused.add(best.id);
		}
	}

	const kit = {
		t: (key, ...args) => Locale.compose(key, ...args),
		icon,
		badged,
		read: () => (kept ??= data.snapshot()),
		spots: data.spots,
		focuses: data.focuses(),
		advisors: data.advisors(),
		units: data.units(),
		preview: (focuses, first, reset) => data.preview(focuses, first, reset, kit.read()),
		routes: data.routes,
		openTab,
		canUndo: () => history.length > 0,
		act: {
			more: (type, city, count = 1) =>
				run(async () => {
					for (let i = 0; i < count && (await data.addOne(type, city)); i++);
				}),
			less: (type, city, imported) => run(() => data.removeOne(type, city, imported)),
			spread: (type) => run(() => spread(type)),
			empty: (city) => run(() => data.removeFrom(city)),
			unfactory: (city) => run(() => data.removeFactory(city)),
			fill: (focuses, first, reset) => run(() => data.follow(focuses, first, reset)),
			clear: () => run(() => data.removeAll()),
			undo: () => run(() => restore(history.pop()), false),
		},
		searchBox(get, set, label) {
			const [value, setValue] = createSignal(get());
			const box = document.createElement("div");
			box.style.width = rem(330);
			box.style.flex = "none";
			const change = (text) => {
				setValue(text);
				if (text !== get()) set(text);
			};
			insert(box, createComponent(SearchBar, { value, setValue: change, defaultText: label, class: "w-full" }));
			box.refresh = () => setValue(get());
			return box;
		},
	};

	// What cannot be read throws here, outside draw()'s catch, so that the
	// game's own screen opens instead.
	kit.read();
	for (const event of EVENTS) engine.on(event, changed);
	window.addEventListener("mousedown", press, true);
	window.addEventListener("mouseup", released, true);

	return {
		show(name) {
			const part = tab(name, kit, ui);
			shown = part;
			draw();
			steer(part.root);
			onCleanup(() => {
				if (shown === part) shown = null;
			});
			return part.root;
		},
		close() {
			closed = true;
			for (const event of EVENTS) engine.off(event, changed);
			window.removeEventListener("mousedown", press, true);
			window.removeEventListener("mouseup", released, true);
			queue.then(data.considered).catch((error) => console.error(`${TAG} cannot end: ${error}`));
		},
	};
}

// The game's own treasure tab, with the model its screen would give it.
function treasureTab() {
	const model = createCommerceScreenModel();
	return createComponent(CommerceScreenContext.Provider, {
		value: model,
		get children() {
			return createComponent(TreasureResourceContainer, mergeProps(() => model.data.treasureTabData));
		},
	});
}

function TradeScreen() {
	if (!document.getElementById(STYLE_ID)) {
		const style = document.createElement("style");
		style.id = STYLE_ID;
		style.textContent = STYLES;
		document.head.append(style);
	}
	const [activeTab, openTab] = createSignal(undefined, { equals: false });
	// A focus is for one visit: what was picked for it is not kept.
	Object.assign(ui, { focuses: [], first: new Set(), reset: false });
	const session = createSession(openTab);
	onCleanup(() => session.close());
	const frame = frameData();
	const audio = useAudio("CommerceScreenPopup");
	audio("popup-open");

	const item = (name) => createComponent(Tab.Item, { name, title: () => Locale.compose(TITLES[name]), body: () => (name == "treasure" ? treasureTab() : session.show(name)) });

	return createComponent(ScreenFrame, {
		name: FRAME,
		panelContext: SCREEN,
		audioContext: COMPONENT,
		ornatePanelData: frame,
		onClosing: () => audio("popup-close"),
		isFullscreen: isMobile(),
		onContextChanged: (element) => {
			if (element.nodeName.toLowerCase() === SCREEN) Input.setActiveContext(InputContext.Shell);
		},
		get children() {
			return createComponent(Tab, {
				class: "w-full flex flex-col flex-auto pointer-events-auto relative",
				defaultTab: "assign",
				activeTab,
				get children() {
					// The game's own tabs in their own order, then the new ones.
					const treasure = Game.age == Database.makeHash("AGE_EXPLORATION") ? ["treasure"] : [];
					const names = ["assign", "routes", "empire", ...treasure, "overview", "focus"];
					return [createComponent(Tab.TabList, { class: "trade-screen-tabs self-center text-base font-base", nextHotkey: "nav-next", previousHotkey: "nav-previous" }), createComponent(Tab.Output, {}), ...names.map(item)];
				},
			});
		},
	});
}

try {
	const original = CommerceScreen.factory();
	ComponentRegistry.register({
		name: COMPONENT,
		overridePriority: PRIORITY,
		createInstance: (props) => {
			try {
				return TradeScreen();
			} catch (error) {
				console.error(`${TAG} cannot open, the game's own screen opens instead: ${error}\n${error?.stack}`);
				return original(props);
			}
		},
	});
	console.error(`${TAG} loaded, civ7lab:build trade-screen ${BUILD}`);
} catch (error) {
	console.error(`${TAG} ${error}`);
}
