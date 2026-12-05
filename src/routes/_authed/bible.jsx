import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Pause,
  Play,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/shell/EmptyState";
import { supabaseData } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useList } from "@/lib/useList";
import {
  DEFAULT_PASSAGE,
  TRANSLATION,
  TRANSLATIONS,
  bookName,
  fetchBooks,
  fetchChapter,
  translationName,
} from "@/lib/bible";
import { DEFAULT_COMMENTARY, fetchCommentaries, fetchCommentaryNotes } from "@/lib/studyBible";

export const Route = createFileRoute("/_authed/bible")({
  validateSearch: (search) => ({
    book: typeof search.book === "string" ? search.book : undefined,
    chapter: search.chapter ? Number(search.chapter) : undefined,
    verse: search.verse ? Number(search.verse) : undefined,
  }),
  head: () => ({ meta: [{ title: "Study Bible — Rise-Up Bible Church" }] }),
  component: BiblePage,
});

const RATES = [0.8, 1, 1.25];
const COMMENTARY_PREF = "rubc.bible.commentary";

function BiblePage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();

  const book = search.book || DEFAULT_PASSAGE.book;
  const askedChapter = Number(search.chapter);
  const chapter =
    Number.isFinite(askedChapter) && askedChapter > 0
      ? askedChapter
      : search.book
        ? 1
        : DEFAULT_PASSAGE.chapter;

  const [books, setBooks] = useState([]);
  const [booksError, setBooksError] = useState(null);
  const [verses, setVerses] = useState([]);
  const [chapterState, setChapterState] = useState("loading");
  const [chapterError, setChapterError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [translation, setTranslation] = useState(TRANSLATION);
  const [fontSize, setFontSize] = useState(19);
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [speakingVerse, setSpeakingVerse] = useState(null);
  const [flashVerse, setFlashVerse] = useState(null);
  const [voices, setVoices] = useState([]);
  const [voiceName, setVoiceName] = useState("");

  const [commentaries, setCommentaries] = useState([]);
  const [commentaryId, setCommentaryId] = useState(DEFAULT_COMMENTARY);
  const [showNotes, setShowNotes] = useState(true);
  const [notes, setNotes] = useState({});
  const [notesMissing, setNotesMissing] = useState(false);
  const [notesState, setNotesState] = useState("loading");

  const highlights = useList("BibleHighlight", {}, { sort: "-created_date" });
  const chapterHighlights = highlights.items.filter(
    (h) => h.book === book && Number(h.chapter) === Number(chapter),
  );
  const versionShort =
    TRANSLATIONS.find((item) => item.id === translation)?.short || "KJV";

  // The reader's commentary choice is remembered until they change it back.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(COMMENTARY_PREF) === "off") setShowNotes(false);
    } catch {
      /* storage unavailable — keep the default */
    }
  }, []);

  const toggleCommentary = () => {
    setShowNotes((on) => {
      const next = !on;
      try {
        window.localStorage.setItem(COMMENTARY_PREF, next ? "on" : "off");
      } catch {
        /* storage unavailable — the choice still applies to this visit */
      }
      return next;
    });
  };

  // The books and their chapter counts for the chosen version.
  useEffect(() => {
    let alive = true;
    fetchBooks(translation)
      .then((list) => alive && setBooks(list))
      .catch((error) => alive && setBooksError(error.message));
    return () => {
      alive = false;
    };
  }, [reloadKey, translation]);

  // The commentaries the Free Use Bible API offers.
  useEffect(() => {
    let alive = true;
    fetchCommentaries()
      .then((list) => alive && setCommentaries(list))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // The chapter itself, straight from the Free Use Bible API.
  useEffect(() => {
    let alive = true;
    setChapterState("loading");
    setChapterError(null);
    setVerses([]);
    fetchChapter(book, chapter, translation)
      .then((list) => {
        if (!alive) return;
        setVerses(list);
        setChapterState("ready");
      })
      .catch((error) => {
        if (!alive) return;
        setChapterError(error.message);
        setChapterState("error");
      });
    return () => {
      alive = false;
    };
  }, [book, chapter, reloadKey, translation]);

  // The chosen commentary for the same chapter.
  useEffect(() => {
    let alive = true;
    setNotesState("loading");
    setNotes({});
    setNotesMissing(false);
    fetchCommentaryNotes(commentaryId, book, chapter)
      .then((result) => {
        if (!alive) return;
        setNotes(result.notes);
        setNotesMissing(result.missing);
        setNotesState("ready");
      })
      .catch(() => {
        if (!alive) return;
        setNotes({});
        setNotesState("error");
      });
    return () => {
      alive = false;
    };
  }, [commentaryId, book, chapter]);

  // A link from the verse of the day lands on the verse itself.
  useEffect(() => {
    if (chapterState !== "ready") return;
    const target = search.verse ? verses.find((v) => v.n === Number(search.verse)) : null;
    if (!target) {
      setFlashVerse(null);
      return;
    }
    setFlashVerse(target.n);
    document
      .querySelector(`[data-verse="${target.n}"]`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = setTimeout(() => setFlashVerse(null), 3200);
    return () => clearTimeout(timer);
  }, [chapterState, verses, search.verse]);

  // Remember the last chapter read.
  useEffect(() => {
    try {
      if (!search.book) {
        const last = localStorage.getItem("rubc-bible-last");
        if (last) {
          const parsed = JSON.parse(last);
          if (parsed?.book) {
            navigate({ to: "/bible", search: parsed, replace: true });
            return;
          }
        }
      }
      localStorage.setItem("rubc-bible-last", JSON.stringify({ book, chapter }));
    } catch {
      // private mode — remembering the chapter is optional
    }
  }, [book, chapter, search.book, navigate]);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("rubc-bible-fs"));
      if (saved >= 15 && saved <= 27) setFontSize(saved);
    } catch {
      // ignore
    }
  }, []);

  // The device's reading voices; the browser announces them asynchronously.
  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return undefined;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (!list.length) return;
      setVoices(list);
      setVoiceName((current) => {
        if (current && list.some((v) => v.name === current)) return current;
        let saved = "";
        try {
          saved = localStorage.getItem("rubc-bible-voice") || "";
        } catch {
          // private mode — the picker still works for this visit
        }
        const preferred = user?.settings?.tts_voice;
        const found = [saved, preferred].find(
          (name) => name && list.some((v) => v.name === name),
        );
        return found || (list.find((v) => v.lang?.startsWith("en")) || list[0]).name;
      });
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, [user?.settings?.tts_voice]);

  const changeFontSize = (next) => {
    const clamped = Math.max(15, Math.min(27, next));
    setFontSize(clamped);
    try {
      localStorage.setItem("rubc-bible-fs", String(clamped));
    } catch {
      // ignore
    }
  };

  // Each run gets a token: cancelling bumps it, so a late utterance can never keep reading.
  const speechToken = useRef(0);

  const stopSpeaking = () => {
    speechToken.current += 1;
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    setSpeakingVerse(null);
  };

  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    stopSpeaking();
  }, [book, chapter]);

  const voiceFor = () => {
    const available = window.speechSynthesis.getVoices();
    if (!available.length) return null;
    return (
      (voiceName && available.find((v) => v.name === voiceName)) ||
      available.find((v) => v.lang?.startsWith("en")) ||
      available[0]
    );
  };

  const toggleSpeak = async () => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      toast("Read-aloud isn’t supported in this browser.", {
        description: "Try Chrome, Safari or Edge on a device with sound.",
      });
      return;
    }
    if (speaking) {
      stopSpeaking();
      return;
    }
    if (!verses.length) return;

    const synth = window.speechSynthesis;

    // A voice the reader picked may still be loading. The default voice needs no wait, so reading starts at once.
    if (voiceName && !synth.getVoices().some((v) => v.name === voiceName)) {
      await new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          synth.removeEventListener("voiceschanged", done);
          resolve();
        };
        const timer = setTimeout(done, 1200);
        synth.addEventListener("voiceschanged", done);
      });
    }

    // Short chunks, one after another: a single long utterance stalls part-way in Chrome.
    const chunks = [];
    verses.forEach((v) => {
      const text = String(v.text || "").trim();
      if (!text) return;
      const last = chunks[chunks.length - 1];
      if (last && last.text.length + text.length < 240) last.text += ` ${text}`;
      else chunks.push({ text, verse: v.n });
    });
    if (!chunks.length) return;

    const token = (speechToken.current += 1);
    const voice = voiceFor();
    // A paused engine drops speak(), and so does a cancel() in the same tick.
    synth.resume();
    synth.cancel();

    const play = (index) => {
      if (token !== speechToken.current) return;
      if (index >= chunks.length) {
        setSpeaking(false);
        setSpeakingVerse(null);
        return;
      }
      const chunk = chunks[index];
      const utter = new SpeechSynthesisUtterance(chunk.text);
      utter.rate = rate;
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      }
      let started = false;
      utter.onstart = () => {
        if (token !== speechToken.current) return;
        started = true;
        setSpeaking(true);
        setSpeakingVerse(chunk.verse);
      };
      utter.onend = () => {
        if (token === speechToken.current) play(index + 1);
      };
      utter.onerror = (event) => {
        // cancel() reports itself as an error on the utterance it stopped.
        if (token !== speechToken.current || event?.error === "interrupted" || event?.error === "canceled") return;
        stopSpeaking();
        toast("Couldn’t read this chapter aloud.", { description: "Try again, or choose another voice." });
      };
      setSpeaking(true);
      setSpeakingVerse(chunk.verse);
      // speak() can fail synchronously, and that error resets the state above — so it comes last.
      synth.speak(utter);
      // Nothing came out: put the button back so the reader can try again.
      setTimeout(() => {
        if (token !== speechToken.current || started || synth.speaking || synth.pending) return;
        setSpeaking(false);
        setSpeakingVerse(null);
      }, 2500);
    };

    // Let the cancel() settle first.
    setTimeout(() => play(0), 60);
  };

  const goToChapter = (nextBook, nextChapter) => {
    stopSpeaking();
    navigate({ to: "/bible", search: { book: nextBook, chapter: nextChapter } });
  };

  const toggleHighlight = async (verseNumber) => {
    const existing = chapterHighlights.find((h) => Number(h.verse) === verseNumber);
    try {
      if (existing) {
        await supabaseData.entities.BibleHighlight.delete(existing.id);
      } else {
        await supabaseData.entities.BibleHighlight.create({
          translation: versionShort,
          book,
          chapter: Number(chapter),
          verse: verseNumber,
        });
      }
      highlights.reload();
    } catch {
      toast("Couldn’t save that highlight.");
    }
  };

  const retry = () => {
    setBooksError(null);
    setReloadKey((key) => key + 1);
  };

  const chapterCount = books.find((b) => b.id === book)?.chapters || 0;
  const bookIndex = books.findIndex((b) => b.id === book);
  const prevChapter =
    chapter > 1
      ? { book, chapter: chapter - 1 }
      : bookIndex > 0
        ? { book: books[bookIndex - 1].id, chapter: books[bookIndex - 1].chapters }
        : null;
  const nextChapter =
    chapterCount && chapter < chapterCount
      ? { book, chapter: chapter + 1 }
      : bookIndex >= 0 && bookIndex < books.length - 1
        ? { book: books[bookIndex + 1].id, chapter: 1 }
        : null;

  const commentaryName =
    commentaries.find((c) => c.id === commentaryId)?.name || "Commentary";
  const noteCount = useMemo(() => Object.keys(notes).length, [notes]);

  const reader = (
    <div
      className="tts mt-1 rounded-[16px] border border-[var(--line)] bg-[var(--surface)] px-4 py-3"
      style={{ marginTop: 12 }}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold text-ink">Read aloud</p>
          <p className="truncate text-[10.5px] text-mu">
            {bookName(books, book)} {chapter} · {verses.length} verses
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
            setRate(next);
            if (speaking) {
              stopSpeaking();
            }
          }}
          className="chip"
          aria-label={`Reading speed ${rate} times. Change speed`}
        >
          {rate}x
        </button>
        <button
          type="button"
          onClick={toggleSpeak}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-[#faf7ef] transition-colors hover:bg-[#1c1c1c]"
          aria-label={speaking ? "Pause reading aloud" : "Read this chapter aloud"}
        >
          {speaking ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>
      <label className="sr-only" htmlFor="bible-voice">
        Reading voice
      </label>
      <select
        id="bible-voice"
        value={voiceName}
        onChange={(event) => {
          const next = event.target.value;
          setVoiceName(next);
          if (speaking) stopSpeaking();
          try {
            localStorage.setItem("rubc-bible-voice", next);
          } catch {
            // private mode — the choice lasts for this visit only
          }
        }}
        className="ph-input mt-2.5 w-full py-2 text-[11px]"
        disabled={!voices.length}
      >
        {voices.length ? (
          voices.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} · {v.lang}
            </option>
          ))
        ) : (
          <option value="">Default voice</option>
        )}
      </select>
    </div>
  );

  return (
    <div>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0">
          <div className="mb-3 flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-mu">
                Study Bible · {translationName(translation)}
              </p>
              <h1 className="gold-title h-display truncate text-[38px] leading-none lg:text-[46px]">
                {bookName(books, book)} {chapter}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => changeFontSize(fontSize - 2)}
              className="icon-btn text-[11px] font-bold"
              aria-label="Smaller text"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => changeFontSize(fontSize + 2)}
              className="icon-btn text-[13px] font-bold"
              aria-label="Larger text"
            >
              A+
            </button>
          </div>

          <div className="mb-3 flex items-center gap-2">
            <label className="sr-only" htmlFor="bible-book">
              Book
            </label>
            <select
              id="bible-book"
              value={book}
              onChange={(e) => goToChapter(e.target.value, 1)}
              className="ph-input max-w-[190px] py-2.5 text-[12px]"
              disabled={!books.length}
            >
              {books.length ? (
                books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))
              ) : (
                <option value={book}>Loading…</option>
              )}
            </select>
            <label className="sr-only" htmlFor="bible-chapter">
              Chapter
            </label>
            <select
              id="bible-chapter"
              value={chapter}
              onChange={(e) => goToChapter(book, Number(e.target.value))}
              className="ph-input max-w-[132px] py-2.5 text-[12px]"
              disabled={!chapterCount}
            >
              {Array.from({ length: chapterCount }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  Chapter {n}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="bible-version">
              Bible version
            </label>
            <select
              id="bible-version"
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              title={translationName(translation)}
              className="ph-input w-[86px] flex-none py-2.5 text-center text-[12px] font-semibold uppercase tracking-[0.06em]"
            >
              {TRANSLATIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.short}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="bible-commentary">
              Commentary
            </label>
            <select
              id="bible-commentary"
              value={commentaryId}
              onChange={(e) => setCommentaryId(e.target.value)}
              className="ph-input min-w-0 flex-1 py-2.5 text-[12px]"
            >
              {commentaries.length ? (
                commentaries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              ) : (
                <option value={commentaryId}>Loading commentaries…</option>
              )}
            </select>
            <button
              type="button"
              onClick={toggleCommentary}
              aria-pressed={showNotes}
              className="chip flex-none"
              data-on={showNotes}
            >
              {showNotes ? "Commentary on" : "Commentary off"}
            </button>
          </div>

          <div className="lg:hidden">{reader}</div>

          <div className="ivory-page mt-3" style={{ fontSize: `${fontSize}px` }}>
            <div className="mb-3 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#8a755a]">
              <span>{bookName(books, book)}</span>
              <span>Chapter {chapter}</span>
            </div>
            {chapterState === "loading" ? (
              <p className="text-[14px] text-mu">Loading the chapter…</p>
            ) : chapterState === "error" ? (
              <div>
                <p className="text-[14px] text-mu">
                  {chapterError || booksError || "Could not load that chapter."}
                </p>
                <button type="button" className="pill-btn mt-3" onClick={retry}>
                  Try again
                </button>
              </div>
            ) : verses.length === 0 ? (
              <p className="text-[14px] text-mu">This chapter has no verses to show.</p>
            ) : (
              verses.map((v) => {
                const isHighlighted = chapterHighlights.some((h) => Number(h.verse) === v.n);
                return (
                  <div key={v.n} className="mb-2">
                    <p
                      data-verse={v.n}
                      className="cursor-pointer rounded-[8px] px-1.5 py-0.5 leading-[1.7] transition-colors"
                      style={{
                        background: isHighlighted
                          ? "rgba(224,173,85,0.38)"
                          : flashVerse === v.n
                            ? "rgba(224,173,85,0.30)"
                            : speakingVerse === v.n
                              ? "rgba(168,112,29,0.18)"
                              : "transparent",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleHighlight(v.n)}
                        className="mr-2 align-top text-[10px] font-bold text-gold"
                        aria-label={`${isHighlighted ? "Remove highlight from" : "Highlight"} ${bookName(books, book)} ${chapter} verse ${v.n}`}
                        aria-pressed={isHighlighted}
                      >
                        {v.n}
                      </button>
                      {v.text}
                    </p>
                    {showNotes && notes[v.n] ? (
                      <div className="mt-1 ml-1.5 rounded-r-[10px] border-l-2 border-[var(--brand)] bg-[rgba(255,102,0,0.06)] px-3 py-2">
                        <p className="mb-1 text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#a8500a]">
                          {commentaryName}
                        </p>
                        <p className="text-[12.5px] leading-[1.7] text-[#4a4038]">{notes[v.n]}</p>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}

            {chapterState === "ready" && showNotes ? (
              notesState === "loading" ? (
                <p className="mt-4 text-[10.5px] uppercase tracking-[0.16em] text-[#8a755a]">
                  Loading the commentary…
                </p>
              ) : notesMissing || !noteCount ? (
                <p className="mt-4 rounded-[12px] border border-dashed border-[rgba(28,25,23,0.16)] px-3 py-2.5 text-[12px] text-[#6f6357]">
                  {commentaryName} has no notes on {bookName(books, book)}. Choose another
                  commentary above.
                </p>
              ) : (
                <p className="mt-4 text-[10.5px] uppercase tracking-[0.16em] text-[#8a755a]">
                  {noteCount} {noteCount === 1 ? "note" : "notes"} on this chapter
                </p>
              )
            ) : null}
          </div>
        </div>

        {/* Desktop right panel */}
        <aside className="mt-6 hidden self-start lg:sticky lg:top-6 lg:mt-0 lg:block">
          <div className="glass p-4">
            {reader}
            <div className="mt-4 flex items-center justify-between rounded-[16px] border border-[var(--ln)] px-3 py-2.5">
              <span className="text-[12px] text-cream">Text size</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeFontSize(fontSize - 2)}
                  className="chip !px-3"
                  aria-label="Smaller text"
                >
                  A-
                </button>
                <span className="w-6 text-center text-[11px] text-mu">{fontSize}</span>
                <button
                  type="button"
                  onClick={() => changeFontSize(fontSize + 2)}
                  className="chip !px-3"
                  aria-label="Larger text"
                >
                  A+
                </button>
              </div>
            </div>
          </div>

          <div className="glass mt-4 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Highlighter className="h-4 w-4 text-gold" aria-hidden="true" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-mu">
                Highlights
              </p>
            </div>
            {highlights.loading ? (
              <p className="text-[12px] text-mu">Loading…</p>
            ) : chapterHighlights.length === 0 ? (
              <p className="text-[12px] text-mu">
                Tap a verse number to highlight it — your highlights are saved here.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {chapterHighlights
                  .sort((a, b) => a.verse - b.verse)
                  .map((h) => (
                    <li key={h.id} className="text-[12px] text-cream">
                      <span className="text-gold">
                        {bookName(books, h.book)} {h.chapter}:{h.verse}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-5">
        <div
          className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line-soft)]"
          role="progressbar"
          aria-valuenow={chapter}
          aria-valuemin={1}
          aria-valuemax={chapterCount || chapter}
          aria-label="Chapter progress"
        >
          <span
            className="block h-full rounded-full bg-[#ff6600] transition-[width] duration-300"
            style={{ width: `${chapterCount ? (chapter / chapterCount) * 100 : 0}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => prevChapter && goToChapter(prevChapter.book, prevChapter.chapter)}
            className="pill-btn disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
          </button>
          <span className="text-center text-[10px] font-semibold uppercase leading-relaxed tracking-[0.16em] text-mu">
            Chapter {chapter} of {chapterCount || "—"}
          </span>
          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => nextChapter && goToChapter(nextChapter.book, nextChapter.chapter)}
            className="pill-btn disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {highlights.error ? (
        <div className="mt-4">
          <EmptyState
            icon={BookOpen}
            title="Highlights didn’t load"
            hint={highlights.error}
            action={
              <button type="button" className="pill-btn mt-2" onClick={highlights.reload}>
                Try again
              </button>
            }
          />
        </div>
      ) : null}

      <p className="mt-4 flex items-center gap-2 text-[10.5px] text-mu">
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        {translationName(translation)}, public domain. Tap a verse number to highlight it.
      </p>
    </div>
  );
}
