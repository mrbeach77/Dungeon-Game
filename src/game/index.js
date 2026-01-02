import * as THREE from "three";
import { makeMap, isBlocked } from "./map.js";
import Player from "./player.js";

export function startGame(canvas) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.06);

  // narrower FOV for retro feeling
  const camera = new THREE.PerspectiveCamera(
    54,
    window.innerWidth / window.innerHeight,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: false,
  });
  renderer.setPixelRatio(1);

  // We'll render at a low internal resolution and upscale with CSS to get chunky pixels
  const pixelScale = 4; // increase for chunkier pixels
  function setCanvasSize() {
    const w = Math.max(160, Math.floor(window.innerWidth / pixelScale));
    const h = Math.max(120, Math.floor(window.innerHeight / pixelScale));
    renderer.setSize(w, h, false);
    // upscale the canvas with nearest-neighbor
    renderer.domElement.style.width = window.innerWidth + "px";
    renderer.domElement.style.height = window.innerHeight + "px";
    renderer.domElement.style.imageRendering = "pixelated";
  }
  setCanvasSize();

  // simple lighting
  // harsh directional light and dark ambient for moody retro lighting
  const dir = new THREE.DirectionalLight(0xfff4c2, 0.9);
  dir.position.set(3, 6, 2);
  scene.add(dir);
  scene.add(new THREE.AmbientLight(0x303030, 0.5));

  const tileSize = 1;
  const map = makeMap();
  // create floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(map[0].length * tileSize, map.length * tileSize),
    new THREE.MeshStandardMaterial({
      color: 0x101010,
      dithering: true,
      flatShading: true,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(
    ((map[0].length - 1) * tileSize) / 2,
    -0.01,
    ((map.length - 1) * tileSize) / 2
  );
  scene.add(floor);

  // create retro-style walls: wireframe edges + dotted ceiling/vanishing points
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff });
  const pointMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1, sizeAttenuation: false });

  // wall edges (wireframe boxes)
  const boxGeo = new THREE.BoxGeometry(tileSize, 2, tileSize);
  const edgeGeoTemplate = new THREE.EdgesGeometry(boxGeo);
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[0].length; x++) {
      if (map[z][x] === 1) {
        const edges = new THREE.LineSegments(edgeGeoTemplate, edgeMat);
        edges.position.set(x * tileSize, 1, z * tileSize);
        scene.add(edges);
      }
    }
  }

  // dotted perspective points (ceiling/center dots) — place small points at grid intersections
  const dotPositions = [];
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[0].length; x++) {
      const cellCenterX = x * tileSize;
      const cellCenterZ = z * tileSize;
      dotPositions.push(cellCenterX, 1.8, cellCenterZ);
      dotPositions.push(cellCenterX, 1.2, cellCenterZ);
    }
  }
  const dotBuffer = new THREE.BufferGeometry();
  dotBuffer.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
  const dots = new THREE.Points(dotBuffer, pointMat);
  scene.add(dots);

  // vertical border lines where empty <-> wall boundaries occur (to emphasize corridor edges)
  const borderMat = new THREE.LineBasicMaterial({ color: 0xffffff });
  const borderGeom = new THREE.BufferGeometry();
  const borderPositions = [];
  for (let z = 0; z < map.length; z++) {
    for (let x = 0; x < map[0].length; x++) {
      if (map[z][x] === 1) continue;
      const neighbors = [ [x, z-1], [x+1, z], [x, z+1], [x-1, z] ];
      for (const [nx, nz] of neighbors) {
        if (nx < 0 || nz < 0 || nz >= map.length || nx >= map[0].length) continue;
        if (map[nz][nx] === 1) {
          const bx = (x + nx) / 2 * tileSize;
          const bz = (z + nz) / 2 * tileSize;
          borderPositions.push(bx, 0, bz);
          borderPositions.push(bx, 2, bz);
        }
      }
    }
  }
  if (borderPositions.length > 0) {
    borderGeom.setAttribute('position', new THREE.Float32BufferAttribute(borderPositions, 3));
    const borders = new THREE.LineSegments(borderGeom, borderMat);
    scene.add(borders);
  }

  // player
  const player = new Player({ x: 1, z: 1 }, 0, { tileSize });
  player.updateCamera(camera);

  // create a simple metallic broad sword and attach to the camera (right hand)
  const swordGroup = new THREE.Group();
  // blade: use a 4-sided cylinder (diamond cross-section) to approximate a broad, tapered blade
  const bladeGeo = new THREE.CylinderGeometry(0.04, 0.02, 0.9, 4, 1, false);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdadfe6, metalness: 1.0, roughness: 0.15 });
  const blade = new THREE.Mesh(bladeGeo, metalMat);
  blade.rotation.x = Math.PI / 2;
  blade.rotation.z = Math.PI / 4; // rotate diamond cross-section to look like a sharp blade
  blade.position.set(0, 0, -0.45);
  // thin bright edge highlight (center ridge)
  const edgeGeo = new THREE.BoxGeometry(0.008, 0.008, 0.88);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.05, emissive: 0x222222, emissiveIntensity: 0.06 });
  const ridge = new THREE.Mesh(edgeGeo, edgeMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 0, -0.45);
  // hilt
  const guardGeo = new THREE.BoxGeometry(0.22, 0.04, 0.06);
  const guard = new THREE.Mesh(guardGeo, new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.85, roughness: 0.5 }));
  guard.position.set(0, 0, 0.02);
  const gripGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8);
  const grip = new THREE.Mesh(gripGeo, new THREE.MeshStandardMaterial({ color: 0x3a2814, metalness: 0.05, roughness: 0.7 }));
  grip.rotation.x = Math.PI / 2;
  grip.position.set(0, 0, 0.18);
  swordGroup.add(blade);
  swordGroup.add(ridge);
  swordGroup.add(guard);
  swordGroup.add(grip);
  // attach to camera so it follows view
  camera.add(swordGroup);
  // initial local transform (right-hand offset)
  swordGroup.position.set(0.45, -0.25, -0.4);
  swordGroup.rotation.set(0, -0.2, 0.4);
  player.setWeapon(swordGroup);

  let lastTime = performance.now();

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    setCanvasSize();
  }
  window.addEventListener("resize", onResize);

  // input
  window.addEventListener("keydown", (e) => {
    if (e.key === "w") player.requestMove(1, map);
    if (e.key === "s") player.requestMove(-1, map);
    if (e.key === "a") player.requestTurn(-1);
    if (e.key === "d") player.requestTurn(1);
    if (e.code === "Space") player.attack("right");
    if (e.shiftKey && e.key === "Shift") player.attack("left");
  });

  function loop() {
    const now = performance.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    player.update(dt, map);
    player.updateCamera(camera);

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  loop();
}
