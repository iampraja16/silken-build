export type ProjectVisualType =
  | "r-sense"
  | "metrics"
  | "can-bus"
  | "edge-llm"
  | "pothole"
  | "traffic"
  | "techcare";

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  lead: string;
  takeaway: string;
  domain: string;
  role: string;
  org: string;
  impact: string;
  architecture: string;
  accent: "cyan" | "amber" | "violet" | "emerald";
  visual: ProjectVisualType;
  tags: string[];
  paragraphs: string[];
  metrics: ProjectMetric[];
  pipelineSteps: string[];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: "r-sense",
    index: "01",
    title: "R-SENSE",
    subtitle: "Road Condition Monitoring System",
    lead: "Autonomous edge-computing road roughness classification for remote mining corridors using FreeRTOS DSP, semi-supervised ML, and long-range LoRa telemetry.",
    takeaway:
      "Reduced telemetry transmission overhead by up to 45% across active mining corridors with zero cellular dependency.",
    domain: "EDGE / LORA / TERRAIN",
    role: "IoT & ML Engineer",
    org: "PT. United Tractors Tbk",
    impact: "Up to 45% lower telemetry overhead",
    architecture:
      "IMU Vibration Array → FreeRTOS DSP on Raspberry Pi → Semi-Supervised Classifier → Long-Range LoRa Radio",
    accent: "cyan",
    visual: "r-sense",
    tags: ["LoRa", "Raspberry Pi", "FreeRTOS", "Machine Learning", "IMU"],
    paragraphs: [
      "Unpaved hauling roads in remote mining sites face continuous degradation from heavy machinery, often leading to unmonitored chassis wear, fuel inefficiency, and severe safety hazards due to scarce network connectivity and minimal labeled terrain data.",
      "To overcome this, an autonomous edge-computing pipeline was built on Raspberry Pi utilizing FreeRTOS principles and IMU-based vibration signal processing. The architecture integrates semi-supervised machine learning to classify surface roughness patterns locally with limited training labels, transmitting classified telemetry via long-range LoRa radio.",
      "The deployed monitoring units operate reliably across active mining corridors, reducing telemetry data transmission overhead by up to 45% while delivering real-time road quality intelligence directly to maintenance crews.",
    ],
    metrics: [
      { label: "Telemetry Overhead", value: "-45%" },
      { label: "Field Link", value: "Long-Range LoRa" },
      { label: "Model Strategy", value: "Semi-Supervised" },
    ],
    pipelineSteps: [
      "IMU Vibration Sensing",
      "FreeRTOS Edge DSP",
      "Semi-Supervised ML",
      "LoRa Field Telemetry",
    ],
  },
  {
    id: "metrics",
    index: "02",
    title: "METRICS",
    subtitle: "Volume Estimation for Irregular Shapes",
    lead: "On-device 3D depth-sensing and spatial mesh reconstruction to quantify non-uniform gravel, sand, and rock payloads inside haul dump trucks.",
    takeaway:
      "Eliminated cloud latency with low-latency point cloud volumetric estimation housed in a thermally-aware field enclosure.",
    domain: "DEPTH / POINT CLOUD",
    role: "IoT Engineer",
    org: "PT. United Tractors Tbk",
    impact: "On-device 3D volumetric reconstruction in harsh field sites",
    architecture:
      "Depth Sensor Array → 3D Point Cloud Registration → OpenCV Spatial Mesh Modeling → Industrial Edge Compute",
    accent: "amber",
    visual: "metrics",
    tags: ["Edge Computing", "Depth Sensing", "OpenCV", "Geometry", "3D Point Cloud"],
    paragraphs: [
      "Estimating volumetric payloads of irregular materials—such as raw gravel, sand, and crushed rocks—in haul dump trucks is notoriously inaccurate with manual inspection or standard 2D cameras, causing payload imbalances and inefficient hauling cycles.",
      "An on-device volume estimation system was engineered using 3D point cloud reconstruction and OpenCV spatial modeling algorithms. The edge device reconstructs complex topological surface meshes directly inside an industrial-grade enclosure, eliminating cloud latency and bandwidth dependencies.",
      "The resulting depth-sensing pipeline operates with low latency directly in harsh field environments, significantly improving payload estimation accuracy on non-uniform cargo surfaces.",
    ],
    metrics: [
      { label: "Processing Mode", value: "100% On-Device" },
      { label: "Spatial Pipeline", value: "3D Point Cloud" },
      { label: "Deployment", value: "Industrial Field IP" },
    ],
    pipelineSteps: [
      "Depth Frame Capture",
      "Point Cloud Filtering",
      "Surface Mesh Reconstruction",
      "Volumetric Integration",
    ],
  },
  {
    id: "can-bus",
    index: "03",
    title: "CAN Bus Data Acquisition",
    subtitle: "Telemetry for Heavy Vehicles",
    lead: "Embedded differential CANH/CANL acquisition bridge reverse-engineered to extract structured ECU telemetry from Scania heavy-duty fleets in real time.",
    takeaway:
      "Established the dependable on-vehicle ingestion backbone feeding downstream predictive maintenance and edge diagnostics.",
    domain: "CANH / CANL / ECU",
    role: "IoT Engineer",
    org: "PT. United Tractors Tbk",
    impact: "Real-time structured ECU ingestion on Scania heavy-duty fleets",
    architecture:
      "Differential CANH/CANL Interface → ESP32 & Arduino Bridge → Multi-Byte PGN Decoder → Structured Schema",
    accent: "cyan",
    visual: "can-bus",
    tags: ["CAN Bus", "Arduino", "ESP32", "Telemetry", "Embedded C++"],
    paragraphs: [
      "Commercial heavy-duty fleets operating at remote job sites generate rich internal diagnostics within their Electronic Control Units (ECUs), yet accessing and structuring these low-level signals for real-time analytics presented a significant integration barrier.",
      "By reverse-engineering vehicle protocols and interfacing directly with the differential CANH and CANL lines, a dedicated embedded acquisition bridge was developed using ESP32 and Arduino microcontrollers. Custom firmware captures raw CAN frames in real time, decodes multi-byte parameter groups, and serializes the telemetry into a structured data schema.",
      "The system established a dependable on-vehicle telemetry acquisition bridge that now serves as the primary data ingestion layer for downstream predictive maintenance and edge diagnostic pipelines.",
    ],
    metrics: [
      { label: "Fleet Target", value: "Scania Heavy-Duty" },
      { label: "Physical Layer", value: "CANH / CANL" },
      { label: "Edge Bridge", value: "ESP32 + Arduino" },
    ],
    pipelineSteps: [
      "Differential Bus Tap",
      "Real-Time Frame Capture",
      "Multi-Byte PGN Decode",
      "Structured Schema Emit",
    ],
  },
  {
    id: "techcare",
    index: "04",
    title: "TechCare-GPT",
    subtitle: "Agentic GraphRAG for Maintenance Intelligence",
    lead: "Agentic GraphRAG system built with LangGraph, LlamaIndex, and Neo4j that structures messy free-text PPI and EMR records into queryable failure knowledge graphs.",
    takeaway:
      "Turns unstructured equipment logs into cross-site defect analytics and automated executive maintenance summaries.",
    domain: "GRAPH / AGENT / KNOWLEDGE",
    role: "AI & Systems Engineer",
    org: "PT. United Tractors Tbk",
    impact: "Executive-grade analytics over unstructured PPI & EMR records",
    architecture:
      "Unstructured PPI/EMR Docs → Neo4j Knowledge Graph → LangGraph + LlamaIndex Agent → Analytic Reports",
    accent: "violet",
    visual: "techcare",
    tags: ["GraphRAG", "LangGraph", "Neo4j", "LlamaIndex", "LLM", "Python"],
    paragraphs: [
      "Maintenance divisions generate thousands of free-text records across Periodic Performance Inspection (PPI) and Equipment Maintenance Report (EMR) documents. The data was completely unstructured and filled with non-standardized phrasing, preventing management from aggregating failure trends or discovering recurring machine issues across operational sites.",
      "An agentic GraphRAG platform was architected utilizing LangGraph, LlamaIndex, and Neo4j. Unstructured technical logs were parsed into an interconnected knowledge graph linking equipment models, component failure modes, operating sites, and verified technician remedies. An agentic reasoning layer navigates graph relations and vector indices to execute complex analytic queries—such as pivoting hydraulic oil leak frequencies by site, summarizing document contents, and synthesizing recurring defect solutions.",
      "The platform enables conversational intelligence over messy maintenance data, allowing engineering teams to dynamically aggregate failure metrics across any variable and automatically generate executive-level maintenance summaries.",
    ],
    metrics: [
      { label: "Graph Engine", value: "Neo4j Knowledge" },
      { label: "Agent Layer", value: "LangGraph + LlamaIndex" },
      { label: "Corpus", value: "PPI & EMR Records" },
    ],
    pipelineSteps: [
      "PPI / EMR Document Parse",
      "Neo4j Graph Construction",
      "Agentic Hybrid Retrieval",
      "Executive Insight Output",
    ],
  },
  {
    id: "pothole",
    index: "05",
    title: "Pothole Detection System",
    subtitle: "Vision-Based Road Defect Classification",
    lead: "Computer vision and depth-sensing inspection pipeline using YOLO and Detectron2 to detect highway potholes and quantify physical diameter severity automatically.",
    takeaway:
      "Reached up to 80% detection and severity classification accuracy across small, medium, and large toll-road defect tiers.",
    domain: "VISION / DEPTH / DEFECT",
    role: "AI Engineer",
    org: "PT. Jasa Marga Tollroad Operator",
    impact: "Up to 80% defect detection and severity accuracy",
    architecture:
      "Roadway Optical + Depth Capture → YOLO & Detectron2 Detection → 3D Diameter Sizing → Quantified Repair Log",
    accent: "amber",
    visual: "pothole",
    tags: ["YOLO", "Detectron2", "OpenCV", "Depth Sensing", "Computer Vision"],
    paragraphs: [
      "Toll road maintenance operations struggled with periodic manual road inspections, which were hazardous, labor-intensive, and incapable of consistently quantifying pavement defect severity across extensive highway networks.",
      "An automated computer vision and depth-sensing pipeline was engineered using deep learning models (YOLO & Detectron2) fine-tuned on road defect datasets. By incorporating depth sensing alongside 2D optical detection, the system measures physical defect dimensions to classify potholes into small, medium, and large diameter categories from live camera footage.",
      "The system achieved defect detection and classification accuracy of up to 80%, providing toll maintenance teams with automated, quantified spatial logs to prioritize emergency asphalt repairs.",
    ],
    metrics: [
      { label: "Accuracy", value: "Up to 80%" },
      { label: "Severity Tiers", value: "Small / Med / Large" },
      { label: "Vision Stack", value: "YOLO + Detectron2" },
    ],
    pipelineSteps: [
      "Live Roadway + Depth Input",
      "YOLO / Detectron2 Detect",
      "Physical Diameter Sizing",
      "Spatial Maintenance Log",
    ],
  },
  {
    id: "traffic",
    index: "06",
    title: "Traffic Counting System",
    subtitle: "Multi-Lane Vehicle Flow Analytics",
    lead: "Real-time YOLO and OpenCV computer vision pipeline running on roadside CCTV feeds with virtual tripwires and lane polygons for directional highway throughput metrics.",
    takeaway:
      "Attained up to 95% vehicle counting accuracy under variable traffic conditions without costly roadside sensor overhauls.",
    domain: "VISION / LANES / FLOW",
    role: "AI Engineer",
    org: "PT. Jasa Marga Tollroad Operator",
    impact: "Up to 95% multi-lane counting accuracy from existing CCTV",
    architecture:
      "Roadside CCTV Feed → YOLO Multi-Object Detection → Lane Polygon & Tripwire Tracking → Ops Dashboard Stream",
    accent: "emerald",
    visual: "traffic",
    tags: ["YOLO", "OpenCV", "Python", "Computer Vision", "Tracking"],
    paragraphs: [
      "Tollway operators required precise, lane-by-lane vehicle flow metrics across distinct highway sections to optimize toll booth allocations, detect congestion anomalies, and support long-term capacity planning without costly sensor overhauls.",
      "A real-time computer vision pipeline was developed in Python using YOLO and OpenCV, integrating directly with existing roadside CCTV surveillance feeds. Dynamic virtual tripwires and lane bounding polygons track each vehicle trajectory across defined corridor boundaries to record directional passage counts with high temporal fidelity.",
      "The system attained a vehicle counting accuracy of up to 95% under variable traffic conditions, streaming structured throughput metrics directly into operational monitoring dashboards.",
    ],
    metrics: [
      { label: "Counting Accuracy", value: "Up to 95%" },
      { label: "Video Source", value: "Roadside CCTV" },
      { label: "Coverage", value: "Multi-Lane Corridor" },
    ],
    pipelineSteps: [
      "CCTV Stream Ingestion",
      "YOLO Vehicle Detection",
      "Tripwire Trajectory Track",
      "Lane Throughput Stream",
    ],
  },
  {
    id: "edge-llm",
    index: "07",
    title: "Edge AI Self-Diagnostic",
    subtitle: "LLM-Powered Fault Analysis on Jetson Nano",
    lead: "Quantized lightweight LLM paired with local vector RAG on NVIDIA Jetson Nano to reason over live CAN Bus streams and isolate heavy-vehicle faults completely offline.",
    takeaway:
      "Sustains a 16,000-token context window on constrained edge silicon to generate structured root-cause reports in seconds.",
    domain: "RAG / JETSON / DIAGNOSIS",
    role: "IoT & Edge AI Engineer",
    org: "PT. United Tractors Tbk",
    impact: "16,000-token offline fault reasoning in seconds on Jetson Nano",
    architecture:
      "Live CAN Bus Stream → Local LlamaIndex Vector RAG → Quantized Edge LLM (Jetson Nano) → Fault Report",
    accent: "violet",
    visual: "edge-llm",
    tags: ["LLM", "RAG", "LlamaIndex", "NVIDIA Jetson", "CAN Bus", "Quantization"],
    paragraphs: [
      "Heavy-duty industrial vehicles in remote field environments generate continuous CAN Bus telemetry streams, but diagnostic expertise is rarely available on-site. When mechanical or electrical anomalies occur, waiting for remote technicians or cloud connectivity causes expensive operational downtime.",
      "To solve this, a quantized lightweight LLM was deployed directly onto an NVIDIA Jetson Nano, augmented with a localized RAG (Retrieval-Augmented Generation) pipeline backed by vector indices of fault codes, maintenance manuals, and historical failure symptoms. Operating as an autonomous diagnostic reasoning engine rather than a generic chatbot, the model analyzes incoming CAN Bus streams, retrieves relevant engineering context, and isolates the specific failing component along with root causes and corrective recommendations.",
      "The architecture runs stably on edge hardware with an extensive 16,000-token context window, enabling deep multi-signal telemetry reasoning and generating structured diagnostic reports in seconds completely offline.",
    ],
    metrics: [
      { label: "Context Window", value: "16,000 Tokens" },
      { label: "Edge Target", value: "Jetson Nano" },
      { label: "Connectivity", value: "100% Offline" },
    ],
    pipelineSteps: [
      "CAN Telemetry Stream",
      "Local Vector Retrieval",
      "Quantized LLM Reasoning",
      "Root-Cause Action Report",
    ],
  },
];

export interface TrackRecordTab {
  id: "overview" | "jasa-marga" | "united-tractors" | "tech-stack";
  label: string;
  badge: string;
  headline: string;
  subtext: string;
  roleLine: string;
  orgLine: string;
  periodOrTag: string;
  highlights: string[];
}

export const TRACK_RECORD_TABS: TrackRecordTab[] = [
  {
    id: "overview",
    label: "Overview",
    badge: "PROFILE / AIOT",
    headline:
      "Bridging hardware-level instrumentation with scalable AI for harsh industrial environments.",
    subtext:
      "Mechatronics and Artificial Intelligence Engineering graduate (GPA 3.74/4.00) specializing in Industrial AIoT, Embedded Systems, Edge Computing, and Computer Vision for heavy-duty and remote operational environments.",
    roleLine: "Muhamad Praja Dewanata",
    orgLine: "AIoT Engineer — Mechatronics & AI (GPA 3.74/4.00)",
    periodOrTag: "West Java, ID · 07 Systems",
    highlights: [
      "Real-time heavy-equipment telemetry (CAN Bus, LoRa, MQTT, RTOS) on Raspberry Pi & ESP32",
      "GPU-accelerated multi-camera video analytics (NVIDIA DeepStream, ZED X stereo depth, Jetson Orin NX)",
      "On-device quantized ~7B edge LLM diagnostics & Agentic GraphRAG (LangGraph, Qdrant, Neo4j, PostgreSQL)",
    ],
  },
  {
    id: "jasa-marga",
    label: "Jasa Marga",
    badge: "TOLL INFRASTRUCTURE / AI",
    headline:
      "Deploying GPU-accelerated multi-camera vision for real-time highway analytics and defect detection.",
    subtext:
      "Engineering production NVIDIA DeepStream pipelines on Jetson Orin NX and multi-stream CCTV infrastructure for automated pothole detection, vehicle counting, and license plate recognition.",
    roleLine: "AI Engineer",
    orgLine: "PT. Jasa Marga Tollroad Operator",
    periodOrTag: "Aug 2026 — Present",
    highlights: [
      "Multi-camera pothole detection with NVIDIA DeepStream, ZED X stereo depth & Jetson Orin NX (50 FPS across 3 streams, 90% accuracy)",
      "Integrated Traffic Counting & ANPR using YOLO, PaddleOCR & DeepStream (95% vehicle, 92% plate accuracy at 60+ FPS across 6 streams)",
      "Real-time operational monitoring replacing hazardous manual toll-road inspections",
    ],
  },
  {
    id: "united-tractors",
    label: "United Tractors",
    badge: "HEAVY EQUIPMENT / AIOT",
    headline:
      "Giving heavy mining machinery the ability to sense terrain, decode ECUs, and reason over faults offline.",
    subtext:
      "Progressed from IoT Engineer Intern to IoT & AI Engineer—shipping R-SENSE (-45% LoRa overhead), METRICS 3D depth volume estimation, Scania CAN Bus telemetry, edge LLM diagnostics, and TechCare-GPT GraphRAG.",
    roleLine: "IoT & AI Engineer · IoT Engineer Intern",
    orgLine: "PT. United Tractors Tbk",
    periodOrTag: "Feb 2025 — Jul 2026",
    highlights: [
      "Reduced field telemetry overhead by up to 45% via edge computing optimization & LoRa communication",
      "Built Scania CAN Bus ECU acquisition, edge-deployed LLM diagnostics & LangGraph agentic GraphRAG",
      "Delivered a technical knowledge-sharing session on IoT innovation to 180+ employees across sites",
    ],
  },
  {
    id: "tech-stack",
    label: "Tech Stack",
    badge: "AIOT STACK / 23+ TOOLS",
    headline:
      "Full-vertical AIoT execution: bare-metal instrumentation, DeepStream vision, and agentic data systems.",
    subtext:
      "Selected for determinism, low latency, and long-term reliability across constrained embedded targets, NVIDIA Jetson edge nodes, and industrial Linux servers.",
    roleLine: "AIoT Production Stack",
    orgLine: "Embedded · Edge AI · Computer Vision · Industrial Comms · GraphRAG",
    periodOrTag: "Python · C/C++ · DeepStream · Neo4j",
    highlights: [
      "Embedded & Industrial Comms: Python, C/C++, R, Raspberry Pi, Arduino/ESP32, Jetson (Nano, Orin), RTOS, CAN Bus, LoRa, MQTT",
      "AI & Computer Vision: PyTorch, TensorFlow, Scikit-learn, YOLO, Detectron2, OpenCV, PaddleOCR, ONNX Runtime, Signal Processing",
      "AI Engineering & Data Systems: NVIDIA DeepStream, LangGraph, RAG, GraphRAG, Qdrant, Neo4j, PostgreSQL, Linux, Docker",
    ],
  },
];

export interface CapabilityPillar {
  index: string;
  title: string;
  eyebrow: string;
  tagline: string;
  ctaLabel: string;
  targetId: string;
  rotorVariant: "iot" | "ai";
  bullets: string[];
}

export const CAPABILITY_PILLARS: CapabilityPillar[] = [
  {
    index: "(01)",
    title: "Industrial AIoT & Embedded",
    eyebrow: "INSTRUMENTATION · TELEMETRY · EDGE HARDWARE",
    tagline:
      "Deterministic sensing, vehicle bus acquisition, and resilient edge telemetry engineered for remote industrial sites.",
    ctaLabel: "Inspect AIoT Systems",
    targetId: "work",
    rotorVariant: "iot",
    bullets: [
      "Differential CAN Bus (CANH/CANL) ECU acquisition on heavy-duty fleets (Scania) via Arduino/ESP32",
      "Raspberry Pi & RTOS edge signal processing with long-range LoRa and MQTT industrial communication",
      "NVIDIA Jetson (Nano & Orin NX) field deployment, ZED X stereo depth integration & sensor instrumentation",
      "Production Linux edge operations with Docker, ONNX Runtime, and fault-tolerant service orchestration",
    ],
  },
  {
    index: "(02)",
    title: "Edge AI, Vision & GraphRAG",
    eyebrow: "DEEPSTREAM VISION · ON-DEVICE LLM · GRAPHRAG",
    tagline:
      "GPU-accelerated video analytics, 3D depth geometry, and agentic reasoning systems running in production.",
    ctaLabel: "Inspect AI Systems",
    targetId: "work",
    rotorVariant: "ai",
    bullets: [
      "Multi-camera NVIDIA DeepStream pipelines (YOLO, Detectron2, PaddleOCR) reaching 50–60+ FPS in production",
      "3D depth-sensing point cloud reconstruction & geometric volume modeling for irregular material loads",
      "Quantized ~7B on-device LLM + RAG fault reasoning running completely offline on constrained edge silicon",
      "Agentic GraphRAG platforms combining LangGraph, Qdrant, Neo4j, and PostgreSQL tool-calling workflows",
    ],
  },
];

export interface ExperienceItem {
  index: string;
  year: string;
  role: string;
  org: string;
  location: string;
  focus: string;
  bullets: string[];
}

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    index: "01",
    year: "Aug 2026 — Present",
    role: "AI Engineer",
    org: "PT. Jasa Marga Tollroad Operator",
    location: "Indonesia",
    focus: "DeepStream · Jetson Orin NX · Multi-Camera CV",
    bullets: [
      "Developed a real-time multi-camera pothole detection system integrating NVIDIA DeepStream, ZED X stereo depth sensing, and NVIDIA Jetson Orin NX, achieving 50 FPS across three camera streams with 90% detection accuracy.",
      "Engineered an integrated Traffic Counting and ANPR system using YOLO, PaddleOCR, and NVIDIA DeepStream, achieving 95% vehicle detection accuracy and 92% license plate recognition accuracy while processing six camera streams at 60+ FPS.",
    ],
  },
  {
    index: "02",
    year: "Aug 2025 — Jul 2026",
    role: "IoT & AI Engineer",
    org: "PT. United Tractors Tbk",
    location: "Indonesia",
    focus: "Industrial AIoT · CAN Bus · Edge LLM & GraphRAG",
    bullets: [
      "Enhanced an industrial road condition monitoring system by optimizing edge computing architecture and implementing LoRa-based communication, reducing data transmission overhead and improving system efficiency by up to 45% in constrained field environments.",
      "Delivered a technical knowledge-sharing session on IoT innovation to 180+ employees across branch and site operations, promoting digital adoption and data-driven operational practices.",
      "Designed a CAN Bus data acquisition architecture for heavy-duty vehicles, including Scania platforms, enabling structured extraction of ECU telemetry for vehicle monitoring and diagnostic applications.",
      "Developed AI-driven analytical solutions, including an edge-deployed LLM diagnostic system for heavy-duty vehicles and an agentic GraphRAG platform using LangGraph to automate root-cause analysis and information retrieval.",
    ],
  },
  {
    index: "03",
    year: "Feb 2025 — Jul 2025",
    role: "IoT Engineer Intern",
    org: "PT. United Tractors Tbk",
    location: "Indonesia",
    focus: "Road Sensing & 3D Depth Point Cloud",
    bullets: [
      "Developed a real-time road condition detection and classification system to support operational monitoring and maintenance decision-making in heavy-duty vehicle environments.",
      "Built a depth-sensing-based volume estimation system for irregular dump truck loads, applying geometric modeling and point cloud processing to improve measurement accuracy under non-uniform surface conditions.",
    ],
  },
];

export interface ResearchAchievement {
  badge: string;
  title: string;
  summary: string;
}

export interface EducationCredential {
  institution: string;
  degree: string;
  period: string;
  duration: string;
  gpa: string;
  thesis: string;
  achievements: ResearchAchievement[];
  leadership: Array<{
    role: string;
    org: string;
    period: string;
    highlight: string;
  }>;
}

export const EDUCATION_CREDENTIAL: EducationCredential = {
  institution: "Universitas Pendidikan Indonesia",
  degree: "Bachelor of Mechatronics and Artificial Intelligence",
  period: "Aug 2022 — Apr 2026",
  duration: "3.5 Years",
  gpa: "3.74 / 4.00",
  thesis:
    "Development of an IoT-Based Intelligent System for Road Surface Condition Classification Using Non-Contact Vibration Sensors and Random Forest on Heavy Vehicles",
  achievements: [
    {
      badge: "NATIONAL PATENT",
      title:
        "Desain Antarmuka Aplikasi Monitoring Berbasis IoT Untuk Optimalisasi Kinerja Wind Turbine",
      summary:
        "Granted national patent for a real-time IoT-based wind turbine performance monitoring interface.",
    },
    {
      badge: "Q1 JOURNAL",
      title:
        "Optimizing Regenerative Braking in Light Electric Vehicles Using DDPG Reinforcement Learning",
      summary:
        "Q1-indexed publication applying Deep Deterministic Policy Gradient RL for electric mobility energy efficiency.",
    },
    {
      badge: "SINTA-3 JOURNAL",
      title:
        "Implementation of Vertical Axis Wind Turbine on Renewable Energy Based Self-Sustaining Public Street Lighting",
      summary:
        "Accredited journal publication on renewable energy integration for self-sustaining public infrastructure.",
    },
    {
      badge: "BEST PRESENTER · ICETI",
      title:
        "A Fuzzy Mamdani-Based Expert System for Water Quality Assessment in Goldfish Cultivation",
      summary:
        "Best Presenter award at ICETI applying fuzzy logic decision support for aquaculture monitoring.",
    },
  ],
  leadership: [
    {
      role: "Director General of Cadre Formation",
      org: "BEM REMA Purwakarta · UPI",
      period: "Jan 2025 — Dec 2026",
      highlight:
        "Led leadership program for 100+ participants (98% completion) & university-wide blueprint targeting 500+ students.",
    },
    {
      role: "Head of Organizational Development",
      org: "Himpunan Mahasiswa Mekatronika & Kecerdasan Buatan",
      period: "Jan 2024 — Oct 2024",
      highlight:
        "Directed 70+ committee members deploying four renewable energy devices on Trisula Suaka & mentored 100+ members.",
    },
  ],
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What defines your work as an Industrial AIoT Engineer?",
    answer:
      "I bridge the full stack from physical instrumentation to production AI—combining Mechatronics, embedded sensing (CAN Bus, LoRa, RTOS, ZED X depth), edge deployment on NVIDIA Jetson Nano & Orin NX, and scalable computer vision or agentic LLM reasoning built for harsh operational environments.",
  },
  {
    question: "How do your Edge AI systems run reliably without cloud connectivity?",
    answer:
      "Every field pipeline is architected offline-first: quantized ~7B-class LLMs and local RAG indices run directly on NVIDIA Jetson hardware, while classical ML and DeepStream vision models execute deterministically on-device so diagnostics and telemetry never stall when cellular coverage drops.",
  },
  {
    question: "What throughput and accuracy do your production vision systems achieve?",
    answer:
      "At PT. Jasa Marga Tollroad Operator, my NVIDIA DeepStream + ZED X stereo depth pothole pipeline runs at 50 FPS across 3 streams with 90% detection accuracy on Jetson Orin NX, while the integrated YOLO + PaddleOCR Traffic Counting & ANPR pipeline processes 6 streams at 60+ FPS with 95% vehicle and 92% plate recognition accuracy.",
  },
  {
    question: "How do you turn unstructured maintenance logs into operational intelligence?",
    answer:
      "In TechCare-GPT, unstructured PPI and EMR maintenance records are structured into a hybrid Qdrant + Neo4j knowledge layer paired with PostgreSQL tool-calling inside LangGraph—allowing the agent to dynamically select analytical tools, execute multi-step root-cause reasoning, and synthesize evidence-based summaries.",
  },
  {
    question:
      "Are you open to AIoT engineering collaborations, R&D prototypes, or technical roles?",
    answer:
      "Yes—I welcome conversations around Industrial AIoT, embedded telemetry, NVIDIA DeepStream computer vision, edge LLM deployment, and GraphRAG systems. Use the contact form below or reach out directly via LinkedIn or email.",
  },
];

export const NAV_ITEMS = [
  { id: "home", index: "01", label: "Home" },
  { id: "work", index: "02", label: "Selected Works" },
  { id: "about", index: "03", label: "About" },
  { id: "capabilities", index: "04", label: "Capabilities" },
  { id: "experience", index: "05", label: "Experience" },
  { id: "contact", index: "06", label: "Contact" },
] as const;

export const SOCIAL_LINKS = {
  linkedin: "https://www.linkedin.com/in/muhamad-praja-dewanata",
  github: "https://github.com/iampraja16",
  email: "mailto:prajadewanata@gmail.com",
  emailAddress: "prajadewanata@gmail.com",
} as const;

export const PRAJA_DOSSIER_JSON: Record<string, unknown> = {
  engineer: {
    name: "Muhamad Praja Dewanata",
    moniker: "Praja",
    title: "Industrial AIoT Engineer",
    location: "West Java, Indonesia",
    positioning:
      "Mechatronics and Artificial Intelligence Engineering graduate (GPA 3.74/4.00) bridging hardware-level instrumentation with scalable Edge AI, Computer Vision, and Agentic GraphRAG for harsh industrial environments.",
  },
  education: {
    institution: EDUCATION_CREDENTIAL.institution,
    degree: EDUCATION_CREDENTIAL.degree,
    period: EDUCATION_CREDENTIAL.period,
    duration: EDUCATION_CREDENTIAL.duration,
    gpa: EDUCATION_CREDENTIAL.gpa,
    thesis: EDUCATION_CREDENTIAL.thesis,
    notable_credentials: [
      "Granted National Patent — IoT Wind Turbine Performance Monitoring UI",
      "Q1-Indexed Journal — DDPG Reinforcement Learning for EV Regenerative Braking",
      "SINTA-3 Journal — Vertical Axis Wind Turbine Public Street Lighting",
      "Best Presenter (ICETI) — Fuzzy Mamdani Water Quality Expert System",
    ],
  },
  verified_impact: {
    pothole_deepstream_orin_nx:
      "50 FPS across 3 camera streams · 90% accuracy (ZED X stereo depth)",
    traffic_counting_and_anpr:
      "60+ FPS across 6 streams · 95% vehicle & 92% plate accuracy (YOLO + PaddleOCR + DeepStream)",
    r_sense_telemetry_overhead_reduction: "up to 45% via edge optimization & LoRa",
    edge_llm_offline_context_window: "~7B quantized edge LLM + 16,000-token RAG on NVIDIA Jetson",
    internal_iot_enablement: "180+ employees trained across branch & site operations",
  },
  current_role: {
    role: "AI Engineer",
    organization: "PT. Jasa Marga Tollroad Operator",
    period: "Aug 2026 — Present",
  },
  shipped_systems: PROJECTS.map((project) => ({
    index: project.index,
    id: project.id,
    title: project.title,
    domain: project.domain,
    org: project.org,
    impact: project.impact,
    stack: project.tags,
  })),
  experience_summary: EXPERIENCE_ITEMS.map((item) => ({
    period: item.year,
    role: item.role,
    org: item.org,
    focus: item.focus,
  })),
  core_stack: {
    languages: ["Python", "C", "C++", "R"],
    embedded_edge: [
      "Raspberry Pi",
      "Arduino",
      "ESP32",
      "NVIDIA Jetson Nano",
      "NVIDIA Jetson Orin NX",
      "RTOS",
      "ZED X",
    ],
    industrial_comms: ["CAN Bus", "LoRa", "MQTT", "HTTP/HTTPS", "ECU Data Acquisition"],
    ai_vision: [
      "PyTorch",
      "TensorFlow",
      "Scikit-learn",
      "YOLO",
      "Detectron2",
      "OpenCV",
      "PaddleOCR",
      "NVIDIA DeepStream",
      "ONNX Runtime",
    ],
    knowledge_agents: [
      "LangGraph",
      "LlamaIndex",
      "RAG",
      "GraphRAG",
      "Qdrant",
      "Neo4j",
      "PostgreSQL",
    ],
    linux_ops: ["Linux", "Docker", "Podman", "systemd", "Git"],
  },
  contact: {
    email: SOCIAL_LINKS.emailAddress,
    linkedin: SOCIAL_LINKS.linkedin,
    github: SOCIAL_LINKS.github,
    status: "Open to Industrial AIoT, Edge AI, Computer Vision & Embedded Systems collaborations",
  },
};
