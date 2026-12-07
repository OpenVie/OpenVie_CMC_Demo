// Copyright 2026 LinkedNodeDigital
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

"use client";

import { useEffect, useRef, useState } from "react";
import type * as Three from "three";

export type LandingTheme = "light" | "dark";

type ThreeNamespace = typeof Three;

type Palette = {
  accent: number;
  secondary: number;
  panel: number;
  fog: number;
  ambient: number;
  key: number;
  rim: number;
  environment: number;
  exposure: number;
  cloud: number;
  cloudOpacity: number;
  particleOpacity: number;
};

const PALETTES: Record<LandingTheme, Palette> = {
  dark: {
    accent: 0x1fb6ff,
    secondary: 0x2dd4bf,
    panel: 0x10283c,
    fog: 0x05080d,
    ambient: 1.1,
    key: 3.2,
    rim: 60,
    environment: 1.0,
    exposure: 1.08,
    cloud: 0x9fd8ff,
    cloudOpacity: 0.1,
    particleOpacity: 0.5,
  },
  light: {
    accent: 0x056a9b,
    secondary: 0x0f9e8a,
    panel: 0xc9e3f3,
    fog: 0xeef6fb,
    ambient: 1.45,
    key: 2.2,
    rim: 30,
    environment: 0.9,
    exposure: 0.98,
    cloud: 0xffffff,
    cloudOpacity: 0.75,
    particleOpacity: 0.28,
  },
};

type FloatObject = {
  group: Three.Group;
  baseY: number;
  floatAmplitude: number;
  floatSpeed: number;
  phase: number;
  spin: number;
  hover: number;
  radius: number;
  baseScale: number;
};

type Cloud = {
  sprite: Three.Sprite;
  baseY: number;
  drift: number;
  phase: number;
};

type LoaderModule = new () => {
  loadAsync(url: string): Promise<{ scene: Three.Object3D }>;
};

type EnvironmentModule = new () => Three.Scene;

type BackdropOptions = {
  getTheme: () => LandingTheme;
  onReady: () => void;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function createGlowTexture(three: ThreeNamespace) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is unavailable");

  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, "rgba(255, 255, 255, 0.6)");
  gradient.addColorStop(0.4, "rgba(255, 255, 255, 0.2)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new three.CanvasTexture(canvas);
  texture.colorSpace = three.SRGBColorSpace;
  return texture;
}

function createCloudTexture(three: ThreeNamespace) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is unavailable");

  const blobs: Array<[number, number, number]> = [
    [70, 100, 52],
    [108, 78, 64],
    [150, 92, 56],
    [190, 108, 40],
    [96, 116, 54],
    [136, 120, 46],
  ];
  for (const [x, y, radius] of blobs) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    gradient.addColorStop(0.55, "rgba(255, 255, 255, 0.4)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  const texture = new three.CanvasTexture(canvas);
  texture.colorSpace = three.SRGBColorSpace;
  return texture;
}

function mountBackdrop(
  three: ThreeNamespace,
  Loader: LoaderModule,
  Environment: EnvironmentModule,
  host: HTMLDivElement,
  options: BackdropOptions,
): () => void {
  const renderer = new three.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = three.SRGBColorSpace;
  renderer.toneMapping = three.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "block";
  host.appendChild(canvas);

  const scene = new three.Scene();
  scene.fog = new three.Fog(PALETTES.dark.fog, 16, 34);

  const camera = new three.PerspectiveCamera(42, 1.5, 0.1, 80);
  camera.position.set(0, 0.5, 10);
  camera.lookAt(0, 0.3, 0);

  const rig = new three.Group();
  scene.add(rig);

  const pmrem = new three.PMREMGenerator(renderer);
  const environmentScene = new Environment();
  const environmentTexture = pmrem.fromScene(environmentScene, 0.04).texture;
  scene.environment = environmentTexture;
  (environmentScene as { dispose?: () => void }).dispose?.();

  const hemisphere = new three.HemisphereLight(0xcfeaff, 0x0a1018, PALETTES.dark.ambient);
  const keyLight = new three.DirectionalLight(0xffffff, PALETTES.dark.key);
  keyLight.position.set(6, 9, 10);
  const rimLight = new three.PointLight(PALETTES.dark.accent, PALETTES.dark.rim, 32, 1.8);
  rimLight.position.set(-7, 3, 5);
  const counterLight = new three.PointLight(PALETTES.dark.secondary, PALETTES.dark.rim * 0.6, 28, 1.8);
  counterLight.position.set(7, -3, 2);
  scene.add(hemisphere, keyLight, rimLight, counterLight);

  const geometries = new Set<Three.BufferGeometry>();
  const materials = new Set<Three.Material>();
  const textures = new Set<Three.Texture>();
  const accentStandard: Three.MeshStandardMaterial[] = [];
  const panelStandard: Three.MeshStandardMaterial[] = [];
  const accentBasics: Array<{ color: Three.Color }> = [];
  const edgeMaterials: Three.LineBasicMaterial[] = [];
  const modelMaterials: Three.MeshStandardMaterial[] = [];

  const glowTexture = createGlowTexture(three);
  const cloudTexture = createCloudTexture(three);
  textures.add(glowTexture);
  textures.add(cloudTexture);

  const objects: FloatObject[] = [];
  const clouds: Cloud[] = [];

  const addObject = (
    group: Three.Group,
    position: [number, number, number],
    optionsForObject: {
      floatAmplitude: number;
      floatSpeed: number;
      phase: number;
      spin: number;
      radius: number;
      baseScale?: number;
    },
  ) => {
    group.position.set(...position);
    rig.add(group);
    const object: FloatObject = {
      group,
      baseY: position[1],
      floatAmplitude: optionsForObject.floatAmplitude,
      floatSpeed: optionsForObject.floatSpeed,
      phase: optionsForObject.phase,
      spin: optionsForObject.spin,
      hover: 0,
      radius: optionsForObject.radius,
      baseScale: optionsForObject.baseScale ?? 1,
    };
    objects.push(object);
    return object;
  };

  // Central core: a wireframe icosahedron with a soft inner glow.
  const core = new three.Group();
  const coreWire = new three.Mesh(
    new three.IcosahedronGeometry(2.7, 1),
    new three.MeshBasicMaterial({
      color: PALETTES.dark.accent,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  geometries.add(coreWire.geometry);
  materials.add(coreWire.material);
  accentBasics.push(coreWire.material);
  core.add(coreWire);

  const coreGlow = new three.Mesh(
    new three.SphereGeometry(1.5, 24, 24),
    new three.MeshBasicMaterial({
      color: PALETTES.dark.accent,
      transparent: true,
      opacity: 0.06,
      blending: three.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  geometries.add(coreGlow.geometry);
  materials.add(coreGlow.material);
  accentBasics.push(coreGlow.material);
  core.add(coreGlow);
  core.position.set(1.2, 0.4, -13);
  rig.add(core);

  // Server rack (CC0 model from Grab3D) plus its accent outline.
  const rackGroup = new three.Group();
  rackGroup.rotation.y = -0.55;
  const rackFillLight = new three.PointLight(0xdff1ff, 12, 6, 2);
  rackFillLight.position.set(0, 0.6, 1.8);
  rackGroup.add(rackFillLight);
  const rackObject = addObject(rackGroup, [6.2, 1.4, -1.6], {
    floatAmplitude: 0.16,
    floatSpeed: 0.5,
    phase: 0,
    spin: 0.05,
    radius: 1.3,
    baseScale: 1.15,
  });

  let disposed = false;
  const rackLoader = new Loader();
  void rackLoader
    .loadAsync("/models/server-rack.glb")
    .then((gltf) => {
      if (disposed) {
        gltf.scene.traverse((child) => {
          if (child instanceof three.Mesh) {
            child.geometry.dispose();
            const childMaterials = Array.isArray(child.material)
              ? child.material
              : [child.material];
            for (const material of childMaterials) material.dispose();
          }
        });
        return;
      }
      const model = gltf.scene;
      const bounds = new three.Box3().setFromObject(model);
      const size = bounds.getSize(new three.Vector3());
      if (size.y > 0) {
        model.scale.setScalar(2.4 / size.y);
      }
      bounds.setFromObject(model);
      const scaledSize = bounds.getSize(new three.Vector3());
      const center = bounds.getCenter(new three.Vector3());
      model.position.sub(center);
      model.traverse((child) => {
        if (!(child instanceof three.Mesh)) return;
        geometries.add(child.geometry);
        const childMaterials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const material of childMaterials) {
          materials.add(material);
          if (material instanceof three.MeshStandardMaterial) {
            material.envMapIntensity = 0.9;
            modelMaterials.push(material);
            for (const texture of [
              material.map,
              material.normalMap,
              material.roughnessMap,
              material.metalnessMap,
              material.emissiveMap,
              material.aoMap,
            ]) {
              if (texture) textures.add(texture);
            }
          }
        }
      });
      rackGroup.add(model);

      const outlineGeometry = new three.BoxGeometry(
        scaledSize.x * 1.03,
        scaledSize.y * 1.03,
        scaledSize.z * 1.03,
      );
      const outlineEdges = new three.EdgesGeometry(outlineGeometry);
      geometries.add(outlineGeometry);
      geometries.add(outlineEdges);
      const outlineMaterial = new three.LineBasicMaterial({
        color: PALETTES.dark.accent,
        transparent: true,
        opacity: 0.22,
        toneMapped: false,
      });
      materials.add(outlineMaterial);
      edgeMaterials.push(outlineMaterial);
      rackGroup.add(new three.LineSegments(outlineEdges, outlineMaterial));

      const rackGlowMaterial = new three.SpriteMaterial({
        map: glowTexture,
        color: PALETTES.dark.accent,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: three.AdditiveBlending,
        toneMapped: false,
      });
      materials.add(rackGlowMaterial);
      accentBasics.push(rackGlowMaterial);
      const rackGlow = new three.Sprite(rackGlowMaterial);
      rackGlow.scale.set(1.8, 1.8, 1);
      rackGlow.position.set(0, -0.3, -0.7);
      rackGroup.add(rackGlow);

    })
    .catch(() => {
      // The procedural scene still works without the model.
    });

  // Database stack.
  const databaseGroup = new three.Group();
  const databaseBodyMaterial = new three.MeshStandardMaterial({
    color: PALETTES.dark.panel,
    metalness: 0.55,
    roughness: 0.3,
    emissive: PALETTES.dark.accent,
    emissiveIntensity: 0.14,
  });
  materials.add(databaseBodyMaterial);
  panelStandard.push(databaseBodyMaterial);
  const databaseRingMaterial = new three.MeshBasicMaterial({
    color: PALETTES.dark.accent,
    transparent: true,
    opacity: 0.68,
    toneMapped: false,
  });
  materials.add(databaseRingMaterial);
  accentBasics.push(databaseRingMaterial);

  const cylinderGeometry = new three.CylinderGeometry(0.62, 0.62, 0.34, 32);
  const databaseRingGeometry = new three.TorusGeometry(0.63, 0.014, 6, 48);
  geometries.add(cylinderGeometry);
  geometries.add(databaseRingGeometry);
  for (let index = 0; index < 3; index += 1) {
    const cylinder = new three.Mesh(cylinderGeometry, databaseBodyMaterial);
    cylinder.position.y = (index - 1) * 0.52;
    databaseGroup.add(cylinder);
    const ring = new three.Mesh(databaseRingGeometry, databaseRingMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = cylinder.position.y + 0.18;
    databaseGroup.add(ring);
  }
  addObject(databaseGroup, [6.0, -3.6, -3.2], {
    floatAmplitude: 0.2,
    floatSpeed: 0.42,
    phase: 1.4,
    spin: 0.12,
    radius: 1.15,
    baseScale: 1.12,
  });

  // Document stack.
  const documentsGroup = new three.Group();
  const sheetGeometry = new three.BoxGeometry(1.15, 0.03, 1.5);
  const sheetEdges = new three.EdgesGeometry(sheetGeometry);
  const sheetMaterial = new three.MeshStandardMaterial({
    color: 0xf2f8fd,
    metalness: 0.05,
    roughness: 0.55,
  });
  materials.add(sheetMaterial);
  geometries.add(sheetGeometry);
  geometries.add(sheetEdges);
  const sheetEdgeMaterial = new three.LineBasicMaterial({
    color: PALETTES.dark.accent,
    transparent: true,
    opacity: 0.42,
    toneMapped: false,
  });
  materials.add(sheetEdgeMaterial);
  edgeMaterials.push(sheetEdgeMaterial);
  for (let index = 0; index < 5; index += 1) {
    const sheet = new three.Mesh(sheetGeometry, sheetMaterial);
    sheet.position.set(
      (index % 2 === 0 ? 1 : -1) * 0.05 * index,
      0.09 * index,
      (index % 3 === 0 ? 1 : -1) * 0.03 * index,
    );
    sheet.rotation.y = index % 2 === 0 ? 0.1 : -0.16;
    documentsGroup.add(sheet);
    const sheetOutline = new three.LineSegments(sheetEdges, sheetEdgeMaterial);
    sheetOutline.position.copy(sheet.position);
    sheetOutline.rotation.copy(sheet.rotation);
    documentsGroup.add(sheetOutline);
  }
  addObject(documentsGroup, [3.1, 3.9, -2.8], {
    floatAmplitude: 0.18,
    floatSpeed: 0.55,
    phase: 2.6,
    spin: 0.18,
    radius: 1.2,
    baseScale: 1.15,
  });

  // Connected nodes.
  const nodesGroup = new three.Group();
  const nodeMaterial = new three.MeshStandardMaterial({
    color: PALETTES.dark.panel,
    metalness: 0.5,
    roughness: 0.3,
    emissive: PALETTES.dark.accent,
    emissiveIntensity: 0.55,
  });
  materials.add(nodeMaterial);
  panelStandard.push(nodeMaterial);
  const nodeGeometry = new three.BoxGeometry(0.32, 0.32, 0.32);
  geometries.add(nodeGeometry);
  const nodePositions: Array<[number, number, number]> = [
    [0, 0.5, 0],
    [0.8, -0.2, 0.2],
    [-0.7, -0.3, -0.15],
  ];
  for (const [x, y, z] of nodePositions) {
    const node = new three.Mesh(nodeGeometry, nodeMaterial);
    node.position.set(x, y, z);
    nodesGroup.add(node);
  }
  const nodeLineGeometry = new three.BufferGeometry().setFromPoints([
    new three.Vector3(...nodePositions[0]),
    new three.Vector3(...nodePositions[1]),
    new three.Vector3(...nodePositions[2]),
    new three.Vector3(...nodePositions[0]),
  ]);
  geometries.add(nodeLineGeometry);
  const nodeLineMaterial = new three.LineBasicMaterial({
    color: PALETTES.dark.accent,
    transparent: true,
    opacity: 0.35,
    toneMapped: false,
  });
  materials.add(nodeLineMaterial);
  edgeMaterials.push(nodeLineMaterial);
  nodesGroup.add(new three.Line(nodeLineGeometry, nodeLineMaterial));
  addObject(nodesGroup, [-1.3, -3.9, -3.2], {
    floatAmplitude: 0.24,
    floatSpeed: 0.6,
    phase: 3.4,
    spin: 0.22,
    radius: 1.1,
    baseScale: 1.25,
  });

  // Soft cloud billboards.
  const cloudMaterial = new three.SpriteMaterial({
    map: cloudTexture,
    color: PALETTES.dark.cloud,
    transparent: true,
    opacity: PALETTES.dark.cloudOpacity,
    depthWrite: false,
    toneMapped: false,
  });
  materials.add(cloudMaterial);
  const cloudSpecs: Array<[number, number, number, number, number]> = [
    [-3.6, 2.4, -12, 5.6, 0.32],
    [4.8, 4.1, -14, 6.4, 0.26],
    [-1.2, -4.2, -11, 4.8, 0.3],
    [-6.2, 0.6, -15, 5.2, 0.22],
  ];
  for (const [x, y, z, scale, drift] of cloudSpecs) {
    const sprite = new three.Sprite(cloudMaterial);
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale * 0.62, 1);
    rig.add(sprite);
    clouds.push({ sprite, baseY: y, drift, phase: x });
  }

  // Star/packet field.
  const particleCount = 170;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    particlePositions[index * 3] = (Math.random() - 0.5) * 30;
    particlePositions[index * 3 + 1] = (Math.random() - 0.5) * 20;
    particlePositions[index * 3 + 2] = -18 + Math.random() * 22;
  }
  const particleGeometry = new three.BufferGeometry();
  particleGeometry.setAttribute(
    "position",
    new three.BufferAttribute(particlePositions, 3),
  );
  geometries.add(particleGeometry);
  const particleMaterial = new three.PointsMaterial({
    color: PALETTES.dark.accent,
    size: 0.045,
    transparent: true,
    opacity: PALETTES.dark.particleOpacity,
    depthWrite: false,
    blending: three.AdditiveBlending,
    toneMapped: false,
    sizeAttenuation: true,
  });
  materials.add(particleMaterial);
  accentBasics.push(particleMaterial);
  const particles = new three.Points(particleGeometry, particleMaterial);
  rig.add(particles);

  let appliedTheme = options.getTheme();

  const applyTheme = (theme: LandingTheme) => {
    const palette = PALETTES[theme];
    renderer.toneMappingExposure = palette.exposure;
    scene.fog?.color.setHex(palette.fog);
    scene.environmentIntensity = palette.environment;
    hemisphere.intensity = palette.ambient;
    keyLight.intensity = palette.key;
    rimLight.color.setHex(palette.accent);
    rimLight.intensity = palette.rim;
    counterLight.color.setHex(palette.secondary);
    counterLight.intensity = palette.rim * 0.6;
    for (const material of accentStandard) {
      material.emissive.setHex(palette.accent);
    }
    for (const material of panelStandard) {
      material.color.setHex(palette.panel);
    }
    for (const material of accentBasics) {
      material.color.setHex(palette.accent);
    }
    for (const material of edgeMaterials) {
      material.color.setHex(palette.accent);
    }
    for (const material of modelMaterials) {
      material.envMapIntensity = theme === "dark" ? 0.9 : 1.05;
    }
    cloudMaterial.color.setHex(palette.cloud);
    cloudMaterial.opacity = palette.cloudOpacity;
    particleMaterial.color.setHex(palette.accent);
    particleMaterial.opacity = palette.particleOpacity;
  };
  applyTheme(appliedTheme);

  const pointer = { x: 0, y: 0 };
  const pointerSmooth = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);

  let scrollTarget = 0;
  let scrollCurrent = 0;
  const readScroll = () => {
    const max =
      document.documentElement.scrollHeight - window.innerHeight;
    scrollTarget = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
  };
  readScroll();
  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", readScroll);

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const raycaster = new three.Raycaster();
  const pointerNdc = new three.Vector2();
  const sphere = new three.Sphere();
  const hitPoint = new three.Vector3();
  const worldPosition = new three.Vector3();
  let hovered: FloatObject | null = null;

  let frameId = 0;
  let elapsed = 0;
  let last = performance.now();
  let announced = false;

  const animate = (now: number) => {
    frameId = requestAnimationFrame(animate);
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (document.hidden) return;

    const theme = options.getTheme();
    if (theme !== appliedTheme) {
      appliedTheme = theme;
      applyTheme(theme);
    }

    elapsed += delta;
    pointerSmooth.x += (pointer.x - pointerSmooth.x) * Math.min(1, delta * 4);
    pointerSmooth.y += (pointer.y - pointerSmooth.y) * Math.min(1, delta * 4);
    scrollCurrent += (scrollTarget - scrollCurrent) * Math.min(1, delta * 4);

    rig.position.y = scrollCurrent * 3.1;
    rig.rotation.y = pointerSmooth.x * 0.07;
    rig.rotation.x = -pointerSmooth.y * 0.04;

    camera.position.x =
      pointerSmooth.x * 0.55 + Math.sin(scrollCurrent * Math.PI) * 0.35;
    camera.position.y = 0.5 - pointerSmooth.y * 0.35 + scrollCurrent * 0.25;
    camera.position.z = 10 - scrollCurrent * 1.3;
    camera.lookAt(0, 0.35 + scrollCurrent * 0.18, 0);

    core.rotation.y = elapsed * 0.05;
    core.rotation.x = Math.sin(elapsed * 0.12) * 0.08;

    for (const object of objects) {
      const t = elapsed * object.floatSpeed + object.phase;
      object.group.position.y = object.baseY + Math.sin(t) * object.floatAmplitude;
      object.group.rotation.y += delta * object.spin;
      object.group.rotation.z = Math.sin(t * 0.7) * 0.035;
    }

    pointerNdc.set(pointerSmooth.x, -pointerSmooth.y);
    raycaster.setFromCamera(pointerNdc, camera);
    let nextHovered: FloatObject | null = null;
    let closest = Number.POSITIVE_INFINITY;
    for (const object of objects) {
      object.group.getWorldPosition(worldPosition);
      sphere.center.copy(worldPosition);
      sphere.radius = object.radius * object.baseScale;
      if (raycaster.ray.intersectSphere(sphere, hitPoint)) {
        const distance = hitPoint.distanceTo(raycaster.ray.origin);
        if (distance < closest) {
          closest = distance;
          nextHovered = object;
        }
      }
    }
    hovered = nextHovered;
    for (const object of objects) {
      const target = object === hovered ? 1 : 0;
      object.hover += (target - object.hover) * Math.min(1, delta * 8);
      const scale = object.baseScale * (1 + object.hover * 0.07);
      object.group.scale.setScalar(scale);
    }

    for (const cloud of clouds) {
      cloud.sprite.position.y =
        cloud.baseY + Math.sin(elapsed * cloud.drift + cloud.phase) * 0.35;
    }
    particles.rotation.y = elapsed * 0.012;
    particles.rotation.x = Math.sin(elapsed * 0.05) * 0.03;

    rackObject.group.rotation.y = -0.55 + Math.sin(elapsed * 0.18) * 0.12;

    renderer.render(scene, camera);
    if (!announced) {
      announced = true;
      options.onReady();
    }
  };
  frameId = requestAnimationFrame(animate);

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("scroll", readScroll);
    window.removeEventListener("resize", readScroll);
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of textures) texture.dispose();
    environmentTexture.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

export function LandingBackdrop({ theme }: { theme: LandingTheme }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const [live, setLive] = useState(false);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(max-width: 767px)").matches) return;

    let disposed = false;
    let teardown: (() => void) | undefined;

    const start = () => {
      void Promise.all([
        import("three"),
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/environments/RoomEnvironment.js"),
      ])
        .then(([three, gltfModule, environmentModule]) => {
          if (disposed) return;
          teardown = mountBackdrop(
            three,
            gltfModule.GLTFLoader,
            environmentModule.RoomEnvironment,
            host,
            {
              getTheme: () => themeRef.current,
              onReady: () => setLive(true),
            },
          );
        })
        .catch(() => {
          // Keep the CSS sky when WebGL is unavailable.
        });
    };

    const idle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(start, { timeout: 1200 })
        : undefined;
    const timer = idle === undefined ? window.setTimeout(start, 400) : undefined;

    return () => {
      disposed = true;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) window.clearTimeout(timer);
      teardown?.();
    };
  }, []);

  return (
    <div className="ov-landing-backdrop" data-live={live ? "true" : "false"}>
      <div className="ov-landing-backdrop-canvas" aria-hidden="true" ref={hostRef} />
      <div className="ov-landing-backdrop-scrim" aria-hidden="true" />
    </div>
  );
}
