
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ==================================================
// CLASSIC STRIKE 3D — TWO LEVEL UPDATE
// ==================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91a4a0);
scene.fog = new THREE.Fog(0x91a4a0, 35, 100);

const camera = new THREE.PerspectiveCamera(
    75, innerWidth / innerHeight, 0.1, 150
);
camera.position.set(0, 1.7, 12);
camera.rotation.order = "YXZ";
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

// ==================================================
// LIGHTING
// ==================================================

scene.add(new THREE.HemisphereLight(0xd5e4ff, 0x526044, 2));

const sun = new THREE.DirectionalLight(0xffe0ad, 2.5);
sun.position.set(-20, 30, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

// ==================================================
// MATERIALS
// ==================================================

const mat = (color, roughness = 0.9, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

const grassMat = mat(0x54713d);
const grassDark = mat(0x344c2c);
const grassLight = mat(0x82964c);
const dirtMat = mat(0x877354);
const concrete = mat(0x858078);
const wood = mat(0x79502f);
const metal = mat(0x34393a, 0.45, 0.7);
const rust = mat(0x884b2d, 0.85, 0.25);
const black = mat(0x15191b, 0.5, 0.6);
const glass = new THREE.MeshStandardMaterial({
    color: 0x344d55,
    metalness: 0.5,
    roughness: 0.2
});

const worldObjects = [];
const scenery = new THREE.Group();
scene.add(scenery);

// ==================================================
// HELPERS
// ==================================================

function box(parent, x, y, z, w, h, d, material, collision = false) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d), material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    if (collision) worldObjects.push(mesh);
    return mesh;
}

function cylinder(parent, x, y, z, radius, height, material) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 12),
        material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function random(min, max) {
    return min + Math.random() * (max - min);
}

// ==================================================
// GROUND
// ==================================================

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    grassMat
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const groundDecor = new THREE.Group();
scene.add(groundDecor);

function createGrass() {
    for (let i = 0; i < 750; i++) {
        const x = random(-23, 23);
        const z = random(-23, 23);

        // Keep the middle of the map relatively clear
        if (Math.abs(x) < 2 && Math.abs(z) < 5) continue;

        const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.045, random(0.15, 0.35), 3),
            Math.random() > 0.5 ? grassLight : grassDark
        );

        blade.position.set(x, 0.12, z);
        blade.rotation.z = random(-0.3, 0.3);
        groundDecor.add(blade);
    }
}

function createBush(x, z, scale = 1) {
    const bush = new THREE.Group();

    for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Mesh(
            new THREE.SphereGeometry(random(0.25, 0.45), 8, 7),
            Math.random() > 0.5 ? grassDark : grassLight
        );

        leaf.position.set(
            random(-0.35, 0.35),
            random(0.25, 0.65),
            random(-0.35, 0.35)
        );
        leaf.scale.set(1.2, 0.8, 1);
        leaf.castShadow = true;
        bush.add(leaf);
    }

    bush.position.set(x, 0, z);
    bush.scale.setScalar(scale);
    scenery.add(bush);
}

// ==================================================
// HILLS
// ==================================================

function createHill(x, z, sx, sy, sz) {
    const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        grassDark
    );

    hill.position.set(x, sy * 0.3, z);
    hill.scale.set(sx, sy, sz);
    hill.receiveShadow = true;
    hill.castShadow = true;
    scenery.add(hill);
}

// ==================================================
// BUILDINGS
// ==================================================

function createBuilding(x, z, w, h, d, color, rotation = 0) {
    const group = new THREE.Group();

    const buildingMat = mat(color);
    box(group, 0, h / 2, 0, w, h, d, buildingMat, true);

    // Roof
    box(group, 0, h + 0.12, 0, w + 0.3, 0.24, d + 0.3, concrete);

    // Windows
    const windowMat = glass;

    for (let i = -1; i <= 1; i++) {
        box(
            group, i * w * 0.27, h * 0.65, d / 2 + 0.012,
            w * 0.16, h * 0.19, 0.035, windowMat
        );

        box(
            group, i * w * 0.27, h * 0.65, -d / 2 - 0.012,
            w * 0.16, h * 0.19, 0.035, windowMat
        );
    }

    // Door
    box(
        group, w * 0.25, 1, d / 2 + 0.03,
        0.8, 2, 0.06, wood
    );

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scenery.add(group);
}

function createWarehouse(x, z, color) {
    const group = new THREE.Group();

    box(group, 0, 2.5, 0, 9, 5, 7, mat(color), true);

    // Roof beams
    for (let i = -3; i <= 3; i += 2) {
        box(group, i, 5.1, 0, 0.18, 0.2, 7.5, metal);
    }

    // Large doors
    box(group, 0, 1.7, 3.55, 3.2, 3.4, 0.12, metal);

    // Side windows
    for (let i = -1; i <= 1; i++) {
        box(group, i * 2.5, 3.8, 3.57, 1.1, 0.7, 0.06, glass);
    }

    group.position.set(x, 0, z);
    scenery.add(group);
}

// ==================================================
// BARRELS
// ==================================================

function createBarrel(x, z) {
    const group = new THREE.Group();

    const body = cylinder(group, 0, 0.55, 0, 0.36, 1.1, rust);

    for (const y of [0.2, 0.85]) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.035, 6, 16),
            metal
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        group.add(ring);
    }

    group.position.set(x, 0, z);
    scenery.add(group);

    worldObjects.push(body);
}

// ==================================================
// CRATES
// ==================================================

function createCrate(x, z, size = 1.5) {
    const group = new THREE.Group();

    box(group, 0, size / 2, 0, size, size, size, wood, true);

    for (let i = -1; i <= 1; i++) {
        box(group, i * size * 0.3, size / 2, size / 2 + 0.012,
            0.08, size * 0.9, 0.03, mat(0x4c3425));
    }

    group.position.set(x, 0, z);
    scenery.add(group);
}

// ==================================================
// BURNT CARS
// ==================================================

function createBurntCar(x, z, rotation = 0) {
    const car = new THREE.Group();

    const burntBody = mat(0x292c2b, 0.95, 0.25);
    const burntRoof = mat(0x393a35);
    const tireMat = mat(0x101112);
    const rimMat = mat(0x66625a, 0.5, 0.8);

    box(car, 0, 0.65, 0, 3.7, 0.75, 1.8, burntBody);
    box(car, 0, 1.22, -0.1, 2, 0.65, 1.55, burntRoof);

    // Windows
    box(car, 0, 1.25, 0.69, 1.6, 0.42, 0.04, glass);
    box(car, 0, 1.25, -0.69, 1.6, 0.42, 0.04, glass);

    // Wheels
    for (const side of [-1, 1]) {
        for (const front of [-1, 1]) {
            const tire = cylinder(
                car,
                front * 1.15, 0.42, side * 0.91,
                0.38, 0.2, tireMat
            );
            tire.rotation.x = Math.PI / 2;

            const rim = cylinder(
                car,
                front * 1.15, 0.42, side * 1.03,
                0.17, 0.22, rimMat
            );
            rim.rotation.x = Math.PI / 2;
        }
    }

    // Damaged hood
    box(car, 0, 1.08, 0.85, 1.3, 0.08, 0.6, burntBody);

    car.position.set(x, 0, z);
    car.rotation.y = rotation;
    scenery.add(car);

    // Invisible simple collision box
    const collision = new THREE.Mesh(
        new THREE.BoxGeometry(3.9, 1.7, 2),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    collision.position.set(x, 0.85, z);
    collision.rotation.y = rotation;
    scenery.add(collision);
    worldObjects.push(collision);
}

// ==================================================
// FENCES
// ==================================================

function createFence(x, z, length, rotation = 0) {
    const group = new THREE.Group();

    box(group, 0, 0.75, 0, length, 1.5, 0.12, wood, true);

    for (let i = 0; i <= length; i += 1.5) {
        box(group, -length / 2 + i, 0.75, 0, 0.13, 1.8, 0.2, wood);
    }

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scenery.add(group);
}

// ==================================================
// LEVEL GENERATION
// ==================================================

let currentLevel = 1;
let levelTransition = false;

function clearMap() {
    while (scenery.children.length) {
        scenery.remove(scenery.children[0]);
    }

    while (groundDecor.children.length) {
        groundDecor.remove(groundDecor.children[0]);
    }

    worldObjects.length = 0;
}

function buildLevelOne() {
    clearMap();
    scene.background.set(0x91a4a0);
    scene.fog.color.set(0x91a4a0);
    ground.material = grassMat;

    createGrass();

    // City buildings
    createBuilding(-12, -12, 9, 5, 8, 0x9a7655);
    createBuilding(12, -14, 9, 6, 8, 0x8b8a79);
    createBuilding(-15, 10, 7, 4, 7, 0x9b6848);
    createBuilding(15, 11, 8, 5, 7, 0x7d8274);

    // Small warehouse
    createWarehouse(0, -20, 0x77756a);

    // Cars
    createBurntCar(-5, 4, 0.35);
    createBurntCar(8, -5, -0.5);
    createBurntCar(-17, -3, 1.2);

    // Barrels and crates
    createBarrel(-7, -7);
    createBarrel(-6, -7);
    createBarrel(9, 8);
    createBarrel(10, 8);

    createCrate(4, 5);
    createCrate(5.8, 5);
    createCrate(-10, 15);

    // Bushes
    for (const [x, z] of [
        [-20, -18], [20, -18], [-21, 18],
        [20, 18], [-8, 20], [8, 20],
        [-20, 3], [20, 3], [-3, -15], [4, 16]
    ]) createBush(x, z, random(0.8, 1.4));

    // Hills
    createHill(-23, -10, 5, 2.5, 8);
    createHill(23, 12, 5, 2.4, 8);

    createFence(-3, 10, 8, 0);
    createFence(7, -10, 7, Math.PI / 2);
}

function buildLevelTwo() {
    clearMap();
    scene.background.set(0x87958e);
    scene.fog.color.set(0x87958e);
    ground.material = mat(0x626d50);

    createGrass();

    // Industrial buildings
    createWarehouse(-13, -15, 0x68736f);
    createWarehouse(13, -15, 0x74736b);
    createBuilding(-17, 12, 7, 5, 8, 0x777b70);
    createBuilding(17, 12, 7, 5, 8, 0x777b70);

    // Containers
    const containerColors = [
        mat(0x9b4835), mat(0x465d68), mat(0x777b4c)
    ];

    box(scenery, -7, 1.4, -12, 8, 2.8, 2.5, containerColors[0], true);
    box(scenery, 7, 1.4, -12, 8, 2.8, 2.5, containerColors[1], true);
    box(scenery, -7, 1.4, 13, 8, 2.8, 2.5, containerColors[2], true);
    box(scenery, 7, 1.4, 13, 8, 2.8, 2.5, containerColors[0], true);

    // Container ribs
    for (const x of [-7, 7]) {
        for (let z = -13; z <= 14; z += 1.5) {
            box(scenery, x, 1.4, z, 0.08, 2.7, 0.08, metal);
        }
    }

    // More abandoned cars
    createBurntCar(-18, 0, 0.4);
    createBurntCar(17, -1, -0.3);

    // Industrial clutter
    for (const [x, z] of [
        [-10, 5], [-9, 5], [10, 6],
        [11, 6], [0, -8], [2, -8]
    ]) {
        createBarrel(x, z);
    }

    createCrate(-3, 5, 1.8);
    createCrate(3, 5, 1.8);
    createCrate(0, 17, 1.5);

    // Pipes
    for (let i = -2; i <= 2; i++) {
        const pipe = cylinder(
            scenery, -22, 2 + i * 0.65, i * 1.4,
            0.2, 8, metal
        );
        pipe.rotation.z = Math.PI / 2;
    }

    // Vegetation
    for (const [x, z] of [
        [-22, -20], [22, -20], [-22, 20],
        [22, 20], [-5, 20], [5, 20],
        [-20, 7], [20, 7]
    ]) createBush(x, z, 1.2);

    createHill(-24, 0, 4, 2, 10);
    createHill(24, 0, 4, 2, 10);
}

// ==================================================
// PLAYER WEAPON
// ==================================================

const weapon = new THREE.Group();
const recoilGroup = new THREE.Group();
const gun = new THREE.Group();

camera.add(weapon);
weapon.add(recoilGroup);
recoilGroup.add(gun);

const gunMetal = mat(0x252a2d, 0.3, 0.85);
const gunBlack = mat(0x111416, 0.5, 0.6);
const gunWood = mat(0x78482b, 0.8);

function gunPart(parent, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d), material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
}

gunPart(gun, 0, 0, 0, 0.19, 0.19, 0.58, gunMetal);
gunPart(gun, 0, 0.1, 0, 0.16, 0.07, 0.55, gunBlack);

// Barrel
const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.75, 14),
    gunMetal
);
barrel.rotation.x = Math.PI / 2;
barrel.position.set(0, 0.02, -0.65);
gun.add(barrel);

// Muzzle
const muzzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12),
    gunBlack
);
muzzle.rotation.x = Math.PI / 2;
muzzle.position.set(0, 0.02, -1.04);
gun.add(muzzle);

// Handguard and stock
gunPart(gun, 0, 0.01, -0.38, 0.16, 0.15, 0.42, gunWood);
gunPart(gun, 0, -0.01, 0.47, 0.14, 0.16, 0.43, gunWood);
gunPart(gun, 0, -0.01, 0.7, 0.15, 0.17, 0.07, gunBlack);

// Magazine
const magazine = new THREE.Group();
magazine.position.set(0, -0.22, 0.04);
gun.add(magazine);

gunPart(magazine, 0, 0, 0, 0.13, 0.34, 0.17, gunBlack);

// Grip
gunPart(gun, 0, -0.18, 0.2, 0.11, 0.23, 0.13, gunWood);

// Sights
gunPart(gun, 0, 0.13, -0.86, 0.05, 0.1, 0.06, gunBlack);
gunPart(gun, 0, 0.16, -0.08, 0.08, 0.08, 0.1, gunBlack);

weapon.position.set(0.39, -0.34, -0.68);

// ==================================================
// MUZZLE FLASH
// ==================================================

const flash = new THREE.Group();
gun.add(flash);
flash.position.set(0, 0.02, -1.12);

const flashCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe3a0 })
);
flash.add(flashCore);

const flashCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.42, 8),
    new THREE.MeshBasicMaterial({
        color: 0xff982d,
        transparent: true,
        opacity: 0.85
    })
);
flashCone.rotation.x = -Math.PI / 2;
flashCone.position.z = -0.2;
flash.add(flashCone);
flash.visible = false;

const flashLight = new THREE.PointLight(0xffa43c, 0, 5);
flashLight.position.set(0, 0.05, -1.1);
gun.add(flashLight);

// ==================================================
// PARTICLES AND TRACERS
// ==================================================

const particles = [];
const tracers = [];

function particle(position, velocity, color, life = 0.4, size = 1) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 5, 5),
        new THREE.MeshBasicMaterial({
            color,
            transparent: true
        })
    );

    mesh.position.copy(position);
    mesh.scale.setScalar(size);
    scene.add(mesh);

    particles.push({
        mesh, velocity: velocity.clone(),
        life, maxLife: life
    });
}

function tracer(start, end, color = 0xffd28a) {
    const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([start, end]),
        new THREE.LineBasicMaterial({
            color, transparent: true, opacity: 0.9
        })
    );

    scene.add(line);
    tracers.push({ line, life: 0.1 });
}

function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.velocity.y -= 2 * dt;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);

        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.geometry.dispose();
            p.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    for (let i = tracers.length - 1; i >= 0; i--) {
        const t = tracers[i];
        t.life -= dt;
        t.line.material.opacity = Math.max(0, t.life / 0.1);

        if (t.life <= 0) {
            scene.remove(t.line);
            t.line.geometry.dispose();
            t.line.material.dispose();
            tracers.splice(i, 1);
        }
    }
}

// ==================================================
// SHELL CASINGS
// ==================================================

const casings = [];

function ejectCasing() {
    const casing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.075, 8),
        mat(0xc69a42, 0.25, 0.9)
    );

    const pos = new THREE.Vector3(0.18, 0.08, -0.8);
    gun.localToWorld(pos);
    casing.position.copy(pos);
    scene.add(casing);

    casings.push({
        mesh: casing,
        velocity: new THREE.Vector3(1.8, 1.5, 0.3),
        life: 3
    });
}

function updateCasings(dt) {
    for (let i = casings.length - 1; i >= 0; i--) {
        const c = casings[i];
        c.life -= dt;
        c.velocity.y -= 6 * dt;
        c.mesh.position.addScaledVector(c.velocity, dt);

        c.mesh.rotation.x += 8 * dt;
        c.mesh.rotation.z += 6 * dt;

        if (c.mesh.position.y < 0.05) {
            c.mesh.position.y = 0.05;
            c.velocity.y *= -0.25;
            c.velocity.x *= 0.7;
            c.velocity.z *= 0.7;
        }

        if (c.life <= 0) {
            scene.remove(c.mesh);
            c.mesh.geometry.dispose();
            c.mesh.material.dispose();
            casings.splice(i, 1);
        }
    }
}

// ==================================================
// ENEMIES
// ==================================================

const enemies = [];

function createEnemy(x, z) {
    const enemy = new THREE.Group();

    const uniform = mat(0x394d3d);
    const pants = mat(0x282e2b);
    const skin = mat(0xb78360);

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.85, 0.38), uniform
    );
    body.position.y = 1.05;
    enemy.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 16, 16), skin
    );
    head.position.y = 1.68;
    enemy.add(head);

    const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.245, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        uniform
    );
    helmet.position.y = 1.79;
    enemy.add(helmet);

    for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.23, 0.75, 0.25), pants
        );
        leg.position.set(side * 0.18, 0.38, 0);
        enemy.add(leg);

        const arm = new THREE.Mesh(
            new THREE.BoxGeometry(0.19, 0.65, 0.2), uniform
        );
        arm.position.set(side * 0.42, 1.12, -0.12);
        arm.rotation.x = -0.45;
        enemy.add(arm);
    }

    // Enemy weapon
    const enemyGun = new THREE.Group();

    const receiver = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.13, 0.42), gunMetal
    );
    enemyGun.add(receiver);

    const enemyBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8),
        gunBlack
    );
    enemyBarrel.rotation.x = Math.PI / 2;
    enemyBarrel.position.z = -0.4;
    enemyGun.add(enemyBarrel);

    gunPart(enemyGun, 0, 0, 0.28, 0.1, 0.12, 0.25, gunWood);
    gunPart(enemyGun, 0, -0.15, 0, 0.1, 0.22, 0.12, gunBlack);

    enemyGun.position.set(0.3, 1.1, -0.38);
    enemy.add(enemyGun);

    enemy.position.set(x, 0, z);
    scene.add(enemy);

    enemies.push({
        group: enemy,
        health: 100,
        alive: true,
        cooldown: random(0.5, 1.8),
        speed: random(1.1, 1.6)
    });
}

// ==================================================
// LEVELS
// ==================================================

function spawnEnemies(count) {
    const positions = [
        [-10, -5],
        [-5, -10],
        [5, -10],
        [10, -5],
        [-10, 5],
        [-5, 10],
        [5, 10],
        [10, 5]
    ];

    for (let i = 0; i < count; i++) {
        const [x, z] = positions[i];
        createEnemy(x, z);
    }
}


function startLevel(level) {
    currentLevel = level;
    levelTransition = false;

    if (level === 1) {
        buildLevelOne();
        spawnEnemies(5);
        showMessage("LEVEL 1 — ABANDONED TOWN");
    } else {
        buildLevelTwo();
        spawnEnemies(8);
        showMessage("LEVEL 2 — INDUSTRIAL ZONE");
    }

    camera.position.set(0, 1.7, 12);
    yaw = 0;
    pitch = 0;
    camera.rotation.set(0, 0, 0);
    updateHUD();
}

// ==================================================
// HUD
// ==================================================

const $ = id => document.getElementById(id);

let health = 100;
let ammo = 30;
let reserve = 90;
let score = 0;
let gameStarted = false;
let reloading = false;

function updateHUD() {
    if ($("health")) $("health").textContent = health;
    if ($("ammo")) $("ammo").textContent = ammo;
    if ($("reserve")) $("reserve").textContent = reserve;
    if ($("healthBar")) $("healthBar").style.width = health + "%";

    if ($("score")) {
        const total = currentLevel === 1 ? 5 : 8;
        $("score").textContent = `LEVEL ${currentLevel} — ${score} / ${total}`;
    }

    const round = document.querySelector(".round");
    if (round) round.textContent = `ROUND ${currentLevel}`;
}

let messageTimer;

function showMessage(text) {
    const element = $("message");
    if (!element) return;

    element.textContent = text;
    element.style.opacity = "1";

    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
        element.style.opacity = "0";
    }, 1800);
}

// ==================================================
// PLAYER MOVEMENT
// ==================================================

const keys = {};
let yaw = 0;
let pitch = 0;
const clock = new THREE.Clock();

document.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (e.code === "KeyR") reload();
});

document.addEventListener("keyup", e => {
    keys[e.code] = false;
});

document.addEventListener("mousemove", e => {
    if (!gameStarted || document.pointerLockElement !== renderer.domElement) return;

    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = THREE.MathUtils.clamp(pitch, -1.45, 1.45);
    camera.rotation.set(pitch, yaw, 0);
});

function movePlayer(dt) {
    const direction = new THREE.Vector3();

    if (keys.KeyW) direction.z -= 1;
    if (keys.KeyS) direction.z += 1;
    if (keys.KeyA) direction.x -= 1;
    if (keys.KeyD) direction.x += 1;

    if (!direction.lengthSq()) return;

    direction.normalize();
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

    const next = camera.position.clone();
    next.x += direction.x * 5 * dt;
    next.z += direction.z * 5 * dt;

    const playerBox = new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(next.x, 1, next.z),
        new THREE.Vector3(0.65, 1.8, 0.65)
    );

    let blocked = false;

    for (const object of worldObjects) {
        if (new THREE.Box3().setFromObject(object).intersectsBox(playerBox)) {
            blocked = true;
            break;
        }
    }

    if (!blocked) {
        camera.position.x = next.x;
        camera.position.z = next.z;
    }
}

// ==================================================
// SHOOTING
// ==================================================

const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

let recoil = 0;
let flashTime = 0;
let shotCooldown = 0;

function shoot() {
    if (!gameStarted || reloading || shotCooldown > 0) return;

    if (ammo <= 0) {
        showMessage("PRESS R TO RELOAD");
        return;
    }

    ammo--;
    shotCooldown = 0.12;
    recoil = 1;
    flashTime = 0.065;
    updateHUD();

    camera.rotation.x = THREE.MathUtils.clamp(
        camera.rotation.x + 0.008, -1.45, 1.45
    );

    raycaster.setFromCamera(center, camera);

    const targets = [];
    for (const enemy of enemies) {
        if (enemy.alive) {
            enemy.group.traverse(child => {
                if (child.isMesh) targets.push(child);
            });
        }
    }

    const hits = raycaster.intersectObjects(targets, false);
    const start = camera.position.clone();
    let end = start.clone().addScaledVector(raycaster.ray.direction, 55);

    if (hits.length && hits[0].distance < 60) {
        end = hits[0].point.clone();

        const target = enemies.find(enemy => {
            let found = false;
            enemy.group.traverse(child => {
                if (child === hits[0].object) found = true;
            });
            return found;
        });

        if (target && target.alive) {
            target.health -= 34;

            if ($("hitMarker")) {
                $("hitMarker").style.opacity = "1";
                setTimeout(() => $("hitMarker").style.opacity = "0", 120);
            }

            if (target.health <= 0) {
                target.alive = false;
                scene.remove(target.group);
                score++;
                updateHUD();

                if (enemies.every(e => !e.alive)) {
                    completeLevel();
                }
            }
        }
    }

    tracer(start, end);

    const smokePos = new THREE.Vector3(0, 0.02, -1.1);
    gun.localToWorld(smokePos);

    for (let i = 0; i < 5; i++) {
        particle(
            smokePos,
            new THREE.Vector3(
                random(-0.6, 0.6),
                random(0.1, 0.8),
                random(-1.5, -0.2)
            ),
            0xb9b9ad, 0.4, 1.3
        );
    }

    ejectCasing();
}

renderer.domElement.addEventListener("click", () => {
    if (!gameStarted) return;

    if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock();
    } else {
        shoot();
    }
});

// ==================================================
// RELOAD ANIMATION
// ==================================================

let reloadTime = 0;
const reloadDuration = 2.1;

function reload() {
    if (!gameStarted || reloading || ammo === 30 || reserve <= 0) return;

    reloading = true;
    reloadTime = 0;
    showMessage("RELOADING...");
}

function updateWeapon(dt) {
    recoil = THREE.MathUtils.damp(recoil, 0, 12, dt);

    recoilGroup.position.z = recoil * 0.18;
    recoilGroup.rotation.x = -recoil * 0.25;

    if (flashTime > 0) {
        flashTime -= dt;
        flash.visible = true;
        flashLight.intensity = 5;
    } else {
        flash.visible = false;
        flashLight.intensity = 0;
    }

    const t = performance.now() * 0.001;

    if (!reloading) {
        weapon.position.y = -0.34 + Math.sin(t * 2) * 0.004;
        return;
    }

    reloadTime += dt;
    const p = reloadTime / reloadDuration;

    if (p < 0.2) {
        weapon.position.y = THREE.MathUtils.lerp(-0.34, -0.72, p / 0.2);
        weapon.rotation.x = THREE.MathUtils.lerp(0, -0.35, p / 0.2);
    } else if (p < 0.42) {
        const q = (p - 0.2) / 0.22;
        magazine.position.y = THREE.MathUtils.lerp(-0.22, -0.75, q);
        magazine.rotation.x = q * 0.4;
    } else if (p < 0.65) {
        const q = (p - 0.42) / 0.23;
        magazine.position.y = THREE.MathUtils.lerp(-0.75, -0.22, q);
        magazine.rotation.x = THREE.MathUtils.lerp(0.4, 0, q);
    } else {
        const q = (p - 0.65) / 0.35;
        weapon.position.y = THREE.MathUtils.lerp(-0.72, -0.34, q);
        weapon.rotation.x = THREE.MathUtils.lerp(-0.35, 0, q);
    }

    if (reloadTime >= reloadDuration) {
        weapon.position.y = -0.34;
        weapon.rotation.set(0, 0, 0);
        magazine.position.y = -0.22;
        magazine.rotation.set(0, 0, 0);

        const needed = 30 - ammo;
        const amount = Math.min(needed, reserve);
        ammo += amount;
        reserve -= amount;

        reloading = false;
        updateHUD();
        showMessage("READY!");
    }
}

// ==================================================
// ENEMY AI AND SHOOTING
// ==================================================

const enemyRay = new THREE.Raycaster();

function enemyShoot(enemy) {
    const start = enemy.group.position.clone();
    start.y += 1.25;

    const target = camera.position.clone();
    const distance = start.distanceTo(target);

    if (distance > 25) return;

    const direction = target.clone().sub(start).normalize();

    enemyRay.set(start, direction);

    // თუ მოთამაშესა და მოწინააღმდეგეს შორის კედელია,
    // მოწინააღმდეგე ვერ ისვრის.
    const obstacles = enemyRay.intersectObjects(worldObjects, false);

    if (obstacles.length && obstacles[0].distance < distance - 1) {
        return;
    }

    const muzzlePos = start.clone();
    muzzlePos.z -= 0.6;

    particle(
        muzzlePos,
        new THREE.Vector3(0, 0.3, -1),
        0xffa43a,
        0.12,
        2
    );

    if (Math.random() < 0.4) return;

    health = Math.max(0, health - 8);
    updateHUD();
    showMessage("UNDER FIRE!");

    if (health <= 0) {
        gameOver();
    }
}


function updateEnemies(dt) {
    for (const enemy of enemies) {
        if (!enemy.alive) continue;

        const pos = enemy.group.position;
        const dx = camera.position.x - pos.x;
        const dz = camera.position.z - pos.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        enemy.group.rotation.y = Math.atan2(-dx, -dz);

        if (distance > 7 && distance < 35) {
            const nx = pos.x + dx / distance * enemy.speed * dt;
            const nz = pos.z + dz / distance * enemy.speed * dt;

            let blocked = false;

            for (const object of worldObjects) {
                const b = new THREE.Box3().setFromObject(object);

                if (
                    nx > b.min.x - 0.5 && nx < b.max.x + 0.5 &&
                    nz > b.min.z - 0.5 && nz < b.max.z + 0.5
                ) {
                    blocked = true;
                    break;
                }
            }

            if (!blocked) {
                pos.x = nx;
                pos.z = nz;
            }
        }

        enemy.cooldown -= dt;

        if (distance < 25 && enemy.cooldown <= 0) {
            enemyShoot(enemy);
            enemy.cooldown = random(1, 2.2);
        }
    }
   function gameOver() {
    if (!gameStarted) return;

    health = 0;
    updateHUD();

    gameStarted = false;
    reloading = false;

    document.exitPointerLock?.();

    $("gameOver").style.display = "flex";
    $("gameOver").querySelector("h1").textContent = "GAME OVER";
    $("gameOver").querySelector("p").textContent = "MISSION FAILED";
    $("restartButton").textContent = "TRY AGAIN";
}
}


// ==================================================
// LEVEL COMPLETION
// ==================================================
function completeLevel() {
    if (levelTransition) return;

    levelTransition = true;

    if (currentLevel === 1) {
        gameStarted = false;
        document.exitPointerLock?.();

        showMessage("LEVEL 1 COMPLETED!");

        setTimeout(() => {
            startLevel(2);

            health = 100;
            ammo = 30;
            reserve = 120;
            score = 0;

            updateHUD();

            gameStarted = true;
            renderer.domElement.requestPointerLock();

            showMessage("LEVEL 2 — INDUSTRIAL ZONE");
        }, 2500);

    } else {
        gameStarted = false;
        document.exitPointerLock?.();

        $("gameOver").style.display = "flex";
        $("gameOver").querySelector("h1").textContent = "VICTORY!";
        $("gameOver").querySelector("p").textContent =
            "YOU COMPLETED BOTH LEVELS!";
        $("restartButton").textContent = "PLAY AGAIN";
    }
}
// ==================================================
// START GAME
// ==================================================
if ($("gameOver")) {
    $("gameOver").style.display = "none";
}
function startGame() {
    health = 100;
    ammo = 30;
    reserve = 90;
    score = 0;
    reloading = false;
    reloadTime = 0;
    recoil = 0;
    flashTime = 0;
    shotCooldown = 0;

    weapon.position.set(0.39, -0.34, -0.68);
    weapon.rotation.set(0, 0, 0);
    recoilGroup.position.set(0, 0, 0);
    recoilGroup.rotation.set(0, 0, 0);
    magazine.position.set(0, -0.22, 0);

    for (const enemy of enemies) scene.remove(enemy.group);
    enemies.length = 0;

    startLevel(1);
    gameStarted = true;

    if ($("gameMenu")) $("gameMenu").style.display = "none";
    if ($("hud")) $("hud").style.display = "block";

    renderer.domElement.requestPointerLock();
}

if ($("playButton")) {
    $("playButton").addEventListener("click", startGame);
}
if ($("restartButton")) {
    $("restartButton").addEventListener("click", () => {
        $("gameOver").style.display = "none";
        startGame();
    });
}

// ==================================================
// GAME LOOP
// ==================================================
if (gameStarted) {
    movePlayer(dt);

    if (health <= 0) {
        gameOver();
    } else {
        updateEnemies(dt);
        updateWeapon(dt);
    }
}

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    shotCooldown = Math.max(0, shotCooldown - dt);

    if (gameStarted) {
        movePlayer(dt);
        updateEnemies(dt);
        updateWeapon(dt);
    }

    updateEffects(dt);
    updateCasings(dt);

    renderer.render(scene, camera);
}

animate();

// ==================================================
// RESIZE
// ==================================================

window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});
