import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus } from "lucide-react";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Pages are drawn by pdf.js onto a canvas, so a church PDF opens inside the app
// instead of handing off to the browser's built-in PDF viewer.
GlobalWorkerOptions.workerSrc = workerSrc;

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;

export default function PdfReader({ url, title }) {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const docRef = useRef(null);
  const renderRef = useRef(null);
  const [state, setState] = useState("loading");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [attempt, setAttempt] = useState(0);

  // Load the document once per file.
  useEffect(() => {
    let alive = true;
    setState("loading");
    setPage(1);
    setPageCount(0);
    setZoom(1);

    const task = getDocument({ url });
    task.promise
      .then((doc) => {
        if (!alive) {
          doc.destroy();
          return;
        }
        docRef.current = doc;
        setPageCount(doc.numPages);
        setState("ready");
      })
      .catch(() => {
        if (alive) setState("error");
      });

    return () => {
      alive = false;
      renderRef.current?.cancel();
      renderRef.current = null;
      docRef.current?.destroy();
      docRef.current = null;
      task.destroy();
    };
  }, [url, attempt]);

  // Fit every page to the width of the reader column.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => setWidth(frame.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [state]);

  // Draw the current page.
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || state !== "ready" || !width) return;
    let alive = true;

    (async () => {
      try {
        const pdfPage = await doc.getPage(page);
        if (!alive) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const cssWidth = Math.max(180, width * zoom);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: (cssWidth / base.width) * ratio });

        renderRef.current?.cancel();
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.round(cssWidth)}px`;
        canvas.style.height = "auto";

        const task = pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport });
        renderRef.current = task;
        await task.promise;
      } catch (error) {
        if (alive && error?.name !== "RenderingCancelledException") setState("error");
      }
    })();

    return () => {
      alive = false;
    };
  }, [page, state, width, zoom]);

  const goTo = (next) => setPage(Math.min(Math.max(1, next), pageCount || 1));

  if (state === "error") {
    return (
      <div className="rounded-[16px] border border-dashed border-[rgba(143,91,23,0.28)] px-5 py-8 text-center">
        <p className="text-[13px] font-semibold text-cocoa">This file couldn’t be opened.</p>
        <p className="mt-1 text-[11.5px] text-[#7d6c56]">
          It may still be uploading, or the file isn’t a valid PDF.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="pill-btn">
            Try again
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="pill-btn no-underline"
          >
            Open the file
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-full border border-[rgba(143,91,23,0.18)] bg-[#fbf7f1] px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={state !== "ready" || page <= 1}
            className="icon-btn h-8 w-8 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="min-w-[86px] text-center text-[11px] font-semibold text-[var(--ivory-accent)]" aria-live="polite">
            {state === "ready" ? `Page ${page} of ${pageCount}` : "Opening…"}
          </p>
          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={state !== "ready" || page >= pageCount}
            className="icon-btn h-8 w-8 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.25).toFixed(2))))}
            disabled={state !== "ready" || zoom <= MIN_ZOOM}
            className="icon-btn h-8 w-8 disabled:opacity-40"
            aria-label="Zoom out"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(MIN_ZOOM)}
            disabled={state !== "ready"}
            className="h-8 rounded-full px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ivory-accent)] disabled:opacity-40"
            aria-label="Fit page to width"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.25).toFixed(2))))}
            disabled={state !== "ready" || zoom >= MAX_ZOOM}
            className="icon-btn h-8 w-8 disabled:opacity-40"
            aria-label="Zoom in"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={frameRef} className="overflow-x-auto">
        {state === "loading" ? (
          <div className="flex h-[60vh] items-center justify-center gap-2 rounded-[14px] border border-[rgba(143,91,23,0.18)] bg-[#fbf7f1] text-[11.5px] text-[#7d6c56]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Opening {title || "book"}…
          </div>
        ) : null}
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={state === "ready" ? `${title || "Book"} — page ${page} of ${pageCount}` : undefined}
          className={`mx-auto block rounded-[10px] bg-white shadow-[0_18px_40px_-30px_rgba(25,21,16,0.65)] ${
            state === "ready" ? "" : "hidden"
          }`}
        />
      </div>
    </div>
  );
}
