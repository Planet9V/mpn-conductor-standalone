import * as THREE from "three";
import type { CinemaVenueId } from "./cinema-director-types";

export interface ProceduralPbrTextures {
  brushedMetalAlbedo: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  basaltAlbedo: THREE.CanvasTexture;
  basaltRoughness: THREE.CanvasTexture;
  oakAlbedo: THREE.CanvasTexture;
  velvetBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  bokehDot: THREE.CanvasTexture;
  dispose: () => void;
}

export interface CinemaVenueInstance {
  id: CinemaVenueId;
  group: THREE.Group;
  backgroundHex: string;
  fogColorHex: string;
  fogDensityBase: number;
  ambientIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  update: (
    timeSec: number,
    orchestraEnergy: number,
    voiceEnergy: number,
    catastrophePulse: number
  ) => void;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for procedural PBR texture");
  }
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralPbrTextures(
  maxAnisotropy: number
): ProceduralPbrTextures {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy || 1));
  const rand = seededRand(42197);

  // 1. Anisotropic Brushed Metal (albedo, roughness, bump)
  const [metalAlbC, metalAlbCtx] = createCanvas(512, 512);
  const [metalRghC, metalRghCtx] = createCanvas(512, 512);
  const [metalBmpC, metalBmpCtx] = createCanvas(512, 512);

  metalAlbCtx.fillStyle = "#e6ddd0";
  metalAlbCtx.fillRect(0, 0, 512, 512);
  metalRghCtx.fillStyle = "#484848";
  metalRghCtx.fillRect(0, 0, 512, 512);
  metalBmpCtx.fillStyle = "#808080";
  metalBmpCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const band = Math.sin(y * 0.14) * 10 + (rand() - 0.5) * 26;
    const albVal = Math.max(185, Math.min(248, Math.round(224 + band * 0.65)));
    metalAlbCtx.fillStyle = `rgb(${albVal}, ${Math.round(albVal * 0.96)}, ${Math.round(albVal * 0.91)})`;
    metalAlbCtx.fillRect(0, y, 512, 1);

    const rghVal = Math.max(36, Math.min(118, Math.round(68 + band * 1.15)));
    metalRghCtx.fillStyle = `rgb(${rghVal}, ${rghVal}, ${rghVal})`;
    metalRghCtx.fillRect(0, y, 512, 1);

    const bmpVal = Math.max(84, Math.min(176, Math.round(128 + band * 1.35)));
    metalBmpCtx.fillStyle = `rgb(${bmpVal}, ${bmpVal}, ${bmpVal})`;
    metalBmpCtx.fillRect(0, y, 512, 1);

    if (rand() > 0.35) {
      const x0 = rand() * 512;
      const len = 45 + rand() * 190;
      const bright = rand() > 0.5 ? 250 : 195;
      metalAlbCtx.fillStyle = `rgba(${bright}, ${bright - 8}, ${bright - 16}, 0.14)`;
      metalAlbCtx.fillRect(x0, y, len, 1);
      metalBmpCtx.fillStyle = `rgba(${bright > 220 ? 190 : 70}, ${bright > 220 ? 190 : 70}, ${bright > 220 ? 190 : 70}, 0.22)`;
      metalBmpCtx.fillRect(x0, y, len, 1);
    }
  }

  const brushedMetalAlbedo = new THREE.CanvasTexture(metalAlbC);
  brushedMetalAlbedo.colorSpace = THREE.SRGBColorSpace;
  brushedMetalAlbedo.wrapS = THREE.RepeatWrapping;
  brushedMetalAlbedo.wrapT = THREE.RepeatWrapping;
  brushedMetalAlbedo.repeat.set(3, 2);
  brushedMetalAlbedo.anisotropy = aniso;

  const brushedMetalRoughness = new THREE.CanvasTexture(metalRghC);
  brushedMetalRoughness.wrapS = THREE.RepeatWrapping;
  brushedMetalRoughness.wrapT = THREE.RepeatWrapping;
  brushedMetalRoughness.repeat.set(3, 2);
  brushedMetalRoughness.anisotropy = aniso;

  const brushedMetalBump = new THREE.CanvasTexture(metalBmpC);
  brushedMetalBump.wrapS = THREE.RepeatWrapping;
  brushedMetalBump.wrapT = THREE.RepeatWrapping;
  brushedMetalBump.repeat.set(3, 2);
  brushedMetalBump.anisotropy = aniso;

  // 2. Honed Architectural Basalt / Museum Concrete
  const [basaltAlbC, basaltAlbCtx] = createCanvas(512, 512);
  const [basaltRghC, basaltRghCtx] = createCanvas(512, 512);
  basaltAlbCtx.fillStyle = "#22252b";
  basaltAlbCtx.fillRect(0, 0, 512, 512);
  basaltRghCtx.fillStyle = "#989898";
  basaltRghCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 55;
    const shade = Math.round(24 + rand() * 34);
    const g = basaltAlbCtx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, `rgba(${shade + 12}, ${shade + 14}, ${shade + 18}, 0.14)`);
    g.addColorStop(1, "rgba(25, 28, 34, 0)");
    basaltAlbCtx.fillStyle = g;
    basaltAlbCtx.fillRect(x - r, y - r, r * 2, r * 2);

    const rShade = Math.round(90 + rand() * 110);
    basaltRghCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.12)`;
    basaltRghCtx.beginPath();
    basaltRghCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    basaltRghCtx.fill();
  }
  basaltAlbCtx.strokeStyle = "rgba(10, 12, 16, 0.35)";
  basaltAlbCtx.lineWidth = 2;
  for (let s = 128; s < 512; s += 128) {
    basaltAlbCtx.beginPath();
    basaltAlbCtx.moveTo(0, s);
    basaltAlbCtx.lineTo(512, s);
    basaltAlbCtx.stroke();
    basaltAlbCtx.beginPath();
    basaltAlbCtx.moveTo(s, 0);
    basaltAlbCtx.lineTo(s, 512);
    basaltAlbCtx.stroke();
  }

  const basaltAlbedo = new THREE.CanvasTexture(basaltAlbC);
  basaltAlbedo.colorSpace = THREE.SRGBColorSpace;
  basaltAlbedo.wrapS = THREE.RepeatWrapping;
  basaltAlbedo.wrapT = THREE.RepeatWrapping;
  basaltAlbedo.repeat.set(3, 3);
  basaltAlbedo.anisotropy = aniso;

  const basaltRoughness = new THREE.CanvasTexture(basaltRghC);
  basaltRoughness.wrapS = THREE.RepeatWrapping;
  basaltRoughness.wrapT = THREE.RepeatWrapping;
  basaltRoughness.repeat.set(3, 3);
  basaltRoughness.anisotropy = aniso;

  // 3. Fluted Acoustic Oak
  const [oakC, oakCtx] = createCanvas(512, 512);
  oakCtx.fillStyle = "#5a422d";
  oakCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x++) {
    const flute = Math.sin((x / 512) * Math.PI * 32) * 18;
    const grain = Math.sin(x * 0.45) * 5 + (rand() - 0.5) * 9;
    const r = Math.max(45, Math.min(155, Math.round(98 + flute + grain)));
    const g = Math.max(32, Math.min(120, Math.round(72 + flute * 0.8 + grain * 0.7)));
    const b = Math.max(22, Math.min(88, Math.round(48 + flute * 0.55 + grain * 0.5)));
    oakCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    oakCtx.fillRect(x, 0, 1, 512);
  }
  const oakAlbedo = new THREE.CanvasTexture(oakC);
  oakAlbedo.colorSpace = THREE.SRGBColorSpace;
  oakAlbedo.wrapS = THREE.RepeatWrapping;
  oakAlbedo.wrapT = THREE.RepeatWrapping;
  oakAlbedo.repeat.set(2, 1);
  oakAlbedo.anisotropy = aniso;

  // 4. Pleated Velvet Bump
  const [velvetC, velvetCtx] = createCanvas(256, 256);
  for (let x = 0; x < 256; x++) {
    const v = Math.round(128 + Math.sin((x / 256) * Math.PI * 16) * 105);
    velvetCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    velvetCtx.fillRect(x, 0, 1, 256);
  }
  const velvetBump = new THREE.CanvasTexture(velvetC);
  velvetBump.wrapS = THREE.RepeatWrapping;
  velvetBump.wrapT = THREE.RepeatWrapping;
  velvetBump.repeat.set(3, 1);
  velvetBump.anisotropy = aniso;

  // 5. Soft Grounded Contact Shadow
  const [shadowC, shadowCtx] = createCanvas(256, 256);
  const sg = shadowCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  sg.addColorStop(0, "rgba(0, 0, 0, 0.78)");
  sg.addColorStop(0.45, "rgba(0, 0, 0, 0.42)");
  sg.addColorStop(0.8, "rgba(0, 0, 0, 0.1)");
  sg.addColorStop(1, "rgba(0, 0, 0, 0)");
  shadowCtx.fillStyle = sg;
  shadowCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowC);

  // 6. Soft Bokeh Dust Sprite
  const [bokehC, bokehCtx] = createCanvas(128, 128);
  const bg = bokehCtx.createRadialGradient(64, 64, 2, 64, 64, 60);
  bg.addColorStop(0, "rgba(255, 250, 240, 1)");
  bg.addColorStop(0.32, "rgba(255, 242, 220, 0.65)");
  bg.addColorStop(0.7, "rgba(210, 224, 255, 0.15)");
  bg.addColorStop(1, "rgba(0, 0, 0, 0)");
  bokehCtx.fillStyle = bg;
  bokehCtx.fillRect(0, 0, 128, 128);
  const bokehDot = new THREE.CanvasTexture(bokehC);

  return {
    brushedMetalAlbedo,
    brushedMetalRoughness,
    brushedMetalBump,
    basaltAlbedo,
    basaltRoughness,
    oakAlbedo,
    velvetBump,
    contactShadow,
    bokehDot,
    dispose: () => {
      brushedMetalAlbedo.dispose();
      brushedMetalRoughness.dispose();
      brushedMetalBump.dispose();
      basaltAlbedo.dispose();
      basaltRoughness.dispose();
      oakAlbedo.dispose();
      velvetBump.dispose();
      contactShadow.dispose();
      bokehDot.dispose();
    },
  };
}

function createVolumetricBeam(
  topRadius: number,
  bottomRadius: number,
  height: number,
  colorHex: string,
  opacity: number
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geo = new THREE.CylinderGeometry(
    topRadius,
    bottomRadius,
    height,
    40,
    1,
    true
  );
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uPulse: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(vNormalDir, vViewDir)), 1.65);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float alpha = edge * verticalFade * (uOpacity + uPulse * 0.08);
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, material: mat };
}

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

function addContactShadow(
  group: THREE.Group,
  textures: ProceduralPbrTextures,
  y: number,
  radius: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y + 0.012;
  group.add(mesh);
  return mesh;
}

export function buildCinemaVenue(
  venueId: CinemaVenueId,
  textures: ProceduralPbrTextures,
  isSoftwareGl: boolean
): CinemaVenueInstance {
  const group = new THREE.Group();
  const dynamicBeams: THREE.ShaderMaterial[] = [];
  const dynamicEmissives: Array<{ mat: THREE.MeshStandardMaterial; base: number }> = [];
  const dynamicPointLights: Array<{ light: THREE.PointLight; base: number }> = [];
  let contactShadowMesh: THREE.Mesh | null = null;

  let backgroundHex = "#0b0d12";
  let fogColorHex = "#0c0e14";
  let fogDensityBase = 0.036;
  let ambientIntensity = 0.42;
  let hemiSkyHex = "#cbd5e1";
  let hemiGroundHex = "#1e1b18";

  if (venueId === "obsidian_gallery") {
    backgroundHex = "#0b0d11";
    fogColorHex = "#0d1016";
    fogDensityBase = 0.032;
    ambientIntensity = 0.44;
    hemiSkyHex = "#e2e8f0";
    hemiGroundHex = "#1b1d22";

    const plinthMat = new THREE.MeshStandardMaterial({
      color: "#2c3038",
      map: textures.basaltAlbedo,
      roughnessMap: textures.basaltRoughness,
      roughness: 0.62,
      metalness: 0.14,
    });
    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(3.35, 3.55, 0.56, 64),
      plinthMat
    );
    plinthTop.position.y = -2.52;
    plinthTop.receiveShadow = !isSoftwareGl;
    group.add(plinthTop);

    const collarMat = new THREE.MeshStandardMaterial({
      color: "#b48d59",
      map: textures.brushedMetalAlbedo,
      roughness: 0.28,
      metalness: 0.9,
    });
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(3.38, 0.025, 16, 80),
      collarMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -2.24;
    group.add(collar);

    const floorMat = new THREE.MeshStandardMaterial({
      color: "#1b1e24",
      map: textures.basaltAlbedo,
      roughnessMap: textures.basaltRoughness,
      roughness: 0.72,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.8;
    floor.receiveShadow = !isSoftwareGl;
    group.add(floor);

    contactShadowMesh = addContactShadow(group, textures, -2.24, 2.35);

    const wallMat = new THREE.MeshStandardMaterial({
      color: "#2a2e36",
      map: textures.basaltAlbedo,
      roughnessMap: textures.basaltRoughness,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.BackSide,
    });
    const apse = new THREE.Mesh(
      new THREE.CylinderGeometry(14.5, 14.5, 13, 48, 1, true),
      wallMat
    );
    apse.position.y = 3.6;
    group.add(apse);

    const pierMat = new THREE.MeshStandardMaterial({
      color: "#232730",
      map: textures.basaltAlbedo,
      roughness: 0.78,
      metalness: 0.08,
    });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.5, 1.35), pierMat);
      pier.position.set(Math.cos(angle) * 13.6, 2.8, Math.sin(angle) * 13.6);
      pier.lookAt(0, 2.8, 0);
      group.add(pier);
    }

    const ceilingRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.16, 16, 48),
      collarMat
    );
    ceilingRing.rotation.x = Math.PI / 2;
    ceilingRing.position.y = 6.2;
    group.add(ceilingRing);

    const oculusGlowMat = new THREE.MeshStandardMaterial({
      color: "#fff8ec",
      emissive: "#fff1d6",
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const oculusLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 0.12, 24),
      oculusGlowMat
    );
    oculusLens.position.set(-1.35, 6.25, -0.8);
    group.add(oculusLens);
    dynamicEmissives.push({ mat: oculusGlowMat, base: 1.55 });

    const beam = createVolumetricBeam(1.25, 3.8, 9.0, "#ede5d8", 0.11);
    beam.mesh.position.set(0, 2.0, 0);
    group.add(beam.mesh);
    dynamicBeams.push(beam.material);
  } else if (venueId === "opera_house") {
    backgroundHex = "#12090c";
    fogColorHex = "#180b10";
    fogDensityBase = 0.032;
    ambientIntensity = 0.48;
    hemiSkyHex = "#ffd8a8";
    hemiGroundHex = "#2d1218";

    const stageMat = new THREE.MeshStandardMaterial({
      color: "#221614",
      map: textures.oakAlbedo,
      roughness: 0.42,
      metalness: 0.15,
    });
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.9, 0.55, 64),
      stageMat
    );
    stage.position.y = -2.52;
    stage.receiveShadow = !isSoftwareGl;
    group.add(stage);

    contactShadowMesh = addContactShadow(group, textures, -2.24, 2.45);

    const goldMat = new THREE.MeshStandardMaterial({
      color: "#d4a85a",
      map: textures.brushedMetalAlbedo,
      roughness: 0.26,
      metalness: 0.92,
    });
    const stageTrim = new THREE.Mesh(
      new THREE.TorusGeometry(5.62, 0.045, 16, 72),
      goldMat
    );
    stageTrim.rotation.x = Math.PI / 2;
    stageTrim.position.y = -2.25;
    group.add(stageTrim);

    const velvetMat = new THREE.MeshStandardMaterial({
      color: "#5c121e",
      bumpMap: textures.velvetBump,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    const tierHeights = [-0.4, 2.1, 4.6];
    for (let t = 0; t < tierHeights.length; t++) {
      const y = tierHeights[t];
      const radius = 11.4 + t * 0.45;
      const tierFace = new THREE.Mesh(
        new THREE.CylinderGeometry(
          radius,
          radius,
          1.15,
          48,
          1,
          true,
          Math.PI * 0.65,
          Math.PI * 1.7
        ),
        velvetMat
      );
      tierFace.position.y = y;
      group.add(tierFace);

      const rail = new THREE.Mesh(
        new THREE.TorusGeometry(radius - 0.08, 0.075, 12, 56, Math.PI * 1.7),
        goldMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.rotation.z = Math.PI * 0.15;
      rail.position.y = y + 0.58;
      group.add(rail);

      const sconceMat = new THREE.MeshStandardMaterial({
        color: "#ffe4b5",
        emissive: "#ffb85c",
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      dynamicEmissives.push({ mat: sconceMat, base: 1.45 });
      for (let s = 0; s < 9; s++) {
        const a = Math.PI * 0.72 + (s / 8) * Math.PI * 1.56;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), sconceMat);
        orb.position.set(Math.sin(a) * (radius - 0.2), y + 0.15, Math.cos(a) * (radius - 0.2));
        group.add(orb);
      }
    }

    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.15, 10.5, 24, 1, false),
        velvetMat
      );
      drape.position.set(side * 6.4, 2.6, -2.8);
      drape.scale.set(0.65, 1, 1.3);
      group.add(drape);
    }

    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.09, 16, 48),
      goldMat
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 5.6;
    group.add(crown);

    const warmLight = new THREE.PointLight("#ffbd6b", 12, 26, 1.5);
    warmLight.position.set(0, 5.2, 2.2);
    group.add(warmLight);
    dynamicPointLights.push({ light: warmLight, base: 12 });

    const beam = createVolumetricBeam(1.6, 4.4, 8.8, "#f7c988", 0.12);
    beam.mesh.position.set(0, 1.9, 0);
    group.add(beam.mesh);
    dynamicBeams.push(beam.material);
  } else if (venueId === "grand_theater") {
    backgroundHex = "#08090d";
    fogColorHex = "#0b0d13";
    fogDensityBase = 0.036;
    ambientIntensity = 0.36;
    hemiSkyHex = "#cbd5e1";
    hemiGroundHex = "#171412";

    const deckMat = new THREE.MeshStandardMaterial({
      color: "#27201b",
      map: textures.oakAlbedo,
      roughness: 0.65,
      metalness: 0.08,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 16), deckMat);
    deck.position.y = -2.5;
    deck.receiveShadow = !isSoftwareGl;
    group.add(deck);

    contactShadowMesh = addContactShadow(group, textures, -2.25, 2.4);

    const curtainMat = new THREE.MeshStandardMaterial({
      color: "#151821",
      bumpMap: textures.velvetBump,
      bumpScale: 0.1,
      roughness: 0.92,
      metalness: 0.02,
    });
    const legDepths = [-1.5, -4.5, -7.5];
    for (let i = 0; i < legDepths.length; i++) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 10.5, 0.35),
          curtainMat
        );
        leg.position.set(side * (5.8 - i * 0.45), 2.7, legDepths[i]);
        group.add(leg);
      }
    }

    const trussMat = new THREE.MeshStandardMaterial({
      color: "#2c313c",
      roughness: 0.45,
      metalness: 0.82,
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 12.4, 12), trussMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 5.2, 2.6);
    group.add(bar);

    const lampLensMat = new THREE.MeshStandardMaterial({
      color: "#fff7e6",
      emissive: "#ffe4b5",
      emissiveIntensity: 1.8,
      roughness: 0.15,
    });
    dynamicEmissives.push({ mat: lampLensMat, base: 1.75 });
    for (const x of [-3.4, -1.2, 1.2, 3.4]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.46, 16), trussMat);
      can.position.set(x, 4.95, 2.6);
      can.lookAt(0, 0, 0);
      can.rotateX(Math.PI / 2);
      group.add(can);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), lampLensMat);
      lens.position.set(x, 4.82, 2.45);
      lens.lookAt(0, 0, 0);
      group.add(lens);
    }

    const leftBeam = createVolumetricBeam(0.65, 3.2, 10.2, "#f3e3cc", 0.12);
    leftBeam.mesh.position.set(-2.2, 1.8, 0.8);
    leftBeam.mesh.rotation.z = -0.34;
    group.add(leftBeam.mesh);
    dynamicBeams.push(leftBeam.material);

    const rightBeam = createVolumetricBeam(0.65, 3.2, 10.2, "#9ec5e6", 0.09);
    rightBeam.mesh.position.set(2.3, 1.8, -0.6);
    rightBeam.mesh.rotation.z = 0.34;
    group.add(rightBeam.mesh);
    dynamicBeams.push(rightBeam.material);
  } else if (venueId === "autumn_park") {
    backgroundHex = "#101820";
    fogColorHex = "#18222a";
    fogDensityBase = 0.026;
    ambientIntensity = 0.56;
    hemiSkyHex = "#e2b887";
    hemiGroundHex = "#1a241f";

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color("#0e1726") },
        uHorizon: { value: new THREE.Color("#4a362c") },
        uGlow: { value: new THREE.Color("#d9934c") },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        varying vec3 vWorldPos;
        void main() {
          vec3 d = normalize(vWorldPos);
          float h = clamp(d.y * 1.4 + 0.15, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.72));
          float sunsetBand = exp(-abs(d.y - 0.03) * 9.0) * max(0.0, -d.z * 0.65 + 0.35);
          col += uGlow * sunsetBand * 0.42;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 24), skyMat);
    group.add(skyDome);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: "#363b3e",
      map: textures.basaltAlbedo,
      roughness: 0.78,
      metalness: 0.08,
    });
    const terrace = new THREE.Mesh(
      new THREE.CylinderGeometry(4.8, 5.1, 0.55, 64),
      stoneMat
    );
    terrace.position.y = -2.52;
    terrace.receiveShadow = !isSoftwareGl;
    group.add(terrace);

    contactShadowMesh = addContactShadow(group, textures, -2.24, 2.35);

    const parkGround = new THREE.Mesh(
      new THREE.CircleGeometry(36, 48),
      new THREE.MeshStandardMaterial({
        color: "#16211c",
        roughness: 0.95,
        metalness: 0.02,
      })
    );
    parkGround.rotation.x = -Math.PI / 2;
    parkGround.position.y = -2.8;
    group.add(parkGround);

    const ironMat = new THREE.MeshStandardMaterial({
      color: "#1d2226",
      roughness: 0.45,
      metalness: 0.85,
    });
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: "#ffe8b6",
      emissive: "#f5a542",
      emissiveIntensity: 2.1,
      roughness: 0.18,
    });
    dynamicEmissives.push({ mat: lanternGlassMat, base: 2.0 });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const lx = Math.cos(a) * 5.6;
      const lz = Math.sin(a) * 5.6;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.085, 3.6, 10),
        ironMat
      );
      post.position.set(lx, -0.95, lz);
      group.add(post);

      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 14, 14),
        lanternGlassMat
      );
      globe.position.set(lx, 0.95, lz);
      group.add(globe);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 8), ironMat);
      cap.position.set(lx, 1.18, lz);
      group.add(cap);
    }

    const treeMat = new THREE.MeshStandardMaterial({
      color: "#192420",
      roughness: 0.92,
      metalness: 0.02,
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: "#2a221d",
      roughness: 0.9,
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.18;
      const dist = 10.5 + (i % 3) * 2.8;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      const h = 5.4 + (i % 4) * 1.4;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, h * 0.45, 8),
        trunkMat
      );
      trunk.position.set(tx, -2.8 + h * 0.22, tz);
      group.add(trunk);

      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1.45 + (i % 3) * 0.35, h * 0.78, 9),
        treeMat
      );
      foliage.position.set(tx, -2.8 + h * 0.65, tz);
      group.add(foliage);
    }

    const lanternFill = new THREE.PointLight("#f5a94c", 9, 24, 1.4);
    lanternFill.position.set(3.8, 1.5, 3.8);
    group.add(lanternFill);
    dynamicPointLights.push({ light: lanternFill, base: 9 });
  } else if (venueId === "midnight_nightclub") {
    backgroundHex = "#060a14";
    fogColorHex = "#081020";
    fogDensityBase = 0.038;
    ambientIntensity = 0.38;
    hemiSkyHex = "#60a5fa";
    hemiGroundHex = "#0c1428";

    const clubFloorMat = new THREE.MeshStandardMaterial({
      color: "#0e1526",
      roughness: 0.12,
      metalness: 0.65,
    });
    const clubFloor = new THREE.Mesh(
      new THREE.CircleGeometry(22, 64),
      clubFloorMat
    );
    clubFloor.rotation.x = -Math.PI / 2;
    clubFloor.position.y = -2.32;
    clubFloor.receiveShadow = !isSoftwareGl;
    group.add(clubFloor);

    contactShadowMesh = addContactShadow(group, textures, -2.31, 2.3);

    const neonRingMat = new THREE.MeshStandardMaterial({
      color: "#93c5fd",
      emissive: "#3b82f6",
      emissiveIntensity: 1.55,
      roughness: 0.2,
    });
    dynamicEmissives.push({ mat: neonRingMat, base: 1.45 });
    const stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.65, 0.032, 16, 72),
      neonRingMat
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = -2.29;
    group.add(stageRing);

    const columnMat = new THREE.MeshStandardMaterial({
      color: "#141d33",
      roughness: 0.55,
      metalness: 0.35,
    });
    const stripMat = new THREE.MeshStandardMaterial({
      color: "#bfdbfe",
      emissive: "#2563eb",
      emissiveIntensity: 1.75,
      roughness: 0.15,
    });
    dynamicEmissives.push({ mat: stripMat, base: 1.7 });

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const cx = Math.cos(a) * 11.2;
      const cz = Math.sin(a) * 11.2;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.6, 0.9), columnMat);
      col.position.set(cx, 2.4, cz);
      col.lookAt(0, 2.4, 0);
      group.add(col);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.6, 0.08), stripMat);
      strip.position.set(Math.cos(a) * 10.65, 2.1, Math.sin(a) * 10.65);
      group.add(strip);
    }

    const clubAccent = new THREE.PointLight("#4f86f7", 14, 24, 1.5);
    clubAccent.position.set(-4.2, 2.6, -4.5);
    group.add(clubAccent);
    dynamicPointLights.push({ light: clubAccent, base: 14 });

    const beam = createVolumetricBeam(1.0, 3.6, 8.8, "#60a5fa", 0.13);
    beam.mesh.position.set(0, 1.9, 0);
    group.add(beam.mesh);
    dynamicBeams.push(beam.material);
  } else {
    backgroundHex = "#1a1917";
    fogColorHex = "#24221e";
    fogDensityBase = 0.024;
    ambientIntensity = 0.58;
    hemiSkyHex = "#f5f0e6";
    hemiGroundHex = "#3a3126";

    const recitalFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.45, 64),
      new THREE.MeshStandardMaterial({
        color: "#6b5039",
        map: textures.oakAlbedo,
        roughness: 0.48,
        metalness: 0.08,
      })
    );
    recitalFloor.position.y = -2.48;
    recitalFloor.receiveShadow = !isSoftwareGl;
    group.add(recitalFloor);

    contactShadowMesh = addContactShadow(group, textures, -2.25, 2.3);

    const hallFloor = new THREE.Mesh(
      new THREE.CircleGeometry(24, 48),
      new THREE.MeshStandardMaterial({
        color: "#2b2824",
        map: textures.basaltAlbedo,
        roughness: 0.72,
      })
    );
    hallFloor.rotation.x = -Math.PI / 2;
    hallFloor.position.y = -2.72;
    group.add(hallFloor);

    const stoneColMat = new THREE.MeshStandardMaterial({
      color: "#cfc5b4",
      roughness: 0.75,
      metalness: 0.04,
    });
    const acousticPanelMat = new THREE.MeshStandardMaterial({
      color: "#7a5b40",
      map: textures.oakAlbedo,
      roughness: 0.62,
      metalness: 0.06,
    });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: "#fffcf5",
      emissive: "#efe6d5",
      emissiveIntensity: 1.15,
      roughness: 0.25,
    });
    dynamicEmissives.push({ mat: windowGlowMat, base: 1.15 });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.42, 9.8, 18),
        stoneColMat
      );
      col.position.set(Math.cos(a) * 10.8, 2.1, Math.sin(a) * 10.8);
      group.add(col);

      const midA = a + Math.PI / 8;
      if (i % 2 === 0) {
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 6.2),
          windowGlowMat
        );
        win.position.set(Math.cos(midA) * 11.4, 2.2, Math.sin(midA) * 11.4);
        win.lookAt(0, 2.2, 0);
        group.add(win);
      } else {
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 7.2, 0.25),
          acousticPanelMat
        );
        panel.position.set(Math.cos(midA) * 11.4, 2.0, Math.sin(midA) * 11.4);
        panel.lookAt(0, 2.0, 0);
        group.add(panel);
      }
    }

    const daylightBeam = createVolumetricBeam(1.4, 4.1, 9.6, "#fff4e0", 0.1);
    daylightBeam.mesh.position.set(1.6, 2.0, -0.5);
    daylightBeam.mesh.rotation.z = 0.28;
    group.add(daylightBeam.mesh);
    dynamicBeams.push(daylightBeam.material);
  }

  return {
    id: venueId,
    group,
    backgroundHex,
    fogColorHex,
    fogDensityBase,
    ambientIntensity,
    hemiSkyHex,
    hemiGroundHex,
    update: (
      timeSec: number,
      orchestraEnergy: number,
      voiceEnergy: number,
      catastrophePulse: number
    ) => {
      const breathe = 0.5 + 0.5 * Math.sin(timeSec * 0.9);
      const pulse = Math.min(1.5, orchestraEnergy * 0.75 + voiceEnergy * 0.4 + catastrophePulse * 0.65);

      for (let i = 0; i < dynamicBeams.length; i++) {
        dynamicBeams[i].uniforms.uPulse.value = pulse * 0.65 + breathe * 0.12;
      }
      for (let i = 0; i < dynamicEmissives.length; i++) {
        dynamicEmissives[i].mat.emissiveIntensity =
          dynamicEmissives[i].base * (0.92 + pulse * 0.35 + breathe * 0.08);
      }
      for (let i = 0; i < dynamicPointLights.length; i++) {
        dynamicPointLights[i].light.intensity =
          dynamicPointLights[i].base * (0.88 + orchestraEnergy * 0.55 + catastrophePulse * 0.45);
      }
      if (contactShadowMesh) {
        const s = 1 + Math.sin(timeSec * 1.15) * 0.03 + orchestraEnergy * 0.06;
        contactShadowMesh.scale.set(s, s, 1);
      }
    },
    dispose: () => {
      disposeGroup(group);
    },
  };
}
