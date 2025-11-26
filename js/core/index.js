import { Nes } from "./Nes.js";
import { Rom } from "./Rom.js";
import { Audio } from "./Audio.js";
import { Display } from "./Display.js";
import { Joypad } from "./Joypad.js";
import { WeChatAudio } from "./WeChatAudio.js";

function NesJs() {}

NesJs.Nes = Nes;
NesJs.Rom = Rom;
NesJs.Audio = Audio;
NesJs.Display = Display;
NesJs.Joypad = Joypad;

export default NesJs;
// if (window !== undefined) window.NesJs = NesJs;
// else console.log("NesJs: window is undefined");
