# Prompt Google Stitch — Redesign Portofolio Praja

## Rencana penggunaan

1. **Desain utama.** Salin bagian [Prompt utama](#prompt-utama) ke Google Stitch, dari `Goal and scope` sampai akhir `Frames and review`. Mulai dari About dan Selected Work. Pakai tampilan desktop dan mobile untuk menyetujui hierarki, komposisi, dan copy sebelum menilai motion.
2. **Referensi visual.** Jika tersedia, tambahkan screenshot terkini yang mencakup akhir Hero sampai awal Experience, plus portrait asli [`praja-cutout.png`](src/assets/praja-cutout.png). Sertakan screenshot kedua tema bila ingin mencocokkan konteks halaman. Prompt utama juga menyediakan token dan isi proyek sehingga bisa dipakai langsung.
3. **Lanjutan opsional.** Gunakan [Prompt Trajectory](#prompt-trajectory-opsional) bila ingin merombak Experience. Gunakan [Prompt penyempurnaan](#prompt-penyempurnaan-opsional) bila perlu menyelaraskan sambungan antar-section setelah desain utama disetujui.

Stitch mendukung desain dari prompt dan konteks visual serta prototipe yang menghubungkan frame. Di brief ini prototype dipakai untuk memeriksa alur buka-tutup detail proyek. Timing motion, perilaku keyboard, dan scene 3D dicatat sebagai spesifikasi frontend dan dicek lagi saat implementasi. [Google Labs — Stitch canvas and prototypes](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/)

## Prompt utama

### Goal and scope

Redesign the **About** (`#about`) and **Selected Work** (`#work`) sections of Praja’s existing one-page portfolio. Praja is an IoT & AI Engineer working across embedded systems, vehicle telemetry, computer vision, and on-device machine learning. The audience includes hiring managers, engineering leads, and collaborators who want to understand what Praja builds and how the systems work.

Design these sections as adjacent parts of the existing page flow: Navbar → Hero → About → Selected Work → Experience → Contact. Use adjacent sections as context for spacing and anchors. Write all interface copy in English. A quick scan should communicate Praja’s domain, the mechanism behind one featured project, and how to open a case study.

### Art direction

Use the visual language of an **editorial engineering field report**. Build character through an asymmetric reading grid, a real portrait, clearly labelled technical diagrams, and a strong contrast between a display serif and readable body type. Use the visual logic of annotated figures and captions, with a clear reason for every line, label, and accent.

- Use **Fraunces** for headings, **Plus Jakarta Sans** for body and controls, and **JetBrains Mono** for diagram labels, dates, and protocol names. Use sentence case. Target H2 sizes of 54–64 px on desktop and 34–40 px on mobile, body 16–18 px with 1.5–1.65 line height, and diagram labels 12–13 px at the smallest. Keep the About paragraph around 45–60 characters per line on desktop.
- Use a 12-column desktop grid, up to 1280 px for the content container, 24 px column gaps, and 48–64 px page gutters where space permits. At 390 px, use a single reading column with roughly 20 px gutters. Check wrapping and logical order at 360 px and around the 768 px breakpoint. Let content determine section and row height.
- Use matte surfaces, 1 px rules, and up to 8 px radius on inset visual frames. Let editorial spacing do most of the grouping. Reserve a grid texture for technical figures where it gives a reference plane. Use quiet shadows where the project dialog needs separation from the page.
- Use one accent for each functional purpose. Soft cyan marks signal routes or the depth surface. Muted amber marks a sample or highlighted point. Use foreground or muted foreground for labels. Use arrowheads, text, or line styles alongside color to convey a distinction.
- Use assets tied to actual work: the attached portrait, a labelled sensor schematic, and a point cloud illustration. When the portrait is missing, show a neutral frame labelled `Praja portrait — supplied asset` in the mockup. Set copy directly from the text below. Use company marks, numbers, badges, and statistics only when they communicate sourced information. The interface should read as a person’s engineering portfolio at a glance.

Use the existing semantic color roles as a baseline for both themes. If the design tool expects a different color notation, use visually equivalent samples. Resolve contrast per theme, including diagram strokes and caption text.

| Role                          | Light                        | Dark                    |
| ----------------------------- | ---------------------------- | ----------------------- |
| Page background               | `oklch(0.985 0.004 90)`      | `oklch(0.16 0.012 270)` |
| Main text (`ink`)             | `oklch(0.18 0.01 270)`       | `oklch(0.96 0.006 90)`  |
| Supporting text (`ink-muted`) | `oklch(0.46 0.015 270)`      | `oklch(0.74 0.015 270)` |
| Card and inset surfaces       | `oklch(1 0 0)`               | `oklch(0.20 0.012 270)` |
| Shared border base            | `oklch(0.9 0.008 270 / 60%)` | `oklch(1 0 0 / 10%)`    |
| Diagram accent, soft cyan     | `oklch(0.86 0.06 220)`       | `oklch(0.72 0.10 220)`  |
| Diagram accent, muted amber   | `oklch(0.84 0.08 75)`        | `oklch(0.78 0.10 75)`   |

Use the shared border base for decoration. Increase contrast for focus rings and lines that carry meaning, such as schematic connections.

### About

**Heading**

> From sensor data to decisions in the field.

**Body**

> I build IoT and AI systems for heavy equipment and road infrastructure. My work spans sensor data, vehicle telemetry, and on-device machine learning where compute and connectivity are limited.

Design one open editorial composition. On desktop, place heading and body in about seven columns and the portrait in the remaining five. Align the top of the portrait to the text block and use a restrained 4:5 frame. Preserve the portrait's face and natural proportions. Keep the frame background plain or use a faint structural rule behind the subject. Make the text the first element in the reading order.

Below the main composition, use one ruled row of concise capabilities. Give the three pairs equal visual weight. Allow the row to stack at narrow widths.

| Capability              | Supporting detail                                                              |
| ----------------------- | ------------------------------------------------------------------------------ |
| Sensing & telemetry     | IMU vibration sensing, CAN bus, and LoRa.                                      |
| Edge computing          | On-device processing and inference under compute and connectivity constraints. |
| Applied computer vision | Depth sensing, road-defect detection, and vehicle counting.                    |

At mobile width, show heading → body → portrait → capabilities. Use a single inline `Explore selected work` link to `#work` only when the surrounding layout needs a transition into the next section. The Hero already provides the primary work CTA.

### Selected Work

Use the heading **Selected Work**. Compose the section around two featured projects and a compact index of five additional projects. Make all seven titles and their actions available through normal page scroll. Give the index rows room for project names and literal one-line summaries. At narrow widths, summaries may wrap naturally.

- **R-SENSE is the lead case.** Set the project title, subtitle, summary, and `View project` action in five columns and an annotated schematic in seven. In the schematic, show three steps: IMU vibration waveform → local road-surface classification → LoRa telemetry. Keep the stages readable at rest. Use the caption `Illustrative signal path` and label the stages. The waveform is schematic. Keep measurements and time axes off the figure unless supplied with actual data.
- **METRICS is the spatial case.** Build a smaller editorial feature with an orthographic-style poster, title, summary, and action. Show a sparse point sample, a reconstructed uneven load surface, and a reference plane. Label those layers and caption the poster `Illustrative reconstruction`. Make the poster readily understandable as a still. On desktop, put visual first in the composition while keeping title and summary first in the document reading order. On mobile, show the project title and summary above the figure.
- **The other five projects use ruled index rows.** Use project title, summary, and one visible action per row. Show hover and keyboard-focus states. Limit tags to two or three supplied terms when they differentiate a project. Make each action discoverable on touch. Use one interactive target per entry and give each action a distinct accessible name, such as `View R-SENSE project`.

| Project                  | Subtitle                                      | Display summary                                                                                        | Relevant terms                     |
| ------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| R-SENSE                  | Road Condition Monitoring System              | Classifies road-surface roughness from IMU vibration data on the edge and sends the result over LoRa.  | IMU, LoRa, Raspberry Pi            |
| METRICS                  | Volume Estimation for Irregular Shapes        | Reconstructs a depth point cloud on-device to estimate irregular dump-truck payload volume.            | Depth sensing, OpenCV, point cloud |
| CAN Bus Data Acquisition | Telemetry for Heavy Vehicles                  | Captures and decodes heavy-vehicle CAN frames into structured ECU telemetry.                           | CAN bus, ESP32, telemetry          |
| Edge AI Self-Diagnostic  | LLM-Powered Fault Analysis on Jetson Nano     | Uses local retrieval and a lightweight LLM on Jetson Nano to reason about heavy-vehicle fault signals. | Jetson Nano, RAG, CAN bus          |
| Pothole Detection System | Vision-Based Road Defect Classification       | Combines computer vision and depth sensing to detect potholes and categorize their size.               | YOLO, Detectron2, depth sensing    |
| Traffic Counting System  | Multi-Lane Vehicle Flow Analytics             | Tracks vehicles from roadside CCTV and counts crossings at virtual lane lines.                         | YOLO, OpenCV, tracking             |
| TechCare-GPT             | Agentic GraphRAG for Maintenance Intelligence | Uses GraphRAG to query maintenance records about equipment, faults, sites, and remedies.               | GraphRAG, LangGraph, Neo4j         |

Use only supplied facts. Keep performance figures, deployment badges, and status labels out of the design pass unless the owner provides wording and context. Give any additional figure a mechanism specific to its project, such as a CANH/CANL pair, a depth section of a pothole, or a crossing over a virtual lane line. A compact text-only case study is sufficient where a figure adds little.

### Project detail and prototype path

Prototype **Selected Work → R-SENSE detail → Close → Selected Work**. Show METRICS detail as a second example for the poster and optional view controls. Reuse the same structure for the seven project entries during implementation.

- Desktop detail uses a centered dialog, up to roughly 960 px wide, with a visible close button and scrollable content. At mobile width, use a near-full-screen dialog that fits the viewport. Keep the title and close control visible while the body scrolls. Show the selected project's heading, subtitle, figure and caption, then the case content.
- Use sections **Problem**, **Approach**, and **Output**. For R-SENSE, use sparse labelled road data and limited connectivity as the problem, local IMU classification and LoRa as the approach, and road-condition telemetry as the output. For METRICS, use irregular material loads as the problem, depth reconstruction and on-device processing as the approach, and estimated payload volume as the output. Use any longer existing case text as supporting context when available.
- Annotate the dialog behaviour for implementation: explicit activation by click, touch, Enter, or Space on the trigger, accessible title, visible initial focus inside the dialog, focus containment, Escape and Close, then focus restored to the activating control. Preserve the page scroll position when the dialog closes. Keep the affordance visible at rest and on focus.
- Design controls with a visible focus ring and a touch target around 44 × 44 px. Aim for at least 4.5:1 normal-text contrast and 3:1 for large text, focus indicators, and essential diagram strokes. Use HTML-text equivalents for meaningful figure labels and captions. Check that the full design reads in order at 360 px and that sticky controls leave focused items visible. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### Motion and optional 3D storyboard

Show settled states in the design frames and attach a short motion note to each interaction. Use native scrolling. Keep copy, portrait, diagrams, and controls readable from the first frame. Favor one animated element per interaction, stopping in a clear resting state. Use `cubic-bezier(0.16, 1, 0.3, 1)` for ease-out where the component already uses the site's timing curve. Treat the durations below as frontend targets.

| Moment                               | Trigger and settled state                                                                                                                                                                                                                                                    | Reduced motion / touch                                                                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| About portrait detail                | On first entry, the portrait already reads. A single background rule or crop overlay moves up to 8 px and fades into its resting position over 250–300 ms. Text and portrait frame stay in place.                                                                            | Show the settled frame immediately. Use the same composition for touch.                                                                                                                            |
| R-SENSE diagram in the detail dialog | Optional `Trace signal` button. On activation, one highlight travels across the three labelled stages in approximately 700–900 ms, then rests on the final LoRa node. Use the same button to replay from the start. Every stage and the caption remain available throughout. | Use the same visible button on touch. With reduced motion, activate the final accent immediately.                                                                                                  |
| Project dialog                       | Explicit open uses a 200–250 ms opacity transition with a subtle 0.98 → 1 scale. Close uses a 150–180 ms fade. Rapid open/close transitions resolve to the latest requested state with predictable focus.                                                                    | Use the final state immediately or a brief fade without movement. Opening works the same way on keyboard and touch.                                                                                |
| METRICS geometry, optional           | In the detail view, represent `Explore geometry` with two pose frames: `Top` and `Oblique`. Use the same geometry, layer labels, and datum in each frame. Select views with explicit controls and visibly mark the selected pose.                                            | Use the static poster as the default view and a labelled still for each available pose. Touch and keyboard can switch views directly. If the renderer fails, show the still for the selected pose. |

For METRICS, use the poster and pose frames to communicate the interaction in Stitch. If the concept is implemented later, keep the poster and summary in HTML on initial load. Load the renderer client-side only after an explicit request, redraw on demand, bound pixel density, and keep the poster on renderer failure. Make the entire site usable before any renderer loads. Keep the scene still between explicit view changes so the geometry can be inspected. Where reduced motion is active, use stills or instant camera changes. Scope runtime 3D to this one detail view.

Annotate handoff for the existing React, Tailwind CSS, and Framer Motion frontend. Use CSS for simple focus, hover, and fade states. Use Framer Motion if coordinating the dialog transition with mount and unmount. Reserve aspect-ratio space for portraits, figures, and the optional canvas from the first render. Preserve a usable static layout at initial server render. Apply `prefers-reduced-motion` to both CSS and JavaScript transitions and keep keyboard and scroll semantics independent of animation completion. For a shipped 3D view, verify that the renderer is absent from initial page requests and only loads when selected.

### Frames and review

1. Generate **Desktop · Light · About + Selected Work** at 1440 px and **Mobile · Light · About + Selected Work** at 390 px. Both show the full section sequence and all seven project titles.
2. Generate **Desktop · Dark** and **Mobile · Dark** counterparts using the same hierarchy and content. Adjust backgrounds, figure strokes, and focus colors to read deliberately in dark mode.
3. Generate an open **R-SENSE detail** at desktop and mobile widths. Show a **METRICS detail poster** and, if exploring 3D, the optional Top and Oblique pose frames. Connect the R-SENSE trigger and close controls for a clickable prototype. Include brief annotations for interaction behaviours that require frontend implementation.
4. Review the first pass for specific editorial decisions. The About should look like a portrait and profile composed together. R-SENSE should have a clear lead position. METRICS should explain depth at rest. The five index rows should make the rest of the work discoverable. Keep UI copy, visuals, and spacing that support those outcomes. Remove decorative badges, repeated labels, ambient orbs, glass panels, fake telemetry, and stock or generated filler when reviewing the frames.

## Prompt Trajectory opsional

Untuk melanjutkan desain utama, salin blok berikut beserta tabel ke proyek Stitch yang sama. Jika memilih **About + Trajectory** untuk pass pertama, gunakan `Goal and scope`, `Art direction`, dan `About` dari prompt utama. Ubah target di paragraf pertama menjadi About dan Trajectory. Tambahkan blok Trajectory beserta tabel, lalu minta frame gabungan kedua section pada 1440 px dan 390 px, masing-masing dalam light dan dark.

> Redesign the existing Experience section at `#experience` as an editorial career timeline called **Trajectory**. Use the same Fraunces typography, semantic light/dark colors, 1 px rules, and reading width as About and Selected Work. Use a date gutter and role descriptions on desktop. At mobile width, place dates above their corresponding role, with the same order as desktop. Use a single quiet vertical rule where it clarifies chronology. Give each role one concise, factual sentence. Treat the two entries for February–July 2025 as separate roles under the same date, in the order shown below. Any motion should be limited to an optional once-only reveal of the rule, with all dates and text visible at rest. Produce desktop and mobile frames with a dark-theme check. Company names should be readable as text. Use an attached company mark inline only where it helps identify an employer.

| Date                | Role and company                                    | Display copy                                                                                                   |
| ------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Aug 2026 – Present  | AI Engineer · PT. Jasa Marga Tollroad Operator      | Developing computer vision for traffic counting and pothole detection on toll roads.                           |
| Aug 2025 – Jul 2026 | IoT Engineer · PT. United Tractors Tbk              | Improved road monitoring and LoRa communication and developed a CAN bus telemetry pipeline for heavy vehicles. |
| Feb 2025 – Jul 2025 | IoT Engineer Intern · PT. United Tractors Tbk       | Built road condition detection and depth-based payload estimation for dump trucks.                             |
| Feb 2025 – Jul 2025 | Machine Learning Engineer · PT. United Tractors Tbk | Built and optimized a Random Forest pipeline for vibration classification on constrained hardware.             |

## Prompt penyempurnaan opsional

> Refine the section boundaries against the supplied current-page screenshots. Check the spacing from Hero to About, from About to Selected Work, and from Selected Work into Experience or Contact where applicable. Align gutters, vertical rhythm, and CTA emphasis so the scroll feels continuous. Use the existing Hero, navigation, and Contact as reference frames. Identify only transitions that currently feel abrupt. Provide a before-and-after frame of the affected boundary and annotate the spacing or hierarchy change.

## Acuan workspace

- Susunan halaman dan anchor. [Route utama](src/routes/index.tsx) · [Navbar](src/components/portfolio/Navbar.tsx)
- Profil dan portrait yang dipakai saat ini. [About](src/components/portfolio/About.tsx) · [Portrait](src/assets/praja-cutout.png)
- Judul, teknologi, dan deskripsi tujuh proyek. [Works](src/components/portfolio/Works.tsx)
- Jabatan, perusahaan, dan tanggal. [Experience](src/components/portfolio/Experience.tsx)
- Tipografi, token tema, dan kurva motion. [Styles](src/styles.css)
- Pembagian peran untuk implementasi dan review. [AGENTS.md](AGENTS.md)
