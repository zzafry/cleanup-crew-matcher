// Builds derived sound effects from the bundled Pixabay files in assets/audio/sfx.
// Run from promo-video/:  node tools/make-sfx.mjs
import { execFileSync } from "node:child_process";

const D = "assets/audio/sfx";
const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

// Counter ticks for "73 of 75": one tick per step, spacing slows like the count's ease-out (1.0 s).
const ticks = [0, 38, 77, 118, 160, 205, 252, 301, 354, 411, 473, 543, 624, 727, 960];
const inputs = ticks.flatMap(() => ["-i", `${D}/key-press.mp3`]);
const chains = ticks.map((d, i) => `[${i}]adelay=${d}|${d}[a${i}]`).join(";");
const mix = ticks.map((_, i) => `[a${i}]`).join("");
ff([...inputs, "-filter_complex", `${chains};${mix}amix=inputs=${ticks.length}:normalize=0,atrim=0:1.3,volume=0.8`, "-ar", "48000", `${D}/counter-ticks.wav`]);

// Stamp hit: low pop layered with a short bass thump.
ff(["-i", `${D}/pop-lo.wav`, "-i", `${D}/impact-bass-1.mp3`, "-filter_complex", "[1]atrim=0:0.35,afade=t=out:st=0.2:d=0.15,volume=0.5[b];[0][b]amix=inputs=2:normalize=0", "-ar", "48000", `${D}/stamp.wav`]);

// Glass tink for the screen turning on: ping, pitched up, low end removed.
ff(["-i", `${D}/ping.mp3`, "-af", "asetrate=48000*1.6,aresample=48000,highpass=f=1500,afade=t=out:st=0.3:d=0.3", `${D}/tink.wav`]);

console.log("sfx ok");
