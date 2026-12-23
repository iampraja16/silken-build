import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/portfolio/Navbar";
import { Hero } from "@/components/portfolio/Hero";
import { Works } from "@/components/portfolio/Works";
import { About } from "@/components/portfolio/About";
import { Capabilities } from "@/components/portfolio/Capabilities";
import { Experience } from "@/components/portfolio/Experience";
import { Contact } from "@/components/portfolio/Contact";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Praja — Industrial AIoT Engineer" },
      {
        name: "description",
        content:
          "Portfolio of Muhamad Praja Dewanata, an Industrial AIoT Engineer bridging embedded hardware, edge computing, NVIDIA DeepStream computer vision, CAN Bus telemetry, and GraphRAG.",
      },
      { property: "og:title", content: "Praja — Industrial AIoT Engineer" },
      {
        property: "og:description",
        content:
          "Industrial AIoT, embedded systems, edge computing, and computer vision for heavy-duty and remote environments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="relative min-h-screen overflow-x-clip">
      <Navbar />
      <Hero />
      <Works />
      <About />
      <Capabilities />
      <Experience />
      <Contact />
    </main>
  );
}
