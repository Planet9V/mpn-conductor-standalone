import * as THREE from "three";
import type { SculptureMaterialId } from "./cinema-director-types";
import type { ProceduralPbrTextures } from "./cinema-venues-3d";

export interface SculptureReactiveInput {
  timeSec: number;
  voiceEnergy: number;
  orchestraEnergy: number;
  bassEnergy: number;
  midEnergy: number;
  trebleEnergy: number;
  catastrophePulse: number;
  trauma: number;
  entropy: number;
  rsiReal: number;
  rsiSymbolic: number;
  rsiImaginary: number;
  sculptureScale: number;
  foldComplexity: number;
  overlayFilamentIntensity: number;
  voiceReactivity: number;
  orchestraReactivity: number;
  catastropheResponse: number;
}

export interface CinemaSculptureInstance {
  group: THREE.Group;
  setMaterialPreset: (preset: SculptureMaterialId) => void;
  update: (input: SculptureReactiveInput) => void;
  dispose: () => void;
}

interface MaterialPalette {
  metalColor: string;
  metalRoughness: number;
  metalness: number;
  clearcoat: number;
  glassColor: string;
  glassAttenuation: string;
  glassOpacityFallback: number;
  filamentCoreHex: string;
  filamentEdgeHex: string;
  ribbonHex: string;
  particleHex: string;
}

const MATERIAL_PALETTES: Record<SculptureMaterialId, MaterialPalette> = {
  brushed_bronze_obsidian: {
    metalColor: "#cfa876",
    metalRoughness: 0.24,
    metalness: 0.94,
    clearcoat: 0.35,
    glassColor: "#141820",
    glassAttenuation: "#0b0e14",
    glassOpacityFallback: 0.44,
    filamentCoreHex: "#f4f7ff",
    filamentEdgeHex: "#9db4d4",
    ribbonHex: "#e6c596",
    particleHex: "#f2dec0",
  },
  smoked_crystal: {
    metalColor: "#d6dee8",
    metalRoughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.5,
    glassColor: "#1d2738",
    glassAttenuation: "#131c2b",
    glassOpacityFallback: 0.38,
    filamentCoreHex: "#f0f9ff",
    filamentEdgeHex: "#7dd3fc",
    ribbonHex: "#cbd5e1",
    particleHex: "#e2e8f0",
  },
  celestial_gold: {
    metalColor: "#e6be6c",
    metalRoughness: 0.22,
    metalness: 0.96,
    clearcoat: 0.4,
    glassColor: "#26180d",
    glassAttenuation: "#1a0f08",
    glassOpacityFallback: 0.45,
    filamentCoreHex: "#fff7e0",
    filamentEdgeHex: "#f5b864",
    ribbonHex: "#fcd38d",
    particleHex: "#fde6a6",
  },
  liquid_mercury: {
    metalColor: "#e8edf5",
    metalRoughness: 0.1,
    metalness: 0.98,
    clearcoat: 0.85,
    glassColor: "#0e172a",
    glassAttenuation: "#091020",
    glassOpacityFallback: 0.42,
    filamentCoreHex: "#e0f2fe",
    filamentEdgeHex: "#60a5fa",
    ribbonHex: "#93c5fd",
    particleHex: "#bae6fd",
  },
};

function createThomFoldRibbonGeometry(
  radiusX: number,
  radiusY: number,
  radiusZ: number,
  ribbonHalfWidth: number,
  ribbonThickness: number,
  twistTurns: number,
  lobePhase: number,
  uSegments = 160,
  vSegments = 16
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const upRef = new THREE.Vector3(0, 1, 0);
  const altUp = new THREE.Vector3(1, 0, 0);

  const evalCurve = (u: number, out: THREE.Vector3) => {
    const a = u * Math.PI * 2;
    const x =
      radiusX *
      (Math.cos(a + lobePhase) + 0.34 * Math.cos(2 * a - lobePhase * 0.6));
    const y =
      radiusY *
      (Math.sin(a + lobePhase) * 0.92 + 0.36 * Math.sin(3 * a + lobePhase));
    const z =
      radiusZ *
      (Math.sin(2 * a + lobePhase * 0.8) * 0.78 + 0.25 * Math.cos(a * 3));
    out.set(x, y, z);
  };

  for (let i = 0; i <= uSegments; i++) {
    const u = i / uSegments;
    const uNext = (i + 0.35) / uSegments;
    evalCurve(u, p);
    evalCurve(uNext, pNext);
    tangent.subVectors(pNext, p).normalize();

    const ref = Math.abs(tangent.dot(upRef)) > 0.92 ? altUp : upRef;
    normal.crossVectors(tangent, ref).normalize();
    binormal.crossVectors(tangent, normal).normalize();

    const twist = u * Math.PI * 2 * twistTurns + Math.sin(u * Math.PI * 4) * 0.45;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    const widthScale = 0.74 + 0.42 * Math.sin(u * Math.PI * 4 + lobePhase);
    const hw = ribbonHalfWidth * widthScale;

    for (let j = 0; j <= vSegments; j++) {
      const v = j / vSegments;
      const theta = v * Math.PI * 2;
      const localW = Math.cos(theta) * hw;
      const localThick = Math.sin(theta) * ribbonThickness;

      const rx = localW * cosT - localThick * sinT;
      const ry = localW * sinT + localThick * cosT;

      const vx = p.x + normal.x * rx + binormal.x * ry;
      const vy = p.y + normal.y * rx + binormal.y * ry;
      const vz = p.z + normal.z * rx + binormal.z * ry;

      positions.push(vx, vy, vz);
      uvs.push(u * 4.0, v);
    }
  }

  const ringStride = vSegments + 1;
  for (let i = 0; i < uSegments; i++) {
    for (let j = 0; j < vSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createObsidianGlassShellGeometry(
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  phase: number
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.0, 56, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const theta = Math.atan2(v.z, v.x);
    const phi = Math.acos(Math.max(-1, Math.min(1, v.y)));

    const pinch =
      1.0 +
      0.24 * Math.sin(theta * 2.0 + phase) * Math.sin(phi) +
      0.16 * Math.cos(phi * 3.0 - phase * 0.7);
    const twistAngle = v.y * 0.65 + phase * 0.3;
    const x0 = v.x * scaleX * pinch;
    const z0 = v.z * scaleZ * pinch;

    const rx = x0 * Math.cos(twistAngle) - z0 * Math.sin(twistAngle);
    const rz = x0 * Math.sin(twistAngle) + z0 * Math.cos(twistAngle);
    const ry = v.y * scaleY * (0.92 + 0.14 * Math.cos(theta * 3.0));

    pos.setXYZ(i, rx, ry, rz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createCinemaSculpture(
  initialPreset: SculptureMaterialId,
  textures: ProceduralPbrTextures,
  isSoftwareGl: boolean
): CinemaSculptureInstance {
  const group = new THREE.Group();
  const sculpturePivot = new THREE.Group();
  group.add(sculpturePivot);

  const palette = MATERIAL_PALETTES[initialPreset];

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.metalColor),
    map: textures.brushedMetalAlbedo,
    roughnessMap: textures.brushedMetalRoughness,
    bumpMap: textures.brushedMetalBump,
    bumpScale: 0.018,
    roughness: palette.metalRoughness,
    metalness: palette.metalness,
    clearcoat: palette.clearcoat,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.55,
  });

  const primaryRibbonGeo = createThomFoldRibbonGeometry(
    1.45,
    1.18,
    0.92,
    0.42,
    0.055,
    1.5,
    0.25,
    160,
    16
  );
  const primaryRibbon = new THREE.Mesh(primaryRibbonGeo, metalMat);
  primaryRibbon.castShadow = !isSoftwareGl;
  primaryRibbon.receiveShadow = !isSoftwareGl;
  sculpturePivot.add(primaryRibbon);

  const secondaryRibbonGeo = createThomFoldRibbonGeometry(
    1.18,
    1.34,
    1.04,
    0.32,
    0.045,
    -1.0,
    1.95,
    144,
    14
  );
  const secondaryRibbon = new THREE.Mesh(secondaryRibbonGeo, metalMat);
  secondaryRibbon.castShadow = !isSoftwareGl;
  secondaryRibbon.receiveShadow = !isSoftwareGl;
  sculpturePivot.add(secondaryRibbon);

  const wireMat = new THREE.MeshStandardMaterial({
    color: "#c8cbd0",
    roughness: 0.25,
    metalness: 0.9,
  });
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 5.2, 8),
    wireMat
  );
  wire.position.set(0, 4.15, 0);
  group.add(wire);

  const clasp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.042, 0.14, 12),
    metalMat
  );
  clasp.position.set(0, 1.56, 0);
  sculpturePivot.add(clasp);

  const glassMat: THREE.MeshPhysicalMaterial = isSoftwareGl
    ? new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(palette.glassColor),
        roughness: 0.07,
        metalness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: palette.glassOpacityFallback,
        depthWrite: false,
        envMapIntensity: 1.7,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(palette.glassColor),
        roughness: 0.06,
        metalness: 0.08,
        transmission: 0.68,
        thickness: 1.35,
        ior: 1.52,
        attenuationColor: new THREE.Color(palette.glassAttenuation),
        attenuationDistance: 1.4,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.85,
      });

  const glassShellA = new THREE.Mesh(
    createObsidianGlassShellGeometry(1.16, 0.94, 0.86, 0.3),
    glassMat
  );
  sculpturePivot.add(glassShellA);

  const glassShellB = new THREE.Mesh(
    createObsidianGlassShellGeometry(0.84, 0.72, 1.02, 2.2),
    glassMat
  );
  glassShellB.position.set(0.28, -0.1, 0.12);
  sculpturePivot.add(glassShellB);

  const makeRsiRing = (hex: string, radius: number, rotX: number, rotY: number) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.88,
      transparent: true,
      opacity: 0.72,
    });
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.014, 12, 96),
      mat
    );
    mesh.rotation.set(rotX, rotY, 0);
    sculpturePivot.add(mesh);
    return { mesh, mat };
  };

  const ringReal = makeRsiRing("#e07a6e", 2.08, 0.58, 0.3);
  const ringSymbolic = makeRsiRing("#7aa9e0", 2.18, -0.62, 0.95);
  const ringImaginary = makeRsiRing("#e3c58a", 2.12, 1.15, -0.55);

  const FILAMENT_COUNT = 16;
  const FILAMENT_POINTS = 110;
  const filamentUniforms = {
    uTime: { value: 0 },
    uVoiceEnergy: { value: 0.18 },
    uOrchestraEnergy: { value: 0.15 },
    uIntensity: { value: 1.15 },
    uFoldComplexity: { value: 1.0 },
    uCatastrophe: { value: 0.0 },
    uColorCore: { value: new THREE.Color(palette.filamentCoreHex) },
    uColorEdge: { value: new THREE.Color(palette.filamentEdgeHex) },
  };

  const filamentMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: filamentUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uVoiceEnergy;
      uniform float uOrchestraEnergy;
      uniform float uFoldComplexity;
      uniform float uCatastrophe;
      attribute float aStrand;
      attribute float aProgress;
      varying float vProgress;
      varying float vStrand;
      varying float vAmp;

      void main() {
        vProgress = aProgress;
        vStrand = aStrand;

        float x = (aProgress - 0.5) * 3.15;
        float envelope = sin(aProgress * 3.14159265);
        float strandCentered = (aStrand - 0.5) * 2.0;

        float freq1 = 3.2 + uFoldComplexity * 2.2 + aStrand * 1.4;
        float freq2 = 6.5 + uFoldComplexity * 3.1;
        float speed = 1.85 + uVoiceEnergy * 3.8 + uCatastrophe * 2.5;

        float waveY =
          sin(x * freq1 + uTime * speed + aStrand * 3.4) * (0.14 + uVoiceEnergy * 0.42) +
          cos(x * freq2 - uTime * (speed * 0.72) + aStrand * 5.2) * (0.06 + uVoiceEnergy * 0.24) +
          strandCentered * 0.22 * (0.45 + 0.55 * cos(x * 1.8 + uTime * 0.9));

        float waveZ =
          cos(x * (freq1 * 0.85) - uTime * (speed * 0.8) + aStrand * 4.1) * (0.12 + uOrchestraEnergy * 0.34) +
          sin(x * 2.6 + uTime * 1.3 + aStrand * 2.1) * 0.11;

        vec3 displaced = vec3(
          x,
          waveY * envelope,
          waveZ * envelope + strandCentered * 0.14 * envelope
        );

        vAmp = clamp(abs(waveY) * 1.8 + uVoiceEnergy * 0.85, 0.0, 1.8);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      uniform float uIntensity;
      uniform float uVoiceEnergy;
      varying float vProgress;
      varying float vStrand;
      varying float vAmp;

      void main() {
        float fadeEnds = smoothstep(0.0, 0.16, vProgress) * smoothstep(1.0, 0.84, vProgress);
        float centerHighlight = 1.0 - abs(vStrand - 0.5) * 1.55;
        vec3 col = mix(uColorEdge, uColorCore, clamp(centerHighlight + vAmp * 0.35, 0.0, 1.0));
        float alpha = fadeEnds * (0.28 + centerHighlight * 0.48 + uVoiceEnergy * 0.42) * uIntensity * 0.78;
        gl_FragColor = vec4(col * (1.15 + uVoiceEnergy * 0.7), clamp(alpha, 0.0, 0.96));
      }
    `,
  });

  const filamentGroup = new THREE.Group();
  sculpturePivot.add(filamentGroup);

  for (let s = 0; s < FILAMENT_COUNT; s++) {
    const strandNorm = s / (FILAMENT_COUNT - 1);
    const positions = new Float32Array(FILAMENT_POINTS * 3);
    const strands = new Float32Array(FILAMENT_POINTS);
    const progress = new Float32Array(FILAMENT_POINTS);

    for (let i = 0; i < FILAMENT_POINTS; i++) {
      const t = i / (FILAMENT_POINTS - 1);
      positions[i * 3] = (t - 0.5) * 3.15;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      strands[i] = strandNorm;
      progress[i] = t;
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    lineGeo.setAttribute("aStrand", new THREE.BufferAttribute(strands, 1));
    lineGeo.setAttribute("aProgress", new THREE.BufferAttribute(progress, 1));
    const line = new THREE.Line(lineGeo, filamentMat);
    filamentGroup.add(line);
  }

  const ORCH_RIBBON_POINTS = 140;
  const orchRibbonUniforms = {
    uTime: { value: 0 },
    uOrchestraEnergy: { value: 0.15 },
    uBass: { value: 0.1 },
    uTreble: { value: 0.1 },
    uIntensity: { value: 1.0 },
    uColor: { value: new THREE.Color(palette.ribbonHex) },
  };
  const orchRibbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: orchRibbonUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uOrchestraEnergy;
      uniform float uBass;
      uniform float uTreble;
      attribute float aAngle;
      attribute float aLayer;
      varying float vFade;

      void main() {
        float ang = aAngle + uTime * (0.28 + aLayer * 0.12);
        float baseR = 2.38 + aLayer * 0.34;
        float r = baseR +
          sin(aAngle * 4.0 + uTime * 2.1 + aLayer * 2.0) * (0.08 + uBass * 0.36) +
          cos(aAngle * 9.0 - uTime * 3.2) * (0.03 + uTreble * 0.22);
        float y =
          sin(aAngle * 2.0 + uTime * 1.15 + aLayer * 3.14) * (0.35 + uOrchestraEnergy * 0.55);
        vec3 pos = vec3(cos(ang) * r, y, sin(ang) * r);
        vFade = 0.55 + 0.45 * sin(aAngle * 3.0 + uTime * 1.4);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOrchestraEnergy;
      uniform float uIntensity;
      varying float vFade;
      void main() {
        float alpha = (0.16 + uOrchestraEnergy * 0.46) * vFade * uIntensity * 0.72;
        gl_FragColor = vec4(uColor * (1.1 + uOrchestraEnergy * 0.8), clamp(alpha, 0.0, 0.85));
      }
    `,
  });

  for (let layer = 0; layer < 3; layer++) {
    const pos = new Float32Array(ORCH_RIBBON_POINTS * 3);
    const angles = new Float32Array(ORCH_RIBBON_POINTS);
    const layers = new Float32Array(ORCH_RIBBON_POINTS);
    for (let i = 0; i < ORCH_RIBBON_POINTS; i++) {
      const a = (i / (ORCH_RIBBON_POINTS - 1)) * Math.PI * 2;
      angles[i] = a;
      layers[i] = layer;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aAngle", new THREE.BufferAttribute(angles, 1));
    geo.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));
    const loopLine = new THREE.LineLoop(geo, orchRibbonMat);
    group.add(loopLine);
  }

  const MOTE_COUNT = 260;
  const moteGeo = new THREE.PlaneGeometry(0.085, 0.085);
  const moteMat = new THREE.MeshBasicMaterial({
    map: textures.bokehDot,
    color: new THREE.Color(palette.particleHex),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(motes);

  const moteAngles = new Float32Array(MOTE_COUNT);
  const moteRadii = new Float32Array(MOTE_COUNT);
  const moteHeights = new Float32Array(MOTE_COUNT);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  const moteScales = new Float32Array(MOTE_COUNT);

  let seed = 91823;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < MOTE_COUNT; i++) {
    moteAngles[i] = nextRand() * Math.PI * 2;
    moteRadii[i] = 1.15 + nextRand() * 4.4;
    moteHeights[i] = -1.9 + nextRand() * 5.2;
    moteSpeeds[i] = 0.08 + nextRand() * 0.24;
    moteScales[i] = 0.45 + nextRand() * 1.15;
  }

  const dummy = new THREE.Object3D();

  const setMaterialPreset = (preset: SculptureMaterialId) => {
    const p = MATERIAL_PALETTES[preset] ?? MATERIAL_PALETTES.brushed_bronze_obsidian;
    metalMat.color.set(p.metalColor);
    metalMat.roughness = p.metalRoughness;
    metalMat.metalness = p.metalness;
    metalMat.clearcoat = p.clearcoat;

    glassMat.color.set(p.glassColor);
    if ("attenuationColor" in glassMat && glassMat.attenuationColor) {
      glassMat.attenuationColor.set(p.glassAttenuation);
    }
    if (isSoftwareGl) {
      glassMat.opacity = p.glassOpacityFallback;
    }

    filamentUniforms.uColorCore.value.set(p.filamentCoreHex);
    filamentUniforms.uColorEdge.value.set(p.filamentEdgeHex);
    orchRibbonUniforms.uColor.value.set(p.ribbonHex);
    moteMat.color.set(p.particleHex);
  };

  const update = (input: SculptureReactiveInput) => {
    const t = input.timeSec;
    const vEnergy = Math.min(2.2, input.voiceEnergy * input.voiceReactivity);
    const oEnergy = Math.min(2.2, input.orchestraEnergy * input.orchestraReactivity);
    const cat = Math.min(2.0, input.catastrophePulse * input.catastropheResponse);

    const hoverY = Math.sin(t * 0.92) * 0.12 + oEnergy * 0.08;
    sculpturePivot.position.y = 0.18 + hoverY;

    const scaleBreath =
      input.sculptureScale *
      (1.0 + oEnergy * 0.065 + input.bassEnergy * 0.045 * input.orchestraReactivity + cat * 0.08);
    sculpturePivot.scale.setScalar(scaleBreath);

    sculpturePivot.rotation.y = t * (0.14 + input.entropy * 0.12) + Math.sin(t * 0.35) * 0.18;
    sculpturePivot.rotation.x = Math.sin(t * 0.55) * 0.09 + cat * 0.14;
    sculpturePivot.rotation.z = Math.cos(t * 0.42) * 0.07;

    const foldFactor = input.foldComplexity;
    secondaryRibbon.rotation.y = Math.sin(t * 0.45) * 0.22 * foldFactor + cat * 0.35;
    secondaryRibbon.rotation.z = Math.cos(t * 0.38) * 0.16 * foldFactor;

    glassShellA.rotation.y = -t * 0.12;
    glassShellB.rotation.x = t * 0.16;
    const glassPulse = 1.0 + vEnergy * 0.05;
    glassShellA.scale.setScalar(glassPulse);

    ringReal.mesh.rotation.z = t * (0.18 + input.rsiReal * 0.4);
    ringReal.mesh.scale.setScalar(0.88 + input.rsiReal * 0.26 + cat * 0.12);
    ringReal.mat.emissiveIntensity = 0.18 + input.rsiReal * 0.55 + cat * 0.85;

    ringSymbolic.mesh.rotation.x = -0.62 + t * (0.14 + input.rsiSymbolic * 0.35);
    ringSymbolic.mesh.scale.setScalar(0.88 + input.rsiSymbolic * 0.26 + oEnergy * 0.07);
    ringSymbolic.mat.emissiveIntensity = 0.18 + input.rsiSymbolic * 0.5 + oEnergy * 0.4;

    ringImaginary.mesh.rotation.y = -0.55 - t * (0.15 + input.rsiImaginary * 0.35);
    ringImaginary.mesh.scale.setScalar(0.88 + input.rsiImaginary * 0.26 + vEnergy * 0.08);
    ringImaginary.mat.emissiveIntensity = 0.18 + input.rsiImaginary * 0.55 + vEnergy * 0.5;

    filamentUniforms.uTime.value = t;
    filamentUniforms.uVoiceEnergy.value = 0.14 + vEnergy * 0.95;
    filamentUniforms.uOrchestraEnergy.value = 0.12 + oEnergy * 0.85;
    filamentUniforms.uIntensity.value = input.overlayFilamentIntensity;
    filamentUniforms.uFoldComplexity.value = foldFactor;
    filamentUniforms.uCatastrophe.value = cat;

    orchRibbonUniforms.uTime.value = t;
    orchRibbonUniforms.uOrchestraEnergy.value = 0.1 + oEnergy * 0.95;
    orchRibbonUniforms.uBass.value = input.bassEnergy * input.orchestraReactivity;
    orchRibbonUniforms.uTreble.value = input.trebleEnergy * input.orchestraReactivity;
    orchRibbonUniforms.uIntensity.value = input.overlayFilamentIntensity;

    moteMat.opacity = Math.min(
      0.92,
      (0.32 + oEnergy * 0.42 + cat * 0.28) * Math.min(1.4, input.overlayFilamentIntensity)
    );
    const burst = 1.0 + cat * 0.24 + oEnergy * 0.12;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const ang = moteAngles[i] + t * moteSpeeds[i] * (1.0 + oEnergy * 0.9);
      const r = moteRadii[i] * burst;
      const y =
        moteHeights[i] +
        Math.sin(t * (0.65 + moteSpeeds[i] * 2.0) + i) * (0.28 + vEnergy * 0.18);
      dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      dummy.rotation.set(0, -ang + Math.PI / 2, t * 0.4);
      const s = moteScales[i] * (0.75 + oEnergy * 0.65 + cat * 0.5);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    setMaterialPreset,
    update,
    dispose: () => {
      group.traverse((obj) => {
        const anyObj = obj as THREE.Mesh;
        if (anyObj.geometry) anyObj.geometry.dispose();
        if (anyObj.material) {
          if (Array.isArray(anyObj.material)) {
            anyObj.material.forEach((m) => m.dispose());
          } else {
            anyObj.material.dispose();
          }
        }
      });
    },
  };
}
