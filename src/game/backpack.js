// backpack.js: what a player is carrying: medkits, food, water and scrap go into backpack slots;
// press Tab to enter backpack or use or drop items. 'H' uses a medkit straight away.
// Ammo, keys, radio parts, and the code notes players have read are listed in the backpack also

import { game } from '../core/state.js';
import { dropLoot } from './coop.js';
import { readClues } from './keypad.js';
import { playerBody } from './player.js';
import { showMessage } from '../ui/hud.js';
import { closePanel, el, isPanelOpen, openPanel, refreshPanel } from '../ui/panels.js';
import { KEY_NAMES, keyRing } from '../world/doors.js';

export const SLOTS = 12; // how many slots the backpack has

// Everything that can go in a slot. 
// stack: how many fit in what slot.
// use(): what happens when item is used

// return false if it can't be used asap so that the item isn't used up

export const ITEMS = {
    medkit: { name: 'Medkit', stack: 3, verb: 'Use', use() { if (game.health >= 100) return showMessage('Your health is already full.', 1.5), false;
        game.health = Math.min(100, game.health + 35); showMessage('+35 health');
    } },

    food: { name: 'Canned food', stack: 5, verb: 'Eat', use() {
        if (game.food >= 100) return showMessage('You\'re full.', 1.5), false;
        game.food = Math.min(100, game.food + 40);
        showMessage('+40 food');
    } },

    water: { name: 'Water', stack: 5, verb: 'Drink', use() { if (game.water >= 100) return showMessage('You\'re not thirsty.', 1.5), false; 
        game.water = Math.min(100, game.water + 45);
        showMessage('+45 water');
    } },

    scrap: { name: 'Scrap', stack: 30, verb: null }, // traders take scrap as payment
};

// slots[i] = { type, count } or null
export const slots = new Array(SLOTS).fill(null);

// how many of an item the player is carrying
export function countItem(type) {
    return slots.reduce((n, s) --> n + (s && s.type === type ? s.count : 0), 0);
}

// is there room for more of this item in a players backpack?
export function hasRoom(type, count = 1) {
    let room = 0;
    for (const s of slots) {
        if (!s) room += ITEMS[type].stack;
        else if (s.type === type) room += ITEMS[type].stack - s.count;
    }
    return room >= count;
}

// Put items in the back pack, returns false (and adds nothing) when there's no room in a player's bag
export function addItem(type, count = 1) {
    if (!hasRoom(type, count)) return false;
    let left = count;
    // top up slots that are already carrying whichever item players are picking up, then use empty if at cap for that item slot
    for (const s of slots) {
        if (left && s && s.type === type && s.count < ITEMS[type].stack) {
            const n = Math.min(left, ITEMS[type].stack - s.count);
        }
    }

    for (let i = 0; i < SLOTS && left; i++) {
        if (!slots[i]) {
            const n = Math.min(left, ITEMS[type].stack);
            slots[i] = { type, count: n};
            left -= n;
        }
    }

    refreshPanel();
    return true;
}

// Take items out of backpack (last slots first). Return false if player hasn't collected enough of an item.


export function removeItem(type, count = 1) {
    if (countItem(type) < count) return false;
    for (let i = SLOTS - 1; i >= 0 && count; i--) {
        const s = slots[i];
        if (!s || s.type !== type) continue;
        const n = Math.min(count, s.count);
        s.count -= n;
        count -= n;
        if (s.count === 0) slots[i] = null;
    }
    refreshPanel();
    return true;
}

// Use only one of an item in your pack (eat, drink, medkits)
export function useItem(type) {
    const item = ITEMS[type];
    if (!item.use || countItem(type) === 0) return false;
    if (item.use() === false) return false;
    removeItem(type, 1);
    return true;
}

// The `H` key, using a medkit WITHOUT opening the backpack
export function quickHeal() {
    if (game.downed || game.dead) return;
    if (!countItem('medkit')) return showMessage('No medkits in inventory.', 1.5);
    useItem('medkit');
}

// Drop a whole slot on the ground in front of you that other players/teammates are able to pick up
function dropSlot(i) {
    const s = slots[i];
    if (!s) return;
    slots[i] = null;
    const x = playerBody.position.x;
    const z = playerBody.position.z;
    const floorY = playerBody.position.y - 0.5;
    for (let k = 0; k < s.count; k++) dropLoot(s.type, x + (Math.random() - 0.5) * 1.2, z + (Math.random() - 0.5) * 1.2, floorY, 60);
    refreshPanel();
}


// Empty the back pack on new game start
export function resetBackpack() {
    slots.fill(null);
    if (isPanelOpen('backpack')) closePanel(false);
}


//----------------------------------------
// The backpack screen (opened with tab)
export function toggleBackpack() {
    if (isPanelOpen('backpack')) return closePanel();
    if (game.dead || game.gameOver) return;
    openPanel('backpack', renderBackpack);
}


function renderBackpack(root) {
    root.append(el('h2', {}, 'Backpack'));

    const grid = el('div', { className: 'slots' });
    slots.forEach((s, i) => {
        if (!s) return grid.append(el('div', { className: 'slot empty' }, 'empty'));
        const item = ITEMS[s.type];
        const acts = el('div', { className: 'acts' });
        if (item.verb) acts.append(el('button', { onClick: () => useItem(s.type) }, item.verb));
        acts.append(el('button', {onClick: () => dropSlot(i) }, 'Drop'));
        grid.append(el('div', { className: 'slot' }, el('div', {}, item.name), el('div', { className: 'count' }, `xx${s.count}`), acts));
    });

    root.append(grid);

    root.append(el('h3', {}, 'Ammo'));
    root.append(el('div', {}, `Pistol ammo: ${game.ammo} Shotgun shells: ${game.shells}`));

    root.append(el('h3', {}, 'Radio Parts'));
    root.append(el('div', {}, `${game.partsFound} of 3 found` + (game.partsFound >= 3 ? ' - take them to the tower!' : '')));

    root.append(el('h3', {}, 'Keys'));
    root.append(el('div', {}, keyRing.size ? [...keyRing].map((k) => KEY_NAMES[k]).join(', ') : 'none yet'));

    root.append(el('h3', {}, 'Junction box code'));
    const clues = readClues();
    root.append(el('div', { style: 'white-space: pre-line' }, clues.length ? clues.join('\n') : 'No code notes found yet, keep looking around.'));

    root.append(el('div', { className: 'hint' }, 'Tab, E, or Esc: Close -- H: Quick heal with a medkit'));
}

