import * as THREE from "three";
import "./style.css";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";

// Canvas
const canvas = document.querySelector("canvas.webgl");

// Sizes
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070b);
scene.fog = new THREE.FogExp2(0x05070b, 0.08);

// Renderer
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Camera & controls
const camera = new THREE.PerspectiveCamera(
  70,
  sizes.width / sizes.height,
  0.1,
  100
);
camera.position.set(0, 1.55, 0);
scene.add(camera);

const controls = new PointerLockControls(camera, document.body);
document.addEventListener("click", () => controls.lock());

// Palette helpers
const wallColor = 0x2c313a;
const neonBlue = 0x5cf2ff;
const neonRed = 0xff6b6b;
const neonAmber = 0xffbf69;

// Lighting
scene.add(new THREE.AmbientLight(0x1b1a18, 0.9));
scene.add(new THREE.HemisphereLight(0x273240, 0x0c0b0f, 0.4));

// Ground / ceiling
const planeSize = 30;
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x14181e,
  roughness: 0.85,
  metalness: 0.05,
  emissive: 0x050708,
});
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(planeSize, planeSize),
  floorMat
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(planeSize, planeSize),
  floorMat.clone()
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 3.4;
scene.add(ceiling);

// Corridors
const corridorWidth = 3;
const corridorLength = 12;
const wallThickness = 0.35;
const wallHeight = 3.4;

const wallMat = new THREE.MeshStandardMaterial({
  color: wallColor,
  roughness: 0.55,
  metalness: 0.12,
  emissive: 0x0c1016,
});

function addZCorridor(sign = 1) {
  const centerZ = sign * (corridorLength / 2 + corridorWidth / 2);
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, wallHeight, corridorLength),
    wallMat
  );
  leftWall.position.set(-corridorWidth / 2, wallHeight / 2, centerZ);
  leftWall.castShadow = leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = corridorWidth / 2;
  scene.add(rightWall);
}

function addXCorridor(sign = 1) {
  const centerX = sign * (corridorLength / 2 + corridorWidth / 2);
  const nearWall = new THREE.Mesh(
    new THREE.BoxGeometry(corridorLength, wallHeight, wallThickness),
    wallMat
  );
  nearWall.position.set(centerX, wallHeight / 2, -corridorWidth / 2);
  nearWall.castShadow = nearWall.receiveShadow = true;
  scene.add(nearWall);

  const farWall = nearWall.clone();
  farWall.position.z = corridorWidth / 2;
  scene.add(farWall);
}

addZCorridor(1);
addZCorridor(-1);
addXCorridor(1);
addXCorridor(-1);

// Pillars at hub for that chunky 80s look
const pillarGeom = new THREE.BoxGeometry(0.6, wallHeight, 0.6);
const pillarMat = new THREE.MeshStandardMaterial({
  color: 0x1d232a,
  roughness: 0.65,
  metalness: 0.08,
  emissive: 0x06090d,
});
[
  [corridorWidth / 2, corridorWidth / 2],
  [-corridorWidth / 2, corridorWidth / 2],
  [corridorWidth / 2, -corridorWidth / 2],
  [-corridorWidth / 2, -corridorWidth / 2],
].forEach(([x, z]) => {
  const p = new THREE.Mesh(pillarGeom, pillarMat);
  p.position.set(x, wallHeight / 2, z);
  p.castShadow = p.receiveShadow = true;
  scene.add(p);
});

// Neon path strips to signal directions
function addPathStrip(axis = "z", sign = 1, color = neonBlue) {
  const length = corridorLength;
  const stripGeom =
    axis === "z"
      ? new THREE.BoxGeometry(0.18, 0.02, length)
      : new THREE.BoxGeometry(length, 0.02, 0.18);
  const strip = new THREE.Mesh(
    stripGeom,
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.4,
      metalness: 0.2,
    })
  );
  strip.position.y = 0.02;
  if (axis === "z") {
    strip.position.z = sign * (corridorLength / 2 + corridorWidth / 2);
  } else {
    strip.position.x = sign * (corridorLength / 2 + corridorWidth / 2);
  }
  scene.add(strip);
}
addPathStrip("z", 1, neonAmber); // forward
addPathStrip("z", -1, neonBlue); // back
addPathStrip("x", 1, neonRed); // right
addPathStrip("x", -1, 0x6ca4ff); // left

// Torch & sword (first-person hands)
const hands = new THREE.Group();
camera.add(hands);

// Torch (left hand)
const torchGroup = new THREE.Group();
torchGroup.position.set(-0.45, -0.4, -0.8);

const torchHandle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.04, 0.06, 0.4, 6),
  new THREE.MeshStandardMaterial({
    color: 0x3c2915,
    roughness: 0.7,
    metalness: 0.05,
  })
);
torchHandle.position.y = -0.05;
torchHandle.castShadow = torchHandle.receiveShadow = true;
torchGroup.add(torchHandle);

const torchHead = new THREE.Mesh(
  new THREE.BoxGeometry(0.14, 0.18, 0.14),
  new THREE.MeshStandardMaterial({
    color: 0x4e3421,
    roughness: 0.6,
    metalness: 0.08,
  })
);
torchHead.position.y = 0.18;
torchGroup.add(torchHead);

const flame = new THREE.Mesh(
  new THREE.SphereGeometry(0.12, 10, 8),
  new THREE.MeshBasicMaterial({
    color: 0xffc55b,
    transparent: true,
    opacity: 0.9,
  })
);
flame.position.y = 0.33;
torchGroup.add(flame);

const torchLight = new THREE.PointLight(0xffb347, 1.8, 8, 2);
torchLight.position.y = 0.3;
torchLight.castShadow = true;
torchGroup.add(torchLight);

hands.add(torchGroup);

// Sword (right hand)
const swordGroup = new THREE.Group();
 swordGroup.position.set(0.55, -0.45, -0.85);

const hilt = new THREE.Mesh(
  new THREE.CylinderGeometry(0.025, 0.03, 0.2, 6),
  new THREE.MeshStandardMaterial({
    color: 0x4b2e1f,
    roughness: 0.7,
    metalness: 0.15,
  })
);
 hilt.castShadow = hilt.receiveShadow = true;
swordGroup.add(hilt);

const crossguard = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, 0.04, 0.06),
  new THREE.MeshStandardMaterial({
    color: 0x2c1c12,
    roughness: 0.7,
    metalness: 0.2,
  })
);
crossguard.position.y = 0.1;
swordGroup.add(crossguard);

const blade = new THREE.Mesh(
  new THREE.BoxGeometry(0.12, 0.6, 0.06),
  new THREE.MeshStandardMaterial({
    color: 0x9b7b4a,
    roughness: 0.45,
    metalness: 0.25,
    emissive: 0x1a1207,
  })
);
blade.position.y = 0.45;
blade.castShadow = blade.receiveShadow = true;
swordGroup.add(blade);

hands.add(swordGroup);

// Idle base transforms
const baseTorchPos = torchGroup.position.clone();
const baseTorchRot = torchGroup.rotation.clone();
const baseSwordRot = swordGroup.rotation.clone();

// HUD click prompt
const hud = document.querySelector(".hud");
controls.addEventListener("lock", () => {
  hud?.classList.add("locked");
});
controls.addEventListener("unlock", () => {
  hud?.classList.remove("locked");
});

// Movement state
const keys = {};
let swordSwingTimer = 0;
const swordSwingDuration = 0.35;
let torchSwingTimer = 0;
const torchSwingDuration = 0.35;

window.addEventListener("keydown", (event) => {
  keys[event.code] = true;
  if (event.code === "Space") {
    swordSwingTimer = swordSwingDuration;
  }
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
    torchSwingTimer = torchSwingDuration;
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

// Movement helper
const moveSpeed = 3.2;
const pathExtent = corridorLength + corridorWidth * 0.5; // reach of corridors

function isInsideCross(pos) {
  const half = corridorWidth / 2 - 0.15;
  return (
    (Math.abs(pos.x) <= half && Math.abs(pos.z) <= pathExtent) ||
    (Math.abs(pos.z) <= half && Math.abs(pos.x) <= pathExtent)
  );
}

// Resize
window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// Animate
const clock = new THREE.Clock();

function animate() {
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  // Movement
  if (controls.isLocked) {
    const player = controls.getObject();
    const prev = player.position.clone();

    const forward =
      (keys["KeyW"] ? 1 : 0) - (keys["KeyS"] ? 1 : 0);
    const strafe =
      (keys["KeyD"] ? 1 : 0) - (keys["KeyA"] ? 1 : 0);

    if (forward !== 0) controls.moveForward(forward * moveSpeed * delta);
    if (strafe !== 0) controls.moveRight(strafe * moveSpeed * delta);

    if (!isInsideCross(player.position)) {
      player.position.copy(prev);
    }
  }

  // Idle bobbing
  const bob = Math.sin(elapsed * 4) * 0.02;
  hands.position.y = bob;
  torchGroup.position.x = baseTorchPos.x + Math.sin(elapsed * 2) * 0.01;
  torchGroup.position.y = baseTorchPos.y + bob * 0.5;

  // Torch flicker
  const flicker = 1.7 + Math.sin(elapsed * 20) * 0.2 + Math.random() * 0.1;
  torchLight.intensity = flicker;
  const flameScale = 1 + Math.sin(elapsed * 15) * 0.08 + Math.random() * 0.05;
  flame.scale.setScalar(flameScale);
  flame.material.opacity = 0.8 + Math.sin(elapsed * 18) * 0.05;

  // Torch swing
  if (torchSwingTimer > 0) {
    const t = 1 - torchSwingTimer / torchSwingDuration;
    torchGroup.rotation.z = baseTorchRot.z + Math.sin(t * Math.PI) * 0.8;
    torchGroup.rotation.x = baseTorchRot.x - Math.sin(t * Math.PI) * 0.35;
    torchSwingTimer -= delta;
  } else {
    torchGroup.rotation.z = THREE.MathUtils.lerp(
      torchGroup.rotation.z,
      baseTorchRot.z,
      6 * delta
    );
    torchGroup.rotation.x = THREE.MathUtils.lerp(
      torchGroup.rotation.x,
      baseTorchRot.x,
      6 * delta
    );
  }

  // Sword swing
  if (swordSwingTimer > 0) {
    const t = 1 - swordSwingTimer / swordSwingDuration;
    swordGroup.rotation.x = baseSwordRot.x - Math.sin(t * Math.PI) * 1.1;
    swordGroup.rotation.y = baseSwordRot.y + Math.sin(t * Math.PI) * 0.35;
    swordSwingTimer -= delta;
  } else {
    swordGroup.rotation.x = THREE.MathUtils.lerp(
      swordGroup.rotation.x,
      baseSwordRot.x,
      8 * delta
    );
    swordGroup.rotation.y = THREE.MathUtils.lerp(
      swordGroup.rotation.y,
      baseSwordRot.y,
      8 * delta
    );
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
