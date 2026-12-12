// revive.js: Downed and revive functionality for team lobbies.
// If a player reaches 0 health, they go 'down' instead of dying, as long as there is another player still alive.
// While downed, players are able to look around, but unable to move, and husks will temporarily leave them alone. A teammate who holds 'E' next to the downed player for a few seconds can get them back up on their feet and moving around. If nobody does in time, or if everyone is dead/down also, players respawn at the farm like at the start of the game.

import { inLobby, playerList, playerName, sendWorld } from '../net.js';
import { game } from '../core/state.js';
import { playerBody } from './player.js';
import { showMessage } from '../ui/hud.js';

export const REVIVE = {
    bleedOut: 45, // seconds a downed player will stay alive
    holdTime: 8, // seconds that another teammate needs to hold E to revive completely
    reach: 2.2, // how close a teammate has to be to revive
    reviveHealth: 35, // health players who were downed get back up with
};

let progress = 0;
let reviving = null;

// Are there any other players still alive?
function teammateStanding() {
    return playerList().some((p) => !p.dead && !p.downed);
}

// Called when your health hits -. Returns true if the player went down, if false, you die as you would solo.
export function tryGoDown() {
    if (!inLobby() || game.downed || !teammateStanding()) return false;
    game.downed = true;
    game.health = 0;
    game.downTimer = REVIVE.bleedOut;
    sendWorld('downed', null);
    showMessage('You\'re down! Hold on, a teammate can still revive you.', 3);
    return true;
}


// Every frame (from main.js). Returns true if you just bled out (main.js is set up to handle dying already)
export function updateDowned(dt) {
    if (!game.downed) return false;
    game.downTimer -= dt;
    if (game.downTimer <= 0 || !teammateStanding()) {
        game.downed = false;
        game.health = 0;
        return true;
    }
    return false;
}

// The closest downed teammate within reach, or null (where interact.js shows the prompt)
export function downedTeammateNearby() {
    if (game.downed || game.dead) return null;

    const px = playerBody.position.x;
    const pz = playerBody.position.z;

    let best = null;
    let bestDist = REVIVE.reach;
    for (const p of playerList()) {
        if (!p.downed || p.dead) continue;
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d < bestDist && Math.abs(p.y - playerBody.position.y) < 1.5) {
            best = p;
            bestDist = d;
        }
    }
    return best;
}

// Every frame while the game is being played. holding: e is held down. Returns the revive progress (0..1) to show, or null when not reviving any player.
export function updateReviving(dt, holding) {
    const target = downedTeammateNearby();
    if (!target || !holding) {
        progress = 0;
        reviving = null;
        return target ? 0 : null;
    }

    if (reviving !== target.id) {
        reviving = target.id;
        progress = 0;
    }

    progress += dt;
    if (progress >= REVIVE.holdTime) {
        sendWorld('revive', null, target.id);
        showMessage(`You got ${playerName(target.id)} back on their feet!`, 2.5);
        game.score += 50;
        progress = 0;
        reviving = null;
        return null;
    }

    return progress / REVIVE.holdTime;
}


// A teammate has revived the player
export function getRevived(by) {
    if (!game.downed) return;
    game.downed = false;
    game.health = REVIVE.reviveHealth;
    playerBody.position.y += 0.3;
    showMessage(`${playerBodyName(by)} revived you!`, 2.5);
}

export function resetRevive() {
    game.downed = false;
    game.downTimer = 0;
    progress = 0;
    reviving = null;
}
