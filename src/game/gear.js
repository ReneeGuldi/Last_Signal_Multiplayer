// gear.js: Things players wear. For now: just the backpack on players' and NPCs' backs.
// Backpack is models/backpack.gltf. I built this on player so it goes on the model exactly where it sits on the model file where it would on the player.
// if it ever fails to load, there is a code-built stand-in (makeBackpack) instead

import * as THREE from 'three';
import { models } from '../core/models.js';

// setting a standard canvas color (kind of olive)
const CANVAS = 0x5a5a3a;

// Other color variables to reuse:
const STRAP = 0x3a3226; 
const BUCKLE = 0x9a8a5a;
const PACK_SIZE = 0.72;

// A backpack about 4.5 m wide, 0.55 m tall, and 0.24 m deep (before PACK_SIZE) with its straps facing -z

export function makeBackpack() {
    const g = new THREE.Group();
    const box = (w, h, d, x, y, z, color) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        g.add(mesh);
    };

    // bag body
    box(0.45, 0.55, 0.22, 0, 0, 0, CANVAS);
    // bag top flap
    box(0.47, 0.12, 0.24, 0, 0.24, 0.01, STRAP);
    // front pocket
    box(0.34, 0.24, 0.08, 0, -0.1, 0.14, CANVAS);
    // bag buckle
    box(0.06, 0.06, 0.02, 0, 0.18, 0.13, BUCKLE);
    // bedroll under the backpack
    box(0.48, 0.12, 0.12, 0, -0.3, 0.02, 0x6a4e34);
    //shoulder straps
    box(0.05, 0.5, 0.03, -0.13, 0.02, -0.12, STRAP);
    box(0.05, 0.5, 0.03, 0.13, 0.02, -0.12, STRAP);
    return g;
}


// Putting a backpack on the player models.
// modelScale = how much the model is scaled and the backpack keeps its actual size.
// the player models face -z from their blockbench models, so their backs are toward +z
export function addBackpack(model, modelScale) {
    if (models.backpack) {
        const pack = models.backpack.clone();
        pack.name = 'backpack';
        pack.traverse((c) => { if (c.isMesh) c.castShadow = true; });
        model.add(pack);
        return pack;
    }

    // stand-in placement if the model doesn't load:
    const pack = makeBackpack();
    // closest size to look right on player models:
    pack.scale.multiplyScalar(PACK_SIZE / modelScale);
    pack.position.set(0, 1.1 / modelScale, 0.26 / modelScale);
    pack.name = 'backpack';
    model.add(pack);
    return pack;
}