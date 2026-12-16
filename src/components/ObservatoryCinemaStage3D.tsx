"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  getLookPresetSpec,
  getVenueSpec,
  type CinemaDirectorConfig,
} from "@/lib/cinema-director-types";
import {
  buildCinemaVenue,
  createProceduralPbrTextures,
  type CinemaVenueInstance,
  type ProceduralPbrTextures,
} from "@/lib/cinema-venues-3d";
import {
  createCinemaSculpture,
  type CinemaSculptureInstance,
} from "@/lib/cinema-sculpture-3d";
import {
  drawCinemaFramingOverlay,
  resolveActiveSubtitleCue,
  type CinemaSubtitleCue,
} from "@/lib/cinema-compositor";

export interface CinemaAudioFrame {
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
  currentTimeSec: number;
  durationSec: number;
  isPlaying: boolean;
}

export interface CinemaStage3DHandle {
  getWebGLCanvas: () => HTMLCanvasElement | null;
  renderSyncFrame: () => void;
  capturePosterDataUrl: (width?: number, height?: number) => string | null;
}

interface ObservatoryCinemaStage3DProps {
  config: CinemaDirectorConfig;
  audioFrameRef: React.MutableRefObject<CinemaAudioFrame>;
  playTitle: string;
  author: string;
  sceneLabel: string;
  presetName?: string;
  castNames?: string[];
  subtitleCues: CinemaSubtitleCue[];
  aiPlateDataUrl?: string | null;
  aiCinemaVideoRef?: React.MutableRefObject<HTMLVideoElement | null>;
}

const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uGrain: { value: 0.14 },
    uVignette: { value: 0.45 },
    uTint: { value: new THREE.Vector3(1.0, 0.99, 0.97) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform vec3 uTint;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb * uTint;

      // Subtle cinematic S-curve lift
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);

      // Anamorphic vignette
      vec2 centered = (vUv - 0.5) * vec2(1.22, 1.0);
      float dist = dot(centered, centered);
      float vig = clamp(1.0 - dist * (uVignette * 1.45), 0.22, 1.0);
      col *= vig;

      // 35mm organic luminance grain
      float grain = (rand(vUv * vec2(1420.0, 810.0) + fract(uTime * 13.7)) - 0.5) * uGrain * 0.14;
      col += grain;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|Software|WARP|Mesa/i.test(renderer);
  } catch {
    return false;
  }
}

function afterDraw(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  cb: () => void
): () => void {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    if (timer) clearTimeout(timer);
    cb();
  };

  if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (sync) {
      gl.flush();
      const poll = () => {
        if (cancelled) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          gl.deleteSync(sync);
          finish();
        } else {
          timer = setTimeout(poll, 8);
        }
      };
      timer = setTimeout(poll, 4);
      setTimeout(() => {
        if (!cancelled) {
          gl.deleteSync(sync);
          finish();
        }
      }, 80);
      return () => {
        cancelled = true;
        if (timer) clearTimeout(timer);
      };
    }
  }

  timer = setTimeout(finish, 16);
  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
}

export const ObservatoryCinemaStage3D = forwardRef<
  CinemaStage3DHandle,
  ObservatoryCinemaStage3DProps
>(function ObservatoryCinemaStage3D(
  {
    config,
    audioFrameRef,
    playTitle,
    author,
    sceneLabel,
    presetName,
    castNames,
    subtitleCues,
    aiPlateDataUrl,
    aiCinemaVideoRef,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live props stored in refs so rAF loop never restarts when knobs change
  const configRef = useRef<CinemaDirectorConfig>(config);
  configRef.current = config;

  const metaRef = useRef({
    playTitle,
    author,
    sceneLabel,
    presetName,
    castNames,
    subtitleCues,
  });
  metaRef.current = {
    playTitle,
    author,
    sceneLabel,
    presetName,
    castNames,
    subtitleCues,
  };

  const aiBackdropRef = useRef<{
    plateUrl: string | null | undefined;
    videoRef: React.MutableRefObject<HTMLVideoElement | null> | undefined;
  }>({
    plateUrl: aiPlateDataUrl,
    videoRef: aiCinemaVideoRef,
  });
  aiBackdropRef.current = {
    plateUrl: aiPlateDataUrl,
    videoRef: aiCinemaVideoRef,
  };

  // Manual pointer orbit & two-finger pinch-to-zoom offsets
  const pointerOrbitRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    yawOffset: 0,
    pitchOffset: 0,
    targetYaw: 0,
    targetPitch: 0,
    zoomScale: 1,
    targetZoomScale: 1,
    lastPinchDist: 0,
    activePointers: new Map<number, { x: number; y: number }>(),
  });

  // Imperative render hook populated inside Three.js lifecycle
  const renderOnceRef = useRef<(() => void) | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      getWebGLCanvas: () => webglCanvasRef.current,
      renderSyncFrame: () => {
        renderOnceRef.current?.();
      },
      capturePosterDataUrl: (width = 640, height = 360) => {
        renderOnceRef.current?.();
        const glCanvas = webglCanvasRef.current;
        if (!glCanvas) return null;
        const out = document.createElement("canvas");
        out.width = width;
        out.height = height;
        const ctx = out.getContext("2d");
        if (!ctx) return null;
        ctx.fillStyle = "#040507";
        ctx.fillRect(0, 0, width, height);
        const srcAspect = (glCanvas.width || width) / (glCanvas.height || height);
        const dstAspect = width / height;
        let dw = width;
        let dh = height;
        let dx = 0;
        let dy = 0;
        if (srcAspect > dstAspect) {
          dh = height;
          dw = height * srcAspect;
          dx = (width - dw) * 0.5;
        } else {
          dw = width;
          dh = width / srcAspect;
          dy = (height - dh) * 0.5;
        }
        ctx.drawImage(glCanvas, dx, dy, dw, dh);
        const frame = audioFrameRef.current;
        const venueSpec = getVenueSpec(configRef.current.venueId);
        drawCinemaFramingOverlay(ctx, width, height, configRef.current, {
          playTitle: metaRef.current.playTitle,
          author: metaRef.current.author,
          sceneLabel: metaRef.current.sceneLabel,
          venueLabel: venueSpec.label,
          presetName: metaRef.current.presetName,
          castNames: metaRef.current.castNames,
          currentTimeSec: frame.currentTimeSec,
          durationSec: frame.durationSec,
          activeCue: resolveActiveSubtitleCue(
            metaRef.current.subtitleCues,
            frame.currentTimeSec
          ),
          isPlaying: false,
        });
        return out.toDataURL("image/jpeg", 0.84);
      },
    }),
    [audioFrameRef]
  );

  // Scene refs updated smoothly by config changes
  const venueContainerRef = useRef<THREE.Group | null>(null);
  const currentVenueRef = useRef<CinemaVenueInstance | null>(null);
  const sculptureRef = useRef<CinemaSculptureInstance | null>(null);
  const texturesRef = useRef<ProceduralPbrTextures | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    rect: THREE.RectAreaLight | null;
  } | null>(null);
  const backdropScreenRef = useRef<{
    mesh: THREE.Mesh;
    material: THREE.MeshBasicMaterial;
    imageTexture: THREE.Texture | null;
    videoTexture: THREE.VideoTexture | null;
    loadedPlateUrl: string | null;
    loadedVideoEl: HTMLVideoElement | null;
  } | null>(null);

  // Mount Three.js renderer + scene once
  useEffect(() => {
    const container = containerRef.current;
    const glCanvas = webglCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!container || !glCanvas || !overlayCanvas) return;

    let disposed = false;
    let rafId = 0;
    let cancelAfterDraw: (() => void) | null = null;

    const renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });

    const glCtx = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(glCtx);
    isSoftwareGlRef.current = isSoftwareGl;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = configRef.current.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      RectAreaLightUniformsLib.init();
    }

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // RoomEnvironment PMREM for authentic brushed-bronze & obsidian reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(configRef.current.fov, 16 / 9, 0.1, 140);
    camera.position.set(0, 1.3, 6.2);

    const textures = createProceduralPbrTextures(
      renderer.capabilities.getMaxAnisotropy()
    );
    texturesRef.current = textures;

    // 3-Point Museum Lighting + Optional Overhead Softbox RectAreaLight
    const hemi = new THREE.HemisphereLight("#d8e2f0", "#1a1815", 0.55);
    scene.add(hemi);

    const key = new THREE.DirectionalLight("#fff5e6", 2.35);
    key.position.set(4.5, 7.2, 5.4);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 24;
      key.shadow.camera.left = -5;
      key.shadow.camera.right = 5;
      key.shadow.camera.top = 5;
      key.shadow.camera.bottom = -5;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const fill = new THREE.DirectionalLight("#8aa8cf", 0.85);
    fill.position.set(-5.8, 2.8, 3.6);
    scene.add(fill);

    const rim = new THREE.DirectionalLight("#f2d4a2", 1.35);
    rim.position.set(-1.5, 4.6, -6.2);
    scene.add(rim);

    let rect: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      rect = new THREE.RectAreaLight("#fff6e8", 3.4, 4.8, 2.6);
      rect.position.set(0, 5.5, 1.2);
      rect.lookAt(0, 1.1, 0);
      scene.add(rect);
    }

    lightsRef.current = { hemi, key, fill, rim, rect };

    // Venue container
    const venueContainer = new THREE.Group();
    venueContainerRef.current = venueContainer;
    scene.add(venueContainer);

    const initialVenue = buildCinemaVenue(
      configRef.current.venueId,
      textures,
      isSoftwareGl
    );
    currentVenueRef.current = initialVenue;
    venueContainer.add(initialVenue.group);
    scene.background = new THREE.Color(initialVenue.backgroundHex);
    scene.fog = new THREE.FogExp2(
      initialVenue.fogColorHex,
      initialVenue.fogDensityBase * configRef.current.fogDensity
    );

    // Curved 3D Cyclorama AI Backdrop Screen behind sculpture (never occludes 3D overlay)
    const cycloramaGeo = new THREE.CylinderGeometry(
      11.5,
      11.5,
      10.8,
      48,
      1,
      true,
      Math.PI * 0.68,
      Math.PI * 0.64
    );
    const cycloramaMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const cycloramaMesh = new THREE.Mesh(cycloramaGeo, cycloramaMat);
    cycloramaMesh.position.set(0, 2.2, 0);
    cycloramaMesh.visible = false;
    scene.add(cycloramaMesh);

    backdropScreenRef.current = {
      mesh: cycloramaMesh,
      material: cycloramaMat,
      imageTexture: null,
      videoTexture: null,
      loadedPlateUrl: null,
      loadedVideoEl: null,
    };

    // Hero kinetic sculpture + mandatory 3D audio-reactive overlay
    const sculpture = createCinemaSculpture(
      configRef.current.materialPreset,
      textures,
      isSoftwareGl
    );
    sculpture.group.position.set(0, 1.18, 0);
    sculptureRef.current = sculpture;
    scene.add(sculpture.group);

    // Post-processing composer (GPU path only; software GL renders direct with ACES)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let gradePass: ShaderPass | null = null;

    const setupSize = () => {
      if (disposed) return;
      const rectBox = container.getBoundingClientRect();
      const w = Math.max(320, Math.round(rectBox.width));
      const h = Math.max(180, Math.round(rectBox.height));
      const isTouchMobile =
        typeof window !== "undefined" &&
        (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768);
      const maxDpr = isTouchMobile ? 1.5 : 2;
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      if (composer) {
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.setSize(w, h);
      }

      overlayCanvas.width = Math.round(w * dpr);
      overlayCanvas.height = Math.round(h * dpr);
    };

    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(1280, 720),
        configRef.current.bloomStrength,
        0.55,
        0.58
      );
      gradePass = new ShaderPass(CinemaGradeShader);
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(gradePass);
      composer.addPass(outputPass);
    }

    setupSize();
    const resizeObserver = new ResizeObserver(() => setupSize());
    resizeObserver.observe(container);

    // WebGL context loss recovery
    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    glCanvas.addEventListener("webglcontextlost", handleContextLost, false);

    // Smooth camera choreography state
    let elapsedSec = 0;
    let lastNowMs = performance.now();
    let reactiveShotIndex = 0;
    let lastCutAtSec = -10;
    const camPosCurrent = new THREE.Vector3(0, 1.35, 6.2);
    const camPosTarget = new THREE.Vector3(0, 1.35, 6.2);
    const camLookTarget = new THREE.Vector3(0, 1.2, 0);

    const renderFrame = (dtSec: number) => {
      const cfg = configRef.current;
      const frame = audioFrameRef.current;
      const look = getLookPresetSpec(cfg.lookPreset);

      elapsedSec += dtSec;
      const motionT = frame.isPlaying ? frame.currentTimeSec : elapsedSec;

      // Sync look lighting & exposure
      renderer.toneMappingExposure = cfg.exposure;
      key.color.set(look.keyColor);
      fill.color.set(look.fillColor);
      rim.color.set(look.rimColor);
      key.intensity = 2.15 + frame.orchestraEnergy * 0.65 * cfg.orchestraReactivity;
      rim.intensity = 1.2 + frame.voiceEnergy * 0.85 * cfg.voiceReactivity;

      if (scene.fog && scene.fog instanceof THREE.FogExp2 && currentVenueRef.current) {
        scene.fog.density =
          currentVenueRef.current.fogDensityBase * Math.max(0.05, cfg.fogDensity);
      }

      if (bloomPass) {
        bloomPass.strength =
          cfg.bloomStrength * (0.9 + frame.catastrophePulse * 0.45 * cfg.catastropheResponse);
      }
      if (gradePass) {
        gradePass.uniforms.uTime.value = elapsedSec;
        gradePass.uniforms.uGrain.value = cfg.filmGrain;
        gradePass.uniforms.uVignette.value = cfg.vignette;
        gradePass.uniforms.uTint.value.set(
          look.tintRgb[0],
          look.tintRgb[1],
          look.tintRgb[2]
        );
      }

      // Sync optional AI cyclorama backdrop behind sculpture (3D overlay remains intact in foreground)
      const screen = backdropScreenRef.current;
      if (screen) {
        const activeVid = aiBackdropRef.current.videoRef?.current ?? null;
        const wantPlate = cfg.backdropMode === "ai_plate_blend" && !!aiBackdropRef.current.plateUrl;
        const wantVideo =
          cfg.backdropMode === "ai_cinema_blend" && !!activeVid;

        if (wantVideo && activeVid) {
          const vid = activeVid;
          if (screen.loadedVideoEl !== vid) {
            if (screen.videoTexture) screen.videoTexture.dispose();
            const vTex = new THREE.VideoTexture(vid);
            vTex.colorSpace = THREE.SRGBColorSpace;
            vTex.minFilter = THREE.LinearFilter;
            vTex.magFilter = THREE.LinearFilter;
            screen.videoTexture = vTex;
            screen.loadedVideoEl = vid;
          }
          screen.material.map = screen.videoTexture;
          screen.material.opacity = cfg.aiBackdropOpacity;
          screen.material.needsUpdate = true;
          screen.mesh.visible = true;
        } else if (wantPlate && aiBackdropRef.current.plateUrl) {
          const url = aiBackdropRef.current.plateUrl;
          if (screen.loadedPlateUrl !== url) {
            screen.loadedPlateUrl = url;
            const loader = new THREE.TextureLoader();
            loader.load(url, (tex) => {
              if (disposed) {
                tex.dispose();
                return;
              }
              tex.colorSpace = THREE.SRGBColorSpace;
              if (screen.imageTexture) screen.imageTexture.dispose();
              screen.imageTexture = tex;
              if (configRef.current.backdropMode === "ai_plate_blend") {
                screen.material.map = tex;
                screen.material.needsUpdate = true;
              }
            });
          }
          if (screen.imageTexture) {
            screen.material.map = screen.imageTexture;
            screen.material.opacity = cfg.aiBackdropOpacity;
            screen.mesh.visible = true;
          }
        } else {
          screen.mesh.visible = false;
        }
      }

      // Update venue & hero sculpture with separated Voice vs Orchestra reactivity
      if (currentVenueRef.current) {
        currentVenueRef.current.update(
          motionT,
          frame.orchestraEnergy * cfg.orchestraReactivity,
          frame.voiceEnergy * cfg.voiceReactivity,
          frame.catastrophePulse * cfg.catastropheResponse
        );
      }

      if (sculptureRef.current) {
        sculptureRef.current.update({
          timeSec: motionT,
          voiceEnergy: frame.voiceEnergy,
          orchestraEnergy: frame.orchestraEnergy,
          bassEnergy: frame.bassEnergy,
          midEnergy: frame.midEnergy,
          trebleEnergy: frame.trebleEnergy,
          catastrophePulse: frame.catastrophePulse,
          trauma: frame.trauma,
          entropy: frame.entropy,
          rsiReal: frame.rsiReal,
          rsiSymbolic: frame.rsiSymbolic,
          rsiImaginary: frame.rsiImaginary,
          sculptureScale: cfg.sculptureScale,
          foldComplexity: cfg.foldComplexity,
          overlayFilamentIntensity: cfg.overlayFilamentIntensity,
          voiceReactivity: cfg.voiceReactivity,
          orchestraReactivity: cfg.orchestraReactivity,
          catastropheResponse: cfg.catastropheResponse,
        });
      }

      // Camera choreography + manual orbit blend
      const ptr = pointerOrbitRef.current;
      ptr.yawOffset += (ptr.targetYaw - ptr.yawOffset) * Math.min(1, dtSec * 6);
      ptr.pitchOffset += (ptr.targetPitch - ptr.pitchOffset) * Math.min(1, dtSec * 6);

      const speed = Math.max(0.15, cfg.cameraSpeed);
      const tCam = motionT * speed;
      const catPeak = frame.catastrophePulse * cfg.catastropheResponse;

      if (cfg.cameraMode === "reactive_cut") {
        const shouldCut =
          (catPeak > 0.58 && elapsedSec - lastCutAtSec > 3.2) ||
          elapsedSec - lastCutAtSec > 8.5;
        if (shouldCut) {
          reactiveShotIndex = (reactiveShotIndex + 1) % 4;
          lastCutAtSec = elapsedSec;
        }
        const shots = [
          new THREE.Vector3(0.2, 1.3, 5.7),
          new THREE.Vector3(4.3, 1.9, 3.8),
          new THREE.Vector3(-4.1, 0.95, 4.1),
          new THREE.Vector3(1.2, 3.3, 4.9),
        ];
        const base = shots[reactiveShotIndex];
        const drift = Math.sin(tCam * 0.45) * 0.55;
        camPosTarget.set(base.x + drift, base.y + Math.cos(tCam * 0.35) * 0.2, base.z);
      } else if (cfg.cameraMode === "proscenium_dolly") {
        const dollyZ = 6.45 - Math.sin(tCam * 0.28) * 1.45 - catPeak * 0.45;
        const swayX = Math.sin(tCam * 0.22) * 0.95;
        camPosTarget.set(swayX, 1.28 + Math.cos(tCam * 0.18) * 0.24, dollyZ);
      } else if (cfg.cameraMode === "crane_sweep") {
        const angle = Math.sin(tCam * 0.24) * 0.95;
        const radius = 5.9 + Math.cos(tCam * 0.18) * 0.7;
        const height = 1.6 + Math.sin(tCam * 0.32) * 1.55;
        camPosTarget.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      } else {
        // museum_orbit
        const angle = tCam * 0.22;
        const radius = 6.05 + Math.sin(tCam * 0.16) * 0.45;
        camPosTarget.set(
          Math.sin(angle) * radius,
          1.32 + Math.sin(tCam * 0.26) * 0.35,
          Math.cos(angle) * radius
        );
      }

      // Smooth pinch-to-zoom & manual drag orbit around sculpture center
      ptr.zoomScale += (ptr.targetZoomScale - ptr.zoomScale) * Math.min(1, dtSec * 8);
      if (
        Math.abs(ptr.yawOffset) > 0.001 ||
        Math.abs(ptr.pitchOffset) > 0.001 ||
        Math.abs(ptr.zoomScale - 1) > 0.001
      ) {
        const rel = camPosTarget.clone().sub(camLookTarget);
        const r = rel.length() * ptr.zoomScale;
        const theta = Math.atan2(rel.x, rel.z) + ptr.yawOffset;
        const phi = Math.max(
          0.35,
          Math.min(
            Math.PI * 0.52,
            Math.acos(Math.max(-1, Math.min(1, rel.y / Math.max(0.001, rel.length())))) +
              ptr.pitchOffset
          )
        );
        camPosTarget.set(
          camLookTarget.x + r * Math.sin(phi) * Math.sin(theta),
          camLookTarget.y + r * Math.cos(phi),
          camLookTarget.z + r * Math.sin(phi) * Math.cos(theta)
        );
      }

      // Shot transition smoothing
      const lerpFactor =
        cfg.shotTransitionStyle === "catastrophe_cut" && catPeak > 0.62
          ? 0.28
          : cfg.shotTransitionStyle === "dramatic_push"
            ? Math.min(1, dtSec * 3.8)
            : Math.min(1, dtSec * 2.1);

      camPosCurrent.lerp(camPosTarget, lerpFactor);
      camera.position.copy(camPosCurrent);

      const targetFov =
        cfg.fov -
        (cfg.shotTransitionStyle === "dramatic_push"
          ? frame.voiceEnergy * cfg.voiceReactivity * 3.2
          : 0);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dtSec * 5);
        camera.updateProjectionMatrix();
      }

      camera.lookAt(camLookTarget);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Synchronized 2D Framing Overlay (letterbox, opening title, live subtitles, closing credits)
      const oCtx = overlayCanvas.getContext("2d");
      if (oCtx) {
        oCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
        const venueSpec = getVenueSpec(cfg.venueId);
        drawCinemaFramingOverlay(
          oCtx,
          overlayCanvas.width,
          overlayCanvas.height,
          cfg,
          {
            playTitle: metaRef.current.playTitle,
            author: metaRef.current.author,
            sceneLabel: metaRef.current.sceneLabel,
            venueLabel: venueSpec.label,
            presetName: metaRef.current.presetName,
            castNames: metaRef.current.castNames,
            currentTimeSec: frame.currentTimeSec,
            durationSec: frame.durationSec,
            activeCue: resolveActiveSubtitleCue(
              metaRef.current.subtitleCues,
              frame.currentTimeSec
            ),
            isPlaying: frame.isPlaying,
          }
        );
      }
    };

    renderOnceRef.current = () => renderFrame(0.016);

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        cancelAfterDraw = afterDraw(glCtx, () => {
          if (!disposed) {
            rafId = requestAnimationFrame(tick);
          }
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastNowMs) / 1000));
      lastNowMs = nowMs;
      renderFrame(dt);
      scheduleNext();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      if (cancelAfterDraw) cancelAfterDraw();
      resizeObserver.disconnect();
      glCanvas.removeEventListener("webglcontextlost", handleContextLost);

      if (currentVenueRef.current) {
        currentVenueRef.current.dispose();
        currentVenueRef.current = null;
      }
      if (sculptureRef.current) {
        sculptureRef.current.dispose();
        sculptureRef.current = null;
      }
      if (backdropScreenRef.current) {
        backdropScreenRef.current.mesh.geometry.dispose();
        backdropScreenRef.current.material.dispose();
        backdropScreenRef.current.imageTexture?.dispose();
        backdropScreenRef.current.videoTexture?.dispose();
        backdropScreenRef.current = null;
      }
      textures.dispose();
      texturesRef.current = null;
      envRT.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [audioFrameRef]);

  // Hot-swap 3D Venue when config.venueId changes
  useEffect(() => {
    const venueContainer = venueContainerRef.current;
    const textures = texturesRef.current;
    const scene = sceneRef.current;
    const lights = lightsRef.current;
    if (!venueContainer || !textures || !scene) return;
    if (currentVenueRef.current?.id === config.venueId) return;

    if (currentVenueRef.current) {
      venueContainer.remove(currentVenueRef.current.group);
      currentVenueRef.current.dispose();
    }

    const nextVenue = buildCinemaVenue(
      config.venueId,
      textures,
      isSoftwareGlRef.current
    );
    currentVenueRef.current = nextVenue;
    venueContainer.add(nextVenue.group);

    scene.background = new THREE.Color(nextVenue.backgroundHex);
    scene.fog = new THREE.FogExp2(
      nextVenue.fogColorHex,
      nextVenue.fogDensityBase * Math.max(0.05, configRef.current.fogDensity)
    );
    if (lights) {
      lights.hemi.color.set(nextVenue.hemiSkyHex);
      lights.hemi.groundColor.set(nextVenue.hemiGroundHex);
      lights.hemi.intensity = nextVenue.ambientIntensity;
    }
  }, [config.venueId]);

  // Hot-swap Sculpture Material Preset when config.materialPreset changes
  useEffect(() => {
    sculptureRef.current?.setMaterialPreset(config.materialPreset);
  }, [config.materialPreset]);

  // Pointer orbit drag + two-finger pinch-to-zoom handlers (iPhone & Android optimized)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const ptr = pointerOrbitRef.current;
    ptr.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.activePointers.size === 2) {
      const pts = Array.from(ptr.activePointers.values());
      ptr.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      ptr.dragging = false;
    } else {
      ptr.dragging = true;
      ptr.lastX = e.clientX;
      ptr.lastY = e.clientY;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ptr = pointerOrbitRef.current;
    if (ptr.activePointers.has(e.pointerId)) {
      ptr.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (ptr.activePointers.size === 2) {
      const pts = Array.from(ptr.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (ptr.lastPinchDist > 0 && dist > 0) {
        const ratio = ptr.lastPinchDist / dist;
        ptr.targetZoomScale = Math.max(
          0.6,
          Math.min(1.55, ptr.targetZoomScale * ratio)
        );
      }
      ptr.lastPinchDist = dist;
      return;
    }
    if (!ptr.dragging) return;
    const dx = e.clientX - ptr.lastX;
    const dy = e.clientY - ptr.lastY;
    ptr.lastX = e.clientX;
    ptr.lastY = e.clientY;
    ptr.targetYaw -= dx * 0.0055;
    ptr.targetPitch = Math.max(-0.42, Math.min(0.42, ptr.targetPitch - dy * 0.004));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ptr = pointerOrbitRef.current;
    ptr.activePointers.delete(e.pointerId);
    if (ptr.activePointers.size < 2) {
      ptr.lastPinchDist = 0;
    }
    if (ptr.activePointers.size === 0) {
      ptr.dragging = false;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleDoubleClick = () => {
    pointerOrbitRef.current.targetYaw = 0;
    pointerOrbitRef.current.targetPitch = 0;
    pointerOrbitRef.current.targetZoomScale = 1;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      className="relative w-full h-full overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing bg-[#06070a]"
      title="Drag to orbit · Pinch to zoom · Double-tap to recenter"
    >
      <canvas
        ref={webglCanvasRef}
        className="block w-full h-full"
      />
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
      />
    </div>
  );
});
