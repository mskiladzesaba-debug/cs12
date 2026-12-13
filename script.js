import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ==========================================
// CLASSIC STRIKE 2.0 - GAME ENGINE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x061323);
scene.fog = new THREE.FogExp2(0x061323, 0.008);

const camera = new THREE.PerspectiveCamera(
    75, innerWidth / innerHeight, 0.1, 300
);

camera.position.set(0, 1.7, 12);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();

const keys = {};

let playing = false;
let paused = false;
let yaw = 0;
let pitch = 0;
let health = 100;
let ammo = 30;
let reserve = 90;
let score = 0;
let level = 1;
let reloading = false;
let lastShot = 0;
let recoil = 0;
let muzzleTimer = 0;
let damageCooldown = 0;
let gameTime = 0;

const enemies = [];
const worldObjects = [];
const scenery = [];
const effects = [];
const bullets = [];

const $ = id => document.getElementById(id);

const menu = $('gameMenu');
const hud = $('hud');
const gameOverScreen = $('gameOver');
const victoryScreen = $('victory');
const pauseScreen = $('pauseScreen');

const healthText = $('health');
const healthBar = $('healthBar');
const ammoText = $('ammo');
const reserveText = $('reserve');
const scoreText = $('score');
const levelText = $('level');
const message = $('message');
const hitMarker = $('hitMarker');
const damageFlash = $('damageFlash');

const mats = {
    ground: new THREE.MeshStandardMaterial({
        color: 0x142a35, roughness: 0.9
    }),
    road: new THREE.MeshStandardMaterial({
        color: 0x0b1722, roughness: 0.85
    }),
    concrete: new THREE.MeshStandardMaterial({
        color: 0x445563, roughness: 0.7
    }),
    dark: new THREE.MeshStandardMaterial({
        color: 0x101c29, metalness: 0.65, roughness: 0.35
    }),
    metal: new THREE.MeshStandardMaterial({
        color: 0x728c9d, metalness: 0.85, roughness: 0.25
    }),
    glass: new THREE.MeshStandardMaterial({
        color: 0x087c9e,
        emissive: 0x003b55,
        emissiveIntensity: 0.7,
        metalness: 0.5,
        roughness: 0.15
    }),
    blue: new THREE.MeshStandardMaterial({
        color: 0x00bfff,
        emissive: 0x0077ff,
        emissiveIntensity: 2.5
    }),
    pink: new THREE.MeshStandardMaterial({
        color: 0xff00cc,
        emissive: 0xaa0066,
        emissiveIntensity: 2
    }),
    enemy: new THREE.MeshStandardMaterial({
        color: 0x263b4a, metalness: 0.55, roughness: 0.5
    }),
    red: new THREE.MeshStandardMaterial({
        color: 0xff3344,
        emissive: 0x660000,
        emissiveIntensity: 1.5
    }),
    white: new THREE.MeshStandardMaterial({
        color: 0xc5eaff,
        emissive: 0x173c55,
        emissiveIntensity: 0.4
    })
};

// ==========================================
// LIGHTING
// ==========================================

scene.add(new THREE.HemisphereLight(0x8bbdff, 0x172332, 1.5));

const sun = new THREE.DirectionalLight(0x8ccfff, 2.2);
sun.position.set(-25, 35, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
scene.add(sun);

const cityLight = new THREE.PointLight(0x008cff, 35, 70);
cityLight.position.set(0, 9, 0);
scene.add(cityLight);

const pinkLight = new THREE.PointLight(0xff00cc, 25, 50);
pinkLight.position.set(20, 7, -20);
scene.add(pinkLight);

// ==========================================
// OBJECT HELPERS
// ==========================================

function box(x, y, z, sx, sy, sz, material, solid = true) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz), material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);
    scenery.push(mesh);

    if (solid) worldObjects.push(mesh);

    return mesh;
}

function neon(x, y, z, sx, sy, sz, material = mats.blue) {
    return box(x, y, z, sx, sy, sz, material, false);
}

function cylinder(x, y, z, radius, height, material) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 12),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);
    scenery.push(mesh);
    worldObjects.push(mesh);

    return mesh;
}

// ==========================================
// ENVIRONMENT
// ==========================================

function createGround() {
    box(0, -0.5, 0, 140, 1, 140, mats.ground, false);

    box(0, 0.02, 0, 13, 0.04, 140, mats.road, false);
    neon(0, 0.05, 0, 0.12, 0.04, 140);

    for (let z = -65; z <= 65; z += 10) {
        box(-7.8, 0.05, z, 0.12, 0.04, 3, mats.white, false);
        box(7.8, 0.05, z, 0.12, 0.04, 3, mats.white, false);
    }
}

function createBuilding(x, z, width, depth, height) {
    box(x, height / 2, z, width, height, depth, mats.dark);

    const front = z - depth / 2 - 0.06;

    for (let y = 3; y < height - 2; y += 4) {
        neon(x, y, front, width * 0.85, 0.08, 0.08);

        for (let wx = -width / 2 + 1.5; wx < width / 2 - 1; wx += 3) {
            box(
                x + wx, y + 1, front - 0.05,
                1.5, 1.8, 0.08, mats.glass, false
            );
        }
    }

    neon(x, height, z, width + 0.5, 0.14, depth + 0.5, mats.pink);

    box(x, height + 1.5, z, 0.3, 3, 0.3, mats.metal, false);
    neon(x, height + 3.1, z, 0.8, 0.1, 0.8);
}

function createLamp(x, z) {
    box(x, 3, z, 0.16, 6, 0.16, mats.metal, false);
    neon(x, 6, z, 1.5, 0.12, 0.3);

    const light = new THREE.PointLight(0x00bbff, 8, 14);
    light.position.set(x, 5.7, z);
    scene.add(light);
    scenery.push(light);
}

function createCrate(x, z) {
    box(x, 0.8, z, 1.5, 1.6, 1.5, mats.dark);
    neon(x, 1.62, z, 1.55, 0.06, 1.55);
    neon(x, 0.8, z - 0.76, 0.08, 1.5, 0.06);
}

function createCar(x, z) {
    box(x, 0.65, z, 4.2, 1, 2, mats.dark);
    box(x, 1.3, z, 2.2, 0.75, 1.7, mats.glass);

    neon(x, 0.45, z - 1.02, 3.2, 0.12, 0.08, mats.pink);
    neon(x, 0.45, z + 1.02, 3.2, 0.12, 0.08);

    for (const side of [-1, 1]) {
        for (const front of [-1, 1]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.42, 0.42, 0.25, 12),
                mats.dark
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(
                x + front * 1.25, 0.4, z + side * 1.05
            );

            scene.add(wheel);
            scenery.push(wheel);
        }
    }
}

function createStreetProps() {
    for (let z = -50; z <= 50; z += 20) {
        createLamp(-9, z);
        createLamp(9, z);
    }

    createCar(-4, -18);
    createCar(4, 20);

    createCrate(-4, 5);
    createCrate(4, -7);
    createCrate(5, 32);
    createCrate(-5, -33);

    for (let x = -45; x <= 45; x += 15) {
        box(x, 1, -55, 3, 2, 3, mats.dark);
        neon(x, 2.1, -56.6, 2.5, 0.1, 0.1);
    }
}

function buildCity() {
    createGround();

    for (let i = -2; i <= 2; i++) {
        createBuilding(-23, i * 22, 13, 14, 20 + Math.random() * 15);
        createBuilding(23, i * 22, 13, 14, 22 + Math.random() * 16);
    }

    createBuilding(-12, -36, 12, 12, 30);
    createBuilding(12, -36, 12, 12, 26);
    createBuilding(-12, 36, 12, 12, 25);
    createBuilding(12, 36, 12, 12, 32);

    createStreetProps();
}

function buildIndustrial() {
    createGround();

    for (let x = -30; x <= 30; x += 15) {
        box(x, 4, -35, 10, 8, 8, mats.dark);
        neon(x, 8.1, -35, 10, 0.15, 8, mats.pink);

        box(x, 4, 35, 10, 8, 8, mats.dark);
        neon(x, 8.1, 35, 10, 0.15, 8);
    }

    for (let i = 0; i < 12; i++) {
        const x = (Math.random() - 0.5) * 60;
        const z = (Math.random() - 0.5) * 65;

        if (Math.abs(x) > 10) createCrate(x, z);
    }

    createStreetProps();
}

// ==========================================
// ENEMY SYSTEM
// ==========================================

function createEnemy(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const enemyBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.38, 0.8, 5, 8),
        mats.enemy
    );

    enemyBody.position.y = 1.25;
    enemyBody.castShadow = true;
    group.add(enemyBody);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 12),
        mats.metal
    );

    head.position.y = 2.05;
    group.add(head);

    const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 8),
        mats.dark
    );

    helmet.position.y = 2.2;
    group.add(helmet);

    const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.09, 0.12),
        mats.red
    );

    visor.position.set(0, 2.05, 0.25);
    group.add(visor);

    const vest = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.65, 0.42),
        mats.dark
    );

    vest.position.set(0, 1.35, 0);
    group.add(vest);

    const legs = [];
    const arms = [];

    for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.8, 0.24),
            mats.dark
        );

        leg.position.set(side * 0.19, 0.42, 0);
        group.add(leg);
        legs.push(leg);

        const arm = new THREE.Mesh(
            new THREE.BoxGeometry(0.19, 0.7, 0.2),
            mats.enemy
        );

        arm.position.set(side * 0.47, 1.4, -0.05);
        group.add(arm);
        arms.push(arm);
    }

    const gun = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.13, 0.2),
        mats.dark
    );

    gun.position.set(0.38, 1.45, 0.35);
    group.add(gun);

    const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.62, 10),
        mats.metal
    );

    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.38, 1.45, 0.76);
    group.add(barrel);

    const gunSight = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.12),
        mats.red
    );
    gunSight.position.set(0.38, 1.56, 0.24);
    group.add(gunSight);

    const parts = [enemyBody, head, helmet, visor, vest, gun, barrel, gunSight, ...legs, ...arms];

    parts.forEach(part => {
        part.userData.enemyGroup = group;
        part.castShadow = true;
    });

    scene.add(group);

    enemies.push({
        group,
        hp: 100,
        speed: 1.5 + Math.random() * 0.6,
        lastAttack: 0,
        legs,
        arms,
        phase: Math.random() * 5,
        alive: true,
        attackCooldown: 1.4 + Math.random()
    });
}

function spawnEnemies() {
    const positions = level === 1
        ? [
            [-28, -28], [28, -28], [-29, 0],
            [29, 0], [0, -45]
        ]
        : [
            [-30, -30], [30, -30], [-30, 0],
            [30, 0], [-25, 30], [25, 30],
            [0, -45], [0, 45]
        ];

    for (const [x, z] of positions) {
        createEnemy(x, z);
    }
}

// ==========================================
// PLAYER WEAPON
// ==========================================

function createGun() {
    const gun = new THREE.Group();

    camera.add(gun);
    gun.position.set(0.38, -0.35, -0.7);

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.22, 0.85),
        mats.dark
    );

    gun.add(body);

    const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.8, 12),
        mats.metal
    );

    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.55);
    gun.add(barrel);

    const grip = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.35, 0.2),
        mats.dark
    );

    grip.position.set(0, -0.24, 0.12);
    grip.rotation.x = -0.15;
    gun.add(grip);

    const sight = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.13, 0.14),
        mats.blue
    );

    sight.position.set(0, 0.16, -0.15);
    gun.add(sight);

    const magazine = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.35, 0.2),
        mats.metal
    );

    magazine.position.set(0, -0.25, -0.12);
    gun.add(magazine);

    const flash = new THREE.PointLight(0x00ccff, 0, 5);
    flash.position.set(0, 0, -1);
    gun.add(flash);

    const flashMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        mats.blue
    );

    flashMesh.position.set(0, 0, -1);
    flashMesh.visible = false;
    gun.add(flashMesh);

    gun.userData.flash = flash;
    gun.userData.flashMesh = flashMesh;
    gun.userData.magazine = magazine;
    gun.userData.baseY = -0.35;

    return gun;
}

const gun = createGun();

// ==========================================
// EFFECTS
// ==========================================

function createTracer(start, end, color = 0x00d9ff) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
        start, end
    ]);

    const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
        depthWrite: false
    });

    const line = new THREE.Line(geometry, material);
    scene.add(line);

    effects.push({
        object: line,
        life: 0.16,
        maxLife: 0.16
    });
}

function createImpact(position) {
    const material = new THREE.MeshBasicMaterial({
        color: 0x00d9ff
    });

    const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 6),
        material
    );

    particle.position.copy(position);
    scene.add(particle);

    effects.push({
        object: particle,
        life: 0.3,
        maxLife: 0.3
    });
}

function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
        const effect = effects[i];

        effect.life -= dt;

        if (effect.object.material) {
            effect.object.material.opacity = Math.max(
                0, effect.life / effect.maxLife
            );
        }

        if (effect.life <= 0) {
            scene.remove(effect.object);
            effect.object.geometry?.dispose();
            effect.object.material?.dispose();
            effects.splice(i, 1);
        }
    }
}

// ==========================================
// HUD
// ==========================================

function updateHUD() {
    healthText.textContent = Math.max(0, Math.ceil(health));
    healthBar.style.width = Math.max(0, health) + '%';

    ammoText.textContent = ammo;
    reserveText.textContent = reserve;

    scoreText.textContent =
        `ENEMIES ${score} / ${level === 1 ? 5 : 8}`;

    levelText.textContent = `SECTOR 0${level}`;
}

let messageTimer = 0;

function showMessage(text) {
    message.textContent = text;
    message.style.opacity = 1;
    messageTimer = 2;
}

// ==========================================
// LEVEL MANAGEMENT
// ==========================================

function clearLevel() {
    for (const item of scenery) {
        scene.remove(item);
        if (item.geometry) item.geometry.dispose();
    }

    scenery.length = 0;
    worldObjects.length = 0;

    for (const enemy of enemies) {
        scene.remove(enemy.group);
    }

    enemies.length = 0;

    for (const effect of effects) {
        scene.remove(effect.object);
    }

    effects.length = 0;
}

function startLevel() {
    clearLevel();

    if (level === 1) {
        buildCity();
    } else {
        buildIndustrial();
    }

    spawnEnemies();

    camera.position.set(0, 1.7, 12);
    yaw = 0;
    pitch = 0;
    camera.rotation.set(0, 0, 0);

    score = 0;
    updateHUD();
}

function startGame() {
    health = 100;
    ammo = 30;
    reserve = 90;
    level = 1;
    score = 0;
    reloading = false;
    paused = false;
    playing = true;

    menu.style.display = 'none';
    gameOverScreen.style.display = 'none';
    victoryScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    hud.style.display = 'block';

    startLevel();

    renderer.domElement.requestPointerLock();
    showMessage('MISSION STARTED');
}

function gameOver() {
    if (!playing) return;

    playing = false;
    document.exitPointerLock?.();
    gameOverScreen.style.display = 'flex';
}

function completeLevel() {
    playing = false;
    document.exitPointerLock?.();

    if (level === 1) {
        $('victoryTitle').textContent = 'SECTOR CLEARED';
        $('nextButton').textContent = 'NEXT SECTOR';
    } else {
        $('victoryTitle').textContent = 'MISSION COMPLETE';
        $('nextButton').textContent = 'PLAY AGAIN';
    }

    victoryScreen.style.display = 'flex';
}

function nextLevel() {
    victoryScreen.style.display = 'none';

    if (level === 1) {
        level = 2;
        playing = true;
        startLevel();
        renderer.domElement.requestPointerLock();
        showMessage('SECTOR 02 // INDUSTRIAL');
    } else {
        startGame();
    }
}

// ==========================================
// PLAYER SHOOTING
// ==========================================

function shoot() {
    if (!playing || reloading || ammo <= 0) return;

    const now = performance.now();

    if (now - lastShot < 130) return;

    lastShot = now;
    ammo--;
    recoil = 0.14;
    muzzleTimer = 0.075;

    gun.userData.flash.intensity = 30;
    gun.userData.flashMesh.visible = true;

    const origin = camera.position.clone();
    const direction = new THREE.Vector3();

    camera.getWorldDirection(direction);

    raycaster.set(origin, direction);
    raycaster.far = 100;

    const targetMeshes = [];

    for (const enemy of enemies) {
        if (!enemy.alive) continue;

        enemy.group.traverse(object => {
            if (object.isMesh) targetMeshes.push(object);
        });
    }

    const intersections = raycaster.intersectObjects(
        [...worldObjects, ...targetMeshes], false
    );

    const bulletEnd = intersections.length > 0
        ? intersections[0].point.clone()
        : origin.clone().addScaledVector(direction, 80);

    const bulletStart = camera.localToWorld(
        new THREE.Vector3(0.38, -0.30, -1.25)
    );
    createTracer(bulletStart, bulletEnd, 0x00d9ff);

    if (intersections.length > 0) {
        const hit = intersections[0];
        createImpact(hit.point);

        const enemyGroup = hit.object.userData.enemyGroup;

        if (enemyGroup) {
            const enemy = enemies.find(
                item => item.group === enemyGroup
            );

            if (enemy && enemy.alive) {
                enemy.hp -= 50;

                hitMarker.style.opacity = 1;
                setTimeout(() => hitMarker.style.opacity = 0, 100);

                if (enemy.hp <= 0) {
                    enemy.alive = false;
                    scene.remove(enemy.group);
                    score++;
                    updateHUD();

                    if (enemies.every(item => !item.alive)) {
                        completeLevel();
                    }
                }
            }
        }
    }

    updateHUD();
}

function reload() {
    if (
        !playing || reloading ||
        ammo === 30 || reserve <= 0
    ) return;

    reloading = true;
    showMessage('RELOADING');

    gun.userData.magazine.rotation.x = -0.6;

    setTimeout(() => {
        if (!playing) {
            reloading = false;
            return;
        }

        const amount = Math.min(30 - ammo, reserve);

        ammo += amount;
        reserve -= amount;
        reloading = false;

        gun.userData.magazine.rotation.x = 0;

        updateHUD();
        showMessage('READY');
    }, 1400);
}

// ==========================================
// ENEMY ATTACKS
// ==========================================

function damage(amount) {
    if (!playing) return;

    health -= amount;
    health = Math.max(0, health);

    damageFlash.style.opacity = 1;

    setTimeout(() => {
        damageFlash.style.opacity = 0;
    }, 120);

    updateHUD();

    if (health <= 0) {
        gameOver();
    }
}

function enemyAttack(enemy, elapsed) {
    if (elapsed - enemy.lastAttack < enemy.attackCooldown) {
        return;
    }

    enemy.lastAttack = elapsed;

    const start = enemy.group.localToWorld(
        new THREE.Vector3(0.38, 1.45, 1.08)
    );

    const target = camera.position.clone();

    createTracer(start, target, 0xff3344);

    const distance = start.distanceTo(target);

    if (distance < 24) {
        damage(5);
    }
}

// ==========================================
// ENEMY AI
// ==========================================

function enemyAI(dt, elapsed) {
    for (const enemy of enemies) {
        if (!enemy.alive || !playing) continue;

        const dx = camera.position.x - enemy.group.position.x;
        const dz = camera.position.z - enemy.group.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        enemy.group.lookAt(
            camera.position.x,
            enemy.group.position.y,
            camera.position.z
        );

        if (distance > 9) {
            const step = enemy.speed * dt;

            const moveX = dx / distance * step;
            const moveZ = dz / distance * step;

            enemy.group.position.x += moveX;
            enemy.group.position.z += moveZ;

            enemy.legs.forEach((leg, index) => {
                leg.rotation.x = Math.sin(
                    elapsed * 7 + index * Math.PI
                ) * 0.45;
            });

            enemy.arms.forEach((arm, index) => {
                arm.rotation.x = Math.sin(
                    elapsed * 7 + index * Math.PI
                ) * 0.15;
            });
        } else {
            enemyAttack(enemy, elapsed);
        }
    }
}

// ==========================================
// PLAYER MOVEMENT
// ==========================================

function updatePlayer(dt) {
    const forward = new THREE.Vector3(
        -Math.sin(yaw), 0, -Math.cos(yaw)
    );

    const right = new THREE.Vector3(
        Math.cos(yaw), 0, -Math.sin(yaw)
    );

    const movement = new THREE.Vector3();

    if (keys.KeyW) movement.add(forward);
    if (keys.KeyS) movement.sub(forward);
    if (keys.KeyD) movement.add(right);
    if (keys.KeyA) movement.sub(right);

    if (movement.lengthSq() > 0) {
        movement.normalize();

        const next = camera.position.clone().addScaledVector(
            movement, 7 * dt
        );

        const radius = 0.5;

        if (
            Math.abs(next.x) < 57 &&
            Math.abs(next.z) < 57
        ) {
            camera.position.x = next.x;
            camera.position.z = next.z;
        }
    }

    camera.position.y = 1.7;
}

// ==========================================
// WEAPON ANIMATION
// ==========================================

function updateGun(dt) {
    recoil = THREE.MathUtils.damp(recoil, 0, 12, dt);

    gun.position.y = gun.userData.baseY - recoil;
    gun.rotation.x = -recoil * 0.7;

    if (muzzleTimer > 0) {
        muzzleTimer -= dt;
    } else {
        gun.userData.flash.intensity = 0;
        gun.userData.flashMesh.visible = false;
    }
}

// ==========================================
// PAUSE
// ==========================================

function pauseGame() {
    if (!playing) return;

    paused = true;
    playing = false;
    pauseScreen.style.display = 'flex';
    document.exitPointerLock?.();
}

function resumeGame() {
    paused = false;
    playing = true;
    pauseScreen.style.display = 'none';
    renderer.domElement.requestPointerLock();
}

// ==========================================
// MAIN LOOP
// ==========================================

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (playing) {
        gameTime += dt;

        updatePlayer(dt);
        enemyAI(dt, elapsed);
        updateGun(dt);
        updateEffects(dt);

        if (messageTimer > 0) {
            messageTimer -= dt;

            if (messageTimer <= 0) {
                message.style.opacity = 0;
            }
        }
    }

    renderer.render(scene, camera);
}

// ==========================================
// INPUT
// ==========================================

$('playButton').addEventListener('click', startGame);
$('restartButton').addEventListener('click', startGame);
$('nextButton').addEventListener('click', nextLevel);
$('resumeButton').addEventListener('click', resumeGame);

$('menuButton').addEventListener('click', () => {
    playing = false;
    paused = false;

    pauseScreen.style.display = 'none';
    hud.style.display = 'none';
    menu.style.display = 'flex';

    document.exitPointerLock?.();
});

document.addEventListener('keydown', event => {
    keys[event.code] = true;

    if (event.code === 'KeyR') reload();

    if (event.code === 'Escape' && playing) {
        pauseGame();
    }
});

document.addEventListener('keyup', event => {
    keys[event.code] = false;
});

document.addEventListener('mousemove', event => {
    if (
        !playing ||
        document.pointerLockElement !== renderer.domElement
    ) return;

    yaw -= event.movementX * 0.002;
    pitch -= event.movementY * 0.002;

    pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
});

document.addEventListener('mousedown', event => {
    if (
        event.button === 0 &&
        playing &&
        document.pointerLockElement === renderer.domElement
    ) {
        shoot();
    }
});

document.addEventListener('contextmenu', event => {
    event.preventDefault();
});

renderer.domElement.addEventListener('click', () => {
    if (playing && document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock();
    }
});

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(innerWidth, innerHeight);
});

// ==========================================
// INITIALIZE
// ==========================================

startLevel();
hud.style.display = 'none';
animate();