import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Floating3DCricketHeroProps {
  type?: 'ball' | 'stumps_bails' | 'bat' | 'all';
  className?: string;
  size?: number;
}

export const Floating3DCricketHero: React.FC<Floating3DCricketHeroProps> = ({
  type = 'all',
  className = '',
  size = 140
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(0, 0, 4.5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false // High performance
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    // Lights
    const ambient = new THREE.AmbientLight('#FFFFFF', 1.2);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight('#FFFFFF', 2.0);
    dirLight.position.set(3, 4, 5);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight('#10B981', 3, 10);
    pointLight.position.set(-2, -1, 2);
    scene.add(pointLight);

    // Procedural Red Leather Ball Texture
    const ballCanvas = document.createElement('canvas');
    ballCanvas.width = 128;
    ballCanvas.height = 128;
    const bCtx = ballCanvas.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#DC2626';
      bCtx.fillRect(0, 0, 128, 128);
      bCtx.fillStyle = '#FFFFFF';
      bCtx.fillRect(0, 60, 128, 6);
      bCtx.strokeStyle = '#7F1D1D';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(0, 63);
      bCtx.lineTo(128, 63);
      bCtx.stroke();
    }
    const ballTex = new THREE.CanvasTexture(ballCanvas);

    // Group for objects
    const group = new THREE.Group();
    scene.add(group);

    // 1. Cricket Ball
    const ballGeo = new THREE.SphereGeometry(0.7, 20, 20);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.25,
      metalness: 0.1
    });
    const ball = new THREE.Mesh(ballGeo, ballMat);

    // 2. Mini Stumps & Bails
    const stumpsGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#D4A373',
      roughness: 0.4
    });

    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 12);
    for (let i = 0; i < 3; i++) {
      const pole = new THREE.Mesh(poleGeo, woodMat);
      pole.position.set((i - 1) * 0.22, 0, 0);
      stumpsGroup.add(pole);
    }
    // Bail
    const bailGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8);
    bailGeo.rotateZ(Math.PI / 2);
    const bail = new THREE.Mesh(bailGeo, woodMat);
    bail.position.set(0, 0.62, 0);
    stumpsGroup.add(bail);

    // 3. Mini Cricket Bat
    const batGroup = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(0.25, 1.0, 0.05);
    const blade = new THREE.Mesh(bladeGeo, woodMat);
    blade.position.set(0, 0.2, 0);
    batGroup.add(blade);

    const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 12);
    const gripMat = new THREE.MeshStandardMaterial({ color: '#10B981' });
    const handle = new THREE.Mesh(handleGeo, gripMat);
    handle.position.set(0, 0.9, 0);
    batGroup.add(handle);

    if (type === 'ball') {
      group.add(ball);
    } else if (type === 'stumps_bails') {
      group.add(stumpsGroup);
    } else if (type === 'bat') {
      group.add(batGroup);
    } else {
      // Combined Floating Ensemble
      ball.scale.set(0.6, 0.6, 0.6);
      ball.position.set(0.6, -0.2, 0.4);
      group.add(ball);

      stumpsGroup.scale.set(0.8, 0.8, 0.8);
      stumpsGroup.position.set(-0.5, -0.3, 0);
      group.add(stumpsGroup);

      batGroup.scale.set(0.7, 0.7, 0.7);
      batGroup.position.set(0.2, 0.3, -0.2);
      batGroup.rotation.z = -Math.PI / 6;
      group.add(batGroup);
    }

    let animId: number;
    let clock = new THREE.Clock();
    let isVisible = true;

    const handleVisibility = () => {
      isVisible = !document.hidden;
      if (isVisible) clock.start();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (!isVisible) return;

      const elapsedTime = clock.getElapsedTime();

      // Floating gentle hover
      group.position.y = Math.sin(elapsedTime * 1.5) * 0.12;

      // 3D Rotations
      if (type === 'ball') {
        ball.rotation.x += 0.015;
        ball.rotation.y += 0.025;
      } else if (type === 'stumps_bails') {
        stumpsGroup.rotation.y = Math.sin(elapsedTime * 0.8) * 0.4;
      } else if (type === 'bat') {
        batGroup.rotation.y += 0.02;
        batGroup.rotation.z = Math.sin(elapsedTime * 2) * 0.1 - 0.2;
      } else {
        ball.rotation.x += 0.02;
        ball.rotation.y += 0.03;
        group.rotation.y = Math.sin(elapsedTime * 0.6) * 0.3;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      cancelAnimationFrame(animId);

      // Disposal
      ballGeo.dispose();
      poleGeo.dispose();
      bailGeo.dispose();
      bladeGeo.dispose();
      handleGeo.dispose();
      ballTex.dispose();
      ballMat.dispose();
      woodMat.dispose();
      gripMat.dispose();
      renderer.dispose();
    };
  }, [type, size]);

  return (
    <div className={`inline-block pointer-events-none ${className}`}>
      <canvas ref={canvasRef} width={size} height={size} />
    </div>
  );
};

