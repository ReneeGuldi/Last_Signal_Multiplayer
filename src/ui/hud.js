// hud.js: The HUD: health, ammo, parts, score, objective, on-screen messages.

import { game } from '../core/state.js';
import { WEAPONS, WEAPON_ORDER, owned, weapon } from '../game/weapons.js';
import { ammoEl, downedEl, messageEl, objectiveEl, partsEl, scoreEl, weaponsEl } from './elements.js';
import { keyRing } from '../world/doors.js';
import { cluesFound } from '../game/keypad.js';

// Updated items needed to re power the radio tower
function storyLine() {
    if (game.boxOpen) return '';
    const gate = keyRing.has('gate') ? 'Gate key: found' : 'Gate key: missing';
    return `\n${gate} -> Box code digits: ${cluesFound()}/4.`;
}

let messageTimer = null;
export function showMessage(text, seconds = 2.5) {
    messageEl.textContent = text;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => (messageEl.textContent = ''), seconds * 1000);
}

// Survival Bars (update.. idk...?)
// [element id, value 0-100, blink when below]
const bars = ['health', 'stamina', 'food', 'water'].map((name) => {
    const el = document.getElementById('bar-' + name);
    return { name, el, fill: el.querySelector('.fill')};
});

function updateBars() {
    for (const b of bars) {
        const v = Math.max(0, Math.min(100, game[b.name]));
        b.fill.style.width = v + '%';
        b.el.classList.toggle('low', v < 20);
    }

    // stamina bar dims when the player is over exerted and can't run/sprint
    bars[1].fill.style.opacity = game.exhausted ? 0.45 : 1;
}


export function updateHUD() {
    updateBars();
    downedEl.style.display = game.downed ? 'block' : 'none';
    if (game.downed) downedEl.textContent = `DOWNED - a teammate can revive you still: (${Math.ceil(game.downTimer)}s)`;
    const w = WEAPONS[weapon];
    ammoEl.textContent = w.melee ? w.name : `${w.name}: ${w.ammo === 'shells' ? game.shells : game.ammo}`;
    if (weaponsEl) {
        weaponsEl.textContent = WEAPON_ORDER.filter((k) => owned[k])
            .map((k) => (k === weapon ? `[${WEAPONS[k].slot} ${WEAPONS[k].name}]` : `${WEAPONS[k].slot} ${WEAPONS[k].name}`))
            .join('  ') + (keyRing.size ? `   Keys: ${keyRing.size}` : '');
    }
    partsEl.textContent = `Parts: ${game.partsFound}/3`;
    scoreEl.textContent = `Score: ${game.score}`;

    if (game.towerState === 'landing') {
        objectiveEl.textContent = `Hold the landing zone! Chopper lands in ${Math.ceil(game.evacTimer)}s`;
    }   else if (game.towerState === 'broadcasting') {
        objectiveEl.textContent = `Objective: Follow the road south to the landing zone`;
    }   else if (game.partsFound < 3) {
        objectiveEl.textContent = `Objective: Find the radio parts (${game.partsFound}/3)` + storyLine();
    }   else {
        objectiveEl.textContent = `Objective: Get to the radio tower!` + storyLine();
    }
}