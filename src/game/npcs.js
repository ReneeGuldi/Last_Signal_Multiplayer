// npcs.js: Survivors you can talk to (E), and Gus the trader.
// NPCs use the player models with their own colors and backpack. Husks ignore them, and they can't be hurt. What they say changes as the story movees along. Where they stand is set in src/world/cityExpansion.js (placeNpcs).

import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { models } from '../core/models.js';
import { game } from '../core/state.js';
import { addItem, countItem, removeItem } from './backpack.js';
import { addInteractable } from './interact.js';
import { cluesFound } from './keypad.js';
import { playerBody } from './player.js';
import { showMessage } from '../ui/hud.js';
import { closePanel, el, openPanel, refreshPanel } from '../ui/panels.js';
import { addBackpack } from '../world/gear.js';
import { keyRing } from '../world/doors.js';
import { addStaticCollider } from '../world/builders.js';

export const npcs = [];
const MODEL_SCALE = 2.4;
const noteEl = document.getElementById('note');
const noteTextEl = document.getElementById('note-text');
const noteCountEl = document.getElementById('note-count');
const noteCloseEl = document.getElementById('note-close');
let talking = null;

// x, z: where they stand. RotY: which way they face when nobody's around (0 = -z).
// opts: { name, model: female | 'male', shirt: color, lines() -> [text...], trader: true, y }

export function addNpc(x, z, rotY, opts) {
    const root = new THREE.Group();
    root.position.set(x, opts.y ?? 0, z);
    root.rotation.y = rotY;
    scene.add(root);

    const source = models[opts.model] || models.female || models.male;
    let limbs = {};
    if (source) {
        const m = source.clone();
        m.traverse((c) => {
            if (!c.isMesh) return;
            c.material = c.material.clone();
            // tint everything a little toward shirt color so they don't look like players.
            c.material.color.lerp(new THREE.Color(opts.shirt ?? 0x6a7a5a), 0.35);
            c.castShadow = true;
        });
        m.scale.setScalar(MODEL_SCALE);
        addBackpack(m, MODEL_SCALE);
        root.add(m);
        limbs = { armL: m.getObjectByName('arm_left'), armR: m.getObjectByName('arm_right') };
    }

    addStaticCollider(0.6, 1.8, 0.6, x, z); // so you don't walk through them

    const npc = { ...opts, x, z, y: opts.y ?? 0, rotY, root, limbs, phase: Math.random() * 6, talkedTo: false };
    npcs.push(npc);
    addInteractable({
        x, z, y: npc.y, reach: 2.6,
        prompt: () => (talking?.npc === npc ? '[E] Next' : `[E] Talk to ${npc.name}`),
        use: () => talk(npc),
    });
    return npc;
}


// Press E: start talking or go to the next dialogue line. Traders open their shop after their dialogue.

function talk(npc) {
    if (talking?.npc !== npc) {
        talking = { npc, lines: npc.lines(), i: 0 };
    } else {
        talking.i++;
    }
    if (talking.i >= talking.lines.length) {
        npc.talkedTo = true;
        closeTalk();
        if (npc.trader) openShop(npc);
        return;
    }

    noteTextEl.textContent = `${npc.name}: "${talking.lines[talking.i]}"`;
    noteCountEl.textContent = `${npc.name} ${talking.i + 1}/${talking.lines.length}`;
    const last = talking.i === talking.lines.length - 1;
    noteCloseEl.textContent = last ? (npc.trader ? 'E: trade' : 'E: done') : 'E: next';
    noteEl.style.display = 'block';
}


function closeTalk() {
    if (!talking) return;
    talking = null;
    noteEl.style.display = 'none';
    noteCloseEl.textContent = 'Press E to close'; // back to normal for notes
}

// Every frame: NPCs turn toward you when you're close. breathe, and fidget a little

export function updateNpcs(dt, time) {
    const px = playerBody.position.x;
    const pz = playerBody.position.z;
    for (const n of npcs) {
        const d = Math.hypot(px - n.x, pz - n.z);
        if (d > 60) continue; // too far away to see
        const want = d < 7 ? Math.atan2(-(px - n.x), -(pz - n.z)) : n.rotY;
        let diff = want - n.root.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        n.root.rotation.y += diff * Math.min(1, dt * 3);
        const sway = Math.sin(time * 1.5 + n.phase) * 0.06;
        if (n.limbs.armL) n.limbs.armL.rotation.x = sway;
        if (n.limbs.armR) n.limbs.armR.rotation.x = -sway + (talking?.npc === n ? Math.sin(time * 4) * 0.25: 0);
    }

    // walking away ends the conversation
    if (talking && Math.hypot(px - talking.npc.x, pz - talking.npc.z) > 4) closeTalk() ;
}


export function resetNpcs() {
    closeTalk();
    for (const n of npcs) n.talkedTo = false;
}


//---------------------
// Trading: Gus takes scrap (husks will drop it + scattered around the city)
export const SHOP = [
    { label: 'Canned food', price: 3, give: () => addItem('food') || full() },
    { label: 'Watter bottle', price: 3, give: () => addItem('water') || full() },
    { label: 'Medkit', price: 7, give: () => addItem('medkit') || full() },
    { label: 'Pistol Ammo x15', price: 4, give: () => { game.ammo += 15; return true; } },
    { label: 'Shotgun Shells x6', price: 5, give: () => { game.shells += 6; return true; } },
];

function full() {
    showMessage('No room in your backpack.', 1.5);
    return false;
}


function openShop(npc) {
    openPanel('shop', (root) => {
        root.append(el('h2', {}, `${npc.name}'s trading post`));
        root.append(el('div', {}, `Your scrap: ${countItem('scrap')}`));
        for (const offer of SHOP) {
            const afford = countItem('scrap') >= offer.price;
            root.append(el('div', { className: 'trade-row' },
                el('span', {}, `${offer.label}`),
                el('button', { disabled: !afford, onclick: () => buy(offer) }, `Buy (${offer.price} scrap)`)));
        }
        root.append(el('div', { className: 'hint' }, 'Husks drop scrap, and there\'s more lying around the city. E or Esc: close'));
    });
}


function buy(offer) {
    if (countItem('scrap') < offer.price) return;
    if (!offer.give()) return;
    removeItem('scrap', offer.price);
    showMessage(`Bought: ${offer.label}`, 1.5);
    refreshPanel();
}


// Who says what, each lines() runs when players interact with npcs

export const STORY = {
    marta: () => {
        if (game.boxOpen && game.partsFound >= 3) return ['The box is open and you have the parts already? Then why are you talking to me? Take your chance and go!'];
        if (game.partsFound == 0 && !keyRing.has('gate') && !cluesFound()) {
            return [
                'You\'re awake. Good. I dragged you away from the road two days ago. Quiet, they hear everything.',
                'The radio tower at the south end of Main Street still stands. If it sends broadcasts, then you can still get an evac chopper to come.',
                'But Kessler, the engineer in charge of maintaining it, stripped it before he fell ill and turned. Battery, antenna coil, and transmitter: the salvage crews hauled them across the city.',
                'Then he fenced the tower off, locked the gate and the junction box. The gate key though should still be in his office at City Hall, out past the west suburbs.',
                'He never trusted anyone with the box code. He split it up and left it on notes around town. Four digits, four notes.',
                'Gus runs a trading post downtown. If you take him scrap he\'ll keep you fed. Go on. I\'m too old to run. I\'m safe here, but I can\'t fit you too.',
            ];
        }
        return [
            `Parts: ${game.partsFound} of 3. Code digits: ${cluesFound()} of 4. Gate key: ${keyRing.has('gate') ? 'yes' : 'not yet'}.`,
            'The battery went to the power plant, east past Mill Road. The coil to the electronics depot that\'s nearby. The transmitter to the radio station downtown.',
            'Kessler\'s notes? Old Pete at the rail yard knew him best. Ask him.'
        ];
    },
    pete: () => [
        'Kessler? Paranoid dude. Worked the rail line before the tower job.',
        'He scratched one digit in my yard office. Another in the bank vaulk downtown; he kept his savings there, if you can believe it.',
        'The other two, he hid those back in the old town: at the fire station, upstairs, and then inside the school. He taught night classes there teaching adult students.',
        'Watch the substation at the power plant though. The Bloom is thick and stronger around the transformers. It\'s like they feed on the energy too.',
    ],
    dana: () => [
        'Don\'t shoot! I\'m in here with what\'s left of the hotel pantry.',
        'City Hall is just up the street. Kessler\'s office is upstairs, but I heard something big moving in the lobby.',
        'If you get hungry, Gus trades food for scrap. He\'s at the corner of Center Street and Home Avenue.',
    ],
    gus: () => [
        countItem('scrap') ? `Scrap! Now we\'re talking. You\'ve got ${countItem('scrap')}.` : 'No scrap, no deal. Husks carry junk in their pockets, bring me some.',
        'Food, water, medkits, ammo. Fair prices, end of the world rates.',
    ],
};