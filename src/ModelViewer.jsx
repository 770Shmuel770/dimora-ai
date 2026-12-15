import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export default function ModelViewer({ src, onError }) {
  const mount = useRef(null);
  const [status, setStatus] = useState('טוען את המודל...');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host || !src) return undefined;

    let disposed = false;
    let frame = 0;
    let model = null;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1020');
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
    camera.position.set(4, 3, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#d7e7ff', '#20243a', 2.1));
    const key = new THREE.DirectionalLight('#ffffff', 3.2);
    key.position.set(4, 7, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#8c9dff', 2);
    rim.position.set(-5, 2, -4);
    scene.add(rim);
    const grid = new THREE.GridHelper(10, 20, '#34466c', '#202c47');
    grid.position.y = -1.6;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.5;
    controls.maxDistance = 80;
    controls.target.set(0, 0, 0);

    const resize = () => {
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const disposeModel = object => {
      object.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach(material => {
            Object.values(material).forEach(value => {
              if (value && value.isTexture) value.dispose();
            });
            material.dispose();
          });
        }
      });
    };

    const loader = new GLTFLoader();
    loader.load(src, gltf => {
      if (disposed) {
        disposeModel(gltf.scene);
        return;
      }
      model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.sub(center);
      const maxDimension = Math.max(size.x, size.y, size.z, 0.01);
      const scale = 3.2 / maxDimension;
      model.scale.setScalar(scale);
      scene.add(model);
      grid.position.y = -(size.y * scale) / 2 - 0.04;
      const fitDistance = maxDimension * scale * 1.9 + 1.8;
      camera.position.set(fitDistance, fitDistance * 0.68, fitDistance);
      controls.target.set(0, 0, 0);
      controls.update();
      setStatus('');
      setFailed(false);
    }, undefined, error => {
      if (disposed) return;
      console.error('DIMORA GLB preview failed:', error);
      setFailed(true);
      setStatus('לא הצלחנו להציג את המודל בתצוגה. אפשר עדיין להוריד את קובץ GLB.');
      onError?.(error);
    });

    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      if (model) disposeModel(model);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [src, onError]);

  return <div className="model-viewer">
    <div className="model-viewer-canvas" ref={mount} aria-label="תצוגה אינטראקטיבית של המודל שנוצר"/>
    {status && <div className={`model-viewer-status ${failed ? 'error' : ''}`}>{status}</div>}
    {!status && <div className="model-viewer-hint">גרור לסיבוב · גלול להגדלה ולהקטנה</div>}
  </div>;
}
