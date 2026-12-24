import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Terminal,
} from "lucide-react";
import { useId, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { toast } from "sonner";
import prajaAvatar from "@/assets/praja-cutout.webp";
import { PRAJA_DOSSIER_JSON, SOCIAL_LINKS } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { sendContactEmail } from "@/lib/contact";
import { scrollToTarget } from "@/lib/smooth-scroll";
import { EdgeNodeArtifact } from "./three/EdgeNodeArtifact";

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

type FooterMode = "human" | "json";

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildPlainTextSummary(dossier: Record<string, unknown>): string {
  const engineer =
    typeof dossier.engineer === "object" && dossier.engineer !== null
      ? (dossier.engineer as Record<string, unknown>)
      : {};
  const currentRole =
    typeof dossier.current_role === "object" && dossier.current_role !== null
      ? (dossier.current_role as Record<string, unknown>)
      : {};
  const name = typeof engineer.name === "string" ? engineer.name : "Muhamad Praja Dewanata";
  const title = typeof engineer.title === "string" ? engineer.title : "Industrial AIoT Engineer";
  const positioning =
    typeof engineer.positioning === "string"
      ? engineer.positioning
      : "Bridging physical signals and intelligent systems across embedded telemetry, edge AI, computer vision, and industrial GraphRAG.";
  const roleLine =
    typeof currentRole.role === "string" && typeof currentRole.organization === "string"
      ? `Current: ${currentRole.role} @ ${currentRole.organization}`
      : "Current: AI Engineer @ PT. Jasa Marga Tollroad Operator";

  return [
    `${name} — ${title}`,
    positioning,
    roleLine,
    `Email: ${SOCIAL_LINKS.emailAddress}`,
    `LinkedIn: ${SOCIAL_LINKS.linkedin}`,
    `GitHub: ${SOCIAL_LINKS.github}`,
  ].join("\n");
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}

export function Contact() {
  const prefersReducedMotion = useReducedMotion();
  const formId = useId();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "idle" | "success" | "error";
    text: string;
  }>({ type: "idle", text: "" });
  const [formHighlighted, setFormHighlighted] = useState(false);

  const [footerMode, setFooterMode] = useState<FooterMode>("human");
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const formattedDossierJson = JSON.stringify(PRAJA_DOSSIER_JSON, null, 2);

  const focusContactForm = () => {
    if (formRef.current) {
      scrollToTarget(formRef.current, {
        offset: -120,
        immediate: prefersReducedMotion,
        block: "center",
      });
    } else {
      scrollToTarget("#contact", {
        immediate: prefersReducedMotion,
        block: "start",
      });
    }
    window.setTimeout(
      () => {
        nameInputRef.current?.focus({ preventScroll: true });
      },
      prefersReducedMotion ? 0 : 280,
    );
    setFormHighlighted(true);
    window.setTimeout(() => setFormHighlighted(false), 1200);
  };

  const handleSectionLinkClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    scrollToTarget(`#${id}`, { immediate: prefersReducedMotion });
    if (typeof window !== "undefined" && window.history?.replaceState) {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const validateFields = (data: typeof formData): FieldErrors => {
    const errors: FieldErrors = {};
    if (!data.name.trim()) {
      errors.name = "Please enter your name.";
    }
    if (!data.email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(data.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!data.message.trim()) {
      errors.message = "Please include a short message about your project.";
    }
    return errors;
  };

  const handleFieldChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (isSent) {
      setIsSent(false);
    }
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (statusFeedback.type !== "idle") {
      setStatusFeedback({ type: "idle", text: "" });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validateFields(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstMessage =
        errors.name ?? errors.email ?? errors.message ?? "Please complete all required fields.";
      setStatusFeedback({ type: "error", text: firstMessage });
      toast.error(firstMessage);
      return;
    }

    setFieldErrors({});
    setStatusFeedback({ type: "idle", text: "" });
    setIsSubmitting(true);

    try {
      await sendContactEmail({ data: formData });
      setIsSent(true);
      setFormData({ name: "", email: "", message: "" });
      const successText = "Message sent! Thank you for reaching out.";
      setStatusFeedback({ type: "success", text: successText });
      toast.success(successText);
    } catch (err: unknown) {
      console.error(err);
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to send message. Please try again or email prajadewanata@gmail.com directly.";
      setStatusFeedback({ type: "error", text: errorMessage });
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    const ok = await copyTextToClipboard(buildPlainTextSummary(PRAJA_DOSSIER_JSON));
    if (ok) {
      setCopiedSummary(true);
      toast.success("Engineer summary copied to clipboard.");
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } else {
      toast.error("Unable to access clipboard. You can copy from JSON mode.");
    }
  };

  const handleCopyJson = async () => {
    const ok = await copyTextToClipboard(formattedDossierJson);
    if (ok) {
      setCopiedJson(true);
      toast.success("JSON dossier copied to clipboard.");
      window.setTimeout(() => setCopiedJson(false), 2000);
    } else {
      toast.error("Unable to copy JSON to clipboard.");
    }
  };

  const nameInputId = `${formId}-name`;
  const emailInputId = `${formId}-email`;
  const messageInputId = `${formId}-message`;

  return (
    <section
      id="contact"
      data-surface="light"
      aria-labelledby="contact-heading"
      className="relative border-t border-black/[0.08] bg-[#FAFAFB] text-[#0B0D12]"
    >
      {/* Top Hero CTA Block — Editorial White Curtain */}
      <div className="mx-auto max-w-4xl px-6 pt-24 pb-12 text-center sm:pt-32 md:px-12 md:pt-36">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-black/45">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[oklch(0.62_0.14_210)]" />
          <span>06 / CONTACT</span>
        </p>

        <div className="overflow-hidden pt-1">
          <motion.h2
            id="contact-heading"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 52, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.85, ease: EASE_EDITORIAL }}
            className="mt-6 origin-bottom font-sans text-5xl font-semibold leading-[0.98] tracking-[-0.048em] text-[#0B0D12] will-change-transform sm:text-6xl md:text-7xl lg:text-[5.25rem]"
          >
            Let&rsquo;s build
            <br />
            <span className="font-display italic font-normal">intelligent</span> systems.
          </motion.h2>
        </div>

        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.7,
            delay: prefersReducedMotion ? 0 : 0.1,
            ease: EASE_EDITORIAL,
          }}
          className="mx-auto mt-6 max-w-md text-base leading-relaxed text-[#4C5260] sm:text-[17px]"
        >
          Open to collaborations in Industrial AIoT, embedded systems, computer vision, and edge AI.
          Reach out&mdash;short notes welcome.
        </motion.p>

        {/* Wellspin-style Avatar CTA Pill */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 280, damping: 24, delay: 0.16 }
          }
          className="mt-9 flex justify-center"
        >
          <motion.button
            type="button"
            onClick={focusContactForm}
            whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.02 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="group inline-flex items-center gap-6 rounded-xl border border-black/[0.09] bg-white py-2 pr-2.5 pl-5 shadow-[0_12px_32px_-16px_rgba(11,13,18,0.2)] transition-[border-color,box-shadow] duration-200 hover:border-black/22 hover:shadow-[0_18px_42px_-14px_rgba(11,13,18,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAFAFB]"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold tracking-[-0.01em] text-[#0B0D12]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
              />
              <span>Start a Conversation</span>
            </span>
            <span className="relative h-9 w-9 overflow-hidden rounded-full border border-black/10 bg-[#ECEFF3]">
              <img
                src={prajaAvatar}
                alt="Muhamad Praja Dewanata"
                className="h-full w-full scale-110 object-cover object-top"
                loading="lazy"
              />
            </span>
          </motion.button>
        </motion.div>

        {/* Sleek Accessible Architectural Contact Form */}
        <motion.form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.75,
            delay: prefersReducedMotion ? 0 : 0.08,
            ease: EASE_EDITORIAL,
          }}
          className={`mx-auto mt-12 max-w-xl rounded-2xl border bg-white p-6 text-left shadow-[0_24px_64px_-32px_rgba(11,13,18,0.14)] transition-all duration-300 sm:p-8 ${
            formHighlighted ? "border-[#0B0D12] ring-4 ring-black/[0.06]" : "border-black/[0.08]"
          }`}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={nameInputId}
                className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-[#555C6B]"
              >
                Name
              </label>
              <input
                ref={nameInputRef}
                id={nameInputId}
                name="name"
                type="text"
                autoComplete="name"
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? `${nameInputId}-error` : undefined}
                value={formData.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Your name"
                className={`w-full rounded-xl border bg-[#FAFAFB] px-4 py-3 text-sm text-[#0B0D12] placeholder:text-black/35 outline-none transition-colors focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-55 ${
                  fieldErrors.name
                    ? "border-red-500/70 focus:border-red-600 focus:ring-red-500/20"
                    : "border-black/10 focus:border-[#0B0D12] focus:ring-black/[0.08]"
                }`}
              />
              {fieldErrors.name && (
                <p id={`${nameInputId}-error`} className="mt-1.5 text-xs text-red-600">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={emailInputId}
                className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-[#555C6B]"
              >
                Email
              </label>
              <input
                id={emailInputId}
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? `${emailInputId}-error` : undefined}
                value={formData.email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                placeholder="you@company.com"
                className={`w-full rounded-xl border bg-[#FAFAFB] px-4 py-3 text-sm text-[#0B0D12] placeholder:text-black/35 outline-none transition-colors focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-55 ${
                  fieldErrors.email
                    ? "border-red-500/70 focus:border-red-600 focus:ring-red-500/20"
                    : "border-black/10 focus:border-[#0B0D12] focus:ring-black/[0.08]"
                }`}
              />
              {fieldErrors.email && (
                <p id={`${emailInputId}-error`} className="mt-1.5 text-xs text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor={messageInputId}
                className="mb-2 block font-mono text-[11px] uppercase tracking-[0.16em] text-[#555C6B]"
              >
                Message
              </label>
              <textarea
                id={messageInputId}
                name="message"
                rows={4}
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={fieldErrors.message ? `${messageInputId}-error` : undefined}
                value={formData.message}
                onChange={(e) => handleFieldChange("message", e.target.value)}
                placeholder="Tell me about the system, hardware, or edge AI challenge…"
                className={`w-full resize-none rounded-xl border bg-[#FAFAFB] px-4 py-3 text-sm text-[#0B0D12] placeholder:text-black/35 outline-none transition-colors focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-55 ${
                  fieldErrors.message
                    ? "border-red-500/70 focus:border-red-600 focus:ring-red-500/20"
                    : "border-black/10 focus:border-[#0B0D12] focus:ring-black/[0.08]"
                }`}
              />
              {fieldErrors.message && (
                <p id={`${messageInputId}-error`} className="mt-1.5 text-xs text-red-600">
                  {fieldErrors.message}
                </p>
              )}
            </div>
          </div>

          {/* Inline accessible live status region */}
          <div role="status" aria-live="polite" className="mt-4 min-h-0">
            {statusFeedback.type === "success" && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-600"
                />
                <span>{statusFeedback.text}</span>
              </div>
            )}
            {statusFeedback.type === "error" && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-red-600"
                />
                <span>{statusFeedback.text}</span>
              </div>
            )}
          </div>

          <motion.button
            type="submit"
            disabled={isSubmitting}
            whileHover={isSubmitting || prefersReducedMotion ? undefined : { scale: 1.01 }}
            whileTap={isSubmitting || prefersReducedMotion ? undefined : { scale: 0.99 }}
            transition={{ type: "spring", stiffness: 400, damping: 26 }}
            className="group mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#0B0D12] px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#1B202C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} aria-hidden="true" className="animate-spin" />
                <span>Sending message…</span>
              </>
            ) : isSent ? (
              <>
                <CheckCircle2 size={16} aria-hidden="true" className="text-emerald-400" />
                <span>Sent — thank you!</span>
              </>
            ) : (
              <>
                <span>Send message</span>
                <ArrowUpRight
                  size={16}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </>
            )}
          </motion.button>
        </motion.form>
      </div>

      {/* Interactive 3D Hardware Artifact Stage */}
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-6 py-10 md:py-16">
        <EdgeNodeArtifact className="mx-auto" />
      </div>

      {/* Architectural Footer Bar */}
      <footer className="mx-auto max-w-7xl px-6 pt-6 pb-10 md:px-12">
        <div className="border-t border-black/[0.08] pt-10">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:grid-cols-12">
            {/* Navigation Column */}
            <div className="md:col-span-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-black/40">
                Sections
              </p>
              <ul className="mt-3 space-y-2 text-sm font-medium text-[#171B24]">
                <li>
                  <a
                    href="#work"
                    onClick={(event) => handleSectionLinkClick(event, "work")}
                    className="transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    Selected Works
                  </a>
                </li>
                <li>
                  <a
                    href="#about"
                    onClick={(event) => handleSectionLinkClick(event, "about")}
                    className="transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    About
                  </a>
                </li>
                <li>
                  <a
                    href="#capabilities"
                    onClick={(event) => handleSectionLinkClick(event, "capabilities")}
                    className="transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    Capabilities
                  </a>
                </li>
                <li>
                  <a
                    href="#experience"
                    onClick={(event) => handleSectionLinkClick(event, "experience")}
                    className="transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    Experience
                  </a>
                </li>
              </ul>
            </div>

            {/* External Profiles Column */}
            <div className="md:col-span-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-black/40">
                Channels
              </p>
              <ul className="mt-3 space-y-2 text-sm font-medium text-[#171B24]">
                <li>
                  <a
                    href={SOCIAL_LINKS.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={13} aria-hidden="true" className="opacity-50" />
                  </a>
                </li>
                <li>
                  <a
                    href={SOCIAL_LINKS.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight size={13} aria-hidden="true" className="opacity-50" />
                  </a>
                </li>
                <li>
                  <a
                    href={SOCIAL_LINKS.email}
                    className="transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    Direct Email
                  </a>
                </li>
              </ul>
            </div>

            {/* Right-aligned direct email & copyright */}
            <div className="col-span-2 flex flex-col justify-between gap-6 md:col-span-6 md:items-end md:text-right">
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={focusContactForm}
                  className="text-sm font-medium text-[#171B24] transition-colors hover:text-black/60 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                >
                  Start a Conversation
                </button>
                <div>
                  <a
                    href={SOCIAL_LINKS.email}
                    className="border-b border-black/30 pb-0.5 text-sm font-medium text-[#0B0D12] transition-colors hover:border-black focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
                  >
                    {SOCIAL_LINKS.emailAddress}
                  </a>
                </div>
              </div>

              <p className="text-xs text-black/45">© 2026 Muhamad Praja Dewanata</p>
            </div>
          </div>

          {/* Expandable JSON Dossier Terminal Panel */}
          <AnimatePresence initial={false}>
            {footerMode === "json" && (
              <motion.div
                initial={
                  prefersReducedMotion ? { opacity: 1, height: "auto" } : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.35,
                  ease: EASE_EDITORIAL,
                }}
                className="overflow-hidden"
              >
                <div className="mt-8 overflow-hidden rounded-xl border border-black/15 bg-[#0A0C12] text-[#E6EDF3] shadow-[0_24px_60px_-24px_rgba(11,13,18,0.45)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                    <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/65">
                      <Terminal
                        size={13}
                        aria-hidden="true"
                        className="text-[oklch(0.74_0.14_210)]"
                      />
                      <span>praja.dossier.json</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-white/85 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)]"
                      >
                        {copiedJson ? (
                          <>
                            <Check size={12} aria-hidden="true" className="text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} aria-hidden="true" />
                            <span>Copy JSON</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <pre
                    data-lenis-prevent
                    className="max-h-80 overflow-auto overscroll-contain p-4 font-mono text-xs leading-relaxed text-[#D2DCE8] sm:p-5"
                  >
                    <code>{formattedDossierJson}</code>
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Utility Strip: COPY SUMMARY + HUMAN | JSON Toggle */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.07] pt-5">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 rounded-md border border-black/10 bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#171B24] transition-colors hover:border-black/25 hover:bg-black/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12]"
              >
                {copiedSummary ? (
                  <>
                    <Check size={12} aria-hidden="true" className="text-emerald-600" />
                    <span>COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} aria-hidden="true" />
                    <span>COPY SUMMARY</span>
                  </>
                )}
              </button>
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-black/40 sm:inline">
                AIOT · EMBEDDED · COMPUTER VISION · EDGE AI
              </span>
            </div>

            <div
              role="group"
              aria-label="Profile format mode"
              className="inline-flex items-center rounded-md border border-black/12 bg-black/[0.03] p-0.5 font-mono text-[11px] uppercase tracking-[0.12em]"
            >
              <button
                type="button"
                aria-pressed={footerMode === "human"}
                onClick={() => setFooterMode("human")}
                className={`rounded px-2.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12] ${
                  footerMode === "human"
                    ? "bg-white font-semibold text-[#0B0D12] shadow-xs"
                    : "text-black/50 hover:text-black"
                }`}
              >
                HUMAN
              </button>
              <button
                type="button"
                aria-pressed={footerMode === "json"}
                onClick={() => setFooterMode("json")}
                className={`rounded px-2.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D12] ${
                  footerMode === "json"
                    ? "bg-[#0B0D12] font-semibold text-white shadow-xs"
                    : "text-black/50 hover:text-black"
                }`}
              >
                JSON
              </button>
            </div>
          </div>
        </div>
      </footer>
    </section>
  );
}
