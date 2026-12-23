import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

export interface EdgeNodeArtifactProps {
  className?: string;
}

/** Isometric SVG fallback of the Industrial Edge-AI Compute Node (SSR & WebGL fallback) */
function StaticEdgeNodeSvg({ ledPulsing }: { ledPulsing: boolean }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 260 180" className="h-full w-full select-none" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.22" />
          <stop offset="65%" stopColor="#0f172a" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-top`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2e3545" />
          <stop offset="50%" stopColor="#1b202b" />
          <stop offset="100%" stopColor="#10131a" />
        </linearGradient>
        <linearGradient id={`${uid}-front`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#262c3a" />
          <stop offset="100%" stopColor="#12161f" />
        </linearGradient>
      </defs>

      {/* Soft contact shadow on alabaster surface */}
      <ellipse cx="130" cy="148" rx="76" ry="15" fill={`url(#${uid}-shadow)`} />

      {/* Brass SMA LoRa Antenna */}
      <line
        x1="184"
        y1="66"
        x2="196"
        y2="24"
        stroke="#1e2430"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <rect
        x="180"
        y="61"
        width="8"
        height="7"
        rx="1.5"
        transform="rotate(14 184 64)"
        fill="#d4a24c"
      />

      {/* Isometric Chassis Body */}
      <polygon
        points="130,44 206,74 130,104 54,74"
        fill={`url(#${uid}-top)`}
        stroke="#475569"
        strokeWidth="0.9"
      />
      <polygon
        points="54,74 130,104 130,136 54,106"
        fill={`url(#${uid}-front)`}
        stroke="#334155"
        strokeWidth="0.8"
      />
      <polygon
        points="130,104 206,74 206,106 130,136"
        fill="#141821"
        stroke="#334155"
        strokeWidth="0.8"
      />

      {/* CNC Heatsink Fins */}
      {Array.from({ length: 7 }).map((_, idx) => {
        const t = (idx + 1) / 8;
        const x1 = 62 + t * 68;
        const y1 = 71 - t * 26;
        const x2 = 128 + t * 68;
        const y2 = 97 - t * 26;
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#64748b"
            strokeOpacity="0.5"
            strokeWidth="2.2"
          />
        );
      })}

      {/* Signal Cyan Status & Inference LED Bar */}
      <line
        x1="72"
        y1="96"
        x2="110"
        y2="111"
        stroke={ledPulsing ? "#7dd3fc" : "#38bdf8"}
        strokeWidth={ledPulsing ? "4.2" : "2.8"}
        strokeLinecap="round"
      />
      {/* Industrial Amber LoRa TX/RX Micro-LED */}
      <circle cx="118" cy="114" r="2.2" fill="#f59e0b" />
    </svg>
  );
}

export function EdgeNodeArtifact({ className }: EdgeNodeArtifactProps) {
  const prefersReducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [ledPulsing, setLedPulsing] = useState(false);

  // Mutable physics state shared cleanly between React click handler and Three.js loop
  const physicsRef = useRef({
    spinVelocity: 0,
    hopVelocity: 0,
    hopHeight: 0,
    tiltImpulse: 0,
    ledPulse: 0,
  });

  const pulseTimeoutRef = useRef<number | null>(null);

  const triggerSpin = useCallback(() => {
    setSpinCount((c) => c + 1);
    setLedPulsing(true);

    if (pulseTimeoutRef.current !== null) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    pulseTimeoutRef.current = window.setTimeout(() => {
      setLedPulsing(false);
    }, 650);

    const p = physicsRef.current;
    p.ledPulse = 1.0;

    if (!prefersReducedMotion) {
      // Juicy angular impulse with cap so rapid clicks stay responsive and controlled
      p.spinVelocity = Math.min(34, p.spinVelocity + 14.5);
      p.hopVelocity = 1.55;
      p.tiltImpulse = 0.24;
    }
  }, [prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current !== null) {
        window.clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let cleanupFn: (() => void) | null = null;

    const initThree = async () => {
      try {
        const THREE = await import("three");
        if (cancelled || !mountRef.current) return;

        const rect = container.getBoundingClientRect();
        const width = Math.max(180, Math.floor(rect.width || 260));
        const height = Math.max(140, Math.floor(rect.height || 180));

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;

        const canvas = renderer.domElement;
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        canvas.setAttribute("aria-hidden", "true");
        container.appendChild(canvas);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
        camera.position.set(0, 1.95, 5.15);
        camera.lookAt(0, -0.04, 0);

        // Clean high-key studio lighting so anodized aluminum pops sharply on white alabaster
        const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 1.45);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
        keyLight.position.set(4.5, 6.5, 5.0);
        scene.add(keyLight);

        const cyanRimLight = new THREE.DirectionalLight(0x7dd3fc, 1.85);
        cyanRimLight.position.set(-5.2, 3.2, -3.6);
        scene.add(cyanRimLight);

        const amberFillLight = new THREE.DirectionalLight(0xfde68a, 0.75);
        amberFillLight.position.set(3.5, 1.5, -4.5);
        scene.add(amberFillLight);

        // --- Build Industrial Edge-AI Compute Node Assembly ---
        const nodeGroup = new THREE.Group();

        // Materials (shared for low draw overhead and crisp metallic look)
        const chassisMat = new THREE.MeshStandardMaterial({
          color: 0x1a1e28,
          metalness: 0.78,
          roughness: 0.34,
        });
        const finMat = new THREE.MeshStandardMaterial({
          color: 0x2a3140,
          metalness: 0.86,
          roughness: 0.24,
        });
        const bezelMat = new THREE.MeshStandardMaterial({
          color: 0x3b4458,
          metalness: 0.88,
          roughness: 0.26,
        });
        const darkPortMat = new THREE.MeshStandardMaterial({
          color: 0x090b10,
          metalness: 0.4,
          roughness: 0.7,
        });
        const brassMat = new THREE.MeshStandardMaterial({
          color: 0xd4a24c,
          metalness: 0.92,
          roughness: 0.22,
        });
        const antennaMat = new THREE.MeshStandardMaterial({
          color: 0x171b24,
          metalness: 0.35,
          roughness: 0.58,
        });
        const steelMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.94,
          roughness: 0.2,
        });
        const cyanLedMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.9,
          roughness: 0.15,
          metalness: 0.1,
        });
        const amberLedMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.1,
        });

        // 1. Main beveled-look industrial chassis core + bottom skirt
        const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 1.62), chassisMat);
        nodeGroup.add(mainBody);

        const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 1.68), bezelMat);
        bottomPlate.position.y = -0.28;
        nodeGroup.add(bottomPlate);

        // 4 subtle machined mounting rubber feet
        const footGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16);
        const footCoords: [number, number][] = [
          [-0.86, -0.62],
          [0.86, -0.62],
          [-0.86, 0.62],
          [0.86, 0.62],
        ];
        for (const [fx, fz] of footCoords) {
          const foot = new THREE.Mesh(footGeo, darkPortMat);
          foot.position.set(fx, -0.35, fz);
          nodeGroup.add(foot);
        }

        // 2. Top CNC-Milled Aluminum Heatsink Fin Array (11 precision fins)
        const finGeo = new THREE.BoxGeometry(0.065, 0.24, 1.54);
        const finCount = 11;
        for (let i = 0; i < finCount; i++) {
          const fin = new THREE.Mesh(finGeo, finMat);
          const xPos = -0.94 + (i / (finCount - 1)) * 1.88;
          fin.position.set(xPos, 0.38, 0);
          nodeGroup.add(fin);
        }

        // Top central machined telemetry bridge strip
        const topBridge = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.05, 0.26), bezelMat);
        topBridge.position.set(0, 0.49, 0);
        nodeGroup.add(topBridge);

        // 3. Front Brushed-Aluminum Faceplate + Corner Hex Screws + IO Ports
        const frontFace = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.42, 0.05), bezelMat);
        frontFace.position.set(0, 0, 0.81);
        nodeGroup.add(frontFace);

        // Corner precision stainless screws
        const screwGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6);
        const screwCoords: [number, number][] = [
          [-0.88, 0.14],
          [0.88, 0.14],
          [-0.88, -0.14],
          [0.88, -0.14],
        ];
        for (const [sx, sy] of screwCoords) {
          const screw = new THREE.Mesh(screwGeo, steelMat);
          screw.rotation.x = Math.PI / 2;
          screw.position.set(sx, sy, 0.835);
          nodeGroup.add(screw);
        }

        // Recessed Dual CAN-FD / Ethernet & USB-C IO ports on front-right
        const rjPortGeo = new THREE.BoxGeometry(0.24, 0.18, 0.04);
        const port1 = new THREE.Mesh(rjPortGeo, darkPortMat);
        port1.position.set(0.32, -0.02, 0.825);
        nodeGroup.add(port1);

        const port2 = new THREE.Mesh(rjPortGeo, darkPortMat);
        port2.position.set(0.62, -0.02, 0.825);
        nodeGroup.add(port2);

        const usbcPort = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.04), darkPortMat);
        usbcPort.position.set(0.02, -0.04, 0.825);
        nodeGroup.add(usbcPort);

        // 4. Glowing Signal Cyan Inference LED Lightbar + Point Light
        const cyanBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.045), cyanLedMat);
        cyanBar.position.set(-0.48, 0.06, 0.83);
        nodeGroup.add(cyanBar);

        const ledLight = new THREE.PointLight(0x38bdf8, 0.85, 3.2);
        ledLight.position.set(-0.48, 0.1, 1.05);
        nodeGroup.add(ledLight);

        // Dual Industrial Amber TX/RX Telemetry Micro-LEDs
        const microLedGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.035, 12);
        const txLed = new THREE.Mesh(microLedGeo, amberLedMat);
        txLed.rotation.x = Math.PI / 2;
        txLed.position.set(-0.72, -0.07, 0.835);
        nodeGroup.add(txLed);

        const rxLed = new THREE.Mesh(microLedGeo, amberLedMat);
        rxLed.rotation.x = Math.PI / 2;
        rxLed.position.set(-0.6, -0.07, 0.835);
        nodeGroup.add(rxLed);

        // 5. Rear-Right Brass SMA Connector & Stubby LoRa RF Antenna
        const antennaAssembly = new THREE.Group();
        antennaAssembly.position.set(0.86, 0.34, -0.62);
        antennaAssembly.rotation.z = -0.18;
        antennaAssembly.rotation.x = -0.12;

        const smaCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.095, 0.14, 12),
          brassMat,
        );
        antennaAssembly.add(smaCollar);

        const antennaBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.082, 0.22, 16),
          antennaMat,
        );
        antennaBase.position.y = 0.18;
        antennaAssembly.add(antennaBase);

        const antennaMast = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.064, 0.78, 16),
          antennaMat,
        );
        antennaMast.position.y = 0.66;
        antennaAssembly.add(antennaMast);

        const antennaCap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), antennaMat);
        antennaCap.position.y = 1.05;
        antennaAssembly.add(antennaCap);

        nodeGroup.add(antennaAssembly);

        // Initial hero presentation angle showing heatsink fins, cyan LED bezel, and antenna
        nodeGroup.rotation.set(0.18, -0.48, -0.04);
        scene.add(nodeGroup);

        // 6. Soft Contact Shadow Plane beneath the node
        const shadowCanvas = document.createElement("canvas");
        shadowCanvas.width = 256;
        shadowCanvas.height = 256;
        const sCtx = shadowCanvas.getContext("2d");
        if (sCtx) {
          const grad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 122);
          grad.addColorStop(0, "rgba(15, 23, 42, 0.26)");
          grad.addColorStop(0.55, "rgba(15, 23, 42, 0.09)");
          grad.addColorStop(1, "rgba(15, 23, 42, 0)");
          sCtx.fillStyle = grad;
          sCtx.fillRect(0, 0, 256, 256);
        }
        const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
        const shadowGeo = new THREE.PlaneGeometry(3.4, 2.5);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTexture,
          transparent: true,
          depthWrite: false,
        });
        const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -0.68;
        scene.add(shadowPlane);

        // ResizeObserver
        const resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const w = Math.max(120, Math.floor(entry.contentRect.width));
            const h = Math.max(100, Math.floor(entry.contentRect.height));
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
        });
        resizeObserver.observe(container);

        const handleContextLost = (e: Event) => {
          e.preventDefault();
          setWebglFailed(true);
          setWebglReady(false);
        };
        canvas.addEventListener("webglcontextlost", handleContextLost);

        let elapsed = 0;
        let lastTime = performance.now();

        const animate = (now: number) => {
          if (cancelled || !isVisible || !isTabVisible) {
            rafId = 0;
            return;
          }
          rafId = window.requestAnimationFrame(animate);

          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;
          elapsed += dt;

          const p = physicsRef.current;

          if (!prefersReducedMotion) {
            // Smooth exponential angular velocity decay + calm ambient rotation
            p.spinVelocity *= Math.exp(-dt * 2.45);
            if (p.spinVelocity < 0.01) p.spinVelocity = 0;

            nodeGroup.rotation.y += (0.34 + p.spinVelocity) * dt;

            // Spring-damped celebratory vertical hop
            p.hopHeight += p.hopVelocity * dt;
            p.hopVelocity -= (p.hopHeight * 42 + p.hopVelocity * 8.5) * dt;
            if (Math.abs(p.hopHeight) < 0.001 && Math.abs(p.hopVelocity) < 0.001) {
              p.hopHeight = 0;
              p.hopVelocity = 0;
            }

            p.tiltImpulse *= Math.exp(-dt * 4.5);
            const idleBob = Math.sin(elapsed * 1.45) * 0.045;
            nodeGroup.position.y = idleBob + Math.max(-0.04, p.hopHeight);
            nodeGroup.rotation.x = 0.18 + Math.sin(elapsed * 1.1) * 0.03 + p.tiltImpulse;
            nodeGroup.rotation.z = -0.04 + Math.cos(elapsed * 0.9) * 0.02;

            // Ground shadow responds softly to elevation
            const shadowScale = 1 - nodeGroup.position.y * 0.35;
            shadowPlane.scale.set(shadowScale, shadowScale, 1);
            shadowMat.opacity = Math.max(0.45, 0.92 - nodeGroup.position.y * 0.7);
          } else {
            nodeGroup.position.y = 0;
            nodeGroup.rotation.set(0.18, -0.48, -0.04);
            shadowPlane.scale.set(1, 1, 1);
            shadowMat.opacity = 0.85;
          }

          // LED inference pulse (works in both normal & reduced motion!)
          p.ledPulse *= Math.exp(-dt * 3.8);
          cyanLedMat.emissiveIntensity = 1.85 + p.ledPulse * 4.5;
          ledLight.intensity = 0.8 + p.ledPulse * 2.8;

          // Subtle LoRa amber activity blink
          amberLedMat.emissiveIntensity = prefersReducedMotion
            ? 1.4
            : 1.0 + 0.9 * (0.5 + 0.5 * Math.sin(elapsed * 5.2));

          renderer.render(scene, camera);
        };

        const startLoop = () => {
          if (cancelled || rafId || !isVisible || !isTabVisible) return;
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(animate);
        };

        const stopLoop = () => {
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        };

        const intersectionObserver = new IntersectionObserver(
          (entries) => {
            isVisible = entries.some((e) => e.isIntersecting);
            if (isVisible) startLoop();
            else stopLoop();
          },
          { threshold: 0.01 },
        );
        intersectionObserver.observe(container);

        const handleVisibilityChange = () => {
          isTabVisible = !document.hidden;
          if (isTabVisible) startLoop();
          else stopLoop();
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);

        renderer.render(scene, camera);
        setWebglReady(true);
        startLoop();

        cleanupFn = () => {
          stopLoop();
          intersectionObserver.disconnect();
          resizeObserver.disconnect();
          document.removeEventListener("visibilitychange", handleVisibilityChange);
          canvas.removeEventListener("webglcontextlost", handleContextLost);

          scene.traverse((obj) => {
            if ("geometry" in obj && obj.geometry) {
              (obj.geometry as { dispose: () => void }).dispose();
            }
            if ("material" in obj && obj.material) {
              const mat = obj.material;
              if (Array.isArray(mat)) {
                mat.forEach((m) => m.dispose());
              } else {
                (mat as { dispose: () => void }).dispose();
              }
            }
          });
          shadowTexture.dispose();
          renderer.dispose();

          if (canvas.parentNode === container) {
            container.removeChild(canvas);
          }
        };
      } catch {
        if (!cancelled) {
          setWebglFailed(true);
          setWebglReady(false);
        }
      }
    };

    initThree();

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [prefersReducedMotion]);

  return (
    <div
      className={cn(
        "relative mx-auto flex flex-col items-center justify-center pt-12 pb-6 sm:py-6",
        className,
      )}
    >
      <div className="relative flex items-center justify-center">
        {/* Interactive Accessible Trigger Wrapping the 3D Node */}
        <button
          type="button"
          onClick={triggerSpin}
          aria-label="Spin the 3D Edge-AI compute node"
          className={cn(
            "group relative h-[185px] w-[260px] cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-500 sm:h-[205px] sm:w-[295px]",
            "transition-transform duration-150 active:scale-[0.98]",
          )}
        >
          {/* SSR / WebGL Fallback Isometric Node */}
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-500",
              webglReady && !webglFailed ? "opacity-0" : "opacity-100",
            )}
          >
            <StaticEdgeNodeSvg ledPulsing={ledPulsing} />
          </div>

          {/* Live Three.js WebGL Mount */}
          <div
            ref={mountRef}
            className={cn(
              "absolute inset-0 transition-opacity duration-500",
              webglReady && !webglFailed ? "opacity-100" : "opacity-0",
            )}
          />
        </button>

        {/* Playful Curved Arrow & Editorial Italic Annotation (Wellspin-inspired) */}
        <div
          className="pointer-events-none absolute -top-11 left-1/2 flex -translate-x-1/2 flex-col items-center whitespace-nowrap sm:top-2 sm:-right-32 sm:left-auto sm:translate-x-0 sm:items-start"
          aria-hidden="true"
        >
          <span className="font-display text-xs italic tracking-tight text-neutral-600 sm:text-sm">
            {spinCount === 0 ? "Click to spin the node!" : "Click to spin it again!"}
          </span>
          {/* Mobile downward curved arrow pointing cleanly to the node center */}
          <svg
            width="36"
            height="28"
            viewBox="0 0 36 28"
            fill="none"
            className="mt-0.5 text-neutral-500 sm:hidden"
          >
            <path
              d="M 10 3 C 16 8, 19 15, 19 24"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <path
              d="M 14 19 L 19 25 L 24 19"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {/* Desktop side curved arrow */}
          <svg
            width="64"
            height="46"
            viewBox="0 0 64 46"
            fill="none"
            className="-ml-3 mt-0.5 hidden text-neutral-500 sm:block"
          >
            <path
              d="M 52 4 C 50 24, 32 34, 10 34"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <path
              d="M 16 29 L 9 34 L 16 39"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Subtle Telemetry Readout + Screen-Reader Live Announcement */}
      <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
        <span
          className={cn(
            "inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300",
            ledPulsing ? "bg-sky-400 shadow-[0_0_8px_#38bdf8]" : "bg-sky-500/70",
          )}
        />
        <span>EDGE NODE // JETSON-TX</span>
        {spinCount > 0 && (
          <span className="text-neutral-700">· SPINS {String(spinCount).padStart(2, "0")}</span>
        )}
      </div>

      <span className="sr-only" aria-live="polite">
        {spinCount > 0
          ? `Edge compute node spun ${spinCount} ${spinCount === 1 ? "time" : "times"}.`
          : ""}
      </span>
    </div>
  );
}
