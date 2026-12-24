// The controller's cursor on the trade screen's tabs: which control it is on,
// where each direction takes it, and where it goes when a tab is drawn again,
// which replaces every control. No engine calls, so tools/mock can steer it
// with the keyboard. The game side is trade-screen.js.
//
// trade-screen-render.js marks what the cursor can stop at with STOP. Its
// value says what the control is, so that the cursor finds it again.

export const STOP = "data-trade-stop";
const ON = "trade-screen-cursor";
const SCROLLER = "fxs-scrollable";

const centre = (box) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 });
// How far two stretches of a line are apart, 0 if they overlap.
const apart = (from, to, otherFrom, otherTo) => Math.max(0, otherFrom - to, from - otherTo);

// `root` is a tab's element, `active` whether a controller is in use, and
// `focus(el)` gives a control the game's focus.
export function createCursor(root, { active, focus }) {
	let current = null;
	let last = null; // where it was: { box, key }
	let closed = false;

	// Every stop, without those inside another one and those not laid out yet.
	const stops = () =>
		[...root.querySelectorAll(`[${STOP}]`)]
			.filter((el) => !el.parentElement.closest(`[${STOP}]`))
			.map((el) => ({ el, box: el.getBoundingClientRect(), list: el.closest(SCROLLER) }))
			.filter(({ box }) => box.width > 0 && box.height > 0);

	const inView = ({ box, list }) => {
		if (!list) return true;
		const view = list.getBoundingClientRect();
		const { y } = centre(box);
		return y >= view.top && y <= view.bottom;
	};

	function put(el) {
		if (current != el) current?.classList.remove(ON);
		current = el;
		el.classList.add(ON);
		last = { box: el.getBoundingClientRect(), key: el.getAttribute(STOP) };
		focus(el);
	}

	// The same control where there is one, else whatever is closest, and rather
	// in the same row than in the next.
	function find() {
		const all = stops();
		if (!last) return all.find(({ list }) => list) ?? all[0];
		const same = last.key ? all.filter(({ el }) => el.getAttribute(STOP) == last.key) : [];
		const among = same.length ? same : all.filter(inView);
		const was = centre(last.box);
		const far = ({ box }) => Math.abs(centre(box).x - was.x) + 4 * Math.abs(centre(box).y - was.y);
		return among.sort((a, b) => far(a) - far(b))[0];
	}

	// Up and down go to the next line of controls, at the one most in line, and
	// stay in a list until its end. Left and right stay on the line, then go to
	// the list beside it.
	function next(direction) {
		const box = current.getBoundingClientRect();
		const list = current.closest(SCROLLER);
		const upright = direction == "up" || direction == "down";
		const ahead = {
			up: (other) => box.top - other.bottom,
			down: (other) => other.top - box.bottom,
			left: (other) => box.left - other.right,
			right: (other) => other.left - box.right,
		}[direction];
		const aside = (other) => (upright ? apart(box.left, box.right, other.left, other.right) : apart(box.top, box.bottom, other.top, other.bottom));
		const offset = (other) => (upright ? Math.abs(centre(other).x - centre(box).x) : Math.abs(centre(other).y - centre(box).y));
		const beyond = stops()
			.filter(({ el }) => el != current)
			.map((each) => ({ ...each, gap: ahead(each.box), aside: aside(each.box), offset: offset(each.box) }))
			.filter(({ gap }) => gap > -3);
		const nearest = (group) => group.sort((a, b) => a.gap - b.gap)[0];
		const here = beyond.filter((each) => each.list == list);
		const others = beyond.filter((each) => each.list != list && inView(each));
		const level = (group) => group.filter((each) => !each.aside);
		if (!upright) {
			const to = nearest(level(here)) ?? nearest(level(others));
			if (to) return to.el;
			// Nothing level with it: the closest in the list beside it.
			return others.sort((a, b) => a.aside - b.aside || a.gap - b.gap)[0]?.el;
		}
		const group = [list ? here : level(here), level(others), others].find((each) => each.length);
		if (!group) return undefined;
		const first = nearest(group).box;
		const line = group.filter((each) => apart(first.top, first.bottom, each.box.top, each.box.bottom) == 0);
		return line.sort((a, b) => a.aside - b.aside || a.offset - b.offset)[0].el;
	}

	// Drawing takes the control away, and the new ones are laid out a frame or
	// two later.
	function watch() {
		if (closed) return;
		requestAnimationFrame(watch);
		if (!active()) {
			current?.classList.remove(ON);
			return;
		}
		if (current && root.contains(current)) {
			current.classList.add(ON);
			const box = current.getBoundingClientRect();
			if (box.width) last.box = box;
			return;
		}
		const to = find();
		if (to) put(to.el);
	}
	requestAnimationFrame(watch);

	return {
		// What it is on, or null while a tab is drawn again.
		element: () => (current && root.contains(current) ? current : null),
		// `direction` is up, down, left or right.
		move(direction) {
			if (!current || !root.contains(current)) return;
			const to = next(direction);
			if (to) put(to);
		},
		press() {
			if (!current || !root.contains(current)) return;
			// A text box is clicked itself, as only that starts typing.
			(current.querySelector("input") ?? current).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
		},
		close() {
			closed = true;
		},
	};
}
