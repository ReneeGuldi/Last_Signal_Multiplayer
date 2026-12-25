// keypad.js: the junction box at the foot of the radio tower, locked with a 4-digit code. Kessler (the engineer who shut the tower's power off) never wrote the code in one place; each digit is on a note somewhere in the city (see addClue calls in src/world/cityExpansion.js).

// Reading a note tells your whole team that digit. Enter the code on the keypad to unlock it; with the box open, code entered, and all three radio parts collected, the tower is able to broadcast for help.

import * as THREE from 'three';
import { inLobby, playerName, sendWorld } from '../net.js';
import { scene } from '../core/engine.js';
import { game } from '../core/state.js';
import { runsWorld } from './coop.js';
import { addInteractable, addSecret } from './interact.js';
import { showMessage } from '../ui/hud.js';
import { closePanel, el, openPanel, refreshPanel } from '../ui/panels.js';
import { part } from '../world/builders.js';
import { notePaper } from '../world/outskirts.js';

const ORDINAL = ['first', 'second', 'third', 'fourth'];
const clues = [];
let entry = '';
let wrongFlash = 0;
let boxDoor = null;
let boxLight = null;


// A note with a single digit of the keypad code. text: hwat it says, with {digit} where the digit goes.

export function addClue(index, x, z, text, y = 0) {
    const clue = {index, found: false };
    clue.secret = addSecret(x, z, (g) => notePaper(g), () => {
        if (!clue.found) foundClue(index, true);
            return text.replace('{digit}', game.boxCode[index]) + `\n\n(The ${ORDINAL[index]} digit of the code is ${game.boxCode[index]}.)`;          
    }, y);
    clues.push(clue);
}

// if someone read the note for digit index. fromMe: you did (tell your team)

export function foundClue(index, fromMe = false, who = null) {
    const clue = clues.find((c) => c.index === index);
    if (!clue || clue.found) return;
    clue.found = true;
    if (fromMe) sendWorld('clue', {index});
    else if (who) showMessage(`${who} found the ${ORDINAL[index]} digit of the keypad code, it's ${game.boxCode[index]}.`, 8);
    refreshPanel();
}


// which digits the team has found (for catch up players who join late)

export function cluesKnown() {
    return clues.filter((c) => c.found).map((c) => c.index);
}

// how many digits of the code have been FOUND by the team
export function cluesFound() {
    return clues.filter((c) => c.found).length;
}


// lines for the backpack: "1st digit: 3" or "2nd digit: ?"
export function readClues() {
    if (!clues.some((c) => c.found)) return [];
    return [0, 1, 2, 3].map((i) => {
        const c = clues.find((q) => q.index === i);
        return `${ORDINAL[i]} digit: ${c && c.found ? game.boxCode[i] : '?'}`;
    });
}


export function setBoxCode(code) {
    if (/^\d{4}$/.test(code)) game.boxCode = code;
}


// For new runs:
// the host (or solo player host) picks a new code and tells everyone else.

export function resetKeypad() {
    if (runsWorld()) {
        game.boxCode = String(Math.floor() * 10000).padStart(4, '0');
        if (inLobby()) sendWorld('code', {code: game.boxCode});
    }
    game.boxOpen = false;
    entry = '';
    for (const c of clues) c.found = false;
    if (boxDoor) boxDoor.rotation.y = 0;
    if (boxLight) boxLight.material.color.setHex(0xaa2020);
}


// The box was unlocked (by the host, or by a teammmate: who is the player's name).

export function openBox(who) {
    if (game.boxOpen) return;
    game.boxOpen = true;
    if (boxDoor) boxDoor.rotation.y = -1.9;
    if (boxLight)
    boxLight.material.color.setHex(0x20cc40);
    if (who) showMessage(`${who} unlocked the junction box!`, 3)
}



//--------------
// The box is on a post at the foot of the tower (for now, might move upwards on tower with a ladder).
// Faces +z toward the main street in the game.

export function buildJunctionBox(x, z) {
    const g = new THREE.Group();
    const GREY = 0x6a6e66;
    part(g, 0.15, 1.1, 0.15, 0, 0.55, -0.1, 0x4a4a44); // post
    part(g, 0.7, 0.9, 0.4, 0, 1.4, 0, GREY); // box
    part(g, 0.5, 0.6, 0.04, 0, 1.45, 0.17, 0x2a2a26); // inside (view when its open)
    
    // wires running up into the tower
    part(g, 0.06, 2.5, 0.06, 0.2, 3.1, -0.05, 0x1a1a1a);
    part(g, 0.06, 2.5, 0.06, -0.2, 3.1, -0.05, 0x3a2a1a);
    // a little door that has the keypad on it
    boxDoor = new THREE.Group();
    boxDoor.position.set(-0.32, 1.4, 0.16);
    part(boxDoor, 0.64, 0.82, 0.04, 0.32, 0, 0, 0x7a7e76);
    part(boxDoor, 0.22, 0.3, 0.02, 0.32, -0.05, 0.03, 0x1e221e); // keypad
    boxLight = part(boxDoor, 0.06, 0.06, 0.03, 0.32, 0.25, 0.03, 0xaa2020);
    boxLight.material.emissive = new THREE.Color(0x330000);
    g.add(boxDoor);
    g.position.set(x, 0, z);
    scene.add(g)

    addInteractable({
        x, z: z + 0.6, y: 0,
        prompt: () => (game.boxOpen
            ? (game.partsFound >= 3 ? 'Junction box open: the tower is ready' :
                `Junction box open. Bring the radio parts (${game.partsFound}/3)`)
                : '[E] Enter the junction box code'),
                use: () => { if (!game.boxOpen) openKeypad(); },
    });
}


//-------------------
// The Keypads screen

function openKeypad() {
    entry = '';
    openPanel('keypad', renderKeypad, (e) => {
        if (/^Digit\d$|^Numpad\d$/.test(e.code)) press(e.code.slice(-1));
        else if (e.code === 'Backspace') press('<');
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') press('OK');
        else return false;
        return true; 
    });
}

function press(k) {
    if (k === '<') entry = entry.slice(0, -1);
        else if (k === 'OK') {
            if (entry === game.boxCode) {
                openBox(null);
                sendWorld('box', null);
                game.score += 100;
                closePanel();
                showMessage(game.partsFound >= 3 ? 'The box clicks open. The tower has power!' : 'The box clicks open. Now find and bring the radio parts.', 3.5);
                return;
            }
            wrongFlash = Date.now();
            entry = '';
        }   else if (entry.length < 4) entry += k;
        refreshPanel();
}


function renderKeypad(root) {
    root.append(el('h2', {}, 'Junction box'));
    const wrong = Date.now() - wrongFlash < 1200;
    root.append(el('div', { className: 'keypad-screen' }, wrong ? 'WRONG' : (entry + '____').slice(0, 4)));
    const pad = el('div', { className: 'keypad' });
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '<', 'OK']) {
        pad.append(el('button', { onclick: () => press(k) }, k));
    }
    root.append(pad);
    const known = readClues();
    root.append(el('div', {className: 'hint', style: 'white-space: pre-line' },
        (known.length ? known.join('    ') + '\n' : 'You haven\'t found any of the code notes yet. \n') + 'Type the digits or click them. Enter: try the code. Esc: close'));
        if (wrong) setTimeout(refreshPanel, 1250);
}

// For coop.js: a teammate read a notePaper
export function clueFromTeammate(index, from) {
    foundClue(index, false, playerName(from));
}