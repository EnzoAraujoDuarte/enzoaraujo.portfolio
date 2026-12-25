import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * The door to Career Brawl: the same door, the same Enzo and the same walk as the room in the game, seen from the
 * other side of the wall. Everything is a function of one clock, so a moment can be drawn on its own.
 * Units are metres; the wall is z = 0 and the visitor stands at +z.
 */
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const span = (t, a, b) => clamp((t - a) / (b - a));
const REST = { x: -0.86, z: 0.5, turn: 0.32 };
const DOORSTEP = { x: 0, z: 0.62 };
const INSIDE = { x: 0, z: -0.8 };
const HINGE = 0.41;
export const ENTER = 2.0;
export const LEAVE = 2.1;

export async function createDoorScene(canvas, base) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'default' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // as in the game, so he looks the same on both sides
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  camera.position.set(-0.3, 1.25, 6.1); camera.lookAt(-0.3, 1.06, 0);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [man, set] = await Promise.all([loader.loadAsync(base + 'enzo.glb'), loader.loadAsync(base + 'door.glb')]);

  // ---- light: a dark corridor, and the lit room behind the door ----
  scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x2a1c10, 0.9));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.3); key.position.set(-1.6, 2.6, 3.4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb4c4ff, 3.2); rim.position.set(-3, 2.4, -1.8); scene.add(rim);
  const room = new THREE.PointLight(0xffd9a8, 0, 5, 1.1); room.position.set(0, 1.5, -0.5); scene.add(room);

  // ---- the door, hinged on the right as seen from out here, opening away from the visitor ----
  const door = new THREE.Group(); scene.add(door);
  const leaf = new THREE.Group(); leaf.position.set(HINGE, 0, -0.02); door.add(leaf);
  const mirror = new THREE.Group(); mirror.scale.x = -1; scene.add(mirror); mirror.add(set.scene); set.scene.position.set(3.2, 0, 1.6);
  scene.updateMatrixWorld(true);
  for (const name of ['Door', 'DoorPanel', 'DoorPanel001', 'Handle', 'HandleRose']) { const o = set.scene.getObjectByName(name); if (o) leaf.attach(o); }
  set.scene.traverse((o) => { if (o.name === 'DoorFrame') o.visible = false; });
  const jamb = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.6 });
  for (const [w, h, x, y] of [[0.94, 0.06, 0, 2.07], [0.06, 2.04, -0.44, 1.02], [0.06, 2.04, 0.44, 1.02]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), jamb); m.position.set(x, y, 0.005); door.add(m); }
  const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
  const gradient = (draw, w = 128, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), flat(0xffffff, { map: gradient((x, w, h) => { const g = x.createRadialGradient(w / 2, h * 0.5, 4, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, '#fff3e0'); g.addColorStop(0.45, '#f2dcc0'); g.addColorStop(1, '#b98f63'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }));
  glow.position.set(0, 1.1, -1.5);
  // the opening is a hole in the page: the light behind it only shows through the frame
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 2.04), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }));
  hole.position.set(0, 1.02, -0.03); hole.renderOrder = -2; scene.add(hole);
  const floorIn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5).rotateX(-Math.PI / 2), flat(0xd9b88c)); floorIn.position.set(0, 0, -0.78);
  for (const m of [glow, floorIn]) { m.renderOrder = -1; m.material.stencilWrite = true; m.material.stencilRef = 1; m.material.stencilFunc = THREE.EqualStencilFunc; scene.add(m); }
  const spillTex = gradient((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,217,168,.85)'); g.addColorStop(1, 'rgba(255,217,168,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(w * 0.3, 0); x.lineTo(w * 0.7, 0); x.lineTo(w, h); x.lineTo(0, h); x.fill(); });
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.5).rotateX(-Math.PI / 2), flat(0xffffff, { map: spillTex, transparent: true, depthWrite: false })); spill.position.set(0, 0.002, 0.76); scene.add(spill);
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.016), flat(0xffe2b8)); seam.position.set(0, 0.008, 0.012); scene.add(seam); // light under the shut door
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.5).rotateX(-Math.PI / 2), flat(0x000000, { transparent: true, depthWrite: false, map: gradient((x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) })); shade.position.y = 0.004; scene.add(shade);

  // ---- Enzo, 1.78 m tall as in the room ----
  const enzo = new THREE.Group(); enzo.add(man.scene); scene.add(enzo);
  man.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  for (const p of man.scene.children.slice()) { // glasses: named after the bone they hang from
    const bone = /__/.test(p.name) && man.scene.getObjectByName(`mixamorig${p.name.split('__')[0]}`);
    if (bone) { man.scene.updateMatrixWorld(true); bone.attach(p); }
  }
  man.scene.updateMatrixWorld(true);
  const hips = new THREE.Vector3(); man.scene.getObjectByName('mixamorigHips').getWorldPosition(hips);
  enzo.scale.setScalar(1.78 / (hips.y * 2.15));
  const mixer = new THREE.AnimationMixer(man.scene);
  const clip = (n) => { const a = mixer.clipAction(man.animations.find((c) => c.name.replace(/\.\d+$/, '') === n)); a.play(); return a; };
  const calm = clip('calm'), walk = clip('walk');

  let view = null;
  /** `rect` is where the still picture sits on screen: the scene lines up with it and spills past its edges. */
  function place(rect, zoom = 0) {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!view || view.vw !== vw || view.vh !== vh) { renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(vw, vh, false); }
    view = { vw, vh };
    camera.aspect = rect.width / rect.height;
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const c = new THREE.Vector3(0, 1.08, 0).project(camera), a = new THREE.Vector3(-0.4, 0, 0).project(camera), b = new THREE.Vector3(0.4, 2.0, 0).project(camera);
    const cx = (c.x + 1) / 2 * rect.width, cy = (1 - c.y) / 2 * rect.height, w = (b.x - a.x) / 2 * rect.width, h = (b.y - a.y) / 2 * rect.height;
    const k = Math.pow(Math.max(vw / w, vh / h) * 1.08, zoom);
    const m = clamp(zoom * 1.6), sx = (rect.left + cx) * (1 - m) + vw / 2 * m, sy = (rect.top + cy) * (1 - m) + vh / 2 * m;
    camera.setViewOffset(rect.width * k, rect.height * k, cx * k - sx, cy * k - sy, vw, vh);
  }
  function draw({ x, z, turn, step, walking, open, clock }) {
    leaf.rotation.y = -1.45 * open; // away from the visitor
    room.intensity = 9 * open; spill.material.opacity = open; seam.visible = open < 0.02; glow.visible = floorIn.visible = open > 0.001;
    enzo.position.set(x, 0, z); enzo.rotation.y = turn; shade.position.x = x; shade.position.z = z; shade.visible = z > 0.1;
    calm.setEffectiveWeight(1 - walking); walk.setEffectiveWeight(walking); calm.time = clock % calm.getClip().duration; walk.time = step % walk.getClip().duration; mixer.update(0);
    renderer.render(scene, camera);
  }
  const mix = (a, b, k) => a + (b - a) * k, toStep = Math.atan2(DOORSTEP.x - REST.x, DOORSTEP.z - REST.z);
  return {
    place,
    idle: (clock) => draw({ ...REST, step: 0, walking: 0, open: 0, clock }),
    /** 0 to ENTER seconds: he crosses to the door, pushes it open and goes in. */
    enter(t, clock) {
      const a = span(t, 0.08, 0.8), b = span(t, 0.95, 2.0);
      draw({ x: mix(REST.x, DOORSTEP.x, a), z: b > 0 ? mix(DOORSTEP.z, INSIDE.z, b) : mix(REST.z, DOORSTEP.z, a),
        turn: t < 0.75 ? mix(REST.turn, toStep, smooth(t / 0.22)) : mix(toStep, Math.PI, smooth(span(t, 0.75, 1.0))),
        step: t, walking: smooth(span(t, 0, 0.18)), open: smooth(span(t, 0.55, 1.05)), clock });
    },
    zoomAt: (t) => { const k = span(t, 0.95, ENTER); return k * k * (0.35 + 0.65 * k); },
    floodAt: (t) => smooth(span(t, 1.55, ENTER - 0.02)),
    /** 0 to LEAVE seconds: out of the lit room, back to his place beside the door, which shuts behind him. */
    leave(t, clock) {
      const a = span(t, 0.1, 1.0), b = span(t, 1.05, 1.8), back = Math.atan2(REST.x - DOORSTEP.x, REST.z - DOORSTEP.z);
      draw({ x: mix(DOORSTEP.x, REST.x, b), z: b > 0 ? mix(DOORSTEP.z, REST.z, b) : mix(INSIDE.z, DOORSTEP.z, a),
        turn: t < 1.0 ? 0 : t < 1.7 ? mix(0, back, smooth(span(t, 0.95, 1.15))) : mix(back, REST.turn, smooth(span(t, 1.7, 2.0))),
        step: t, walking: 1 - smooth(span(t, 1.72, 1.95)), open: 1 - smooth(span(t, 1.15, 1.7)), clock });
    },
    dispose() { renderer.dispose(); },
  };
}
