import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeDBackgroundProps {
  intensity?: 'subtle' | 'medium' | 'vibrant';
  className?: string;
}

export const ThreeDBackground: React.FC<ThreeDBackgroundProps> = ({
  intensity = 'subtle',
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    // 1. Three.js Scene Setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#05070A', 0.04);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 80);
    camera.position.set(0, 0, 14);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false, // Turn off heavy MSAA on background layer for smooth 60fps
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight('#94A3B8', 0.8);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight('#10B981', 1.0);
    directionalLight1.position.set(5, 10, 7);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight('#3B82F6', 0.6);
    directionalLight2.position.set(-8, -6, 5);
    scene.add(directionalLight2);

    // 3. Procedural Cricket Ball Texture
    const ballCanvas = document.createElement('canvas');
    ballCanvas.width = 128;
    ballCanvas.height = 128;
    const bCtx = ballCanvas.getContext('2d');
    if (bCtx) {
      const grad = bCtx.createLinearGradient(0, 0, 128, 128);
      grad.addColorStop(0, '#B91C1C');
      grad.addColorStop(0.5, '#DC2626');
      grad.addColorStop(1, '#991B1B');
      bCtx.fillStyle = grad;
      bCtx.fillRect(0, 0, 128, 128);

      // White Seam Band
      bCtx.fillStyle = '#FFFFFF';
      bCtx.fillRect(0, 60, 128, 6);
      bCtx.strokeStyle = '#5A0B0B';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(0, 63);
      bCtx.lineTo(128, 63);
      bCtx.stroke();
    }
    const ballTexture = new THREE.CanvasTexture(ballCanvas);

    // 4. Procedural Wood Grain Texture for Bails
    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 64;
    woodCanvas.height = 64;
    const wCtx = woodCanvas.getContext('2d');
    if (wCtx) {
      wCtx.fillStyle = '#E8D4B0';
      wCtx.fillRect(0, 0, 64, 64);
      wCtx.strokeStyle = 'rgba(180, 140, 95, 0.5)';
      wCtx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const y = i * 8;
        wCtx.beginPath();
        wCtx.moveTo(0, y);
        wCtx.bezierCurveTo(16, y + 2, 48, y - 2, 64, y);
        wCtx.stroke();
      }
    }
    const woodTexture = new THREE.CanvasTexture(woodCanvas);

    // 5. Materials
    const opacityBase = intensity === 'vibrant' ? 0.75 : intensity === 'medium' ? 0.55 : 0.35;

    const ballMaterial = new THREE.MeshStandardMaterial({
      map: ballTexture,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: opacityBase
    });

    const bailMaterial = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.5,
      metalness: 0.05,
      color: '#FDE68A',
      transparent: true,
      opacity: opacityBase
    });

    // 6. Spawn Floating Items
    interface FloatingItem {
      mesh: THREE.Object3D;
      initialX: number;
      initialY: number;
      initialZ: number;
      floatSpeed: number;
      floatOffset: number;
      rotSpeedX: number;
      rotSpeedY: number;
      rotSpeedZ: number;
      type: 'ball' | 'bail';
    }

    const items: FloatingItem[] = [];
    const itemCount = intensity === 'vibrant' ? 14 : intensity === 'medium' ? 10 : 8;

    const ballGeo = new THREE.SphereGeometry(0.55, 16, 16);
    const bailBarrelGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.1, 10);
    bailBarrelGeo.rotateZ(Math.PI / 2);
    const spigotGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8);
    spigotGeo.rotateZ(Math.PI / 2);

    for (let i = 0; i < itemCount; i++) {
      const isBall = i % 2 === 0;
      let mesh: THREE.Object3D;

      const posX = (Math.random() - 0.5) * 22;
      const posY = (Math.random() - 0.5) * 16;
      const posZ = (Math.random() - 0.5) * 8 - 2;

      if (isBall) {
        const ballMesh = new THREE.Mesh(ballGeo, ballMaterial);
        const scale = Math.random() * 0.4 + 0.6;
        ballMesh.scale.set(scale, scale, scale);
        mesh = ballMesh;
      } else {
        const bailGroup = new THREE.Group();
        const barrel = new THREE.Mesh(bailBarrelGeo, bailMaterial);
        bailGroup.add(barrel);

        const leftSpigot = new THREE.Mesh(spigotGeo, bailMaterial);
        leftSpigot.position.x = -0.65;
        bailGroup.add(leftSpigot);

        const rightSpigot = new THREE.Mesh(spigotGeo, bailMaterial);
        rightSpigot.position.x = 0.65;
        bailGroup.add(rightSpigot);

        const scale = Math.random() * 0.3 + 0.6;
        bailGroup.scale.set(scale, scale, scale);
        mesh = bailGroup;
      }

      mesh.position.set(posX, posY, posZ);
      mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      scene.add(mesh);

      items.push({
        mesh,
        initialX: posX,
        initialY: posY,
        initialZ: posZ,
        floatSpeed: Math.random() * 0.6 + 0.4,
        floatOffset: Math.random() * Math.PI * 2,
        rotSpeedX: (Math.random() - 0.5) * 0.01,
        rotSpeedY: (Math.random() - 0.5) * 0.015,
        rotSpeedZ: (Math.random() - 0.5) * 0.01,
        type: isBall ? 'ball' : 'bail'
      });
    }

    // 7. Ambient Sparkles
    const dustCount = 30;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i += 3) {
      dustPos[i] = (Math.random() - 0.5) * 26;
      dustPos[i + 1] = (Math.random() - 0.5) * 20;
      dustPos[i + 2] = (Math.random() - 0.5) * 12;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#10B981',
      size: 0.08,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });
    const dustParticles = new THREE.Points(dustGeo, dustMat);
    scene.add(dustParticles);

    // 8. Mouse & Scroll Tracking (Pure memory variables, zero React state trigger)
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let targetScrollY = 0;
    let currentScrollY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 1.5;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 1.5;
    };

    const handleScroll = () => {
      targetScrollY = window.scrollY * 0.003;
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    // 9. Animation Loop with Tab Visibility Pause
    let animId: number;
    let clock = new THREE.Clock();
    let isVisible = true;

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        clock.start();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (!isVisible) return;

      const elapsedTime = clock.getElapsedTime();

      // Smooth interpolation
      currentMouseX += (targetMouseX - currentMouseX) * 0.04;
      currentMouseY += (targetMouseY - currentMouseY) * 0.04;
      currentScrollY += (targetScrollY - currentScrollY) * 0.06;

      // Parallax camera tilt
      camera.position.x = currentMouseX * 1.0;
      camera.position.y = -currentMouseY * 0.8 - currentScrollY;
      camera.lookAt(0, -currentScrollY, 0);

      // Animate floating items
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const bobY = Math.sin(elapsedTime * item.floatSpeed + item.floatOffset) * 0.35;
        const bobX = Math.cos(elapsedTime * (item.floatSpeed * 0.6) + item.floatOffset) * 0.25;

        item.mesh.position.y = item.initialY + bobY;
        item.mesh.position.x = item.initialX + bobX;

        item.mesh.rotation.x += item.rotSpeedX;
        item.mesh.rotation.y += item.rotSpeedY;
      }

      dustParticles.rotation.y = elapsedTime * 0.015;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(animId);

      // Clean up Three.js resources
      ballGeo.dispose();
      bailBarrelGeo.dispose();
      spigotGeo.dispose();
      dustGeo.dispose();
      ballTexture.dispose();
      woodTexture.dispose();
      ballMaterial.dispose();
      bailMaterial.dispose();
      dustMat.dispose();
      renderer.dispose();
    };
  }, [intensity]);

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />
    </div>
  );
};

