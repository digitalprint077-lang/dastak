"use client";

import { useEffect, useState } from "react";
import { ADMIN_CHROME_EVENT, getAdminProfile, getAdminWorkspacePrefs } from "@/lib/admin-prefs";

const CLOCK_KEY = "dastak-admin-clock";

type ClockFace = "digital" | "analog";

function greetingFor(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "Staff";
}

function zoneLabel(now: Date) {
  try {
    return (
      new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
        .formatToParts(now)
        .find((part) => part.type === "timeZoneName")?.value || ""
    );
  } catch {
    return "";
  }
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function readClockFace(): ClockFace {
  try {
    return window.localStorage.getItem(CLOCK_KEY) === "analog" ? "analog" : "digital";
  } catch {
    return "digital";
  }
}

function AnalogFace({ now }: { now: Date }) {
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const ticks = Array.from({ length: 12 }, (_, index) => index);

  return (
    <svg className="orbit-analog" viewBox="0 0 120 120" role="img" aria-hidden="true">
      <circle className="orbit-analog-face" cx="60" cy="60" r="54" />
      <circle className="orbit-analog-ring" cx="60" cy="60" r="54" />
      {ticks.map((tick) => {
        const angle = (tick * 30 * Math.PI) / 180;
        const outer = 48;
        const inner = tick % 3 === 0 ? 39 : 43;
        return (
          <line
            key={tick}
            className={tick % 3 === 0 ? "is-major" : ""}
            x1={60 + Math.sin(angle) * inner}
            y1={60 - Math.cos(angle) * inner}
            x2={60 + Math.sin(angle) * outer}
            y2={60 - Math.cos(angle) * outer}
          />
        );
      })}
      {[
        [60, 32, "12"],
        [90, 63, "3"],
        [60, 96, "6"],
        [30, 63, "9"],
      ].map(([x, y, label]) => (
        <text key={label} className="orbit-analog-num" x={x} y={y} textAnchor="middle">
          {label}
        </text>
      ))}
      <line
        className="orbit-analog-hour"
        x1="60"
        y1="60"
        x2="60"
        y2="34"
        transform={`rotate(${hours * 30} 60 60)`}
      />
      <line
        className="orbit-analog-minute"
        x1="60"
        y1="62"
        x2="60"
        y2="24"
        transform={`rotate(${minutes * 6} 60 60)`}
      />
      <line
        className="orbit-analog-second"
        x1="60"
        y1="66"
        x2="60"
        y2="20"
        transform={`rotate(${seconds * 6} 60 60)`}
      />
      <circle className="orbit-analog-pin" cx="60" cy="60" r="3.2" />
    </svg>
  );
}

export function AdminDeskClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [face, setFace] = useState<ClockFace>("digital");
  const [name, setName] = useState("Staff");
  const [office, setOffice] = useState("Khyber Pakhtunkhwa");

  useEffect(() => {
    setFace(readClockFace());
    setName(getAdminProfile().name);
    setOffice(getAdminWorkspacePrefs().office);
    const syncDesk = () => {
      setName(getAdminProfile().name);
      setOffice(getAdminWorkspacePrefs().office);
    };
    window.addEventListener(ADMIN_CHROME_EVENT, syncDesk);
    return () => window.removeEventListener(ADMIN_CHROME_EVENT, syncDesk);
  }, []);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    const tick = () => setNow(new Date());
    tick();
    if (face === "analog") {
      const loop = () => {
        tick();
        frame = window.requestAnimationFrame(loop);
      };
      frame = window.requestAnimationFrame(loop);
    } else {
      timer = window.setInterval(tick, 1000);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [face]);

  function chooseFace(next: ClockFace) {
    setFace(next);
    try {
      window.localStorage.setItem(CLOCK_KEY, next);
    } catch {
      /* ignore */
    }
  }

  const hour24 = now?.getHours() ?? 0;
  const hour12 = hour24 % 12 || 12;
  const dateLabel = now
    ? now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "Today";
  const timeLabel = now
    ? `${pad2(hour12)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} ${hour24 >= 12 ? "PM" : "AM"}`
    : "--:--:--";
  const zone = now ? zoneLabel(now) : "";

  return (
    <section className="orbit-desk" aria-label="Greeting and local time">
      <div className="orbit-desk-copy">
        <p className="orbit-desk-kicker">{dateLabel}</p>
        <h2>
          {now ? greetingFor(hour24) : "Welcome"}, {firstName(name)}
        </h2>
        <p>{office}</p>
      </div>

      <div className="orbit-desk-clock">
        <div className="orbit-seg" role="group" aria-label="Clock face">
          <button type="button" className={face === "digital" ? "is-on" : ""} aria-pressed={face === "digital"} onClick={() => chooseFace("digital")}>
            Digital
          </button>
          <button type="button" className={face === "analog" ? "is-on" : ""} aria-pressed={face === "analog"} onClick={() => chooseFace("analog")}>
            Analog
          </button>
        </div>

        {face === "analog" && now ? (
          <div className="orbit-desk-analog">
            <AnalogFace now={now} />
            <div>
              <strong>{timeLabel}</strong>
              <span>{zone || "Local time"}</span>
            </div>
          </div>
        ) : (
          <div className="orbit-desk-digital" aria-label={`Current time ${timeLabel}${zone ? ` ${zone}` : ""}`}>
            <strong>
              <span>{now ? pad2(hour12) : "--"}</span>
              <i>:</i>
              <span>{now ? pad2(now.getMinutes()) : "--"}</span>
              <i>:</i>
              <span>{now ? pad2(now.getSeconds()) : "--"}</span>
            </strong>
            <em>
              {now ? (hour24 >= 12 ? "PM" : "AM") : ""}
              {zone ? ` · ${zone}` : ""}
            </em>
          </div>
        )}
      </div>
    </section>
  );
}
