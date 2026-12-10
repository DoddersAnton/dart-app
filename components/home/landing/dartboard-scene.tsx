"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Clockwise from the top, as on a regulation board.
const SEGMENTS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

// Regulation radii (mm) scaled so the outer double wire = 1.
const R = {
  bullseye: 6.35 / 170,
  bull: 15.9 / 170,
  trebleIn: 99 / 170,
  trebleOut: 107 / 170,
  doubleIn: 162 / 170,
  doubleOut: 1,
  board: 1.34,
};

const COLOURS = {
  black: "#141414",
  cream: "#efe4c8",
  red: "#d4002a",
  green: "#00a046",
  surround: "#0b0b0b",
};

const FACE_Z = 0.062; // front face of the board, in board space
const SEG = (Math.PI * 2) / 20;

function buildNumberRingTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  // Numbers sit midway between the double wire and the board edge.
  const ringOuter = R.board - 0.02;
  const textR = (((R.doubleOut + ringOuter) / 2) / ringOuter) * half;
  ctx.fillStyle = "#f4f4f5";
  ctx.font = `700 ${Math.round(size * 0.055)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  SEGMENTS.forEach((n, i) => {
    const angle = -Math.PI / 2 + i * SEG; // canvas y points down
    ctx.fillText(String(n), half + Math.cos(angle) * textR, half + Math.sin(angle) * textR);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildBoard() {
  const board = new THREE.Group();
  const mats = {
    // Sisal is matte — keep environment reflections low so colours stay saturated.
    black: new THREE.MeshStandardMaterial({ color: COLOURS.black, roughness: 0.95, envMapIntensity: 0.25 }),
    cream: new THREE.MeshStandardMaterial({ color: COLOURS.cream, roughness: 0.9, envMapIntensity: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: COLOURS.red, roughness: 0.85, envMapIntensity: 0.2 }),
    green: new THREE.MeshStandardMaterial({ color: COLOURS.green, roughness: 0.85, envMapIntensity: 0.2 }),
    wire: new THREE.MeshStandardMaterial({ color: "#d4d4d8", metalness: 1, roughness: 0.25 }),
  };

  // Surround — a shallow puck behind the scoring face.
  const surround = new THREE.Mesh(
    new THREE.CylinderGeometry(R.board, R.board, 0.12, 96).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: COLOURS.surround, roughness: 0.6, metalness: 0.2 }),
  );
  surround.receiveShadow = true;
  board.add(surround);

  // Scoring segments: inner single, treble, outer single, double.
  SEGMENTS.forEach((_, i) => {
    const centre = Math.PI / 2 - i * SEG;
    const start = centre - SEG / 2;
    const isDark = i % 2 === 0; // 20 is a dark segment
    const rings: [number, number, THREE.Material][] = [
      [R.bull, R.trebleIn, isDark ? mats.black : mats.cream],
      [R.trebleIn, R.trebleOut, isDark ? mats.red : mats.green],
      [R.trebleOut, R.doubleIn, isDark ? mats.black : mats.cream],
      [R.doubleIn, R.doubleOut, isDark ? mats.red : mats.green],
    ];
    for (const [inner, outer, mat] of rings) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 6, 1, start, SEG), mat);
      mesh.position.z = FACE_Z;
      mesh.receiveShadow = true;
      board.add(mesh);
    }
  });

  const bull = new THREE.Mesh(new THREE.RingGeometry(R.bullseye, R.bull, 48), mats.green);
  bull.position.z = FACE_Z;
  bull.receiveShadow = true;
  const bullseye = new THREE.Mesh(new THREE.CircleGeometry(R.bullseye, 48), mats.red);
  bullseye.position.z = FACE_Z;
  bullseye.receiveShadow = true;
  board.add(bull, bullseye);

  // Spider wire: concentric rings + radial dividers.
  for (const r of [R.bull, R.trebleIn, R.trebleOut, R.doubleIn, R.doubleOut]) {
    const wire = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 6, 128), mats.wire);
    wire.position.z = FACE_Z + 0.002;
    board.add(wire);
  }
  const dividerLength = R.doubleOut - R.bull;
  SEGMENTS.forEach((_, i) => {
    const angle = Math.PI / 2 - i * SEG + SEG / 2;
    const divider = new THREE.Mesh(new THREE.BoxGeometry(dividerLength, 0.005, 0.005), mats.wire);
    const mid = R.bull + dividerLength / 2;
    divider.position.set(Math.cos(angle) * mid, Math.sin(angle) * mid, FACE_Z + 0.002);
    divider.rotation.z = angle;
    board.add(divider);
  });

  // Number ring.
  const numbers = new THREE.Mesh(
    new THREE.RingGeometry(R.doubleOut + 0.01, R.board - 0.02, 96),
    new THREE.MeshStandardMaterial({ map: buildNumberRingTexture(), transparent: true, roughness: 0.5 }),
  );
  numbers.position.z = FACE_Z + 0.001;
  board.add(numbers);

  return board;
}

// A steel-tip dart along +Z with the point at the origin (it flies toward -Z).
function buildDart() {
  const dart = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#e4e4e7", metalness: 1, roughness: 0.2 });
  const tungsten = new THREE.MeshStandardMaterial({ color: "#9ca3af", metalness: 1, roughness: 0.32 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.4, metalness: 0.3 });
  const flightMat = new THREE.MeshStandardMaterial({
    color: "#22c55e",
    roughness: 0.35,
    side: THREE.DoubleSide,
    emissive: "#14532d",
    emissiveIntensity: 0.35,
  });

  const along = (geometry: THREE.BufferGeometry, from: number, to: number) => {
    geometry.rotateX(-Math.PI / 2); // +Y → -Z
    geometry.translate(0, 0, (from + to) / 2);
    return geometry;
  };

  const tip = new THREE.Mesh(along(new THREE.ConeGeometry(0.009, 0.14, 16), 0, 0.14), steel);
  const barrel = new THREE.Mesh(along(new THREE.CylinderGeometry(0.026, 0.03, 0.26, 32), 0.14, 0.4), tungsten);
  // Knurled grip rings on the barrel.
  for (let k = 0; k < 6; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.003, 6, 32), steel);
    ring.position.z = 0.19 + k * 0.03;
    dart.add(ring);
  }
  const shaft = new THREE.Mesh(along(new THREE.CylinderGeometry(0.011, 0.013, 0.24, 16), 0.4, 0.64), shaftMat);

  const flightShape = new THREE.Shape();
  flightShape.moveTo(0, 0);
  flightShape.lineTo(0.22, 0);
  flightShape.lineTo(0.22, 0.1);
  flightShape.lineTo(0.08, 0.045);
  flightShape.lineTo(0, 0.012);
  for (let k = 0; k < 4; k++) {
    const geometry = new THREE.ShapeGeometry(flightShape).rotateY(-Math.PI / 2).translate(0, 0, 0.52);
    const fin = new THREE.Mesh(geometry, flightMat);
    fin.rotation.z = (k * Math.PI) / 2 + Math.PI / 4;
    fin.castShadow = true;
    dart.add(fin);
  }

  for (const part of [tip, barrel, shaft]) {
    part.castShadow = true;
    dart.add(part);
  }
  return dart;
}

export default function DartboardScene({ scrollTrigger }: { scrollTrigger?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(32, container.clientWidth / container.clientHeight, 0.1, 50);
    camera.position.set(0, 0, 5);

    scene.add(new THREE.AmbientLight("#ffffff", 0.25));
    const spot = new THREE.SpotLight("#fff7e6", 36, 14, Math.PI / 6, 0.6, 1.6);
    spot.position.set(1.6, 3.2, 4.2);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0004;
    scene.add(spot);
    const rim = new THREE.DirectionalLight("#86efac", 0.6);
    rim.position.set(-3, -1, -2);
    scene.add(rim);

    // rig: positioned per layout · tilt: follows the pointer · board: intro/scroll motion
    const rig = new THREE.Group();
    const tilt = new THREE.Group();
    const board = buildBoard();
    tilt.add(board);
    rig.add(tilt);
    scene.add(rig);
    spot.target = rig;

    const dart = buildDart();
    board.add(dart);

    // Impact ripple at the bull.
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.075, 64),
      new THREE.MeshBasicMaterial({ color: "#4ade80", transparent: true, opacity: 0 }),
    );
    ripple.position.z = FACE_Z + 0.01;
    board.add(ripple);

    const layout = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const narrow = w / h < 1.05;
      // Visible half-extents of the z=0 plane (camera sits at z=5).
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 5;
      const halfWidth = halfHeight * camera.aspect;
      if (narrow) {
        // Phones/tall screens: board sits in the top band, clear of the fixed
        // nav (which overlays the hero) with headroom for the dart's flights.
        // Fit the board between the nav and the top of the hero copy so it
        // never runs under either, shrinking on short screens.
        const navPx = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 57;
        const copy = container.parentElement?.querySelector<HTMLElement>("[data-hero-copy]");
        const copyTopPx = copy
          ? copy.getBoundingClientRect().top - container.getBoundingClientRect().top
          : h * 0.5;
        const pxToWorld = halfHeight / (h / 2);
        const top = halfHeight - (navPx + 14) * pxToWorld;
        const bottom = halfHeight - (copyTopPx - 10) * pxToWorld;
        const fitRadius = Math.max(0.2, (top - bottom) / 2);
        const scale = Math.min(0.46, (halfWidth - 0.08) / R.board, fitRadius / R.board);
        rig.position.set(0, top - R.board * scale, 0);
        rig.scale.setScalar(scale);
      } else {
        // Keep the whole board in frame: hug the right edge of the visible area.
        const scale = Math.min(0.76, (halfHeight - 0.1) / R.board);
        const x = Math.min(1.7, halfWidth - R.board * scale - 0.12);
        rig.position.set(x, 0, 0);
        rig.scale.setScalar(scale);
      }
    };
    layout();

    // Dart rests in the bullseye, slightly embedded, angled a touch upward.
    const DART_REST = { x: 0, y: 0, z: FACE_Z - 0.03, rx: -0.42, ry: 0.38 };

    // Scroll: as the hero leaves, the board spins and the camera dives toward the bull.
    const scroll = { p: 0 };
    let scrollTween: ScrollTrigger | undefined;
    if (scrollTrigger && !reduceMotion) {
      scrollTween = ScrollTrigger.create({
        trigger: scrollTrigger,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => (scroll.p = self.progress),
      });
    }

    const intro = gsap.timeline({ paused: true });
    if (reduceMotion) {
      dart.position.set(DART_REST.x, DART_REST.y, DART_REST.z);
      dart.rotation.set(DART_REST.rx, DART_REST.ry, 0);
    } else {
      board.rotation.set(0.5, -1.1, 0);
      board.scale.setScalar(0.75);
      dart.position.set(1.6, 1.1, 6);
      dart.rotation.set(-0.6, 0.6, 0);
      intro
        .to(board.rotation, { x: 0, y: 0, duration: 1.6, ease: "power3.out" }, 0)
        .to(board.scale, { x: 1, y: 1, z: 1, duration: 1.6, ease: "power3.out" }, 0)
        .to(dart.position, { x: DART_REST.x, y: DART_REST.y, z: DART_REST.z, duration: 0.55, ease: "power2.in" }, 1.05)
        .to(dart.rotation, { x: DART_REST.rx, y: DART_REST.ry, z: Math.PI * 4, duration: 0.55, ease: "power2.in" }, 1.05)
        // Thunk: the board recoils, the dart quivers, a ripple spreads.
        .to(board.position, { z: -0.08, duration: 0.07, ease: "power2.out", yoyo: true, repeat: 1 }, 1.6)
        .fromTo(dart.rotation, { x: DART_REST.rx - 0.14 }, { x: DART_REST.rx, duration: 0.9, ease: "elastic.out(1.2, 0.25)" }, 1.6)
        .fromTo(ripple.scale, { x: 0.3, y: 0.3 }, { x: 9, y: 9, duration: 1.1, ease: "power2.out" }, 1.6)
        .fromTo(ripple.material, { opacity: 0.9 }, { opacity: 0, duration: 1.1, ease: "power2.out" }, 1.6);
    }

    // Pointer parallax.
    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (!reduceMotion) window.addEventListener("pointermove", onPointer, { passive: true });

    // Render only while on screen.
    let visible = true;
    let frame = 0;
    const clock = new THREE.Clock();
    const render = () => {
      const t = clock.getElapsedTime();
      if (!reduceMotion) {
        tilt.rotation.y += (pointer.x * 0.32 - tilt.rotation.y) * 0.06;
        tilt.rotation.x += (pointer.y * 0.22 - tilt.rotation.x) * 0.06;
        tilt.position.y = Math.sin(t * 0.9) * 0.025;
        const p = scroll.p;
        tilt.rotation.z = p * Math.PI * 0.5;
        camera.position.z = 5 - p * 2.6;
        camera.position.x = rig.position.x * p * 0.9;
        camera.position.y = rig.position.y * p * 0.9;
      }
      renderer.render(scene, camera);
    };
    const loop = () => {
      if (visible) render();
      frame = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0 });
    io.observe(container);
    const ro = new ResizeObserver(() => {
      layout();
      if (reduceMotion) render();
    });
    ro.observe(container);

    if (reduceMotion) {
      render();
    } else {
      intro.play();
      loop();
    }

    return () => {
      cancelAnimationFrame(frame);
      intro.kill();
      scrollTween?.kill();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of materials) {
            (m as THREE.MeshStandardMaterial).map?.dispose();
            m.dispose();
          }
        }
      });
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [scrollTrigger]);

  return <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />;
}
