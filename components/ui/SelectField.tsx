"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import "@/styles/select-field.css";

export type SelectOption = string | { value: string; label: string };

function normalize(options: readonly SelectOption[]) {
  return options.map((option) => (typeof option === "string" ? { value: option, label: option } : option));
}

export function SelectField({
  id,
  name,
  value,
  options,
  onChange,
  disabled,
  required,
  placeholder = "Select…",
  ariaLabel,
  className,
  tone = "orbit",
  size = "field",
}: {
  id?: string;
  name?: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  tone?: "orbit" | "home";
  size?: "field" | "compact";
}) {
  const autoId = useId();
  const controlId = id || autoId;
  const listId = `${controlId}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const items = useMemo(() => normalize(options), [options]);
  const selected = items.find((item) => item.value === value);
  const searchable = items.length > 8;
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => item.label.toLowerCase().includes(needle));
  }, [items, query]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const index = items.findIndex((item) => item.value === value);
    setActive(index < 0 ? 0 : index);
  }, [open, items, value]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !menuRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menu = menuRef.current;
    const width = Math.max(rect.width, size === "compact" ? 180 : rect.width);
    const height = menu.offsetHeight || 240;
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    let top = rect.bottom + 8;
    if (top + height > window.innerHeight - 8 && rect.top - 8 - height > 8) top = rect.top - 8 - height;
    menu.style.width = `${Math.round(width)}px`;
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }, [open, query, visible.length, size]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      if (searchable) searchRef.current?.focus();
      else menuRef.current?.focus();
      menuRef.current?.querySelector<HTMLElement>("[data-active='true']")?.scrollIntoView({ block: "nearest" });
    });
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open, searchable]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function move(step: number) {
    if (!visible.length) return;
    setActive((current) => {
      const next = (current + step + visible.length) % visible.length;
      window.requestAnimationFrame(() => {
        menuRef.current?.querySelector<HTMLElement>("[data-active='true']")?.scrollIntoView({ block: "nearest" });
      });
      return next;
    });
  }

  function onTriggerKey(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function onMenuKey(event: ReactKeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = visible[active];
      if (item) choose(item.value);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(0, visible.length - 1));
    }
  }

  const menu =
    open && mounted
      ? createPortal(
          <div
            ref={menuRef}
            id={listId}
            className={`dastak-select-pop is-${tone}`}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel || placeholder}
            onKeyDown={onMenuKey}
          >
            {searchable ? (
              <label className="dastak-select-search">
                <input
                  ref={searchRef}
                  value={query}
                  placeholder="Search"
                  aria-label="Search options"
                  autoComplete="off"
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onMenuKey}
                />
              </label>
            ) : null}
            <div className="dastak-select-list">
              {visible.map((item, index) => {
                const isSelected = item.value === value;
                const isActive = index === active;
                return (
                  <button
                    key={`${item.value}-${item.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-active={isActive ? "true" : undefined}
                    className={`dastak-select-option${isSelected ? " is-selected" : ""}${isActive ? " is-active" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(item.value)}
                  >
                    <span>{item.label}</span>
                    {isSelected ? (
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3.5 8.2 6.4 11l6.1-6.4" />
                      </svg>
                    ) : null}
                  </button>
                );
              })}
              {!visible.length ? <p className="dastak-select-empty">No matches</p> : null}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <span className={`dastak-select is-${tone} is-${size}${open ? " is-open" : ""}${disabled ? " is-disabled" : ""}`}>
      {name ? <input type="hidden" name={name} value={value} required={required} /> : null}
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        className={className}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-required={required || undefined}
        onClick={() => {
          if (!disabled) setOpen((current) => !current);
        }}
        onKeyDown={onTriggerKey}
      >
        <span className={selected ? "dastak-select-value" : "dastak-select-value is-placeholder"}>
          {selected?.label || placeholder}
        </span>
        <svg className="dastak-select-chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {menu}
    </span>
  );
}
