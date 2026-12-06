import { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import PdfReader from "@/components/library/PdfReader";

const PDF = /\.pdf($|\?)/i;
const TEXT = /\.(txt|md|markdown)($|\?)/i;

/** Opens an uploaded church resource inside the app rather than the browser. */
export default function ResourceViewer({ url, title, description }) {
  if (!url) {
    return (
      <>
        <Description>{description}</Description>
        <p className="mt-6 rounded-[14px] border border-dashed border-[rgba(143,91,23,0.28)] px-4 py-3 text-[12px] text-[#7d6c56]">
          No file has been attached to this title yet — the church office can upload the PDF in the
          Library admin.
        </p>
      </>
    );
  }

  if (PDF.test(url)) return <PdfReader url={url} title={title} />;
  if (TEXT.test(url)) return <TextResource url={url} />;

  return (
    <>
      <Description>{description}</Description>
      <p className="mt-4 text-[12px] text-[#7d6c56]">
        This file type can’t be read inside the app — download it to read on your device.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#15100b] px-5 py-3 text-[12px] font-semibold text-[#f6eddf] no-underline"
      >
        <FileText className="h-4 w-4" aria-hidden="true" /> Open the file
      </a>
    </>
  );
}

function Description({ children }) {
  return (
    <p className="font-serifd text-[18px] leading-[1.75] text-cocoa">
      {children || "No description was added for this title."}
    </p>
  );
}

function TextResource({ url }) {
  const [state, setState] = useState("loading");
  const [text, setText] = useState("");

  useEffect(() => {
    let alive = true;
    setState("loading");

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error("Couldn’t load the file");
        return response.text();
      })
      .then((body) => {
        if (!alive) return;
        setText(body);
        setState("ready");
      })
      .catch(() => {
        if (alive) setState("error");
      });

    return () => {
      alive = false;
    };
  }, [url]);

  if (state === "loading") {
    return (
      <div className="flex h-[40vh] items-center justify-center gap-2 rounded-[14px] border border-[rgba(143,91,23,0.18)] bg-[#fbf7f1] text-[11.5px] text-[#7d6c56]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Opening the text…
      </div>
    );
  }

  if (state === "error") {
    return (
      <p className="rounded-[14px] border border-dashed border-[rgba(143,91,23,0.28)] px-4 py-3 text-[12px] text-[#7d6c56]">
        The text couldn’t be opened — download the file to read it.
      </p>
    );
  }

  return (
    <div className="max-h-[70vh] overflow-y-auto rounded-[14px] border border-[rgba(143,91,23,0.18)] bg-[#fbf7f1] px-5 py-4">
      <pre className="whitespace-pre-wrap font-serifd text-[16px] leading-[1.75] text-cocoa">
        {text}
      </pre>
    </div>
  );
}
