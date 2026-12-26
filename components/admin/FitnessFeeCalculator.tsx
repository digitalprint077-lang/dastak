"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  amountToWords,
  computeFitnessFee,
  formatFitnessRupees,
  getFitnessFeeSchedule,
  isFitnessVerification,
  resetFitnessFeeSchedule,
  saveFitnessFeeSchedule,
} from "@/lib/fitness-fees";

function savedFeeAmount(value: string) {
  const raw = String(value || "").replace(/,/g, "").trim();
  if (!raw) return "";
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 0) return "";
  return String(n);
}

export function FitnessFeeCalculator({
  kind,
  service,
  amount,
  lateMonths,
  onLateMonthsChange,
  onFeeChange,
}: {
  kind: string;
  service: string;
  amount?: string;
  lateMonths: string;
  onLateMonthsChange: (months: string) => void;
  onFeeChange: (fee: { amount: number; words: string } | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [schedule, setSchedule] = useState(getFitnessFeeSchedule());
  const [draft, setDraft] = useState(getFitnessFeeSchedule());
  const verification = isFitnessVerification(service);
  const [customFee, setCustomFee] = useState(() => savedFeeAmount(amount || ""));
  const customDirty = useRef(false);

  useEffect(() => {
    customDirty.current = false;
    setCustomFee(verification ? savedFeeAmount(amount || "") : "");
    // Seed from the amount present when the service or kind changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, kind, verification]);

  useEffect(() => {
    if (!verification) return;
    const saved = savedFeeAmount(amount || "");
    if (saved && saved === customFee) {
      customDirty.current = false;
      return;
    }
    if (customDirty.current) return;
    if (saved) setCustomFee(saved);
  }, [verification, amount, customFee]);

  const fee = useMemo(
    () =>
      computeFitnessFee({
        kind,
        service,
        months: lateMonths,
        customFee: verification ? customFee : undefined,
      }),
    [kind, service, lateMonths, schedule, verification, customFee]
  );

  useEffect(() => {
    if (!fee) {
      onFeeChange(null);
      return;
    }
    if (fee.verification && !customFee) return;
    onFeeChange({ amount: fee.amount, words: amountToWords(fee.amount) });
  }, [fee, customFee, onFeeChange]);

  const monthsNum = Math.max(0, Math.floor(Number(lateMonths) || 0));

  return (
    <aside className={`fitness-fee-calc form-field-span${fee?.renewal ? " is-renewal" : fee?.verification ? " is-verification" : fee ? " is-new" : ""}${editing ? " is-editing" : ""}`}>
      <div className="fitness-fee-calc-head">
        <div className="fitness-fee-calc-title-wrap">
          <span className="fitness-fee-calc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <path d="M8 6h8" />
              <path d="M8 10h.01" />
              <path d="M12 10h.01" />
              <path d="M16 10h.01" />
              <path d="M8 14h.01" />
              <path d="M12 14h.01" />
              <path d="M16 14h.01" />
              <path d="M8 18h.01" />
              <path d="M12 18h.01" />
              <path d="M16 18h.01" />
            </svg>
          </span>
          <div>
            <h4 className="fitness-fee-calc-title">Fee calculator</h4>
            <p className="fitness-fee-calc-note">
              {!fee
                ? "Select HTV or LTV to calculate the fee."
                : fee.verification
                  ? "Enter the custom fee for this certificate."
                  : !fee.renewal
                    ? "New fitness — own fee only."
                    : "Enter late months if renewing after previous expiry."}
            </p>
          </div>
        </div>
      </div>
      <div className="fitness-fee-calc-head-actions">
        <span className="fitness-fee-calc-badge">{fee?.kind || "—"}</span>
        <span className="fitness-fee-calc-badge fitness-fee-calc-badge-soft">
          {fee ? (fee.verification ? "Fitness + verification" : fee.renewal ? "Renewal" : "New fitness") : "—"}
        </span>
        <button
          type="button"
          className="fitness-fee-update-btn"
          aria-expanded={editing}
          onClick={() => {
            setDraft(getFitnessFeeSchedule());
            setEditing((v) => !v);
          }}
        >
          <span>{editing ? "Close" : "Update fee"}</span>
        </button>
      </div>

      {editing ? (
        <div className="fitness-fee-editor">
          <p className="fitness-fee-editor-title">Update fee rates</p>
          <p className="fitness-fee-editor-hint">Use this when official prices change. Saved on this computer.</p>
          <div className="fitness-fee-editor-grid">
            {(["HTV", "LTV"] as const).map((k) => (
              <fieldset key={k} className="fitness-fee-editor-kind">
                <legend>{k}</legend>
                <label className="fitness-fee-editor-field">
                  <span>Own fee</span>
                  <span className="fitness-fee-editor-input">
                    <span>Rs</span>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={draft[k].ownFee}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [k]: { ...prev[k], ownFee: Number(e.target.value) || 0 },
                        }))
                      }
                    />
                  </span>
                </label>
                <label className="fitness-fee-editor-field">
                  <span>Monthly fine</span>
                  <span className="fitness-fee-editor-input">
                    <span>Rs</span>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={draft[k].monthlyFine}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          [k]: { ...prev[k], monthlyFine: Number(e.target.value) || 0 },
                        }))
                      }
                    />
                  </span>
                </label>
              </fieldset>
            ))}
          </div>
          <div className="fitness-fee-editor-actions">
            <button
              type="button"
              className="btn btn-primary fitness-fee-editor-save"
              onClick={() => {
                setSchedule(saveFitnessFeeSchedule(draft));
                setEditing(false);
              }}
            >
              Save fees
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                const next = resetFitnessFeeSchedule();
                setSchedule(next);
                setDraft(next);
              }}
            >
              Reset default
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {verification ? (
        <label className="fitness-fee-custom">
          <span className="fitness-fee-metric-label">Custom fee</span>
          <span className="fitness-fee-custom-input">
            <span>Rs</span>
            <input
              className="form-control"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Enter fee"
              value={customFee}
              onChange={(event) => {
                customDirty.current = true;
                setCustomFee(event.target.value.replace(/[^\d]/g, ""));
              }}
            />
          </span>
        </label>
      ) : (
        <div className="fitness-fee-calc-metrics">
          <div className="fitness-fee-metric">
            <span className="fitness-fee-metric-label">Own fee</span>
            <strong className="fitness-fee-metric-value">{fee ? formatFitnessRupees(fee.ownFee) : "—"}</strong>
          </div>
          {fee?.renewal ? (
            <>
              <div className="fitness-fee-metric">
                <span className="fitness-fee-metric-label">Monthly fine</span>
                <strong className="fitness-fee-metric-value">{formatFitnessRupees(fee.monthlyFine)}</strong>
              </div>
              <div className="fitness-fee-metric fitness-fee-metric-months">
                <label className="fitness-fee-metric-label" htmlFor="fitness-late-months">
                  Late months
                </label>
                <div className="fitness-fee-months">
                  <button
                    type="button"
                    className="fitness-fee-months-btn"
                    aria-label="Decrease late months"
                    onClick={() => onLateMonthsChange(String(Math.max(0, monthsNum - 1)))}
                  >
                    −
                  </button>
                  <input
                    id="fitness-late-months"
                    className="form-control fitness-fee-months-input"
                    type="number"
                    min={0}
                    max={120}
                    step={1}
                    name="Late Months"
                    value={lateMonths || "0"}
                    inputMode="numeric"
                    onChange={(e) => onLateMonthsChange(e.target.value)}
                  />
                  <button
                    type="button"
                    className="fitness-fee-months-btn"
                    aria-label="Increase late months"
                    onClick={() => onLateMonthsChange(String(Math.min(120, monthsNum + 1)))}
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {fee?.renewal ? (
        <div className="fitness-fee-calc-fine">
          <span>Late fine</span>
          <div>
            <strong>{formatFitnessRupees(fee.fine)}</strong>
            <small>
              {fee.months > 0
                ? `${formatFitnessRupees(fee.monthlyFine)} × ${fee.months} ${fee.months === 1 ? "month" : "months"}`
                : "No late months"}
            </small>
          </div>
        </div>
      ) : null}

      <div className="fitness-fee-calc-total">
        <div>
          <span className="fitness-fee-calc-total-label">Amount</span>
          <p className="fitness-fee-calc-words">{fee ? amountToWords(fee.amount) : "Select a vehicle kind"}</p>
        </div>
        <strong className="fitness-fee-calc-total-value">{fee ? formatFitnessRupees(fee.amount) : "—"}</strong>
      </div>

      {!verification ? (
        <ul className="fitness-fee-calc-rate-chips">
          <li className={fee?.kind === "HTV" ? "is-active" : ""}>
            HTV · {formatFitnessRupees(schedule.HTV.ownFee)} + {schedule.HTV.monthlyFine.toLocaleString("en-PK")}/mo
          </li>
          <li className={fee?.kind === "LTV" ? "is-active" : ""}>
            LTV · {formatFitnessRupees(schedule.LTV.ownFee)} + {schedule.LTV.monthlyFine.toLocaleString("en-PK")}/mo
          </li>
        </ul>
      ) : null}
    </aside>
  );
}
