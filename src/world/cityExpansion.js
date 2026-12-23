// cityExpansion.js: The bigger city. Downtown to the west (past the suburbs), the industrial district to the east (past Miller Rd), the fence around the radio tower, the people, and the code notes and junction box up the new story log.

// Story path:
// Marta at the farm explains everything,
// Find 3 radio parts: radio station(downtown), electronics dept + power plant (industrial),
// Find the gate key: Kessler's desk drawer upstairs in City Hall,
// Find all 4 code notes: bank vault (downtown), rail yard office (industrial), fire station upstairs, and school upstairs
// The code unlocks the tower gate where the player can enter the code on the junction box to get the tower to broadcast

import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { addClue, buildJunctionBox } from '../game/keypad.js';
import { STORY, addNpc } from '../game/npcs.js';
import { addStaticCollider, makeBuilder, part, reserve, mergeGroup } from './builders.js';
import { buildHighRise, buildMultiStory, buildShop } from './buildingTypes.js';
import { createDoor } from './doors.js';
import { buildCar } from './evacRoute.js';
import { DARK_WOOD, ITEM_COLORS, METAL, WOOD, fBed, fCabinet, fChair, fCouch, fCounter, fCrates, fDebris, fShelf, fTable } from './furniture.js';
import { LAYOUT, UPPER_Y, at } from './layout.js';
import { buildLamp } from './streets.js';


export function buildCityExpansion() {
    buildDowntown();
    buildIndustrial();
    buildStreetFurniture();
    buildTowerFence();
    buildJunctionBox(2.6, -47.4); // at the foot of the radio tower, facing Main Street
    placeClues();
    placeNpcs();
}


//-------------------------
// DOWNTOWN -------- (WEST)

function buildDowntown() {
    // Gus's trading post: sandbags out front, counter across the middle, Gus behind it

    buildShop(...LAYOUT.gus, {
        w: 10, d: 9, flip: true, storefront: true, sign: 0x5a7a3a, wall: 0x8a7a64,

        furnish(b) {
            fCounter(b, 0, -2.0, 0, 6, true, DARK_WOOD);
            fShelf(b, 0, -4.0, 0, 7, true, 2.0);
            fCrates(b, 3.6, 2.5);
            fCrates(b, -4.0, 2.8);
            // sandbag wall either side of the door
            for (const sx of [-3.2, 3.2]) for (const sy of [0.2, 0.55, 0.9]) b.box(2.4, 0.35, 0.7, sx, sy, 5.1, 0x8a7a5a);
            addStaticCollider(2.4, 1.1, 0.7, ...xz(b, -3.2, 5.1));
            addStaticCollider(2.4, 1.1, 0.7, ...xz(b, 3.2, 5.1));
            b.box(2.2, 0.08, 1.4, 0, 2.95, 5.3, 0x6a5a3a, 0.25, 0, 0); // awning
        },
    });

    // Hotel: 6 floors. Front desk and couches in the lobby, rooms upstairs.
    buildHighRise(...LAYOUT.hotel, {
        w: 12, d: 12, flip: true, floors: 6, wall: 0x9a7a6a, trim: 0x5a3a2a,

        ground(b) {
            fCounter(b, 3, -2.2, 0, 3.4, true, DARK_WOOD);
            fCouch(b, 1.5, 3.4, 0, true, 0x6a3a3a);
            fTable(b, 3.5, 2.2, 0, 1.0, 0.6, DARK_WOOD);
            fCrates(b, 4.6, -4.6); // what's left of the pantry
        },

        upper(b) {
            const y = UPPER_Y;
            fBed(b, 3, -3.8, y, true, 0x6a5a7a);
            fBed(b, 3, 2.6, y, true, 0x5a6a5a);
            fCabinet(b, 5.3, -0.6, y, DARK_WOOD);
            fDebris(b, 0, 0, y, 5);
        },
    });

    // Bank: tellers' counter, and the vault in the back right, door hanging open
    buildShop(...LAYOUT.bank, {
        w: 12, d: 10, sign: 0x3a4a6a, wall: 0xb0a890, trim: 0x5a5a5a,

        furnish(b) {
            fCounter(b, -2.2, 0.6, 0, 6.2, true, DARK_WOOD);
            const V = 0x6a6e70;
            b.solid(0.4, 3.6, 3.4, 1.5, 1.8, -3.15, V);   // vault side wall
            b.solid(1.4, 3.6, 0.4, 2.0, 1.8, -1.45, V);   // vault front wall, left of the door
            b.solid(1.6, 3.6, 0.4, 5.1, 1.8, -1.45, V);   // ...right of the door
            b.box(1.4, 1.0, 0.4, 3.4, 3.1, -1.45, V);     // over the door
            b.box(0.25, 2.2, 1.4, 2.7, 1.1, -0.6, 0x8a8e90, 0, -0.9, 0); // the round vault door, swung open
            for (let k = 0; k < 6; k++) b.box(0.9, 0.4, 0.05, 2.4 + (k % 3) * 1.0, 0.8 + Math.floor(k / 3) * 0.6, -4.75, 0x9a8a5a); // deposit boxes
            fDebris(b, 3.6, -3.2, 0, 4);
            fCabinet(b, -5.3, -3.5, 0);
        },
    });

    buildHighRise(...LAYOUT.office1, {
        w: 10, d: 10, floors: 5, wall: 0x7a7e80, trim: 0x4a4e50,
        ground(b) { fTable(b, 1.5, -2, 0); fChair(b, 1.5, -1.2, 0, Math.PI); fCabinet(b, 4.3, -4.3); fDebris(b, 1, 1.5); },
        upper(b) { const y = UPPER_Y; fTable(b, 2, -3, y); fTable(b, 2, 1.5, y); fChair(b, 2, 2.3, y, Math.PI, true); },
    });


    // City Hall: columns and steps out front, offices upstairs. Kessler's desk has the gate key.
    buildMultiStory(...LAYOUT.cityHall, {
        w: 18, d: 14, flip: true, wall: 0xc8bca0, trim: 0x8a7a5a, floor: 0x6a5e50,

        ground(b) {
            for (const cx of [-7.5, -4.5, 4.5, 7.5]) {
                b.box(0.7, 7.4, 0.7, cx, 3.7, 8.6, 0xd8d0b8);
                addStaticCollider(0.7, 7.4, 0.7, ...xz(b, cx, 8.6));
            }
            b.box(17.6, 0.5, 3.2, 0, 7.6, 8.4, 0xc8bca0);   // porch roof
            b.box(12, 0.16, 2.4, 0, 0.08, 8.3, 0xa8a090);   // front step
            fCounter(b, 4, -3.0, 0, 6, true, DARK_WOOD);     // records desk
            fShelf(b, 4, -6.4, 0, 6, true, 2.2);
            fCouch(b, 5, 3.6, 0, true, 0x3a4a5a);
            fDebris(b, 1, 0, 0, 8);
            // flag pole
            b.box(0.12, 9, 0.12, 9.6, 4.5, 9.6, METAL);
            b.box(1.6, 1.0, 0.04, 10.4, 8.3, 9.6, 0x6a2a2a);
        },

        upper(b) {
            const y = UPPER_Y;
            // Kessler's office: back right corner, behind a partition
            b.solid(0.2, 3.0, 5, 1.5, y + 1.5, -4.4, 0xb0a488);
            b.prop('desk_chair', 5, -5.2, 0, y, () => fTable(b, 5, -5.2, y, 1.6, 0.9, DARK_WOOD));
            fCabinet(b, 8.3, -6.4, y);
            fCabinet(b, 7.4, -6.4, y);
            fShelf(b, 2.6, -6.5, y, 1.8, true, 2.0);
            fTable(b, -1, 2.5, y);
            fChair(b, -1, 3.3, y, Math.PI, true);
            fDebris(b, 4, 2, y, 6);
        },
    });

    // WKRL radio station: reception downstairs, the studio upstairs, a mast on the roof
    const radio = buildMultiStory(...LAYOUT.radio, {
        w: 14, d: 12, wall: 0x8a6a5a, trim: 0x3a2a22,

        ground(b) {
            fCounter(b, 2.5, -1.5, 0, 4, true, DARK_WOOD);
            fCouch(b, 3, 3.6, 0, true, 0x5a3a2a);
            fCabinet(b, 6.3, -5.3);
        },

        upper(b) {
            const y = UPPER_Y;
            fTable(b, 3, -3, y, 2.4, 1.0, DARK_WOOD);       // mixing desk (the transmitter is on it)
            b.box(2.2, 0.25, 0.5, 3, y + 0.95, -3.3, 0x2a2a2a);
            b.box(0.06, 2.2, 5, 0.6, y + 1.1, -2, 0x4a5a56); // glass wall of the studio
            fChair(b, 3, -2.0, y, Math.PI);
            fShelf(b, 6.2, -1, y, 3, false, 2.0);          // records
            fDebris(b, 3, 3, y, 4);
        },
    });

    // the broadcast mast on the roof
    const mast = new THREE.Group();

    for (let k = 0; k < 7; k++) {
        part(mast, 0.12, 2, 0.12, -0.4, 1 + k * 2, -0.4, 0x7a3a2a);
        part(mast, 0.12, 2, 0.12, 0.4, 1 + k * 2, -0.4, 0x8a8a80);
        part(mast, 0.12, 2, 0.12, 0, 1 + k * 2, 0.4, 0x7a3a2a);
        part(mast, 0.9, 0.08, 0.08, 0, 2 + k * 2, -0.4, 0x8a8a80, 0, 0, 0.6);
    }

    part(mast, 0.3, 0.3, 0.3, 0, 14.2, 0, 0xaa2020);

    mast.position.set(radio.x + 4, 7.7, radio.z - 3);

    scene.add(mast);

    mergeGroup(mast);

    buildHighRise(...LAYOUT.office2, {
        w: 14, d: 12, flip: true, floors: 7, wall: 0x6a7068, trim: 0x3a3e3a,
        ground(b) { fTable(b, 2, -2, 0, 2.4, 1.0); fChair(b, 2, -1.2, 0, Math.PI, true); fCabinet(b, 6.3, -5.3); fDebris(b, 3, 2, 0, 6); },
        upper(b) { const y = UPPER_Y; fTable(b, 2, -3, y); fTable(b, 4.5, 1, y); fCabinet(b, 6.3, -5.3, y); },
    });

    buildHighRise(...LAYOUT.office3, {
        w: 12, d: 12, flip: true, floors: 5, wall: 0x8a8070, trim: 0x4a4038,
        ground(b) { fCounter(b, 2, -2, 0, 3, true); fDebris(b, 2, 2, 0, 6); },
        upper(b) { const y = UPPER_Y; fTable(b, 2, -3, y); fChair(b, 2, -2.2, y, Math.PI); },
    });

    buildShop(...LAYOUT.cafe, {
        w: 10, d: 9, flip: true, storefront: true, sign: 0x8a4a2a, wall: 0xa08a70, pitched: false,
        furnish(b) {
            fCounter(b, 0, -2.6, 0, 5, true, WOOD);
            fTable(b, -2.5, 1.2, 0, 1.0, 1.0); fChair(b, -2.5, 2.0, 0, Math.PI); fChair(b, -2.5, 0.4, 0, 0, true);
            fTable(b, 2.5, 1.2, 0, 1.0, 1.0); fChair(b, 2.5, 2.0, 0, Math.PI);
        },
    });

    buildHighRise(...LAYOUT.office4, {
        w: 12, d: 12, floors: 6, wall: 0x7a6a5e, trim: 0x3a3028,
        ground(b) { fTable(b, 2, -2, 0); fCabinet(b, 5.3, -5.3); fDebris(b, 2, 2); },
        upper(b) { const y = UPPER_Y; fTable(b, 2, -3, y); fBed(b, 3.5, 2.5, y, true); }, // someone lived up here
    });

    buildShop(...LAYOUT.cornerShop, {
        w: 8, d: 9, storefront: true, sign: 0x3a6a8a, wall: 0x9a9284,
        furnish(b) { fShelf(b, -1.6, -0.5, 0, 4, false); fShelf(b, 1.8, -0.5, 0, 4, false); fCounter(b, 2.2, 3.2, 0, 2, true); },
    });

    // Department store: big, boarded up, a nest has taken over the back

    buildShop(...LAYOUT.dept, {
        w: 22, d: 18, storefront: true, sign: 0x7a2a4a, wall: 0xa89a88, height: 5,
        door: { kind: 'boarded' },
        furnish(b) {
            for (const sx of [-7, -2.5, 2, 6.5]) fShelf(b, sx, -2, 0, 9, false, 2.2);
            fCounter(b, -6, 6.5, 0, 4, true);
            fCounter(b, 6, 6.5, 0, 4, true);
            fCrates(b, -9, -7.5);
            fDebris(b, 0, 4, 0, 10);
        },
    });


    // Parking lot next to the tall office on North Street
    part(scene, 14, 0.04, 22, -133, 0.025, 60, 0x4a4642);
    for (let k = 0; k < 5; k++) part(scene, 0.15, 0.01, 4, -139 + k * 3, 0.05, 52, 0xb8b0a0);
    buildCar(-136.5, 52, 0, 0x5a6a7a);
    buildCar(-130.5, 53, 0.1, 0x7a5a3a, true);
    buildCar(-133, 66, Math.PI, 0x4a4a4a);
    reserve(-140, 49, -126, 71);
}


//---------------------------
// INDUSTRIAL DISTRICT (east)
function buildIndustrial() {
    // Electronics depot: shelves of salvaged parts. The antenna coil is in here.
    buildShop(...LAYOUT.depot, {
        w: 16, d: 14, flip: true, sign: 0x2a5a8a, wall: 0x8a8a84, height: 4.4,
        door: { kind: 'boarded' },
        furnish(b) {
            for (const sx of [-5, -1.5]) fShelf(b, sx, -1.5, 0, 7, false, 2.2);
            fCounter(b, 4.5, -5.6, 0, 5, true, METAL); // workbench at the back
            fCabinet(b, 7.3, -1);
            fCrates(b, 5, 4.5);
            fDebris(b, 3, 1, 0, 6);
        },
    });
    
    
    // Power plant: generators, pipes, and a control room in the back left (the battery is there)
    buildShop(...LAYOUT.plant, {
        w: 26, d: 18, flip: true, wall: 0x8a8a80, trim: 0x4a4a44, height: 8, sign: 0x8a7a2a,
        door: { kind: 'boarded' },
        furnish(b) {
            // two generators
            for (const gx of [1, 8]) {
                b.solid(4, 3, 7, gx, 1.5, -1, 0x5a6a6a);
                b.box(3, 1, 6, gx, 3.4, -1, 0x4a5a5a);
                b.box(0.6, 5, 0.6, gx, 5.5, -4, 0x6a5a4a); // exhaust pipe up to the roof
            }

            // control room: walls in the back left, open doorway on its right side
            const CW = 0x9a9a90;
            b.solid(0.3, 3.2, 3.85, -6.2, 1.6, -6.93, CW);  // right wall, back part (the gap in front of it is the doorway)
            b.solid(6.6, 3.2, 0.3, -9.5, 1.6, -2.7, CW);    // front wall
            b.box(6.9, 0.2, 6.3, -9.5, 3.3, -5.7, CW);      // ceiling
            fCounter(b, -9.5, -8.4, 0, 5, true, 0x3a3e3a);  // console along the back wall
            for (let k = 0; k < 6; k++) b.box(0.4, 0.3, 0.05, -11.5 + k * 0.8, 1.6, -8.75, ITEM_COLORS[k]); // dials
            fChair(b, -9, -7.4, 0, Math.PI, true);
            fCrates(b, 9, 6.5);
            fDebris(b, -3, 4, 0, 8);
            // catwalk along the right wall
            b.box(2, 0.12, 16, 11.8, 3.2, 0, METAL);
        },
    });

    // the plant's chimneys
    const chim = new THREE.Group();
    for (const [cx, cz] of [[6, 4], [10, 4]]) {
        part(chim, 2.2, 14, 2.2, cx, 7 + 8, cz, 0x7a6a5e);
        part(chim, 2.5, 0.6, 2.5, cx, 22, cz, 0x4a3a32);
    }

    chim.position.set(LAYOUT.plant[0], 0, LAYOUT.plant[1]);

    scene.add(chim);

    mergeGroup(chim);

    // Substation: transformers behind a chain-link fence (a nest grows in there)

    const [sx, sz] = LAYOUT.substation;

    const sub = new THREE.Group();

    for (const [tx, tz] of [[-6, -3], [0, -3], [6, -3], [-6, 4], [6, 4]]) {
        part(sub, 2.4, 2.6, 2, tx, 1.3, tz, 0x6a7070);
        for (const k of [-0.6, 0, 0.6]) part(sub, 0.15, 1.2, 0.15, tx + k, 3.2, tz, 0x9a9a90);
        addStaticCollider(2.4, 2.6, 2, sx + tx, sz + tz);
    }

    sub.position.set(sx, 0, sz);

    scene.add(sub);

    mergeGroup(sub);

    fenceLine(sx - 11, sz - 8, sx + 11, sz - 8);
    fenceLine(sx - 11, sz + 8, sx + 11, sz + 8);
    fenceLine(sx + 11, sz - 8, sx + 11, sz + 8);
    fenceLine(sx - 11, sz - 8, sx - 11, sz - 2);   // a gap on the west side to get in
    fenceLine(sx - 11, sz + 2, sx - 11, sz + 8);

    reserve(sx - 12, sz - 9, sx + 12, sz + 9);


    buildShop(...LAYOUT.factory, {
        w: 24, d: 16, wall: 0x7a6a5a, trim: 0x3a2a22, height: 7,

        furnish(b) {
            // a conveyor line and presses
            b.solid(14, 1, 1.4, -1, 0.5, -3, 0x3a3a3a);
            for (const px of [-6, -1, 4]) { b.solid(2, 3, 2, px, 1.5, -5.6, 0x6a5a3a); b.box(1.4, 1.6, 1.4, px, 3.8, -5.6, 0x5a4a2a); }

            fShelf(b, 9, 0, 0, 8, false, 2.4);

            fCrates(b, -9, 4);
            fCrates(b, 4, 4.5);

            fDebris(b, 0, 2, 0, 8);
        },
    });

    buildShop(...LAYOUT.storage, {
        w: 20, d: 14, wall: 0x8a7a6a, height: 6,
        furnish(b) {
            for (const rz of [-4.5, -1.5]) fShelf(b, -2, rz, 0, 12, true, 3.0);

            fCrates(b, 6.5, 3.5);
            fCrates(b, -7, 3.8);
        },
    });

    // Rail yard office: Old Pete, and one of Kessler's code notes

    buildShop(...LAYOUT.yard, {
        w: 8, d: 7, wall: 0x7a5a4a, pitched: true,
        furnish(b) {
            fTable(b, -2.5, -2.4, 0, 1.4, 0.8, DARK_WOOD);
            fChair(b, -2.5, -1.6, 0, Math.PI);
            b.solid(0.8, 1.0, 0.8, 3.2, 0.5, -2.8, 0x2a2a2a); // wood stove
            b.box(0.15, 2.4, 0.15, 3.2, 2.2, -2.8, 0x2a2a2a);
            fCabinet(b, -3.5, 2.5);
        },
    });

    buildRailYard();

    // Truck stop: food and water on the shelves
    buildShop(...LAYOUT.truckStop, {
        w: 12, d: 10, flip: true, storefront: true, sign: 0xc8782a, wall: 0x9a8a74,
        furnish(b) { fShelf(b, -2.5, -0.8, 0, 5, false); fShelf(b, 1, -0.8, 0, 5, false); fCounter(b, 4, 3, 0, 2.5, true); },
    });

    buildCar(112, 48, 0.1, 0x6a6a5a);
    buildCar(131, 70, Math.PI / 2, 0x5a4a3a, true);

    // Water tower: four legs and a tank
    const [wx, wz] = LAYOUT.waterTower;
    const wt = new THREE.Group();

    for (const [lx, lz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) {
        part(wt, 0.4, 12, 0.4, lx, 6, lz, 0x5a5048);
        addStaticCollider(0.4, 12, 0.4, wx + lx, wz + lz);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 5, 12), new THREE.MeshStandardMaterial({ color: 0x8a9a9a }));

    tank.position.y = 14.5;
    tank.castShadow = true;

    wt.add(tank);
    part(wt, 0.2, 2, 0.2, 0, 18, 0, 0x5a5048);
    wt.position.set(wx, 0, wz);
    scene.add(wt);

    reserve(wx - 5, wz - 5, wx + 5, wz + 5);

    // Fuel tanks
    const [tx0, tz0] = LAYOUT.tanks;

    for (const [dx, dz] of [[-7, -4], [3, -4], [-2, 7]]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 6, 14), new THREE.MeshStandardMaterial({ color: 0xa8a090 }));

        t.position.set(tx0 + dx, 3, tz0 + dz);
        t.castShadow = t.receiveShadow = true;

        scene.add(t);

        addStaticCollider(6.2, 6, 6.2, tx0 + dx, tz0 + dz);
    }

    reserve(tx0 - 12, tz0 - 9, tx0 + 8, tz0 + 12);

    // Scrapyard: piles of junk and crushed cars (scrap to trade with Gus)
    const [yx, yz] = LAYOUT.scrapyard;

    const junk = new THREE.Group();

    const JUNK = [0x5a4a3a, 0x6a6a60, 0x7a4a2a, 0x4a5a5a, 0x3a3a38];

    for (const [px, pz] of [[-8, -6], [6, -8], [-6, 7], [8, 6], [0, 0]]) {
        for (let k = 0; k < 9; k++) {
            part(junk, 1 + Math.random() * 2, 0.4 + Math.random() * 1.2, 1 + Math.random() * 2,
                px + (Math.random() - 0.5) * 3, 0.3 + k * 0.25, pz + (Math.random() - 0.5) * 3,
                JUNK[k % JUNK.length], Math.random() * 0.4, Math.random() * 3, Math.random() * 0.4);
        }
        addStaticCollider(3.5, 2.5, 3.5, yx + px, yz + pz);
    }
    junk.position.set(yx, 0, yz);

    scene.add(junk);

    mergeGroup(junk);

    buildCar(yx - 3, yz + 12, 0.7, 0x6a3a3a, true);
    buildCar(yx + 4, yz - 13, -0.4, 0x4a4a5a, true);

    fenceLine(yx - 13, yz - 15, yx + 13, yz - 15);
    fenceLine(yx + 13, yz - 15, yx + 13, yz + 15);

    reserve(yx - 14, yz - 16, yx + 14, yz + 16);
}



// Two tracks along the south edge of the industrial district, with boxcars on them
function buildRailYard() {
    const g = new THREE.Group();
    const X1 = 106;
    const X2 = 232;
    const len = X2 - X1;
    const mid = (X1 + X2) / 2;
    for (const tz of [-60, -66]) {
        part(g, len, 0.12, 2.6, mid, 0.06, tz, 0x5a4a3a);         // gravel bed
        for (const r of [-0.72, 0.72]) part(g, len, 0.15, 0.12, mid, 0.2, tz + r, 0x6a6a6a); // rails
        for (let x = X1 + 1; x < X2; x += 2) part(g, 0.3, 0.1, 2.2, x, 0.14, tz, 0x4a3a2a);   // ties
    }
    scene.add(g);

    mergeGroup(g);
  
    const cars = new THREE.Group();
  
    const COLORS = [0x7a3a2a, 0x4a5a6a, 0x6a5a3a, 0x3a4a3a];
  
    const boxcars = [[118, -60, 0], [150, -60, 0], [163, -60, 0], [140, -66, 0], [205, -66, 0], [176, -66, 0.08]];
  
  
    boxcars.forEach(([cx, cz, tilt], i) => {
        part(cars, 12, 3.2, 3, cx, 2.1, cz, COLORS[i % COLORS.length], tilt, 0, 0);
        part(cars, 12.2, 0.2, 3.2, cx, 3.8, cz, 0x3a3632, tilt, 0, 0);
        part(cars, 2.6, 2.4, 0.06, cx, 1.9, cz + 1.53, 0x2a2622); // sliding door
        addStaticCollider(12, 3.8, 3, cx, cz);
    });
    scene.add(cars);
  
    mergeGroup(cars);
  
    reserve(X1, -69, X2, -57);
}



// Street lamps and parked cars on the new streets
function buildStreetFurniture() {
    const g = new THREE.Group();
    const e = 6.0;

    // lamps along the avenues, alternating sides
    [-120, -165, -210, 145, 190].forEach((ax, i) => {
        // (only a couple are lit: every lit lamp is a real light, and lights are expensive to draw)
        for (const [lz, side] of [[-56, 1], [-20, -1], [20, 1], [58, -1]]) buildLamp(g, ax + side * e, lz, -side, 0, ax === -165 && lz === 20);
    });


    // and along Center Street out to the new districts
    for (const lx of [-145, -188, 122, 168, 212]) buildLamp(g, lx, -e, 0, 1, lx === 168);
    scene.add(g);



    buildCar(-125, -24, Math.PI / 2, 0x3a4a5a);
    buildCar(-160, 28, Math.PI / 2 + 0.2, 0x6a5a4a, true);
    buildCar(-142, 2.4, 0, 0x7a7a6a);
    buildCar(-196, -2.6, Math.PI + 0.1, 0x4a3a3a);
    buildCar(-205, 30, Math.PI / 2, 0x5a6a5a);
    buildCar(-170, -64, -Math.PI / 2, 0x2a3a5a); // police cruiser
    buildCar(150, -22, Math.PI / 2, 0x6a6a5a);
    buildCar(168, 2.4, 0.15, 0x7a4a3a, true);
    buildCar(195, 22, Math.PI / 2 - 0.2, 0x5a5a6a);
    buildCar(140, -2.5, Math.PI, 0x4a5a4a);
    buildCar(120, 42.5, 0, 0x6a5a3a);
}


//------------------
// CHAIN-LINK FENCES (around the: tower, substation, and scrapyard)

// A see-through chain-link pattern drawn once and shared by every fence

let chainMaterial = null;

function chainLink() {
    if (chainMaterial) return chainMaterial;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#a4a49c';
    ctx.lineWidth = 7; // thick enough to still show from a distance
    
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(64, 64);
    ctx.moveTo(64, 0); ctx.lineTo(0, 64);
    ctx.stroke();
    
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    
    // no mipmaps: blurred-down copies would fade the wire out completely past a few meters
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    
    chainMaterial = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.
    DoubleSide, metalness: 0.3, roughness: 0.7 });
    
    return chainMaterial;
}


// A chain-link panel (mesh only), len wide and h tall, lying along x, bottom at y = 0
function chainPanel(len, h) {
    const geo = new THREE.PlaneGeometry(len, h);
    const uv = geo.attributes.uv;
  
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 0.45, uv.getY(i) * h / 0.45); // one diamond every 45 cm
    
    const m = new THREE.Mesh(geo, chainLink());
    
    m.position.y = h / 2;
   
    return m;
}
// A straight fence from (x1, z1) to (x2, z2): posts, a top rail, chain-link and a collider
export function fenceLine(x1, z1, x2, z2, h = 3) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(-(z2 - z1), x2 - x1);
    const g = new THREE.Group();
   
    g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    g.rotation.y = ang;
    g.add(chainPanel(len, h));
    
    const posts = new THREE.Group();
    
    for (let t = -len / 2; t <= len / 2 + 0.01; t += len / Math.max(1, Math.round(len / 3))) 
    
    part(posts, 0.1, h + 0.2, 0.1, t, (h + 0.2) / 2, 0, 0x6a6a64);
    part(posts, len, 0.07, 0.07, 0, h, 0, 0x6a6a64);
    // barbed wire on top

    part(posts, len, 0.03, 0.03, 0, h + 0.25, 0.08, 0x4a4a44);
    part(posts, len, 0.03, 0.03, 0, h + 0.4, 0.15, 0x4a4a44);

    g.add(posts);
    scene.add(g);

    mergeGroup(posts);

    addStaticCollider(len, h + 3, 0.2, (x1 + x2) / 2, (z1 + z2) / 2, ang);
}


// The fence around the radio tower. The gate on the Main Street side is locked (the key is in
// City Hall); to the south it joins the walls of the evac road.
function buildTowerFence() {
    const N = -43.5; // north side, just south of South Street (Main Street runs through the gate)

    const S = -60;  // south side, where the evac road walls start

    const E = 14;

    fenceLine(-E, N, -2.2, N);
    fenceLine(2.2, N, E, N);
    fenceLine(-E, N, -E, S);
    fenceLine(E, N, E, S);
    fenceLine(-E, S, -7.3, S);
    fenceLine(7.3, S, E, S);

    // The gate: a frame with chain-link in it, hinged on the west post
    const W = 4.4;
    const H = 3;

    const gate = new THREE.Group();
    const frame = new THREE.Group();


    part(frame, W, 0.08, 0.08, 0, 0.1, 0, 0x5a5a54);
    part(frame, W, 0.08, 0.08, 0, H, 0, 0x5a5a54);
    part(frame, 0.08, H, 0.08, -W / 2 + 0.05, H / 2, 0, 0x5a5a54);
    part(frame, 0.08, H, 0.08, W / 2 - 0.05, H / 2, 0, 0x5a5a54);
    part(frame, W, 0.06, 0.06, 0, H / 2, 0, 0x5a5a54, 0, 0, Math.atan2(H, W)); // brace
    part(frame, 0.12, 0.3, 0.14, W / 2 - 0.3, 1.2, 0.06, 0xb89a3a); // padlock
    gate.add(frame);
    const mesh = chainPanel(W - 0.1, H - 0.1);
    mesh.position.y = H / 2;
    gate.add(mesh);
    gate.position.set(0, 0, N);
    scene.add(gate);
    createDoor({ hinge: { x: -W / 2, z: N }, width: W, height: H, alongX: true, kind: 'locked', key: 'gate', mesh: gate });
    reserve(-E - 1, S - 1, E + 1, N + 1);
}




//------------------------------------------------
// STORY: the code notes and the people
function placeClues() {
    addClue(0, ...at('bank', 4.2, -3.4),
        'Scratched on a deposit slip, in Kessler\'s cramped writing: "Vault box 7. First of four: {digit}. If you\'re reading this, Pete, don\'t."');
    addClue(1, ...at('yard', -2.5, -2.4),
        'A greasy note pinned under a coffee can: "Line shift log... second digit for the box: {digit}. Burn this."', 0.82);
    addClue(2, ...at('fire', 4.5, -3.5),
        'Taped inside a locker: "Third number is {digit}. Gave the crew the gate key, then took it back. Can\'t trust them."', UPPER_Y);
    addClue(3, ...at('school', -6, 3.5),
        'Chalk in the corner of a blackboard: "Night class, week 6. Last digit of my combination: {digit}. Lesson: never write it down."', UPPER_Y);
}
function placeNpcs() {
    addNpc(-64.5, 97.5, Math.PI, { name: 'Marta', model: 'female', shirt: 0x7a5a6a, lines: STORY.marta });
    addNpc(LAYOUT.gus[0], LAYOUT.gus[1] + 3.0, 0, { name: 'Gus', model: 'male', shirt: 0x5a6a3a, lines: STORY.gus, trader: true });
    addNpc(LAYOUT.hotel[0] + 3, LAYOUT.hotel[1] + 3.3, 0, { name: 'Dana', model: 'female', shirt: 0x3a5a7a, lines: STORY.dana });
    addNpc(LAYOUT.yard[0] + 1.8, LAYOUT.yard[1] - 1.2, Math.PI, { name: 'Old Pete', model: 'male', shirt: 0x6a4a3a, lines: STORY.pete });
}


// World position of a builder's local spot, as [x, z] (for colliders outside a building's walls)
function xz(b, lx, lz) {
    const p = b.at(lx, lz);
    return [p.x, p.z];
}