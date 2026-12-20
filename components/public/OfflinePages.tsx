"use client";

export function SiteDisabledPage() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md rounded-[28px] border border-white/80 bg-white/90 p-8 text-center shadow-soft">
        <img src="/images/logo-dastak.png" alt="Dastak" className="mx-auto h-14 w-auto" />
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-dastak-teal">Dastak</p>
        <h1 className="mt-3 text-2xl font-extrabold text-dastak-ink">The home page is unavailable</h1>
      </div>
    </div>
  );
}

export function RecordsDisabledPage({ navigate }: { navigate: (path: string) => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-lg rounded-[28px] border border-white/80 bg-white/90 p-8 text-center shadow-soft">
        <img src="/images/logo-dastak.png" alt="Dastak" className="mx-auto h-14 w-auto" />
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-dastak-teal">Dastak</p>
        <h1 className="mt-3 text-2xl font-extrabold text-dastak-ink">Records are off</h1>
        <p className="mt-2 text-sm text-dastak-muted">
          Verify, preview, and print are paused for fitness certificates, PTA permits, PTA renewals, RTA permits, and
          arms licenses.
        </p>
        <button
          type="button"
          className="mt-5 rounded-xl bg-dastak-teal px-4 py-2 text-sm font-bold text-white"
          onClick={() => navigate("/")}
        >
          Back to Dastak
        </button>
      </div>
    </div>
  );
}
