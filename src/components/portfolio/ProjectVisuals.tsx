import { useId, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { ProjectVisualType } from "@/data/portfolio";
import { cn } from "@/lib/utils";

export interface ProjectVisualProps {
  type: ProjectVisualType;
  mode?: "card" | "detail";
  className?: string;
}

interface VisualMeta {
  eyebrow: string;
  footerLeft: string;
  footerRight: string;
  ariaLabel: string;
  backdropClass: string;
  accentDotClass: string;
}

const VISUAL_META: Record<ProjectVisualType, VisualMeta> = {
  "r-sense": {
    eyebrow: "IMU-Z + LORA 915MHz",
    footerLeft: "FREE-RTOS EDGE FILTER",
    footerRight: "-45% TX PAYLOAD",
    ariaLabel:
      "Schematic showing road surface IMU vibration roughness waveform and LoRa sensor node relay",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_24%_22%,rgba(56,189,248,0.22),transparent_56%),radial-gradient(ellipse_at_82%_78%,rgba(245,158,11,0.18),transparent_52%),linear-gradient(155deg,#070b14_0%,#0a101c_55%,#06080e_100%)]",
    accentDotClass: "bg-sky-400",
  },
  metrics: {
    eyebrow: "3D POINT CLOUD MESH",
    footerLeft: "IRREGULAR CARGO TOPOLOGY",
    footerRight: "dV = ∫∫ z(x,y) dx dy",
    ariaLabel:
      "Schematic showing 3D depth point cloud reconstruction and volumetric surface mesh over a dump truck bed",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_76%_24%,rgba(56,189,248,0.24),transparent_54%),radial-gradient(ellipse_at_22%_82%,rgba(245,158,11,0.2),transparent_52%),linear-gradient(160deg,#080c15_0%,#0c1320_52%,#06080f_100%)]",
    accentDotClass: "bg-amber-400",
  },
  "can-bus": {
    eyebrow: "CANH / CANL 500 KBPS",
    footerLeft: "ESP32 DIFFERENTIAL BRIDGE",
    footerRight: "PGN 0x18FEF100",
    ariaLabel:
      "Schematic showing differential CANH and CANL bus signals decoded by an ESP32 telemetry bridge",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_28%_75%,rgba(245,158,11,0.22),transparent_55%),radial-gradient(ellipse_at_78%_20%,rgba(56,189,248,0.18),transparent_55%),linear-gradient(150deg,#090b12_0%,#11131d_55%,#07080d_100%)]",
    accentDotClass: "bg-amber-400",
  },
  "edge-llm": {
    eyebrow: "JETSON NANO // 16K RAG",
    footerLeft: "4-BIT QUANTIZED REASONER",
    footerRight: "100% OFFLINE",
    ariaLabel:
      "Schematic showing on-device CAN telemetry streaming into a RAG vector store and quantized LLM diagnostic core on NVIDIA Jetson",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_50%_46%,rgba(56,189,248,0.26),transparent_52%),radial-gradient(ellipse_at_82%_20%,rgba(129,140,248,0.22),transparent_52%),linear-gradient(160deg,#070914_0%,#0d1122_52%,#06070d_100%)]",
    accentDotClass: "bg-sky-400",
  },
  pothole: {
    eyebrow: "YOLO + STEREO DEPTH",
    footerLeft: "S / M / L SEVERITY CLASS",
    footerRight: "UP TO 80% ACC",
    ariaLabel:
      "Schematic showing road pavement corridor with stereo-depth topographic contours and pothole severity bounding boxes",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_68%_36%,rgba(245,158,11,0.22),transparent_54%),radial-gradient(ellipse_at_20%_76%,rgba(20,184,166,0.18),transparent_54%),linear-gradient(155deg,#090b10_0%,#13151d_54%,#07080c_100%)]",
    accentDotClass: "bg-amber-400",
  },
  traffic: {
    eyebrow: "MULTI-LANE CV TRIPWIRE",
    footerLeft: "CCTV CORRIDOR TRACKING",
    footerRight: "UP TO 95% ACC",
    ariaLabel:
      "Schematic showing four highway lanes with virtual computer vision tripwires and tracked vehicle trajectories",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_30%_30%,rgba(16,185,129,0.2),transparent_56%),radial-gradient(ellipse_at_78%_76%,rgba(56,189,248,0.2),transparent_54%),linear-gradient(155deg,#060b10_0%,#0a151c_54%,#06080d_100%)]",
    accentDotClass: "bg-emerald-400",
  },
  techcare: {
    eyebrow: "NEO4J + LANGGRAPH AGENT",
    footerLeft: "PPI / EMR KNOWLEDGE GRAPH",
    footerRight: "AGENTIC GRAPHRAG",
    ariaLabel:
      "Schematic showing an agentic GraphRAG Neo4j knowledge graph connecting industrial sites, units, faults, and remedies",
    backdropClass:
      "bg-[radial-gradient(ellipse_at_62%_30%,rgba(139,92,246,0.24),transparent_54%),radial-gradient(ellipse_at_24%_76%,rgba(56,189,248,0.22),transparent_52%),linear-gradient(155deg,#080914_0%,#111024_52%,#07080e_100%)]",
    accentDotClass: "bg-violet-400",
  },
};

function RSenseSchematic({
  reduce,
  loop,
  detail,
}: {
  reduce: boolean;
  loop: boolean;
  detail: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wave`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
          <stop offset="35%" stopColor="#38bdf8" stopOpacity="1" />
          <stop offset="68%" stopColor="#f59e0b" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${uid}-area`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Road baseline horizon */}
      <line
        x1="36"
        y1="226"
        x2="604"
        y2="226"
        stroke="rgba(148,163,184,0.24)"
        strokeDasharray="4 6"
      />
      <text x="42" y="218" fill="rgba(148,163,184,0.55)" fontSize="9" fontFamily="monospace">
        SMOOTH BASELINE (0.2G)
      </text>

      {/* Filled signal envelope */}
      <path
        d="M36 226 L74 220 L108 228 L142 198 L164 244 L192 178 L224 222 L262 214 L302 226 L338 148 L362 252 L392 132 L416 236 L450 202 L488 224 L528 190 L562 222 L604 216 L604 275 L36 275 Z"
        fill={`url(#${uid}-area)`}
      />

      {/* IMU Z-Axis Roughness Trace */}
      <motion.path
        d="M36 226 L74 220 L108 228 L142 198 L164 244 L192 178 L224 222 L262 214 L302 226 L338 148 L362 252 L392 132 L416 236 L450 202 L488 224 L528 190 L562 222 L604 216"
        fill="none"
        stroke={`url(#${uid}-wave)`}
        strokeWidth="2.6"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0.25, opacity: 0.6 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: [0.23, 1, 0.32, 1] }}
      />

      {/* Classified Roughness Anomaly Window */}
      <rect
        x="324"
        y="116"
        width="104"
        height="148"
        rx="6"
        fill="rgba(245,158,11,0.08)"
        stroke="rgba(245,158,11,0.55)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <text x="334" y="130" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">
        CLASS: ROUGH
      </text>

      {/* LoRa Field Nodes + Propagation Arcs */}
      {[
        { x: 164, y: 120, label: "NODE-01" },
        { x: 376, y: 84, label: "EDGE-PI" },
        { x: 548, y: 112, label: "LORA-GW" },
      ].map((node, idx) => (
        <g key={node.label}>
          {/* Connecting RF Telemetry Arc */}
          {idx < 2 && (
            <path
              d={idx === 0 ? "M 176 116 Q 270 52 364 84" : "M 388 84 Q 468 54 536 108"}
              fill="none"
              stroke={idx === 0 ? "rgba(56,189,248,0.55)" : "rgba(245,158,11,0.65)"}
              strokeWidth="1.35"
              strokeDasharray="5 5"
            />
          )}

          {/* Concentric RF pulse ring */}
          <motion.circle
            key={loop ? "pulse" : "rest"}
            cx={node.x}
            cy={node.y}
            r={22}
            fill="none"
            stroke={idx === 1 ? "#f59e0b" : "#38bdf8"}
            strokeOpacity="0.45"
            strokeWidth="1.1"
            animate={loop ? { r: [14, 30], opacity: [0.65, 0] } : undefined}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              delay: idx * 0.7,
              ease: "easeOut",
            }}
          />

          <circle
            cx={node.x}
            cy={node.y}
            r="12"
            fill="#0b111e"
            stroke={idx === 1 ? "#f59e0b" : "#38bdf8"}
            strokeWidth="1.6"
          />
          <circle cx={node.x} cy={node.y} r="3.5" fill={idx === 1 ? "#fbbf24" : "#7dd3fc"} />
          <text
            x={node.x}
            y={node.y - 18}
            textAnchor="middle"
            fill="rgba(226,232,240,0.85)"
            fontSize="9.5"
            fontFamily="monospace"
          >
            {node.label}
          </text>
        </g>
      ))}

      {/* Animated LoRa Telemetry Packet */}
      {loop && (
        <motion.circle
          r="3.8"
          fill="#fbbf24"
          animate={{
            cx: [176, 270, 376, 468, 548],
            cy: [116, 72, 84, 74, 112],
          }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
        />
      )}

      {detail && (
        <g fontFamily="monospace" fontSize="9.5" fill="rgba(186,230,253,0.75)">
          <rect
            x="40"
            y="294"
            width="168"
            height="28"
            rx="4"
            fill="rgba(15,23,42,0.75)"
            stroke="rgba(56,189,248,0.28)"
          />
          <text x="52" y="312">
            IMU 200Hz → SEMI-SUP ML
          </text>
          <rect
            x="224"
            y="294"
            width="172"
            height="28"
            rx="4"
            fill="rgba(15,23,42,0.75)"
            stroke="rgba(245,158,11,0.3)"
          />
          <text x="236" y="312">
            PACKET: [ID|CLS|GPS|CRC]
          </text>
        </g>
      )}
    </svg>
  );
}

function MetricsSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  // Deterministic 7x6 isometric terrain point cloud over dump truck bed
  const cols = 8;
  const rows = 6;
  const grid: { x: number; y: number; z: number }[][] = [];

  for (let r = 0; r < rows; r++) {
    const rowPts: { x: number; y: number; z: number }[] = [];
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const v = r / (rows - 1);
      // Irregular gravel mound topology (peaks near center-back)
      const dx = u - 0.52;
      const dy = v - 0.48;
      const dome = Math.exp(-(dx * dx * 7.2 + dy * dy * 8.4)) * 78;
      const ripple = Math.sin(u * 9.5 + v * 4.2) * 8 + Math.cos(v * 8.0) * 6;
      const edgeDrop = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const z = Math.max(4, (dome + ripple) * (0.28 + 0.72 * edgeDrop));

      // Isometric projection
      const isoX = 320 + (u - v) * 190;
      const isoY = 248 + (u + v - 1) * 76 - z;
      rowPts.push({ x: isoX, y: isoY, z });
    }
    grid.push(rowPts);
  }

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      {/* Isometric Haul Bed Containment Wireframe */}
      <g fill="none" stroke="rgba(148,163,184,0.32)" strokeWidth="1.2">
        <polygon points="320,174 510,250 320,326 130,250" strokeDasharray="4 4" />
        <polygon points="320,138 510,214 320,290 130,214" stroke="rgba(56,189,248,0.32)" />
        <line x1="130" y1="214" x2="130" y2="250" />
        <line x1="510" y1="214" x2="510" y2="250" />
        <line x1="320" y1="290" x2="320" y2="326" />
      </g>

      {/* Surface Mesh Wireframe Edges */}
      <g strokeWidth="1" fill="none">
        {grid.map((row, r) =>
          row.map((pt, c) => (
            <g key={`${r}-${c}`}>
              {c < cols - 1 && (
                <line
                  x1={pt.x.toFixed(1)}
                  y1={pt.y.toFixed(1)}
                  x2={row[c + 1].x.toFixed(1)}
                  y2={row[c + 1].y.toFixed(1)}
                  stroke={pt.z > 48 ? "rgba(245,158,11,0.55)" : "rgba(56,189,248,0.42)"}
                />
              )}
              {r < rows - 1 && (
                <line
                  x1={pt.x.toFixed(1)}
                  y1={pt.y.toFixed(1)}
                  x2={grid[r + 1][c].x.toFixed(1)}
                  y2={grid[r + 1][c].y.toFixed(1)}
                  stroke={pt.z > 48 ? "rgba(245,158,11,0.5)" : "rgba(56,189,248,0.36)"}
                />
              )}
            </g>
          )),
        )}
      </g>

      {/* Color-Graded Depth Point Cloud Nodes */}
      <g>
        {grid.flat().map((pt, idx) => {
          const isPeak = pt.z > 50;
          const isMid = pt.z > 28;
          return (
            <circle
              key={idx}
              cx={pt.x.toFixed(1)}
              cy={pt.y.toFixed(1)}
              r={isPeak ? 3.2 : isMid ? 2.4 : 1.7}
              fill={isPeak ? "#f59e0b" : isMid ? "#38bdf8" : "#94a3b8"}
              opacity={isPeak ? 0.98 : 0.78}
            />
          );
        })}
      </g>

      {/* Overhead Depth Sensor Camera & Laser Scan Cone */}
      <g>
        <rect
          x="294"
          y="42"
          width="52"
          height="18"
          rx="4"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="1.4"
        />
        <circle cx="312" cy="51" r="2.8" fill="#38bdf8" />
        <circle cx="328" cy="51" r="2.8" fill="#f59e0b" />
        <polygon
          points="320,60 470,194 170,194"
          fill="rgba(56,189,248,0.06)"
          stroke="rgba(56,189,248,0.22)"
          strokeDasharray="3 5"
        />
      </g>

      {/* Animated Horizontal Laser Scan Sweep */}
      {loop && (
        <motion.line
          x1="168"
          x2="472"
          stroke="#38bdf8"
          strokeWidth="1.6"
          strokeOpacity="0.85"
          animate={{ y1: [142, 274, 142], y2: [142, 274, 142] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Elevation Axis Legend */}
      <g fontFamily="monospace" fontSize="9.5" fill="rgba(226,232,240,0.8)">
        <line x1="544" y1="112" x2="544" y2="238" stroke="rgba(148,163,184,0.35)" />
        <circle cx="544" cy="116" r="3" fill="#f59e0b" />
        <text x="554" y="120">
          Z-MAX
        </text>
        <circle cx="544" cy="176" r="3" fill="#38bdf8" />
        <text x="554" y="180">
          Z-MID
        </text>
        <circle cx="544" cy="234" r="3" fill="#94a3b8" />
        <text x="554" y="238">
          BED 0
        </text>
      </g>

      {detail && (
        <text x="40" y="318" fill="rgba(186,230,253,0.75)" fontSize="9.5" fontFamily="monospace">
          DELAUNAY SURFACE INTEGRATION · EDGE ENCLOSURE · ZERO CLOUD LATENCY
        </text>
      )}
    </svg>
  );
}

function CanBusSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      {/* Oscilloscope Differential Voltage Frame */}
      <rect
        x="42"
        y="62"
        width="556"
        height="118"
        rx="8"
        fill="rgba(9,13,22,0.72)"
        stroke="rgba(148,163,184,0.22)"
      />
      {/* 2.5V Recessive Centerline */}
      <line
        x1="56"
        y1="121"
        x2="584"
        y2="121"
        stroke="rgba(148,163,184,0.24)"
        strokeDasharray="3 5"
      />
      <text x="56" y="79" fill="#38bdf8" fontSize="9.5" fontFamily="monospace">
        CANH (2.5V → 3.5V)
      </text>
      <text x="56" y="170" fill="#f59e0b" fontSize="9.5" fontFamily="monospace">
        CANL (2.5V → 1.5V)
      </text>

      {/* Differential CANH Square-Wave Signal */}
      <path
        d="M58 121 H112 V88 H152 V121 H178 V88 H206 V121 H246 V88 H292 V121 H322 V88 H348 V121 H396 V88 H448 V121 H484 V88 H522 V121 H582"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.2"
      />
      {/* Mirrored Differential CANL Square-Wave Signal */}
      <path
        d="M58 121 H112 V154 H152 V121 H178 V154 H206 V121 H246 V154 H292 V121 H322 V154 H348 V121 H396 V154 H448 V121 H484 V154 H522 V121 H582"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2.2"
      />

      {/* Hardware Pipeline Nodes: SCANIA ECU -> ESP32 BRIDGE -> STRUCTURED SCHEMA */}
      <line x1="158" y1="252" x2="262" y2="252" stroke="#38bdf8" strokeWidth="1.8" />
      <line x1="158" y1="262" x2="262" y2="262" stroke="#f59e0b" strokeWidth="1.8" />
      <line
        x1="378"
        y1="257"
        x2="478"
        y2="257"
        stroke="rgba(148,163,184,0.6)"
        strokeWidth="1.8"
        strokeDasharray="4 4"
      />

      {/* Traveling Data Frame Packets */}
      {loop && (
        <>
          <motion.circle
            r="4"
            fill="#38bdf8"
            animate={{ cx: [164, 258], cy: [252, 252] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
          />
          <motion.circle
            r="4"
            fill="#f59e0b"
            animate={{ cx: [258, 164], cy: [262, 262] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: "linear" }}
          />
          <motion.circle
            r="4"
            fill="#e2e8f0"
            animate={{ cx: [384, 474], cy: [257, 257] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
          />
        </>
      )}

      {/* Node 1: Heavy Vehicle ECU */}
      <g>
        <rect
          x="42"
          y="222"
          width="116"
          height="68"
          rx="8"
          fill="#0d1320"
          stroke="rgba(148,163,184,0.4)"
        />
        <text
          x="100"
          y="248"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="11"
          fontFamily="monospace"
          fontWeight="600"
        >
          ECU BUS
        </text>
        <text
          x="100"
          y="266"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="9"
          fontFamily="monospace"
        >
          J1939 RAW
        </text>
      </g>

      {/* Node 2: ESP32 / Arduino Acquisition Bridge */}
      <g>
        <rect
          x="262"
          y="216"
          width="116"
          height="80"
          rx="8"
          fill="#101829"
          stroke="#38bdf8"
          strokeWidth="1.6"
        />
        <text
          x="320"
          y="246"
          textAnchor="middle"
          fill="#7dd3fc"
          fontSize="11"
          fontFamily="monospace"
          fontWeight="600"
        >
          ESP32 MCU
        </text>
        <text
          x="320"
          y="264"
          textAnchor="middle"
          fill="#cbd5e1"
          fontSize="9"
          fontFamily="monospace"
        >
          MCP2515 RX
        </text>
        <text
          x="320"
          y="280"
          textAnchor="middle"
          fill="#fbbf24"
          fontSize="8.5"
          fontFamily="monospace"
        >
          DECODE PGN
        </text>
      </g>

      {/* Node 3: Telemetry Schema */}
      <g>
        <rect
          x="478"
          y="222"
          width="120"
          height="68"
          rx="8"
          fill="#0d1320"
          stroke="rgba(245,158,11,0.55)"
        />
        <text
          x="538"
          y="246"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="10.5"
          fontFamily="monospace"
          fontWeight="600"
        >
          TELEMETRY
        </text>
        <text
          x="538"
          y="264"
          textAnchor="middle"
          fill="#fbbf24"
          fontSize="8.8"
          fontFamily="monospace"
        >
          RPM · TEMP · DTC
        </text>
      </g>

      {detail && (
        <text x="42" y="320" fill="rgba(253,224,71,0.72)" fontSize="9.5" fontFamily="monospace">
          FRAME: 0x0CF00400 [8] F0 7D 8A 24 00 12 FF 0C → STRUCTURED JSON STREAM
        </text>
      )}
    </svg>
  );
}

function EdgeLlmSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  const uid = useId().replace(/:/g, "");
  const ragNodes = [
    { x: 204, y: 102, label: "DTC VEC" },
    { x: 204, y: 180, label: "MANUALS" },
    { x: 204, y: 258, label: "SYMPTOMS" },
  ];

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#6366f1" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#070914" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Input Stream -> RAG Nodes -> Jetson Core -> Diagnostic Report */}
      <g stroke="rgba(148,163,184,0.34)" strokeWidth="1.35" fill="none">
        {ragNodes.map((n) => (
          <g key={n.label}>
            <path d={`M 118 180 C 148 180, 150 ${n.y}, ${n.x - 36} ${n.y}`} />
            <path
              d={`M ${n.x + 36} ${n.y} C 282 ${n.y}, 286 180, 326 180`}
              stroke="rgba(56,189,248,0.52)"
            />
          </g>
        ))}
        <line x1="422" y1="180" x2="478" y2="180" stroke="#f59e0b" strokeWidth="1.6" />
      </g>

      {/* Input CAN Anomaly Node */}
      <rect
        x="34"
        y="146"
        width="84"
        height="68"
        rx="8"
        fill="#0d1322"
        stroke="rgba(245,158,11,0.65)"
      />
      <text
        x="76"
        y="174"
        textAnchor="middle"
        fill="#fbbf24"
        fontSize="10"
        fontFamily="monospace"
        fontWeight="600"
      >
        CAN DTC
      </text>
      <text x="76" y="192" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
        ANOMALY
      </text>

      {/* Vector Index Retrieval Nodes */}
      {ragNodes.map((n) => (
        <g key={n.label}>
          <rect
            x={n.x - 36}
            y={n.y - 20}
            width="72"
            height="40"
            rx="6"
            fill="#0c1424"
            stroke="rgba(56,189,248,0.5)"
          />
          <text
            x={n.x}
            y={n.y + 3}
            textAnchor="middle"
            fill="#bae6fd"
            fontSize="9"
            fontFamily="monospace"
          >
            {n.label}
          </text>
        </g>
      ))}

      {/* Central Luminous Jetson Nano 4-Bit LLM Core */}
      <circle cx="374" cy="180" r="82" fill={`url(#${uid}-core)`} />
      <motion.circle
        key={loop ? "spin" : "rest"}
        cx="374"
        cy="180"
        r="52"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.4"
        strokeDasharray="6 6"
        animate={loop ? { rotate: 360 } : undefined}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        style={{ transformOrigin: "374px 180px" }}
      />
      <circle cx="374" cy="180" r="42" fill="#0a1020" stroke="#7dd3fc" strokeWidth="1.8" />
      <text
        x="374"
        y="173"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="11"
        fontFamily="monospace"
        fontWeight="700"
      >
        JETSON
      </text>
      <text x="374" y="189" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="monospace">
        16K LLM
      </text>

      {/* Output Root-Cause Diagnostic Card */}
      <g>
        <rect
          x="478"
          y="124"
          width="130"
          height="112"
          rx="8"
          fill="#0d1322"
          stroke="rgba(56,189,248,0.65)"
        />
        <text x="492" y="146" fill="#38bdf8" fontSize="9.5" fontFamily="monospace" fontWeight="600">
          DIAGNOSIS
        </text>
        <line x1="492" y1="154" x2="594" y2="154" stroke="rgba(148,163,184,0.22)" />
        <text x="492" y="172" fill="#f8fafc" fontSize="8.8" fontFamily="monospace">
          PART: INJ-RAIL
        </text>
        <text x="492" y="190" fill="#fbbf24" fontSize="8.8" fontFamily="monospace">
          CAUSE: DROP-P
        </text>
        <text x="492" y="208" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
          FIX: CHECK VLV
        </text>
        <rect x="492" y="218" width="66" height="10" rx="2" fill="rgba(56,189,248,0.22)" />
      </g>

      {/* Animated Attention Signal Pulse */}
      {loop && (
        <motion.circle
          r="3.8"
          fill="#7dd3fc"
          animate={{ cx: [118, 204, 330, 478], cy: [180, 102, 180, 180] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {detail && (
        <text x="40" y="320" fill="rgba(186,230,253,0.72)" fontSize="9.5" fontFamily="monospace">
          LLAMAINDEX VECTOR RETRIEVAL · QUANTIZED EDGE WEIGHTS · SUB-SECOND FAULT ISOLATION
        </text>
      )}
    </svg>
  );
}

function PotholeSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  const defects = [
    { x: 185, y: 188, rx: 32, ry: 20, sev: "SMALL", color: "#38bdf8", depth: "-2.4cm" },
    { x: 326, y: 156, rx: 46, ry: 28, sev: "MEDIUM", color: "#f59e0b", depth: "-5.1cm" },
    { x: 468, y: 204, rx: 56, ry: 34, sev: "LARGE", color: "#fb7185", depth: "-8.9cm" },
  ];

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      {/* Perspective Highway Pavement Corridor */}
      <polygon
        points="160,64 480,64 606,274 34,274"
        fill="rgba(15,23,42,0.45)"
        stroke="rgba(148,163,184,0.28)"
      />
      <line
        x1="320"
        y1="64"
        x2="320"
        y2="274"
        stroke="rgba(226,232,240,0.2)"
        strokeDasharray="10 10"
      />

      {/* Topographic Depth Contours + Bounding Boxes for 3 Severity Classes */}
      {defects.map((d) => (
        <g key={d.sev}>
          {/* Concentric Stereo-Depth Topographic Contours */}
          <ellipse
            cx={d.x}
            cy={d.y}
            rx={d.rx}
            ry={d.ry}
            fill={d.color}
            fillOpacity="0.1"
            stroke={d.color}
            strokeOpacity="0.45"
          />
          <ellipse
            cx={d.x}
            cy={d.y}
            rx={d.rx * 0.66}
            ry={d.ry * 0.66}
            fill={d.color}
            fillOpacity="0.16"
            stroke={d.color}
            strokeOpacity="0.7"
          />
          <ellipse
            cx={d.x}
            cy={d.y}
            rx={d.rx * 0.34}
            ry={d.ry * 0.34}
            fill={d.color}
            fillOpacity="0.32"
          />

          {/* CV Detection Bounding Box with Corner Brackets */}
          <rect
            x={d.x - d.rx - 8}
            y={d.y - d.ry - 8}
            width={(d.rx + 8) * 2}
            height={(d.ry + 8) * 2}
            fill="none"
            stroke={d.color}
            strokeWidth="1.5"
            strokeDasharray="10 6"
          />

          {/* Label Tag */}
          <rect
            x={d.x - d.rx - 8}
            y={d.y - d.ry - 26}
            width={d.sev === "MEDIUM" ? 104 : 96}
            height="16"
            rx="2"
            fill="#090d16"
            stroke={d.color}
            strokeWidth="0.9"
          />
          <text
            x={d.x - d.rx - 2}
            y={d.y - d.ry - 15}
            fill={d.color}
            fontSize="8.8"
            fontFamily="monospace"
            fontWeight="600"
          >
            {d.sev} {d.depth}
          </text>
        </g>
      ))}

      {/* Stereo Depth Cross-Section Profile Bar */}
      <g>
        <rect
          x="42"
          y="290"
          width="556"
          height="36"
          rx="6"
          fill="rgba(9,13,22,0.8)"
          stroke="rgba(148,163,184,0.22)"
        />
        <path
          d="M56 304 H160 Q185 312 210 304 H284 Q326 318 368 304 H420 Q468 324 516 304 H584"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
        />
        <text x="58" y="301" fill="rgba(148,163,184,0.75)" fontSize="8.5" fontFamily="monospace">
          DEPTH PROFILE Z(x)
        </text>
      </g>

      {/* Live Scan Sweep Line */}
      {loop && (
        <motion.line
          x1="90"
          x2="550"
          stroke="rgba(251,191,36,0.65)"
          strokeWidth="1.4"
          animate={{ y1: [78, 260, 78], y2: [78, 260, 78] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {detail && (
        <text x="42" y="54" fill="rgba(253,224,71,0.78)" fontSize="9.5" fontFamily="monospace">
          YOLO + DETECTRON2 + STEREO DEPTH DIAMETER QUANTIFICATION
        </text>
      )}
    </svg>
  );
}

function TrafficSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  const lanes = [125, 245, 365, 485];
  const vehicles = [
    { lane: 0, startY: 72, endY: 288, id: "ID-04", color: "#38bdf8", dur: 3.4 },
    { lane: 1, startY: 274, endY: 66, id: "ID-11", color: "#34d399", dur: 3.9 },
    { lane: 2, startY: 96, endY: 294, id: "ID-19", color: "#38bdf8", dur: 3.1 },
    { lane: 3, startY: 266, endY: 76, id: "ID-27", color: "#f59e0b", dur: 4.2 },
  ];

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      {/* 4-Lane Highway Corridor */}
      <rect
        x="74"
        y="52"
        width="492"
        height="256"
        rx="8"
        fill="rgba(8,14,22,0.65)"
        stroke="rgba(148,163,184,0.26)"
      />

      {/* Dashed Lane Dividers */}
      {[196, 320, 444].map((x) => (
        <line
          key={x}
          x1={x}
          y1="56"
          x2={x}
          y2="304"
          stroke={x === 320 ? "rgba(245,158,11,0.45)" : "rgba(148,163,184,0.28)"}
          strokeWidth={x === 320 ? "2" : "1.2"}
          strokeDasharray={x === 320 ? undefined : "10 10"}
        />
      ))}

      {/* Lane Labels */}
      {lanes.map((x, idx) => (
        <text
          key={x}
          x={x + 12}
          y="72"
          textAnchor="middle"
          fill="rgba(148,163,184,0.65)"
          fontSize="9"
          fontFamily="monospace"
        >
          LANE 0{idx + 1}
        </text>
      ))}

      {/* Dual Glowing Virtual Tripwire Counting Gates */}
      <line
        x1="74"
        y1="158"
        x2="566"
        y2="158"
        stroke="#34d399"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      <text x="84" y="150" fill="#34d399" fontSize="9" fontFamily="monospace" fontWeight="600">
        VIRTUAL TRIPWIRE A — NORTHBOUND
      </text>

      <line
        x1="74"
        y1="218"
        x2="566"
        y2="218"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      <text x="84" y="234" fill="#38bdf8" fontSize="9" fontFamily="monospace" fontWeight="600">
        VIRTUAL TRIPWIRE B — SOUTHBOUND
      </text>

      {/* Tracked Vehicle Bounding Silhouettes + Trajectory Vectors */}
      {vehicles.map((v) => {
        const cx = lanes[v.lane] + 12;
        const staticY = v.lane % 2 === 0 ? 128 : 244;
        return (
          <motion.g
            key={`${v.id}-${loop ? "drive" : "rest"}`}
            initial={{ y: staticY }}
            animate={loop ? { y: [v.startY, v.endY] } : undefined}
            transition={{
              duration: v.dur,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            {/* Trajectory Vector */}
            <line
              x1={cx}
              y1={0}
              x2={cx}
              y2={v.endY > v.startY ? -24 : 24}
              stroke={v.color}
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
            {/* Bounding Box */}
            <rect
              x={cx - 22}
              y={-15}
              width="44"
              height="30"
              rx="4"
              fill={v.color}
              fillOpacity="0.16"
              stroke={v.color}
              strokeWidth="1.6"
            />
            <text
              x={cx}
              y="3"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="600"
            >
              {v.id}
            </text>
          </motion.g>
        );
      })}

      {detail && (
        <text x="74" y="330" fill="rgba(167,243,208,0.8)" fontSize="9.5" fontFamily="monospace">
          YOLO + OPENCV CENTROID TRACKER · DIRECTIONAL CORRIDOR THROUGHPUT STREAM
        </text>
      )}
    </svg>
  );
}

function TechCareSchematic({ loop, detail }: { loop: boolean; detail: boolean }) {
  const nodes = [
    { id: "query", x: 96, y: 180, r: 28, label: "AGENT", sub: "LANGGRAPH", color: "#a78bfa" },
    { id: "site", x: 232, y: 94, r: 24, label: "SITE", sub: "KALTIM", color: "#38bdf8" },
    { id: "emr", x: 232, y: 264, r: 24, label: "EMR/PPI", sub: "LOGS", color: "#38bdf8" },
    { id: "unit", x: 368, y: 178, r: 29, label: "UNIT", sub: "HD785", color: "#7dd3fc" },
    { id: "fault", x: 512, y: 108, r: 26, label: "FAULT", sub: "HYD-LEAK", color: "#f59e0b" },
    { id: "remedy", x: 512, y: 252, r: 26, label: "REMEDY", sub: "SEAL-KIT", color: "#34d399" },
  ];

  const edges: [number, number, string][] = [
    [0, 1, "FILTER"],
    [0, 2, "RETRIEVE"],
    [1, 3, "OPERATES"],
    [2, 3, "REPORTS"],
    [3, 4, "HAS_FAULT"],
    [3, 5, "RESOLVED_BY"],
    [4, 5, "REMEDY"],
  ];

  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
      {/* Knowledge Graph Relationship Edges */}
      <g>
        {edges.map(([a, b, rel], idx) => {
          const na = nodes[a];
          const nb = nodes[b];
          const mx = (na.x + nb.x) * 0.5;
          const my = (na.y + nb.y) * 0.5;
          return (
            <g key={idx}>
              <line
                x1={na.x}
                y1={na.y}
                x2={nb.x}
                y2={nb.y}
                stroke={idx >= 4 ? "rgba(245,158,11,0.48)" : "rgba(139,92,246,0.45)"}
                strokeWidth="1.5"
              />
              {detail && (
                <text
                  x={mx}
                  y={my - 5}
                  textAnchor="middle"
                  fill="rgba(203,213,225,0.68)"
                  fontSize="7.8"
                  fontFamily="monospace"
                >
                  {rel}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Animated Graph Traversal Pulse */}
      {loop && (
        <motion.circle
          r="4.2"
          fill="#c4b5fd"
          animate={{
            cx: [96, 232, 368, 512, 512],
            cy: [180, 94, 178, 108, 252],
          }}
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Typed Knowledge Graph Nodes */}
      {nodes.map((n, idx) => (
        <g key={n.id}>
          {idx === 0 && loop && (
            <motion.circle
              cx={n.x}
              cy={n.y}
              r={n.r + 8}
              fill="none"
              stroke={n.color}
              strokeOpacity="0.45"
              strokeDasharray="5 5"
              animate={{ rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: `${n.x}px ${n.y}px` }}
            />
          )}
          <circle cx={n.x} cy={n.y} r={n.r} fill="#0b0e1b" stroke={n.color} strokeWidth="1.8" />
          <text
            x={n.x}
            y={n.y - 1}
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="9.5"
            fontFamily="monospace"
            fontWeight="600"
          >
            {n.label}
          </text>
          <text
            x={n.x}
            y={n.y + 11}
            textAnchor="middle"
            fill={n.color}
            fontSize="7.5"
            fontFamily="monospace"
          >
            {n.sub}
          </text>
        </g>
      ))}

      {detail && (
        <text x="42" y="328" fill="rgba(196,181,253,0.78)" fontSize="9.5" fontFamily="monospace">
          NEO4J PROPERTY GRAPH + HYBRID VECTOR INDEX → EXECUTIVE MAINTENANCE SYNTHESIS
        </text>
      )}
    </svg>
  );
}

export function ProjectVisual({ type, mode = "card", className }: ProjectVisualProps) {
  const prefersReducedMotion = useReducedMotion();
  const reduce = Boolean(prefersReducedMotion);
  const detail = mode === "detail";
  const meta = VISUAL_META[type];
  // Endless loops run only while the schematic is on or near the screen. One-time draw-ins
  // depend on `reduce` alone, so they do not replay when it comes back into view.
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { margin: "200px" });
  const loop = !reduce && inView;

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={meta.ariaLabel}
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-hidden text-white select-none",
        meta.backdropClass,
        detail
          ? "min-h-[340px] rounded-2xl border border-white/10 p-5 sm:p-6"
          : "min-h-[260px] p-4 sm:p-5",
        className,
      )}
    >
      {/* Blueprint Coordinate Grid Overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(226,232,240,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,232,240,0.45) 1px, transparent 1px)",
          backgroundSize: detail ? "36px 36px" : "28px 28px",
        }}
        aria-hidden="true"
      />

      {/* Top Engineering Telemetry Header & SCHEMATIC Indicator */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/80">
          <span className={cn("h-1.5 w-1.5 rounded-full", meta.accentDotClass)} />
          <span>{meta.eyebrow}</span>
        </div>
        <span className="rounded-full border border-white/15 bg-black/45 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-white/65 backdrop-blur-sm">
          SCHEMATIC
        </span>
      </div>

      {/* Central Bespoke Engineering Schematic */}
      <div
        className={cn(
          "relative z-10 my-2 flex flex-1 items-center justify-center",
          detail ? "min-h-[260px]" : "min-h-[190px]",
        )}
      >
        {type === "r-sense" && <RSenseSchematic reduce={reduce} loop={loop} detail={detail} />}
        {type === "metrics" && <MetricsSchematic loop={loop} detail={detail} />}
        {type === "can-bus" && <CanBusSchematic loop={loop} detail={detail} />}
        {type === "edge-llm" && <EdgeLlmSchematic loop={loop} detail={detail} />}
        {type === "pothole" && <PotholeSchematic loop={loop} detail={detail} />}
        {type === "traffic" && <TrafficSchematic loop={loop} detail={detail} />}
        {type === "techcare" && <TechCareSchematic loop={loop} detail={detail} />}
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 font-mono text-[9.5px] uppercase tracking-[0.15em] text-white/65">
        <span className="truncate">{meta.footerLeft}</span>
        <span className="shrink-0 text-white/85">{meta.footerRight}</span>
      </div>
    </div>
  );
}
