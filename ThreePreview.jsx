import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreePreview({ material = 'chrome' }) {
  const mount = useRef(null);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1020');
    const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(3.5, 2.5, 5.4);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    host.appendChild(renderer.domElement);

    const colors = { chrome: '#a8c8e8', gold: '#d69a43', violet: '#9878ef', cyan: '#39d9df', rose: '#df8db4' };
    const mat = new THREE.MeshPhysicalMaterial({
      color: colors[material] || colors.chrome,
      metalness: material === 'gold' || material === 'chrome' ? 0.82 : 0.38,
      roughness: material === 'chrome' ? 0.19 : 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.12
    });
    const geometry = new THREE.TorusKnotGeometry(1.05, 0.34, 180, 28, 2, 3);
    const object = new THREE.Mesh(geometry, mat);
    scene.add(object);
    scene.add(new THREE.HemisphereLight('#b9d9ff', '#17122b', 2.0));
    const key = new THREE.DirectionalLight('#ffffff', 3.2); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.PointLight('#5d7cff', 28, 18); rim.position.set(-4, 1, -2); scene.add(rim);
    const floor = new THREE.GridHelper(14, 28, '#24345c', '#18213b'); floor.position.y = -1.65; scene.add(floor);
    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      object.rotation.y += 0.004;
      object.rotation.x = Math.sin(Date.now() * 0.00035) * 0.12;
      renderer.render(scene, camera);
    };
    animate();
    const resize = () => {
      if (!host) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize); observer.observe(host);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      geometry.dispose(); mat.dispose(); renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [material]);
  return <div className="three-preview" ref={mount} aria-label="תצוגת מודל תלת־ממדי" />;
}
