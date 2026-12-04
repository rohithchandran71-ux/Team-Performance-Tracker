import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Play,
  RotateCcw,
  Zap,
  Sparkles,
  Volume2,
  VolumeX,
  Compass,
  Trophy,
  Flame,
  Award,
  Maximize2,
  Minimize2,
  Info
} from 'lucide-react';

export type CricketAnimationMode = 'sixer' | 'bowled' | 'spin' | 'interactive' | 'inspect';

interface Cricket3DAnimationEngineProps {
  initialMode?: CricketAnimationMode;
  height?: number | string;
  showControls?: boolean;
  interactiveGame?: boolean;
  onEvent?: (eventName: string, data?: any) => void;
  className?: string;
}

export const Cricket3DAnimationEngine: React.FC<Cricket3DAnimationEngineProps> = ({
  initialMode = 'sixer',
  height = 420,
  showControls = true,
  interactiveGame = true,
  onEvent,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<CricketAnimationMode>(initialMode);
  const [score, setScore] = useState<{ runs: number; wickets: number; balls: number; lastResult: string }>({
    runs: 0,
    wickets: 0,
    balls: 0,
    lastResult: 'Ready to Play'
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cameraView, setCameraView] = useState<'broadcast' | 'batsman' | 'bowler' | 'side'>('broadcast');
  const [isSlowMo, setIsSlowMo] = useState(false);
  const [autoReplay, setAutoReplay] = useState(true);

  // References for Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // 3D Objects
  const ballMeshRef = useRef<THREE.Mesh | null>(null);
  const batGroupRef = useRef<THREE.Group | null>(null);
  const stumpsGroupRef = useRef<THREE.Group | null>(null);
  const bailsRefs = useRef<THREE.Mesh[]>([]);
  const stumpPolesRefs = useRef<THREE.Mesh[]>([]);
  const sparkParticlesRef = useRef<THREE.Points | null>(null);
  const turfDustRef = useRef<THREE.Points | null>(null);
  const stadiumLightsRef = useRef<THREE.SpotLight[]>([]);

  // Simulation State Variables
  const simState = useRef<{
    activeAction: CricketAnimationMode;
    time: number;
    ballPos: THREE.Vector3;
    ballVel: THREE.Vector3;
    ballRot: THREE.Euler;
    ballSpin: THREE.Vector3;
    ballState: 'ready' | 'bowling' | 'hit' | 'bowled_hit' | 'dead';
    batAngle: number;
    batTargetAngle: number;
    batSwingPhase: number;
    isSwinging: boolean;
    bailsFly: boolean;
    bailsVel: THREE.Vector3[];
    bailsRotVel: THREE.Vector3[];
    stumpsTilt: number[];
    isOrbiting: boolean;
    orbitAngleX: number;
    orbitAngleY: number;
    mouseNormX: number;
    mouseNormY: number;
    lastContactSparkTime: number;
  }>({
    activeAction: initialMode,
    time: 0,
    ballPos: new THREE.Vector3(0, 1.8, 12),
    ballVel: new THREE.Vector3(0, 0, -0.4),
    ballRot: new THREE.Euler(0, 0, 0),
    ballSpin: new THREE.Vector3(0.2, 0.1, 0),
    ballState: 'ready',
    batAngle: 0,
    batTargetAngle: 0,
    batSwingPhase: 0,
    isSwinging: false,
    bailsFly: false,
    bailsVel: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)],
    bailsRotVel: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)],
    stumpsTilt: [0, 0, 0],
    isOrbiting: false,
    orbitAngleX: 0.3,
    orbitAngleY: 0.2,
    mouseNormX: 0,
    mouseNormY: 0,
    lastContactSparkTime: -1
  });

  // Synthesize Cricket Sound FX using Web Audio API
  const playCricketSound = (type: 'bat_hit' | 'stump_hit' | 'cheer' | 'woosh' | 'bail_fly') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      if (type === 'bat_hit') {
        // Crisp wooden willow crack
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.7, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'stump_hit') {
        // Hollow wood rattle & clatter
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.8, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.28);
      } else if (type === 'woosh') {
        // Bat swing whoosh
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch (e) {
      // Audio context might be restricted before user gesture
    }
  };

  // Helper: Generate Procedural Cricket Ball Texture with Stitched Equatorial Seam
  const createCricketBallTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Deep cricket cherry red leather base
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#991B1B');
    grad.addColorStop(0.5, '#DC2626');
    grad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Leather grain speckles
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let i = 0; i < 600; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      ctx.fillRect(rx, ry, 2, 2);
    }

    // White Prominent Center Seam with 6-row stitching
    const centerY = 256;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, centerY - 6, 512, 12);

    // Dark seam gutter
    ctx.strokeStyle = '#5A0B0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(512, centerY);
    ctx.stroke();

    // Cross-stitch threads
    ctx.fillStyle = '#F8FAFC';
    for (let x = 0; x < 512; x += 8) {
      ctx.beginPath();
      ctx.ellipse(x, centerY - 4, 2, 4, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(x + 4, centerY + 4, 2, 4, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold Foil Brand Stamp
    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ STRIKE 156g ★', 256, 170);
    ctx.font = '14px sans-serif';
    ctx.fillText('SPECIAL TEST LEATHER', 256, 195);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  };

  // Helper: Generate Wood Grain Texture for Cricket Bat & Stumps
  const createWoodTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Warm English Willow Wood base
    ctx.fillStyle = '#E8D4B0';
    ctx.fillRect(0, 0, 512, 512);

    // Wood Grain lines
    ctx.strokeStyle = 'rgba(180, 140, 95, 0.4)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const y = i * 13;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(128, y + Math.sin(i) * 6, 384, y - Math.cos(i) * 8, 512, y);
      ctx.stroke();
    }

    // Bat Logo Decal
    ctx.fillStyle = '#10B981';
    ctx.fillRect(180, 200, 152, 120);
    ctx.fillStyle = '#05070A';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STRIKE', 256, 260);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('GRADE 1 WILLOW', 256, 290);

    return new THREE.CanvasTexture(canvas);
  };

  // Helper: Generate Pitch Turf Grass Texture
  const createTurfTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Pitch Clay / Turf Ground
    ctx.fillStyle = '#C4A47C';
    ctx.fillRect(0, 0, 512, 512);

    // Grass patches on edges
    ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
    for (let i = 0; i < 200; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      ctx.beginPath();
      ctx.arc(px, py, Math.random() * 12 + 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // White Popping Crease
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 240, 512, 10);

    return new THREE.CanvasTexture(canvas);
  };

  // Initialize Three.js 3D World
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const width = container.clientWidth;
    const heightPx = typeof height === 'number' ? height : container.clientHeight || 420;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070B12');
    scene.fog = new THREE.FogExp2('#070B12', 0.035);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 0.1, 100);
    camera.position.set(0, 2.6, 6.2);
    camera.lookAt(0, 0.8, 0);
    cameraRef.current = camera;

    // 3. Renderer with antialiasing and shadow maps
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, heightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // 4. Lights
    const ambientLight = new THREE.AmbientLight('#E2E8F0', 0.8);
    scene.add(ambientLight);

    // Stadium Floodlights (Key Spotlights)
    const floodlight1 = new THREE.SpotLight('#FFFFFF', 2.5);
    floodlight1.position.set(-6, 12, 8);
    floodlight1.angle = Math.PI / 4;
    floodlight1.penumbra = 0.5;
    floodlight1.castShadow = true;
    floodlight1.shadow.mapSize.width = 1024;
    floodlight1.shadow.mapSize.height = 1024;
    scene.add(floodlight1);

    const floodlight2 = new THREE.SpotLight('#10B981', 1.2);
    floodlight2.position.set(6, 10, -4);
    floodlight2.angle = Math.PI / 3;
    floodlight2.penumbra = 0.8;
    scene.add(floodlight2);

    const rimLight = new THREE.DirectionalLight('#60A5FA', 1.0);
    rimLight.position.set(0, 4, -8);
    scene.add(rimLight);

    stadiumLightsRef.current = [floodlight1, floodlight2];

    // 5. Ground / Pitch Turf
    const pitchGeo = new THREE.PlaneGeometry(16, 28);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: createTurfTexture(),
      roughness: 0.85,
      metalness: 0.1
    });
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.y = 0;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Outfield Oval Ring
    const outfieldGeo = new THREE.RingGeometry(8, 22, 40);
    const outfieldMat = new THREE.MeshStandardMaterial({
      color: '#064E3B',
      roughness: 0.9,
      side: THREE.DoubleSide
    });
    const outfieldMesh = new THREE.Mesh(outfieldGeo, outfieldMat);
    outfieldMesh.rotation.x = -Math.PI / 2;
    outfieldMesh.position.y = -0.01;
    scene.add(outfieldMesh);

    // 6. Build 3D Stumps & Bails
    const stumpsGroup = new THREE.Group();
    const stumpPoles: THREE.Mesh[] = [];
    const bails: THREE.Mesh[] = [];

    const woodTexture = createWoodTexture();
    const stumpMat = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.4,
      metalness: 0.1
    });

    const stumpSpacing = 0.22; // Off, Middle, Leg spacing in 3D units
    const stumpHeight = 1.4;
    const stumpRadius = 0.035;

    // 3 Stumps: [-0.22 (Off), 0 (Middle), 0.22 (Leg)]
    for (let i = 0; i < 3; i++) {
      const stumpGeo = new THREE.CylinderGeometry(stumpRadius, stumpRadius, stumpHeight, 16);
      const stump = new THREE.Mesh(stumpGeo, stumpMat);
      stump.position.set((i - 1) * stumpSpacing, stumpHeight / 2, 0);
      stump.castShadow = true;
      stump.receiveShadow = true;

      // Metal base spike
      const tipGeo = new THREE.ConeGeometry(stumpRadius, 0.08, 16);
      const tipMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.8, roughness: 0.2 });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.y = -stumpHeight / 2 - 0.04;
      tip.rotation.x = Math.PI;
      stump.add(tip);

      stumpsGroup.add(stump);
      stumpPoles.push(stump);
    }

    // 2 Bails perched horizontally
    const bailLength = 0.24;
    const bailRadius = 0.018;
    const bailMat = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.35,
      color: '#FBBF24'
    });

    // Bail 1 (Left to Middle)
    const bail1Geo = new THREE.CylinderGeometry(bailRadius, bailRadius, bailLength, 12);
    bail1Geo.rotateZ(Math.PI / 2);
    const bail1 = new THREE.Mesh(bail1Geo, bailMat);
    bail1.position.set(-stumpSpacing / 2, stumpHeight + bailRadius, 0);
    bail1.castShadow = true;
    stumpsGroup.add(bail1);
    bails.push(bail1);

    // Bail 2 (Middle to Right)
    const bail2Geo = new THREE.CylinderGeometry(bailRadius, bailRadius, bailLength, 12);
    bail2Geo.rotateZ(Math.PI / 2);
    const bail2 = new THREE.Mesh(bail2Geo, bailMat);
    bail2.position.set(stumpSpacing / 2, stumpHeight + bailRadius, 0);
    bail2.castShadow = true;
    stumpsGroup.add(bail2);
    bails.push(bail2);

    stumpsGroup.position.set(0, 0, 0);
    scene.add(stumpsGroup);
    stumpsGroupRef.current = stumpsGroup;
    stumpPolesRefs.current = stumpPoles;
    bailsRefs.current = bails;

    // 7. Build 3D Cricket Bat
    const batGroup = new THREE.Group();

    // Bat Blade
    const bladeGeo = new THREE.BoxGeometry(0.24, 0.95, 0.05);
    const bladeMat = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.3,
      metalness: 0.05
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.475, 0);
    blade.castShadow = true;
    batGroup.add(blade);

    // Curved spine on back of bat
    const spineGeo = new THREE.ConeGeometry(0.12, 0.8, 4);
    spineGeo.rotateY(Math.PI / 4);
    const spine = new THREE.Mesh(spineGeo, bladeMat);
    spine.position.set(0, 0.5, -0.04);
    spine.scale.set(1, 1, 0.3);
    batGroup.add(spine);

    // Bat Handle (Cane with rubber wrap)
    const handleGeo = new THREE.CylinderGeometry(0.025, 0.028, 0.45, 16);
    const handleMat = new THREE.MeshStandardMaterial({
      color: '#10B981', // Green Rubber Grip
      roughness: 0.7,
      bumpScale: 0.05
    });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.set(0, 0.95 + 0.225, 0);
    handle.castShadow = true;
    batGroup.add(handle);

    // White Rubber Grip spiral stripes
    const gripRingGeo = new THREE.TorusGeometry(0.03, 0.005, 8, 16);
    const gripRingMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(gripRingGeo, gripRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.98 + r * 0.08, 0);
      batGroup.add(ring);
    }

    // Position bat ready in stance in front of off-stump
    batGroup.position.set(0.25, 0.1, 0.6);
    batGroup.rotation.set(-0.2, 0.3, -0.15);
    scene.add(batGroup);
    batGroupRef.current = batGroup;

    // 8. Build 3D Cricket Ball (High-res leather sphere with seam texture)
    const ballGeo = new THREE.SphereGeometry(0.09, 32, 32);
    const ballMat = new THREE.MeshStandardMaterial({
      map: createCricketBallTexture(),
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.6,
      clearcoatRoughness: 0.1
    } as any);
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.position.set(0, 1.8, 10);
    ballMesh.castShadow = true;
    scene.add(ballMesh);
    ballMeshRef.current = ballMesh;

    // 9. Particle Sparks System (When ball strikes bat)
    const sparkCount = 70;
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPositions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount * 3; i++) {
      sparkPositions[i] = 0;
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: '#FBBF24',
      size: 0.08,
      transparent: true,
      opacity: 0
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkPoints);
    sparkParticlesRef.current = sparkPoints;

    // 10. Turf Dust System (When ball bounces on pitch)
    const dustCount = 40;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i++) {
      dustPositions[i] = 0;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#C4A47C',
      size: 0.1,
      transparent: true,
      opacity: 0
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);
    turfDustRef.current = dustPoints;

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newW = container.clientWidth;
      const newH = typeof height === 'number' ? height : container.clientHeight || 420;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    // Mouse Tracking for Bat Swing and Interactive Camera Orbit
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      simState.current.mouseNormX = nx;
      simState.current.mouseNormY = ny;

      if (simState.current.isOrbiting) {
        simState.current.orbitAngleX += e.movementX * 0.006;
        simState.current.orbitAngleY = Math.max(-0.2, Math.min(1.1, simState.current.orbitAngleY - e.movementY * 0.006));
      }
    };

    const handleMouseDown = () => {
      if (simState.current.activeAction === 'inspect') {
        simState.current.isOrbiting = true;
      } else {
        // Trigger manual bat swing
        triggerBatSwing();
      }
    };

    const handleMouseUp = () => {
      simState.current.isOrbiting = false;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    // Initial Trigger of Selected Action
    resetAndPlayAction(initialMode as CricketAnimationMode);

    // Main 3D Render Loop
    let lastTime = performance.now();
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const rawDelta = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDelta, 0.1) * (isSlowMo ? 0.35 : 1.0);

      simState.current.time += dt;

      // Update Physics & 3D Objects
      updateSimulation(dt);

      // Camera Positioning based on Selected Angle
      updateCameraPosition();

      // Render Scene
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      renderer.dispose();
    };
  }, []);

  // Update 3D Camera Angles
  const updateCameraPosition = () => {
    const camera = cameraRef.current;
    if (!camera) return;

    if (mode === 'inspect') {
      const radius = 4.5;
      const theta = simState.current.orbitAngleX;
      const phi = simState.current.orbitAngleY + 0.4;
      camera.position.x = radius * Math.sin(theta) * Math.cos(phi);
      camera.position.y = Math.max(0.4, radius * Math.sin(phi) + 0.8);
      camera.position.z = radius * Math.cos(theta) * Math.cos(phi);
      camera.lookAt(0, 0.7, 0);
    } else if (cameraView === 'broadcast') {
      camera.position.set(2.4, 2.8, 5.8);
      camera.lookAt(0, 0.7, 0.2);
    } else if (cameraView === 'batsman') {
      camera.position.set(0.1, 1.6, -0.6);
      camera.lookAt(0, 1.2, 10);
    } else if (cameraView === 'bowler') {
      camera.position.set(0, 2.2, 11);
      camera.lookAt(0, 0.7, 0);
    } else if (cameraView === 'side') {
      camera.position.set(5.2, 1.6, 1.2);
      camera.lookAt(0, 0.8, 0);
    }
  };

  // Trigger Manual Bat Swing
  const triggerBatSwing = () => {
    const state = simState.current;
    if (state.isSwinging) return;
    state.isSwinging = true;
    state.batSwingPhase = 0;
    playCricketSound('woosh');

    // Check hit collision timing in interactive mode
    if (state.ballState === 'bowling' && state.ballPos.z > -0.5 && state.ballPos.z < 1.8) {
      // Good timing! Hit the ball!
      handleBatBallContact();
    }
  };

  // Handle Contact Between Bat and Ball
  const handleBatBallContact = () => {
    const state = simState.current;
    state.ballState = 'hit';
    playCricketSound('bat_hit');

    // Launch ball into the air with 3D loft trajectory
    const isSmash = mode === 'sixer' || Math.random() > 0.4;
    if (isSmash) {
      state.ballVel.set(
        (Math.random() - 0.4) * 12,
        Math.random() * 8 + 10,
        Math.random() * 18 + 20
      );
      setScore((prev) => ({
        runs: prev.runs + 6,
        wickets: prev.wickets,
        balls: prev.balls + 1,
        lastResult: '🚀 HUGE SIX! 104 METERS!'
      }));
      onEvent?.('sixer', { runs: 6 });
    } else {
      state.ballVel.set(
        (Math.random() - 0.5) * 16,
        Math.random() * 3 + 2,
        Math.random() * 12 + 10
      );
      setScore((prev) => ({
        runs: prev.runs + 4,
        wickets: prev.wickets,
        balls: prev.balls + 1,
        lastResult: '⚡ CRISP COVER DRIVE! 4 RUNS'
      }));
      onEvent?.('boundary', { runs: 4 });
    }

    // Spark Particles at Contact Point
    triggerSparks(state.ballPos);
  };

  // Handle Stumps Hit & Bails Flying Off
  const handleWicketHit = () => {
    const state = simState.current;
    state.ballState = 'bowled_hit';
    playCricketSound('stump_hit');

    // Dislodge bails with high angular velocity and vertical velocity
    state.bailsFly = true;
    state.bailsVel = [
      new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 5 + 4, (Math.random() - 0.8) * 4),
      new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 5 + 4, (Math.random() - 0.8) * 4)
    ];
    state.bailsRotVel = [
      new THREE.Vector3(Math.random() * 15, Math.random() * 15, Math.random() * 15),
      new THREE.Vector3(Math.random() * 15, Math.random() * 15, Math.random() * 15)
    ];

    // Tilt middle & off stumps
    state.stumpsTilt = [0.25, 0.45, 0.1];

    setScore((prev) => ({
      runs: prev.runs,
      wickets: prev.wickets + 1,
      balls: prev.balls + 1,
      lastResult: '🎯 CLEAN BOWLED! MIDDLE STUMP OUT!'
    }));
    onEvent?.('wicket', { type: 'bowled' });
  };

  // Trigger Contact Sparks
  const triggerSparks = (contactPos: THREE.Vector3) => {
    const sparks = sparkParticlesRef.current;
    if (!sparks) return;

    const positions = (sparks.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = contactPos.x + (Math.random() - 0.5) * 0.1;
      positions[i + 1] = contactPos.y + (Math.random() - 0.5) * 0.1;
      positions[i + 2] = contactPos.z + (Math.random() - 0.5) * 0.1;
    }
    sparks.geometry.attributes.position.needsUpdate = true;
    (sparks.material as THREE.PointsMaterial).opacity = 1.0;
    simState.current.lastContactSparkTime = simState.current.time;
  };

  // Core Simulation Physics Step
  const updateSimulation = (dt: number) => {
    const state = simState.current;
    const ball = ballMeshRef.current;
    const bat = batGroupRef.current;
    const sparks = sparkParticlesRef.current;

    if (!ball || !bat) return;

    // 1. Bat Animation / Mouse Interaction
    if (mode === 'interactive') {
      // In interactive mode, bat tracks mouse position when not in swing
      if (!state.isSwinging) {
        const targetX = 0.25 + state.mouseNormX * 0.4;
        const targetY = 0.1 + Math.max(0, state.mouseNormY * 0.3);
        bat.position.x += (targetX - bat.position.x) * 0.15;
        bat.position.y += (targetY - bat.position.y) * 0.15;
      }
    }

    if (state.isSwinging) {
      state.batSwingPhase += dt * 7.5; // Fast swing speed
      const swingArc = Math.sin(state.batSwingPhase * Math.PI);
      bat.rotation.x = -0.2 + swingArc * 1.6;
      bat.rotation.y = 0.3 - swingArc * 0.9;
      bat.rotation.z = -0.15 - swingArc * 0.8;
      bat.position.z = 0.6 - swingArc * 0.4;

      if (state.batSwingPhase >= 1) {
        state.isSwinging = false;
        state.batSwingPhase = 0;
        // Reset bat stance
        bat.rotation.set(-0.2, 0.3, -0.15);
        bat.position.set(0.25, 0.1, 0.6);
      }
    }

    // 2. Ball Flight Physics & Trajectory
    if (state.ballState === 'bowling') {
      // Gravity
      state.ballVel.y -= 9.8 * dt * 0.3;
      state.ballPos.addScaledVector(state.ballVel, dt * 18);

      // Pitch Bounce Check (Around z = 3.5 to 5.0)
      if (state.ballPos.y <= 0.09 && state.ballPos.z > 0.5) {
        state.ballPos.y = 0.09;
        state.ballVel.y = Math.abs(state.ballVel.y) * 0.75; // Bounce restitution

        if (mode === 'spin') {
          // Sharp spin deviation off pitch!
          state.ballVel.x += 0.08;
        }
      }

      // Check Automatic Bat Contact in Sixer mode
      if (mode === 'sixer' && state.ballPos.z <= 0.8 && !state.isSwinging) {
        triggerBatSwing();
        handleBatBallContact();
      }

      // Check Bowled Contact
      if (mode === 'bowled' && state.ballPos.z <= 0.15 && state.ballState === 'bowling') {
        handleWicketHit();
      }

      // Out of bounds / passed batsman
      if (state.ballPos.z < -4) {
        state.ballState = 'dead';
        if (autoReplay) {
          setTimeout(() => resetAndPlayAction(mode), 1200);
        }
      }
    } else if (state.ballState === 'hit' || state.ballState === 'bowled_hit') {
      // Ball launched in air
      state.ballVel.y -= 9.8 * dt * 0.8;
      state.ballPos.addScaledVector(state.ballVel, dt * 2.5);

      if (state.ballPos.y < 0.09) {
        state.ballPos.y = 0.09;
        state.ballVel.y = -state.ballVel.y * 0.4;
        state.ballVel.multiplyScalar(0.7);
      }

      if (state.ballPos.z > 40 || state.ballPos.y < 0.1 && state.ballVel.length() < 0.2) {
        state.ballState = 'dead';
        if (autoReplay) {
          setTimeout(() => resetAndPlayAction(mode), 1800);
        }
      }
    }

    // Apply Ball Position & Spin Rotation
    ball.position.copy(state.ballPos);
    ball.rotation.x += state.ballSpin.x;
    ball.rotation.y += state.ballSpin.y;
    ball.rotation.z += state.ballSpin.z;

    // 3. Bails & Stumps Dislodgement Physics
    if (state.bailsFly) {
      bailsRefs.current.forEach((bail, idx) => {
        const vel = state.bailsVel[idx];
        const rotVel = state.bailsRotVel[idx];

        vel.y -= 9.8 * dt * 0.9;
        bail.position.addScaledVector(vel, dt * 2.2);
        bail.rotation.x += rotVel.x * dt;
        bail.rotation.y += rotVel.y * dt;
        bail.rotation.z += rotVel.z * dt;

        if (bail.position.y < 0.03) {
          bail.position.y = 0.03;
          vel.y = -vel.y * 0.3;
          vel.multiplyScalar(0.7);
        }
      });

      // Stump tilt recoil
      stumpPolesRefs.current.forEach((stump, i) => {
        stump.rotation.x = THREE.MathUtils.lerp(stump.rotation.x, state.stumpsTilt[i], 0.1);
        stump.rotation.z = THREE.MathUtils.lerp(stump.rotation.z, (i - 1) * 0.15, 0.1);
      });
    }

    // 4. Fade Sparks
    if (sparks && (sparks.material as THREE.PointsMaterial).opacity > 0) {
      (sparks.material as THREE.PointsMaterial).opacity -= dt * 2.5;
    }
  };

  // Reset Scene & Play New Action Animation
  const resetAndPlayAction = (action: CricketAnimationMode) => {
    setMode(action);
    const state = simState.current;
    state.activeAction = action;
    state.time = 0;
    state.isSwinging = false;
    state.batSwingPhase = 0;
    state.bailsFly = false;
    state.stumpsTilt = [0, 0, 0];

    // Reset Stumps & Bails to original positions
    const stumpSpacing = 0.22;
    const stumpHeight = 1.4;
    const bailRadius = 0.018;

    stumpPolesRefs.current.forEach((stump, i) => {
      stump.position.set((i - 1) * stumpSpacing, stumpHeight / 2, 0);
      stump.rotation.set(0, 0, 0);
    });

    if (bailsRefs.current.length >= 2) {
      bailsRefs.current[0].position.set(-stumpSpacing / 2, stumpHeight + bailRadius, 0);
      bailsRefs.current[0].rotation.set(0, 0, 0);
      bailsRefs.current[1].position.set(stumpSpacing / 2, stumpHeight + bailRadius, 0);
      bailsRefs.current[1].rotation.set(0, 0, 0);
    }

    // Reset Ball
    if (action === 'inspect') {
      state.ballState = 'dead';
      state.ballPos.set(0, 1.2, 1.8);
      state.ballVel.set(0, 0, 0);
    } else {
      state.ballState = 'bowling';
      state.ballPos.set(
        action === 'bowled' ? 0.05 : action === 'spin' ? -0.2 : (Math.random() - 0.5) * 0.3,
        1.9,
        12.5
      );
      state.ballVel.set(
        action === 'bowled' ? -0.01 : action === 'spin' ? 0.02 : 0,
        -0.08,
        -0.52
      );
      state.ballSpin.set(
        action === 'spin' ? 0.45 : 0.2,
        action === 'spin' ? 0.3 : 0.05,
        0
      );
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-3xl overflow-hidden bg-[#070B12] border border-[#1F2937] shadow-2xl select-none ${className}`}
      style={{ height }}
    >
      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {/* Top Overlay HUD: Title, Score & Result Banner */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        
        {/* Mode & Live Status Badge */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-full bg-[#05070A]/85 backdrop-blur-md border border-[#1F2937] text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            <span>3D Cricket Action</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#10B981]/15 backdrop-blur-md border border-[#10B981]/30 text-[#10B981] text-xs font-mono font-extrabold shadow-sm">
            <span>{score.lastResult}</span>
          </div>
        </div>

        {/* Scoreboard Pill */}
        {interactiveGame && (
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[#05070A]/90 backdrop-blur-md border border-[#1F2937] text-white font-mono text-xs shadow-lg">
            <div>
              <span className="text-[#9CA3AF] text-[10px] uppercase font-bold mr-1">Runs:</span>
              <strong className="text-[#10B981] text-sm">{score.runs}</strong>
            </div>
            <div className="border-l border-[#1F2937] pl-3">
              <span className="text-[#9CA3AF] text-[10px] uppercase font-bold mr-1">Wkts:</span>
              <strong className="text-[#EF4444] text-sm">{score.wickets}</strong>
            </div>
            <div className="border-l border-[#1F2937] pl-3">
              <span className="text-[#9CA3AF] text-[10px] uppercase font-bold mr-1">Balls:</span>
              <strong className="text-[#F59E0B] text-sm">{score.balls}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Helper Banner (Click anywhere to swing) */}
      <div className="absolute top-14 left-4 pointer-events-none z-10">
        <span className="px-2.5 py-1 rounded-lg bg-[#05070A]/70 text-[#9CA3AF] text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm border border-[#1F2937]">
          {mode === 'inspect' ? 'Drag to Orbit 360° • Zoom with Scroll' : 'Click/Tap anywhere to swing bat 🏏'}
        </span>
      </div>

      {/* Bottom Floating Control Bar */}
      {showControls && (
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 z-10">
          
          {/* Action Trigger Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#05070A]/90 backdrop-blur-md p-1.5 rounded-2xl border border-[#1F2937] shadow-xl">
            <button
              id="btn-3d-sixer"
              onClick={() => resetAndPlayAction('sixer')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 ${
                mode === 'sixer'
                  ? 'bg-[#10B981] text-[#05070A] shadow-md shadow-[#10B981]/20'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-[#1F2937]'
              }`}
              title="Lofted Sixer Over Mid-Wicket"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Hit Sixer</span>
            </button>

            <button
              id="btn-3d-bowled"
              onClick={() => resetAndPlayAction('bowled')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 ${
                mode === 'bowled'
                  ? 'bg-[#EF4444] text-white shadow-md shadow-[#EF4444]/20'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-[#1F2937]'
              }`}
              title="Fast Inswinger Clean Bowled Wickets"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Clean Bowled</span>
            </button>

            <button
              id="btn-3d-spin"
              onClick={() => resetAndPlayAction('spin')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 ${
                mode === 'spin'
                  ? 'bg-[#A78BFA] text-[#05070A] shadow-md shadow-[#A78BFA]/20'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-[#1F2937]'
              }`}
              title="Leg Spin Gripping Delivery"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Spin & Turn</span>
            </button>

            <button
              id="btn-3d-inspect"
              onClick={() => resetAndPlayAction('inspect')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 ${
                mode === 'inspect'
                  ? 'bg-[#F59E0B] text-[#05070A] shadow-md shadow-[#F59E0B]/20'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-[#1F2937]'
              }`}
              title="Inspect 3D Bat, Ball, Stumps & Bails"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Inspect 3D</span>
            </button>
          </div>

          {/* Camera View & Utility Buttons */}
          <div className="flex items-center gap-1.5 bg-[#05070A]/90 backdrop-blur-md p-1.5 rounded-2xl border border-[#1F2937] shadow-xl">
            
            {/* Camera Angle Selector */}
            <select
              value={cameraView}
              onChange={(e) => setCameraView(e.target.value as any)}
              className="bg-[#111827] text-white text-xs font-bold rounded-xl px-2.5 py-1.5 border border-[#1F2937] focus:outline-none focus:border-[#10B981] cursor-pointer"
            >
              <option value="broadcast">📺 Broadcast View</option>
              <option value="batsman">🏏 Batsman POV</option>
              <option value="bowler">🎯 Bowler POV</option>
              <option value="side">📐 Side Angle</option>
            </select>

            {/* Slow Motion Toggle */}
            <button
              onClick={() => setIsSlowMo(!isSlowMo)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                isSlowMo ? 'bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/30' : 'text-[#9CA3AF] hover:text-white'
              }`}
              title="Slow Motion Replay"
            >
              {isSlowMo ? '0.3x Slow-Mo' : '1.0x Realtime'}
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-[#9CA3AF] hover:text-white border border-[#1F2937] transition"
              title={soundEnabled ? 'Mute Cricket Sound FX' : 'Enable Cricket Sound FX'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#10B981]" /> : <VolumeX className="w-4 h-4 text-[#9CA3AF]" />}
            </button>

            {/* Replay */}
            <button
              onClick={() => resetAndPlayAction(mode)}
              className="p-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-[#9CA3AF] hover:text-white border border-[#1F2937] transition active:scale-90"
              title="Replay Action"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

          </div>

        </div>
      )}

    </div>
  );
};
