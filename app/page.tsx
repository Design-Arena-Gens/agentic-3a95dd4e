"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { FramePlayer } from "@/components/FramePlayer";
import type {
  GenerationMode,
  GenerationResponsePayload,
} from "@/types/generation";
import styles from "./page.module.css";

const DEFAULT_PROMPT =
  "A neon-lit cyberpunk street market at dusk, rain-slicked ground and vibrant holographic signage reflecting off puddles, cinematic depth of field.";

export default function Home() {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [mode, setMode] = useState<GenerationMode>("image");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResponsePayload | null>(null);
  const [copied, setCopied] = useState(false);

  const storyboardKey =
    result?.output.type === "video"
      ? result.output.frames.map((frame) => frame.imageUrl).join("|")
      : null;

  const canSubmit = useMemo(
    () => prompt.trim().length > 5 && !isLoading,
    [prompt, isLoading],
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!canSubmit) return;
      setIsLoading(true);
      setError(null);
      setCopied(false);

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt,
            mode,
          }),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          throw new Error(
            payload?.message ??
              "The generation service returned an unexpected error.",
          );
        }

        const data = (await response.json()) as GenerationResponsePayload;
        setResult(data);
      } catch (err) {
        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to generate media right now. Try again in a moment.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [canSubmit, prompt, mode],
  );

  const handleCopy = useCallback(async () => {
    if (!result?.improvedPrompt) return;
    try {
      await navigator.clipboard.writeText(result.improvedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      console.error(err);
      setError("Could not copy the prompt to your clipboard.");
    }
  }, [result?.improvedPrompt]);

  const handleModeChange = useCallback((nextMode: GenerationMode) => {
    setMode(nextMode);
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.main}>
        <header className={styles.heading}>
          <span className={styles.headingBadge}>
            <span />
            Agentic workflow
          </span>
          <h1 className={styles.title}>Prompt, polish and render in one tap</h1>
          <p className={styles.subtitle}>
            Feed your raw idea and let the studio elevate it with cinematic
            detail, best-practice guidance, and ready-to-render imagery or
            looping storyboards. Built for fast creative iteration.
          </p>
        </header>

        <section className={styles.panels}>
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Describe your concept</h2>
              <p>
                Write what you want to see. The agent will enhance composition,
                atmosphere, and technique before generating the final asset.
              </p>
            </div>
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.field}>
                <div className={styles.labelRow}>
                  <span>Creative brief</span>
                  <span>{prompt.trim().length} characters</span>
                </div>
                <textarea
                  className={styles.textarea}
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Paint a scene or direct the motion you want to see…"
                  required
                />
              </div>

              <div className={styles.field}>
                <div className={styles.labelRow}>
                  <span>Generation mode</span>
                  <span>Refined before rendering</span>
                </div>
                <div className={styles.modes}>
                  <button
                    type="button"
                    className={`${styles.modeButton} ${
                      mode === "image" ? styles.modeActive : ""
                    }`}
                    onClick={() => handleModeChange("image")}
                  >
                    <h3>Image</h3>
                    <p>One-shot 1024px render with cinematic styling.</p>
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeButton} ${
                      mode === "video" ? styles.modeActive : ""
                    }`}
                    onClick={() => handleModeChange("video")}
                  >
                    <h3>Storyboard loop</h3>
                    <p>
                      4-6 keyframes animated into a looping preview clip focused
                      on motion cues.
                    </p>
                  </button>
                </div>
              </div>

              <div className={styles.submitRow}>
                {error && <span className={styles.error}>{error}</span>}
                <button
                  className={styles.submitButton}
                  type="submit"
                  disabled={!canSubmit}
                >
                  {isLoading ? "Generating…" : "Run agent"}
                </button>
              </div>
            </form>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2>Output console</h2>
              <p>
                Refined prompt, creative guidance, and the rendered media appear
                here once ready.
              </p>
            </div>
            {result ? (
              <div className={styles.resultSection}>
                <div className={styles.resultTop}>
                  <div className={styles.metaBlock}>
                    <h3>{result.output.type === "image" ? "Image" : "Storyboard"} ready</h3>
                    <p className={styles.summary}>{result.summary}</p>
                  </div>
                  <div className={styles.promptCard}>
                    <div className={styles.labelRow}>
                      <span>Enhanced prompt</span>
                      <span>{copied ? "Copied!" : "Ready to reuse"}</span>
                    </div>
                    <textarea
                      readOnly
                      value={result.improvedPrompt}
                      rows={Math.min(12, Math.max(4, Math.ceil(result.improvedPrompt.length / 80)))}
                    />
                    <div className={styles.promptActions}>
                      <button
                        type="button"
                        className={styles.ghostButton}
                        onClick={handleCopy}
                      >
                        Copy prompt
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles.metaBlock}>
                  <h4>Guidance</h4>
                  <ul className={styles.list}>
                    {result.guidance.map((item) => (
                      <li key={item}>
                        <span className={styles.bullet} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={styles.metaBlock}>
                  <h4>Explore variations</h4>
                  <ul className={styles.list}>
                    {result.variations.map((item) => (
                      <li key={item}>
                        <span className={styles.bullet} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {result.output.type === "image" ? (
                  <div className={styles.imageWrap}>
                    <Image
                      src={result.output.imageUrl}
                      alt={result.summary}
                      fill
                      sizes="(max-width: 768px) 100vw, 480px"
                      priority
                    />
                  </div>
                ) : (
                  <FramePlayer
                    key={storyboardKey ?? "frame-player"}
                    frames={result.output.frames}
                    fps={result.output.fps}
                  />
                )}
              </div>
            ) : (
              <div className={styles.emptyState}>
                Submit a brief to generate a polished prompt and render. The
                agent will surface creative guidance and variations so you can
                iterate without leaving the page.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
