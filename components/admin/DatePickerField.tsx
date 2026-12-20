"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const YEAR_MIN = 1950;
const YEAR_MAX = 2080;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toIsoDate(y: number, m: number, d: number) {
  return `${y}-${pad(m)}-${pad(d)}`;
}

function parseIsoDate(value: string) {
  const match = String(value ?? "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return { y, m, d };
}

function todayParts() {
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

function clampYear(y: number) {
  return Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));
}

function yearBlockStart(y: number) {
  return YEAR_MIN + Math.floor((clampYear(y) - YEAR_MIN) / 12) * 12;
}

type Mode = "days" | "months" | "years";

export function DatePickerField({
  id,
  name,
  value,
  onChange,
  readOnly,
  required,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  readOnly?: boolean;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<Mode>("days");
  const parsed = parseIsoDate(value) || todayParts();
  const [viewY, setViewY] = useState(parsed.y);
  const [viewM, setViewM] = useState(parsed.m);
  const labelId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const p = parseIsoDate(value) || todayParts();
    setViewY(clampYear(p.y));
    setViewM(p.m);
    setMode("days");
  }, [open, value]);

  useLayoutEffect(() => {
    if (!open || !inputRef.current || !popRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const pop = popRef.current;
    const width = pop.offsetWidth || 308;
    const height = pop.offsetHeight || 340;
    const gap = 8;
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    if (left < 8) left = 8;
    let top = rect.bottom + gap;
    if (top + height > window.innerHeight - 8 && rect.top - gap - height > 8) {
      top = rect.top - gap - height;
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }, [open, mode, viewY, viewM]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (popRef.current?.contains(target) || inputRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.focus();
      }
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  function commit(y: number, m: number, d: number) {
    onChange(toIsoDate(y, m, d));
    setOpen(false);
    inputRef.current?.focus();
  }

  function shiftView(dir: number) {
    if (mode === "days") {
      const date = new Date(viewY, viewM - 1 + dir, 1);
      setViewY(clampYear(date.getFullYear()));
      setViewM(date.getMonth() + 1);
    } else if (mode === "months") {
      setViewY(clampYear(viewY + dir));
    } else {
      setViewY(clampYear(viewY + dir * 12));
    }
  }

  const selected = parseIsoDate(value);
  const today = todayParts();
  const title =
    mode === "days" ? `${MONTHS[viewM - 1]} ${viewY}` : mode === "months" ? String(viewY) : `${yearBlockStart(viewY)} – ${yearBlockStart(viewY) + 11}`;

  const dayCells = (() => {
    if (mode !== "days") return null;
    const first = new Date(viewY, viewM - 1, 1);
    const start = new Date(viewY, viewM - 1, 1 - first.getDay());
    const cells = [];
    for (let i = 0; i < 42; i += 1) {
      const cell = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const y = cell.getFullYear();
      const m = cell.getMonth() + 1;
      const d = cell.getDate();
      const iso = toIsoDate(y, m, d);
      const inMonth = m === viewM && y === viewY;
      const isSel = selected && selected.y === y && selected.m === m && selected.d === d;
      const isToday = today.y === y && today.m === m && today.d === d;
      cells.push(
        <button
          key={iso}
          type="button"
          className={`dastak-datepicker-day${inMonth ? "" : " is-outside"}${isSel ? " is-selected" : ""}${isToday ? " is-today" : ""}`}
          aria-label={iso}
          aria-selected={isSel || undefined}
          aria-current={isToday ? "date" : undefined}
          onClick={() => commit(y, m, d)}
        >
          {d}
        </button>
      );
    }
    return (
      <>
        <div className="dastak-datepicker-weekdays">
          {WEEKDAYS.map((day) => (
            <span key={day} className="dastak-datepicker-weekday">
              {day}
            </span>
          ))}
        </div>
        <div className="dastak-datepicker-grid">{cells}</div>
      </>
    );
  })();

  const popup =
    open && !readOnly && mounted
      ? createPortal(
          <div
            ref={popRef}
            id={labelId}
            className="dastak-datepicker"
            role="dialog"
            aria-label="Choose date"
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className="dastak-datepicker-card">
              <div className="dastak-datepicker-head">
                <button type="button" className="dastak-datepicker-nav" aria-label="Previous" onClick={() => shiftView(-1)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="dastak-datepicker-title"
                  onClick={() => setMode(mode === "days" ? "months" : mode === "months" ? "years" : "days")}
                >
                  {title}
                </button>
                <button type="button" className="dastak-datepicker-nav" aria-label="Next" onClick={() => shiftView(1)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
              {dayCells}
              {mode === "months" ? (
                <div className="dastak-datepicker-months">
                  {MONTHS_SHORT.map((label, idx) => {
                    const m = idx + 1;
                    const sel = selected && selected.y === viewY && selected.m === m;
                    return (
                      <button
                        key={label}
                        type="button"
                        className={`dastak-datepicker-chip${sel ? " is-selected" : ""}`}
                        onClick={() => {
                          setViewM(m);
                          setMode("days");
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {mode === "years" ? (
                <div className="dastak-datepicker-months">
                  {Array.from({ length: 12 }, (_, i) => yearBlockStart(viewY) + i).map((y) => {
                    const disabled = y < YEAR_MIN || y > YEAR_MAX;
                    const sel = selected && selected.y === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        className={`dastak-datepicker-chip${sel ? " is-selected" : ""}`}
                        disabled={disabled}
                        onClick={() => {
                          setViewY(y);
                          setMode("months");
                        }}
                      >
                        {y}
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <div className="dastak-datepicker-foot">
                <button
                  type="button"
                  className="dastak-datepicker-today"
                  onClick={() => {
                    const t = todayParts();
                    commit(t.y, t.m, t.d);
                  }}
                >
                  Today
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <input
        ref={inputRef}
        id={id}
        className="form-control form-control-date"
        name={name}
        type="text"
        value={value || ""}
        readOnly={readOnly}
        required={required}
        autoComplete="off"
        spellCheck={false}
        placeholder="YYYY-MM-DD"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? labelId : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const next = parseIsoDate(value);
          if (next) {
            const iso = toIsoDate(next.y, next.m, next.d);
            if (iso !== value) onChange(iso);
          }
        }}
        onClick={() => {
          if (!readOnly) setOpen(true);
        }}
        onFocus={() => {
          if (!readOnly) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (readOnly) return;
          if (e.key === "ArrowDown" || e.key === "F4") {
            e.preventDefault();
            setOpen(true);
          }
          if (e.key === "Enter") {
            const next = parseIsoDate((e.target as HTMLInputElement).value);
            if (next) {
              e.preventDefault();
              onChange(toIsoDate(next.y, next.m, next.d));
              setOpen(false);
            }
          }
        }}
      />
      {popup}
    </>
  );
}
