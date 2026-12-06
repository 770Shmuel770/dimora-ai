import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

export default function ThreePreview({ material = 'chrome', tool = 'select' }) {
  const mount = useRef(null);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1020');
    const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 100);
    const target = new THREE.Vector3(0, 0, 0);
    let radius = 6.8;
    let theta = Math.PI / 4;
    let phi = Math.PI / 2.7;
    const updateCamera = () => {
      phi = Math.max(0.18, Math.min(Math.PI - 0.18, phi));
      camera.position.set(
        target.x + radius * Math.sin(phi) * Math.sin(theta),
        target.y + radius * Math.cos(phi),
        target.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(target);
    };
    updateCamera();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.touchAction = 'none';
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
    const transform = new TransformControls(camera, renderer.domElement);
    transform.attach(object);
    transform.setMode(tool === 'move' ? 'translate' : tool === 'rotate' ? 'rotate' : 'scale');
    transform.visible = tool !== 'select';
    transform.enabled = tool !== 'select';
    scene.add(transform.getHelper());
    scene.add(new THREE.HemisphereLight('#b9d9ff', '#17122b', 2.0));
    const key = new THREE.DirectionalLight('#ffffff', 3.2); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.PointLight('#5d7cff', 28, 18); rim.position.set(-4, 1, -2); scene.add(rim);
    const floor = new THREE.GridHelper(14, 28, '#24345c', '#18213b'); floor.position.y = -1.65; scene.add(floor);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let interacted = false;
    const onPointerDown = (event) => {
      if (tool !== 'select') return;
      dragging = true; interacted = true; lastX = event.clientX; lastY = event.clientY;
      renderer.domElement.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (tool !== 'select' || !dragging) return;
      theta -= (event.clientX - lastX) * 0.008;
      phi -= (event.clientY - lastY) * 0.008;
      lastX = event.clientX; lastY = event.clientY;
      updateCamera();
    };
    const onPointerUp = () => { dragging = false; };
    const onWheel = (event) => {
      event.preventDefault(); interacted = true;
      radius = Math.max(3.2, Math.min(13, radius + event.deltaY * 0.008));
      updateCamera();
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!interacted && !dragging) object.rotation.y += 0.003;
      renderer.render(scene, camera);
    };
    animate();
    const resize = () => {
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize); observer.observe(host);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      transform.dispose();
      geometry.dispose(); mat.dispose(); renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [material, tool]);
  return <div className="three-preview" ref={mount} aria-label="תצוגת מודל תלת־ממדי" />;
}
