"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).href;

export function StudentLessonPdf({ file }: { file: Blob }) {
  const { t } = useI18n();
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [width, setWidth] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pageState, setPageState] = useState<{ page: number; text: string; failed: boolean } | null>(null);
  const pageFrame = useRef<HTMLDivElement>(null);
  const pageImage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof getDocument> | undefined;

    void file.arrayBuffer().then((data) => {
      if (cancelled) return;
      task = getDocument({ data, enableXfa: false, useSystemFonts: true });
      return task.promise;
    }).then((pdf) => {
      if (!cancelled && pdf) setDoc(pdf);
    }).catch(() => {
      if (!cancelled) setLoadFailed(true);
    });

    return () => {
      cancelled = true;
      void task?.destroy().catch(() => undefined);
    };
  }, [file]);

  useEffect(() => {
    const element = pageFrame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(Math.min(entry.contentRect.width, 1000)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!doc || width < 1) return;
    let cancelled = false;
    let render: RenderTask | undefined;

    void doc.getPage(pageNumber).then(async (page) => {
      if (cancelled) return;
      const original = page.getViewport({ scale: 1 });
      const fitScale = Math.min(width / original.width, 2500 / original.height);
      const scale = Math.min(window.devicePixelRatio || 1, 2) * fitScale;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = `${Math.floor(original.width * fitScale)}px`;
      canvas.className = "mx-auto block max-w-full";
      canvas.setAttribute("aria-hidden", "true");

      render = page.render({ canvas, viewport });
      await render.promise;
      if (cancelled) return;
      pageImage.current?.replaceChildren(canvas);
      setPageState({ page: pageNumber, text: "", failed: false });

      const content = await page.getTextContent().catch(() => null);
      if (cancelled || !content) return;
      const text = content.items.map((item) => "str" in item ? item.str : "").join(" ");
      setPageState({ page: pageNumber, text, failed: false });
    }).catch(() => {
      if (!cancelled) setPageState({ page: pageNumber, text: "", failed: true });
    });

    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [doc, pageNumber, width]);

  const failed = loadFailed || (pageState?.page === pageNumber && pageState.failed);
  const ready = pageState?.page === pageNumber && !pageState.failed;

  return (
    <div className="min-w-0 space-y-2">
      {doc ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={pageNumber <= 1} onClick={() => setPageNumber(pageNumber - 1)}>
            <ChevronLeft className="size-4" aria-hidden="true" />{t("studentClassUi.pdfPrevious")}
          </Button>
          <span className="text-sm text-kd-text" role="status">{t("studentClassUi.pdfPage", { current: pageNumber, total: doc.numPages })}</span>
          <Button type="button" variant="outline" size="sm" disabled={pageNumber >= doc.numPages} onClick={() => setPageNumber(pageNumber + 1)}>
            {t("studentClassUi.pdfNext")}<ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
      <div className="max-h-[62dvh] overflow-auto rounded-lg border border-kd-border bg-kd-bg p-2" aria-busy={!failed && !ready}>
        <div ref={pageFrame}>
          {failed ? (
            <p className="p-3 text-sm text-kd-text" role="alert">{t("studentClassUi.pdfPreviewFailed")}</p>
          ) : !ready ? (
            <p className="p-3 text-sm text-kd-text-muted" role="status">{t("studentClassUi.pdfLoading")}</p>
          ) : null}
          <div ref={pageImage} hidden={!ready} />
          {ready && pageState.text ? <p className="sr-only">{pageState.text}</p> : null}
        </div>
      </div>
    </div>
  );
}
