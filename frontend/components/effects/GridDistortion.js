import { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { FIXER_BREAK_EVENT, FIXER_FIX_EVENT } from '../../lib/fixer';

const vertexShader = `
uniform float time;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vUv = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform sampler2D uDataTexture;
uniform sampler2D uTexture;
uniform vec4 resolution;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec4 offset = texture2D(uDataTexture, vUv);
  gl_FragColor = texture2D(uTexture, uv - 0.02 * offset.rg);
}`;

// Below this, the grid's offsets move the image by far less than a pixel.
const SETTLED_BELOW = 0.05;

const GridDistortion = ({
  grid = 15,
  mouse = 0.1,
  strength = 0.15,
  relaxation = 0.9,
  imageSrc,
  className = ''
}) => {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const planeRef = useRef(null);
  const imageAspectRef = useRef(1);
  const animationIdRef = useRef(null);
  const resizeObserverRef = useRef(null);
  const [isWebGLAvailable, setIsWebGLAvailable] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Only a mouse feeds the distortion. Same query the custom cursor uses.
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let settled = false;
    // Set while the hero mascot is mid-repair: the grid keeps scrambling instead of settling.
    let glitching = false;
    let glitchTimeout = null;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Renderer setup — WebGL may be unavailable (old devices, disabled GPU),
    // in which case the component degrades to a static backdrop
    let renderer;
    try {
      // One textured quad has no edges to smooth, and the default GPU is enough
      // for it, so skip multisampling and don't wake the discrete GPU.
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    } catch {
      setIsWebGLAvailable(false);
      return;
    }
    // A full-screen buffer at 2x or 3x is the largest cost on a phone.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, hasFinePointer ? 2 : 1.5));
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Camera setup
    const camera = new THREE.OrthographicCamera(0, 0, 0, 0, -1000, 1000);
    camera.position.z = 2;
    cameraRef.current = camera;

    // Uniforms
    const uniforms = {
      time: { value: 0 },
      resolution: { value: new THREE.Vector4() },
      uTexture: { value: null },
      uDataTexture: { value: null }
    };

    // Data texture for distortion
    const size = grid;
    const data = new Float32Array(4 * size * size);
    for (let i = 0; i < size * size; i++) {
      data[i * 4] = Math.random() * 255 - 125;
      data[i * 4 + 1] = Math.random() * 255 - 125;
      data[i * 4 + 2] = 0;
      data[i * 4 + 3] = 1;
    }

    const dataTexture = new THREE.DataTexture(
      data,
      size,
      size,
      THREE.RGBAFormat,
      THREE.FloatType
    );
    dataTexture.magFilter = THREE.NearestFilter;
    dataTexture.minFilter = THREE.NearestFilter;
    dataTexture.needsUpdate = true;
    uniforms.uDataTexture.value = dataTexture;

    // Geometry and Material
    const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true
    });

    // Mesh
    const plane = new THREE.Mesh(geometry, material);
    scene.add(plane);
    planeRef.current = plane;

    // Load texture
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(imageSrc, (texture) => {
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      imageAspectRef.current = texture.image.width / texture.image.height;
      uniforms.uTexture.value = texture;
      handleResize();
    });

    // Handle resize
    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      if (width === 0 || height === 0) return;

      const containerAspect = width / height;

      renderer.setSize(width, height);

      if (plane) {
        plane.scale.set(containerAspect, 1, 1);
      }

      const frustumHeight = 1;
      const frustumWidth = frustumHeight * containerAspect;
      camera.left = -frustumWidth / 2;
      camera.right = frustumWidth / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();

      uniforms.resolution.value.set(width, height, 1, 1);

      // The animation loop is idle under reduced motion and once it has settled,
      // so repaint on resize
      if (prefersReducedMotion || settled) renderer.render(scene, camera);
    };

    // ResizeObserver
    if (typeof window !== 'undefined' && window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(container);
      resizeObserverRef.current = resizeObserver;
    } else {
      window.addEventListener('resize', handleResize);
    }

    // Mouse state
    const mouseState = {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vX: 0,
      vY: 0
    };

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      mouseState.vX = x - mouseState.prevX;
      mouseState.vY = y - mouseState.prevY;
      Object.assign(mouseState, { x, y, prevX: x, prevY: y });
    };

    const handleMouseLeave = () => {
      if (dataTexture) {
        dataTexture.needsUpdate = true;
      }
      Object.assign(mouseState, {
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        vX: 0,
        vY: 0
      });
    };

    if (!prefersReducedMotion) {
      container.addEventListener('mousemove', handleMouseMove, { passive: true });
      container.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }

    handleResize();

    // Render only while the canvas is on-screen and the tab is visible
    let isOnScreen = true;

    const stopLoop = () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = null;
      }
    };

    const startLoop = () => {
      if (prefersReducedMotion || settled) return;
      if (animationIdRef.current === null && isOnScreen && !document.hidden) {
        animationIdRef.current = requestAnimationFrame(animate);
      }
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isOnScreen = entry.isIntersecting;
      isOnScreen ? startLoop() : stopLoop();
    });
    visibilityObserver.observe(container);

    const handleVisibilityChange = () => (document.hidden ? stopLoop() : startLoop());
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const stopGlitching = () => {
      clearTimeout(glitchTimeout);
      glitching = false;
    };

    const handleBreak = () => {
      if (prefersReducedMotion) return;
      glitching = true;
      settled = false;
      // Never stay broken if the fix event does not arrive.
      clearTimeout(glitchTimeout);
      glitchTimeout = setTimeout(stopGlitching, 4000);
      startLoop();
    };
    window.addEventListener(FIXER_BREAK_EVENT, handleBreak);
    window.addEventListener(FIXER_FIX_EVENT, stopGlitching);

    // Animation loop
    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);

      if (!renderer || !scene || !camera) return;

      uniforms.time.value += 0.05;

      const texData = dataTexture.image.data;
      if (glitching) {
        for (let i = 0; i < size * size; i++) {
          texData[i * 4] = Math.random() * 255 - 125;
          texData[i * 4 + 1] = Math.random() * 255 - 125;
        }
      }
      let residual = 0;
      for (let i = 0; i < size * size; i++) {
        texData[i * 4] *= relaxation;
        texData[i * 4 + 1] *= relaxation;
        residual = Math.max(residual, Math.abs(texData[i * 4]), Math.abs(texData[i * 4 + 1]));
      }

      const gridMouseX = size * mouseState.x;
      const gridMouseY = size * mouseState.y;
      const maxDist = size * mouse;

      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const distSq = Math.pow(gridMouseX - i, 2) + Math.pow(gridMouseY - j, 2);
          if (distSq < maxDist * maxDist) {
            const index = 4 * (i + size * j);
            const power = Math.min(maxDist / Math.sqrt(distSq), 10);
            texData[index] += strength * 100 * mouseState.vX * power;
            texData[index + 1] -= strength * 100 * mouseState.vY * power;
          }
        }
      }

      dataTexture.needsUpdate = true;
      renderer.render(scene, camera);

      // Without a mouse nothing disturbs the grid once the opening noise has
      // decayed, and every further frame would repaint the same image.
      if (!hasFinePointer && residual < SETTLED_BELOW) {
        settled = true;
        stopLoop();
      }
    };

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    } else {
      animate();
    }

    // Cleanup
    return () => {
      stopLoop();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener(FIXER_BREAK_EVENT, handleBreak);
      window.removeEventListener(FIXER_FIX_EVENT, stopGlitching);
      clearTimeout(glitchTimeout);

      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      } else if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }

      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);

      if (renderer) {
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }

      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (dataTexture) dataTexture.dispose();
      if (uniforms.uTexture.value) uniforms.uTexture.value.dispose();

      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      planeRef.current = null;
    };
  }, [grid, mouse, strength, relaxation, imageSrc]);

  if (!isWebGLAvailable) {
    return (
      <div
        aria-hidden="true"
        className={`w-full h-full bg-cover bg-center ${className}`}
        style={{ backgroundImage: `url(${imageSrc})` }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full h-full overflow-hidden ${className}`}
      style={{
        width: '100%',
        height: '100%',
        minWidth: '0',
        minHeight: '0'
      }}
    />
  );
};

export default GridDistortion;
