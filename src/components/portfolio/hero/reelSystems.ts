import type { ProjectVisualType } from "@/data/portfolio";

export const REEL_SYSTEMS: Array<{
  id: string;
  code: string;
  label: string;
  visual: ProjectVisualType;
  metric: string;
}> = [
  {
    id: "r-sense",
    code: "01",
    label: "R-SENSE · LoRa",
    visual: "r-sense",
    metric: "Up to 45% lower telemetry overhead",
  },
  {
    id: "metrics",
    code: "02",
    label: "METRICS · 3D Lidar",
    visual: "metrics",
    metric: "On-device volumetric point cloud",
  },
  {
    id: "can-bus",
    code: "03",
    label: "ECU · CAN Bus",
    visual: "can-bus",
    metric: "Live CANH / CANL frame bridge",
  },
  {
    id: "techcare",
    code: "04",
    label: "TECHCARE · GRAPHRAG",
    visual: "techcare",
    metric: "Agentic GraphRAG over PPI & EMR",
  },
];
