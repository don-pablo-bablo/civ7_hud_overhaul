// Builds the mods that share HUD Overhaul's scripts, each in build/ under
// its folder's name: each file its modinfo lists, from its own folder in
// mod/ if it is there, else from mod/hud-overhaul. Run from the repo root
// after any change to a shared file:
//
//   node tools/build-mods.mjs

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

const SHARED = "mod/hud-overhaul";
const MODS = ["top-bar-tooltips", "trade-screen"];

let missing = 0;
for (const name of MODS) {
	const own = join("mod", name);
	const out = join("build", name);
	const modinfo = readFileSync(join(own, `${name}.modinfo`), "utf8");
	const files = [...modinfo.matchAll(/<Item[^>]*>([^<]+)<\/Item>/g)].map((match) => match[1]);
	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	cpSync(join(own, `${name}.modinfo`), join(out, `${name}.modinfo`));
	let copied = 0;
	for (const file of files) {
		const from = [join(own, file), join(SHARED, file)].find(existsSync);
		if (!from) {
			console.error(`${name}: missing: ${file}`);
			missing++;
			continue;
		}
		mkdirSync(dirname(join(out, file)), { recursive: true });
		cpSync(from, join(out, file));
		copied++;
	}
	console.log(`${out}: ${copied} files`);
}
if (missing) process.exit(1);
