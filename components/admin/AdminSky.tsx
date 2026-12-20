"use client";

/** Night-sky atmosphere: aurora, stars, meteor, horizon glow, vignette, grain. */
export function AdminSky() {
  const stars = [
    { t: "12%", l: "8%", a: 0.7, dur: "3.2s", delay: "0s", size: 2 },
    { t: "22%", l: "18%", a: 0.45, dur: "4.1s", delay: "0.4s", size: 1.5 },
    { t: "14%", l: "42%", a: 0.6, dur: "2.8s", delay: "1.1s", size: 2 },
    { t: "28%", l: "61%", a: 0.5, dur: "3.6s", delay: "0.2s", size: 1.5 },
    { t: "18%", l: "78%", a: 0.75, dur: "4.4s", delay: "0.8s", size: 2 },
    { t: "36%", l: "88%", a: 0.4, dur: "3s", delay: "1.6s", size: 1.5 },
    { t: "48%", l: "12%", a: 0.55, dur: "5s", delay: "0.6s", size: 1.5 },
    { t: "58%", l: "33%", a: 0.35, dur: "3.8s", delay: "1.3s", size: 2 },
    { t: "62%", l: "55%", a: 0.65, dur: "2.6s", delay: "0.1s", size: 1.5 },
    { t: "70%", l: "72%", a: 0.5, dur: "4.2s", delay: "0.9s", size: 2 },
    { t: "78%", l: "24%", a: 0.4, dur: "3.4s", delay: "1.8s", size: 1.5 },
    { t: "84%", l: "48%", a: 0.7, dur: "2.9s", delay: "0.5s", size: 2 },
    { t: "88%", l: "81%", a: 0.45, dur: "4.6s", delay: "1.2s", size: 1.5 },
    { t: "40%", l: "6%", a: 0.55, dur: "3.1s", delay: "2s", size: 1.5 },
    { t: "8%", l: "92%", a: 0.6, dur: "3.7s", delay: "0.3s", size: 2 },
    { t: "32%", l: "48%", a: 0.3, dur: "5.2s", delay: "2.4s", size: 1 },
    { t: "52%", l: "90%", a: 0.5, dur: "3.3s", delay: "0.7s", size: 1.5 },
    { t: "6%", l: "55%", a: 0.55, dur: "4.8s", delay: "1.5s", size: 2 },
  ];

  return (
    <div className="ag-sky" aria-hidden="true">
      <span className="ag-sky-aurora ag-sky-a1" />
      <span className="ag-sky-aurora ag-sky-a2" />
      <span className="ag-sky-aurora ag-sky-a3" />
      <span className="ag-sky-horizon" />
      <span className="ag-sky-meteor" />
      <div className="ag-sky-stars">
        {stars.map((star, i) => (
          <span
            key={i}
            className="ag-sky-star"
            style={
              {
                top: star.t,
                left: star.l,
                width: star.size,
                height: star.size,
                "--a": star.a,
                "--dur": star.dur,
                "--delay": star.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <span className="ag-sky-vignette" />
      <span className="ag-sky-grain" />
    </div>
  );
}
