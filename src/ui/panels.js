// panels.js: on-screen windows you click around in: the backpack (Tab), the trader, and the keypad.
// Opening one frees the mouse (without showing the pause menu), and closing it grabs the mouse again.
// Only one panel is open at a time

import { overlay, panelEl } from './elements.js';
import { controls } from './input.js';

let current = null // { name, render(el), onKey(e) }

// is a panel open? Pass a name to ask about one panel specifically
export function isPanelOpen(name = null) {
    return !!current && (!name || current.name == name);
}

// render(el) to fill the panel with its buttons, then run it again whenever refreshPanel() is called

// onKey(e) is optional, gets key presses while the panel is open (the keypad uses this for typing digit)

export function openPanel(name, render, onKey = null) {
    current = { name, render, onKey };
    refreshPanel();
    panelEl.style.display = 'block';
    if (controls.isLocked) controls.unlock();
}

export function refreshPanel() {
    if (!current) return;
    panelEl.innerHTML = '';
    current.render(panelEl);
}

// relock controls: grab the mouse again and go back to playing
export function closePanel(relock = true) {
    if (!current) return;
    current = null;
    panelEl.style.display = 'none';
    if (relock) controls.lock();
}

// keys pressed while a panel is open (from input.js), then returns true if the panel used the key
export function panelKey(e) {
    if (!current) return false;
    if (e.code == 'Escape' || e.code == 'KeyE' || (e.code == 'Tab' && current.name == 'backpack')) {
        closePanel();
        return true;
    }
    return current.onKey ? !!current.onKey(e) : false;
}

// Clicking outside of the panel closes it 
document.addEventListener('mousedown', (e) => {
    if (current && !panelEl.contains(e.target) && overlay.style.display === 'none') closePanel();
});

// If the browser doesn't grab the mouse again, one click gets you back in
document.addEventListener('pointerlockerror', () => {
    if (!current) overlay.style.display = 'flex';
});

// small helper for building the panel contents
export function el(tag, props = {}, ...children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k == 'onclick') e.addEventListener('click', (ev) => {
            ev.stopPropagation();
            v(ev);
        });
        else if (k == 'className') e.className = v;
        else if (k == 'disabled') e.disabled = v;
        else e.setAttribute(k, v);
    }
    for (const c of children) e.append(c);
    return e;
}