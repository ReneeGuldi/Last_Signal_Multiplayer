// survival.js: Stamina, food & water. Sprinting & Jumping use stamina; food and water slowly run down and have to be topped up by eating and drinking (from the backpack)

import { game } from '../core/state.js';
import { hurtPlayer } from './player.js';
import { showMessage } from '../ui/hud.js';

// tuning: can be changed to adjust difficulty of survival

export const SURVIVAL = {
    sprintCost: 12, // stamina used per sec while running (100 stamina = close to 8 seconds)
    jumpCost: 10, // stamina used per jump
    staminaRegen: 15, // stamina regen per second while not sprinting
    regenDelay: 0.8, // seconds after sprinting before stamina starts regening
    exhaustedUntil: 30, // run out completely and you aren't able to sprint again until its reached this amount.
    foodMinutes: 15, // a full stomach lasts this long
    waterMinutes: 10, // a full canteen lasts this long (sprinting makes you more thirsty)
    starveDamage: 2, // health lost every few seconds when food or water hits 0
    starveEvery: 3, // this many seconds
};

let regenWait = 0;
let starveTimer = 0;
let warnedFood = false;
let warnedWater = false;
// Can the player sprint right now? (player.js asks before using the sprint speed)
export function canSprint() {
    return !game.exhausted && game.stamina > 0;
}
// Can the player jump? Uses up stamina if yes
export function useJump() {
    if (game.stamina < SURVIVAL.jumpCost) return false;
    game.stamina -= SURVIVAL.jumpCost;
    regenWait = SURVIVAL.regenDelay;
    return true;
}
// Called every frame while you're playing. sprinting: you're holding Shift and moving.
export function updateSurvival(dt, sprinting) {
    // Stamina
    if (sprinting) {
        game.stamina = Math.max(0, game.stamina - SURVIVAL.sprintCost * dt);
        regenWait = SURVIVAL.regenDelay;
        if (game.stamina === 0) game.exhausted = true;
    } else if (regenWait > 0) {
        regenWait -= dt;
    } else {
        // hungry or thirsty players get their breath back more slowly
        const slow = game.food < 20 || game.water < 20 ? 0.5 : 1;
        game.stamina = Math.min(100, game.stamina + SURVIVAL.staminaRegen * slow * dt);
    }
    if (game.exhausted && game.stamina >= SURVIVAL.exhaustedUntil) game.exhausted = false;
    // Food and water run down over time (100 -> 0 over foodMinutes / waterMinutes)
    game.food = Math.max(0, game.food - (100 / (SURVIVAL.foodMinutes * 60)) * dt);
    const thirst = sprinting ? 1.6 : 1;
    game.water = Math.max(0, game.water - (100 / (SURVIVAL.waterMinutes * 60)) * thirst * dt);
    // Warnings when running low
    if (game.food < 20 && !warnedFood) { warnedFood = true; showMessage('You\'re starving. Eat something (Tab: backpack).', 3); }
    if (game.water < 20 && !warnedWater) { warnedWater = true; showMessage('You\'re parched. Drink something (Tab: backpack).', 3); }
    if (game.food > 30) warnedFood = false;
    if (game.water > 30) warnedWater = false;
    // Empty: you slowly lose health
    if (game.food <= 0 || game.water <= 0) {
        starveTimer -= dt;
        if (starveTimer <= 0) {
            starveTimer = SURVIVAL.starveEvery;
            hurtPlayer(SURVIVAL.starveDamage);
        }
    } else {
        starveTimer = SURVIVAL.starveEvery;
    }
}
// Start of a run (or a respawn: food and water come back partly)
export function resetSurvival(respawn = false) {
    game.stamina = 100;
    game.exhausted = false;
    game.food = respawn ? Math.max(game.food, 60) : 100;
    game.water = respawn ? Math.max(game.water, 60) : 100;
    regenWait = 0;
    starveTimer = SURVIVAL.starveEvery;
    warnedFood = warnedWater = false;
}

