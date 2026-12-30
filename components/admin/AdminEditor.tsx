"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DatePickerField } from "@/components/admin/DatePickerField";
import { SelectField } from "@/components/ui/SelectField";
import { FitnessFeeCalculator } from "@/components/admin/FitnessFeeCalculator";
import {
  ARMS_FORM_SECTIONS,
  CERTIFICATE_STATUS_OPTIONS,
  FITNESS_FORM_SECTIONS,
  PERMIT_FORM_SECTIONS,
  PERMIT_STATUS_OPTIONS,
  PERMIT_CUSTOM_VALUE,
  formSectionSlug,
  isDateField,
  isPermitChoiceField,
  isTextareaField,
  optionsForField,
} from "@/lib/admin-forms";
import { FieldIcon, UPPERCASE_FIELDS, isRequiredField } from "@/lib/admin-field-icons";
import { certificateNumberForDistrict, generateCertApplicationId, generateCertNumber, generateLinkIdForKind, newRecordDefaults } from "@/lib/admin-ids";
import {
  deleteRecord,
  fetchArmsLicense,
  fetchCertificate,
  fetchPermit,
  fetchPtaRenewal,
  fetchRtaPermit,
  saveRecord,
  type RecordKind,
} from "@/lib/api/records";
import { amountToWords, isFitnessVerification, serviceToCertificateType, stripAmountOnly } from "@/lib/fitness-fees";
import {
  publicArmsPath,
  publicCertPath,
  publicCertPrintPath,
  publicPermitPath,
  publicPermitPrintPath,
  publicRenewalPath,
  publicRenewalPrintPath,
  publicRtaPath,
  publicRtaPrintPath,
} from "@/lib/paths";
import { applyValidityToValues, certificateValidityLabel, validityLabel } from "@/lib/validity";

function initials(name: string) {
  const parts = String(name || "—")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return "?";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function kindLabel(kind: RecordKind) {
  if (kind === "certificate") return "Certificate";
  if (kind === "permit") return "PTA permit";
  if (kind === "rta_permit") return "RTA permit";
  if (kind === "pta_renewal") return "PTA renewal";
  return "Arms license";
}

function FieldControl({
  label,
  value,
  kind,
  onChange,
  readOnly,
  unlockAmount,
}: {
  label: string;
  value: string;
  kind: RecordKind;
  onChange: (value: string) => void;
  readOnly?: boolean;
  unlockAmount?: boolean;
}) {
  const options = optionsForField(label, kind);
  const id = `field-${formSectionSlug(label)}`;
  const required = isRequiredField(label, kind);
  const isDate = isDateField(label);
  const isAmount = label === "Amount" || label === "Amount In Words";
  const locked = readOnly || (isAmount && !(unlockAmount && label === "Amount"));
  const choice = Boolean(options && isPermitChoiceField(label, kind));
  const raw = String(value || "").trim();
  const preset = Boolean(options && raw && options.includes(raw));
  const [customOpen, setCustomOpen] = useState(() => Boolean(choice && raw && !preset));

  useEffect(() => {
    if (!choice) return;
    if (raw && !preset) setCustomOpen(true);
    if (preset) setCustomOpen(false);
  }, [choice, preset, raw]);

  let control: React.ReactNode;
  if (choice && options) {
    const selectValue = customOpen || (raw && !preset) ? PERMIT_CUSTOM_VALUE : raw;
    control = (
      <div className="orbit-choice">
        <div className={`form-input-wrap${locked ? " is-locked" : ""}`}>
          <FieldIcon label={label} />
          <SelectField
            id={id}
            className="form-control"
            name={label}
            value={selectValue}
            required={required}
            disabled={locked}
            placeholder="Select…"
            ariaLabel={label}
            options={[
              { value: "", label: "Select…" },
              ...options.map((opt) => ({ value: opt, label: opt })),
              { value: PERMIT_CUSTOM_VALUE, label: "Custom…" },
            ]}
            onChange={(next) => {
              if (next === PERMIT_CUSTOM_VALUE) {
                setCustomOpen(true);
                if (preset) onChange("");
                return;
              }
              setCustomOpen(false);
              onChange(next);
            }}
          />
        </div>
        {customOpen ? (
          <div className={`form-input-wrap${locked ? " is-locked" : ""}`}>
            <FieldIcon label={label} />
            <input
              id={`${id}-custom`}
              className="form-control"
              name={`${label} custom`}
              type="text"
              value={preset ? "" : value || ""}
              placeholder={`Enter custom ${label.toLowerCase()}`}
              autoComplete="off"
              readOnly={locked}
              onChange={(e) => {
                const next = label === "Maker" || label === "Make" ? e.target.value.toUpperCase() : e.target.value;
                onChange(next);
              }}
            />
          </div>
        ) : null}
      </div>
    );
    return control;
  }
  if (options) {
    control = (
      <SelectField
        id={id}
        className="form-control"
        name={label}
        value={value || ""}
        required={required}
        disabled={locked}
        placeholder="Select…"
        ariaLabel={label}
        options={[{ value: "", label: "Select…" }, ...options.map((opt) => ({ value: opt, label: opt }))]}
        onChange={onChange}
      />
    );
  } else if (isTextareaField(label)) {
    control = (
      <textarea
        id={id}
        className="form-control"
        name={label}
        rows={label === "Route" || label === "Secretary" ? 4 : 2}
        value={value || ""}
        required={required}
        readOnly={locked}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  } else if (isDate) {
    control = (
      <DatePickerField id={id} name={label} value={value || ""} onChange={onChange} readOnly={locked} required={required} />
    );
  } else {
    control = (
      <input
        id={id}
        className="form-control"
        name={label}
        type="text"
        value={value || ""}
        required={required}
        readOnly={locked}
        autoComplete="off"
        onChange={(e) => {
          const next = UPPERCASE_FIELDS.includes(label) ? e.target.value.toUpperCase() : e.target.value;
          onChange(next);
        }}
      />
    );
  }

  return (
    <div className={`form-input-wrap${isDate ? " form-input-wrap-date" : ""}${locked ? " is-locked" : ""}`}>
      <FieldIcon label={label} />
      {control}
    </div>
  );
}

function expiryHintText(kind: RecordKind, issue: string, expiry: string, service = "") {
  if (kind === "certificate") {
    const span = isFitnessVerification(service) ? "one year" : "six months";
    if (issue && expiry) return `Certificate valid until ${expiry} (${span} from issue date).`;
    return `Valid for ${span} from issue date when auto-filled.`;
  }
  if (kind === "arms_license") {
    if (issue && expiry) return `License valid until ${expiry} (5 years from issue date).`;
    return "Valid for 5 years from the issue date.";
  }
  if (kind === "pta_renewal") {
    if (issue && expiry) return `Permit valid until ${expiry} (1 year from issue date).`;
    return "Valid for 1 year from issue date.";
  }
  if (issue && expiry) return `Permit valid until ${expiry} (3 years from issue date).`;
  return "Valid for 3 years from issue date.";
}

function sectionDesc(kind: RecordKind, section: { title: string; desc: string }, service = "") {
  if (section.title === "Certificate" && kind === "certificate") {
    return `Numbers, dates, and application workflow · ${certificateValidityLabel(service)}`;
  }
  if (section.title === "Permit") {
    return `Permit number, type, and ${validityLabel(kind)}`;
  }
  if (section.title === "License" && kind === "arms_license") {
    return `Public license number, tracking ID, ${validityLabel(kind)}, and issuing district.`;
  }
  return section.desc;
}

export function AdminEditor({
  kind,
  token,
  create,
  syncKey,
  setToast,
  navigate,
  view,
}: {
  kind: RecordKind;
  token?: string;
  create?: boolean;
  syncKey: string;
  setToast: (msg: string | null) => void;
  navigate: (path: string) => void;
  view: string;
}) {
  const initialLink = useMemo(() => token || generateLinkIdForKind(kind), [token, kind]);
  const sections =
    kind === "certificate" ? FITNESS_FORM_SECTIONS : kind === "arms_license" ? ARMS_FORM_SECTIONS : PERMIT_FORM_SECTIONS;
  const statusOptions = kind === "certificate" ? CERTIFICATE_STATUS_OPTIONS : PERMIT_STATUS_OPTIONS;
  const showLinkIdField = kind === "certificate";

  const createSeed = useMemo(() => (create || !token ? newRecordDefaults(kind, initialLink) : null), [create, token, kind, initialLink]);
  const [linkId, setLinkId] = useState(initialLink);
  const [status, setStatus] = useState(createSeed?.status || "Issued");
  const [values, setValues] = useState<Record<string, string>>(() =>
    createSeed?.values ? applyValidityToValues(kind, createSeed.values) : { "Tracking ID": initialLink }
  );
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!create && Boolean(token));
  const [lateMonths, setLateMonths] = useState("0");
  const [activeSection, setActiveSection] = useState("link-status");
  const preserveAmountOnce = useRef(!(create || !token));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (create || !token) {
        const nextLink = generateLinkIdForKind(kind);
        const seed = newRecordDefaults(kind, nextLink);
        setLinkId(nextLink);
        setStatus(seed.status || "Issued");
        setValues(applyValidityToValues(kind, seed.values));
        setLateMonths("0");
        preserveAmountOnce.current = false;
        setLoading(false);
        return;
      }
      setLoading(true);
      const data =
        kind === "certificate"
          ? await fetchCertificate(token)
          : kind === "permit"
            ? await fetchPermit(token)
            : kind === "rta_permit"
              ? await fetchRtaPermit(token)
              : kind === "pta_renewal"
                ? await fetchPtaRenewal(token)
                : await fetchArmsLicense(token);
      if (cancelled) return;
      if (data) {
        setStatus(data.status || "Issued");
        setLinkId(data.token || token);
        const nextValues = { ...(data.values || {}), "Tracking ID": data.values?.["Tracking ID"] || token };
        if (kind === "certificate") {
          nextValues["Certificate Number"] = certificateNumberForDistrict(
            nextValues["Certificate Number"] || "",
            nextValues.District || ""
          );
          nextValues["Amount In Words"] = stripAmountOnly(nextValues["Amount In Words"] || "");
        }
        setValues(kind === "certificate" ? applyValidityToValues(kind, nextValues) : nextValues);
        const storedMonths = String(nextValues["Late Months"] || "").trim();
        if (storedMonths) setLateMonths(storedMonths);
        preserveAmountOnce.current = Boolean(String(nextValues.Amount || "").trim());
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [kind, token, create]);

  const onFieldChange = useCallback(
    (label: string, next: string) => {
      if (kind === "certificate" && (label === "Vehicle Kind" || label === "Service" || label === "Amount")) {
        preserveAmountOnce.current = false;
      }
      setValues((prev) => {
        let draft = { ...prev, [label]: next };
        if (label === "Amount" && kind === "certificate" && isFitnessVerification(prev.Service || "")) {
          const digits = next.replace(/[^\d]/g, "");
          draft.Amount = digits;
          draft["Amount In Words"] = amountToWords(digits);
        }
        if (label === "Service" && kind === "certificate") {
          draft["Certificate Type"] = serviceToCertificateType(next);
          // Re-apply validity so Expiry and Renewal From/To follow the service.
          draft = applyValidityToValues(kind, draft);
        }
        if (label === "Issue Date") {
          // Auto-fill Expiry Date from the service duration.
          draft = applyValidityToValues(kind, draft);
        }
        if (label === "District" && kind === "certificate") {
          draft["Certificate Number"] = certificateNumberForDistrict(draft["Certificate Number"] || "", next);
        }
        return draft;
      });
    },
    [kind]
  );

  const onFeeChange = useCallback(
    (fee: { amount: number; words: string } | null) => {
      if (!fee || kind !== "certificate") return;
      setValues((prev) => {
        const amount = String(fee.amount);
        const words = fee.words;
        if (prev.Amount === amount && prev["Amount In Words"] === words && prev["Late Months"] === lateMonths) {
          return prev;
        }
        const verification = isFitnessVerification(prev.Service || "");
        if (preserveAmountOnce.current && !verification) {
          const saved = Math.round(Number(String(prev.Amount || "").replace(/,/g, "").trim()));
          if (Number.isFinite(saved) && String(prev.Amount || "").trim() !== "" && saved !== fee.amount) {
            return { ...prev, "Late Months": lateMonths };
          }
        }
        return {
          ...prev,
          Amount: amount,
          "Amount In Words": words,
          "Late Months": lateMonths,
        };
      });
    },
    [kind, lateMonths]
  );

  const titleName =
    values["Applicant Name"] ||
    values["Permit Holder"] ||
    values.Name ||
    values["Holder Name"] ||
    (create
      ? kind === "certificate"
        ? "New certificate"
        : kind === "arms_license"
          ? "New arms license"
          : kind === "pta_renewal"
            ? "New PTA renewal"
            : "New permit"
      : "Record");

  // Fitness public URL / QR / Form-I Application ID use Tracking ID (old publicQrSlug).
  const publicSlug =
    kind === "certificate" ? String(values["Tracking ID"] || "").trim() || linkId : linkId;

  const publicPath =
    kind === "certificate"
      ? publicCertPath(publicSlug)
      : kind === "permit"
        ? publicPermitPath(linkId)
        : kind === "rta_permit"
          ? publicRtaPath(linkId)
          : kind === "pta_renewal"
            ? publicRenewalPath(linkId)
            : publicArmsPath(linkId);

  const printPath =
    kind === "certificate"
      ? publicCertPrintPath(publicSlug)
      : kind === "permit"
        ? publicPermitPrintPath(linkId)
        : kind === "rta_permit"
          ? publicRtaPrintPath(linkId)
          : kind === "pta_renewal"
            ? publicRenewalPrintPath(linkId)
            : null;

  const chip =
    values["Certificate Number"] || values["Route Permit No"] || values["P.St.P No"] || values["License No"] || values["License Number"] || "—";
  const tracking = values["Tracking ID"] || "—";
  const issue = values["Issue Date"] || "";
  const expiry = values["Expiry Date"] || "";

  useEffect(() => {
    if (loading) return;
    const ids = ["admin-section-link-status", ...sections.map((section) => `admin-section-${formSectionSlug(section.title)}`)];
    const nodes = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible?.target?.id) return;
        const slug = visible.target.id.replace(/^admin-section-/, "");
        setActiveSection(slug);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.15, 0.4, 0.7] }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [sections, loading]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const slug = String(linkId || "").trim();
    if (!slug) {
      setToast("Link ID is required");
      return;
    }
    setBusy(true);
    const trackingId =
      kind === "certificate"
        ? String(values["Tracking ID"] || "").trim() || generateCertApplicationId()
        : String(values["Tracking ID"] || "").trim() || slug;
    const certificateNumber =
      kind === "certificate"
        ? certificateNumberForDistrict(values["Certificate Number"] || "", values.District || "") || generateCertNumber(values.District || "")
        : values["Certificate Number"];
    const withValidity = applyValidityToValues(kind, {
      ...values,
      "Tracking ID": trackingId,
      ...(kind === "certificate" ? { "Certificate Number": certificateNumber, "Late Months": lateMonths } : {}),
    });
    const payload = {
      token: slug,
      status,
      values: withValidity,
      updatedAt: new Date().toISOString(),
    };
    const ok = await saveRecord(kind, slug, payload, syncKey);
    setBusy(false);
    setToast(ok ? "Saved" : "Could not save");
    if (ok) navigate(`/admin/dashboard?view=${view}`);
  }

  async function onDelete() {
    if (!token || create) return;
    if (!window.confirm(`Delete ${titleName}?`)) return;
    const ok = await deleteRecord(kind, token, syncKey);
    setToast(ok ? "Deleted" : "Delete failed — try again");
    if (ok) navigate(`/admin/dashboard?view=${view}`);
  }

  function jumpTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <div className="orbit-ed">
        <div className="orbit-ed-loading">Loading editor…</div>
      </div>
    );
  }

  return (
    <div className="orbit-ed">
      <button type="button" className="orbit-ed-back" onClick={() => navigate(`/admin/dashboard?view=${view}`)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Back to registry
      </button>

      <header className="orbit-ed-hero">
        <div className="orbit-ed-hero-main">
          <span className="orbit-ed-avatar" aria-hidden="true">
            {initials(titleName)}
          </span>
          <div className="orbit-ed-hero-copy">
            <p className="orbit-ed-kicker">
              {kindLabel(kind)} · {create ? "New record" : "Editing"}
            </p>
            <h2>{titleName}</h2>
            <div className="orbit-ed-chips">
              <span className={create ? "is-draft" : status === "Issued" ? "is-live" : status === "Expired" || status === "Revoked" ? "is-off" : ""}>
                {create ? "Draft" : status}
              </span>
              <span title={kind === "certificate" ? "Certificate Number" : "Primary number"}>{chip}</span>
              <span title={kind === "certificate" ? "Application ID (Tracking ID)" : "Tracking ID"}>{tracking}</span>
            </div>
            <p className="orbit-ed-lead">
              {create ? (
                "Complete the form and save to generate a public follow link."
              ) : (
                <span className="orbit-ed-url">
                  {typeof window !== "undefined" ? window.location.origin : ""}
                  {publicPath}
                </span>
              )}
            </p>
          </div>
        </div>
        {!create ? (
          <div className="orbit-ed-actions">
            <button
              className="orbit-ed-btn"
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`${window.location.origin}${publicPath}`);
                setToast("Follow link copied");
              }}
            >
              Copy link
            </button>
            <a className="orbit-ed-btn" href={publicPath} target="_blank" rel="noreferrer">
              Preview
            </a>
            {printPath ? (
              <a className="orbit-ed-btn" href={printPath} target="_blank" rel="noreferrer">
                Print A4
              </a>
            ) : null}
          </div>
        ) : null}
      </header>

      <nav className="orbit-ed-tabs" aria-label="Form sections">
        <button
          type="button"
          className={activeSection === "link-status" ? "is-on" : ""}
          onClick={() => jumpTo("admin-section-link-status")}
        >
          {showLinkIdField ? "Link" : "Status"}
        </button>
        {sections.map((section) => {
          const slug = formSectionSlug(section.title);
          return (
            <button
              key={section.title}
              type="button"
              className={activeSection === slug ? "is-on" : ""}
              onClick={() => jumpTo(`admin-section-${slug}`)}
            >
              {section.title}
            </button>
          );
        })}
      </nav>

      <form className="orbit-ed-form" autoComplete="off" onSubmit={onSave}>
        {!showLinkIdField ? <input type="hidden" name="linkToken" value={linkId} /> : null}

        <section className="orbit-ed-panel" id="admin-section-link-status" data-form-section="link-status">
          <div className="orbit-ed-panel-head">
            <span className="orbit-ed-step">1</span>
            <div>
              <h3>{showLinkIdField ? "Link & status" : "Status"}</h3>
              <p>{showLinkIdField ? "Public URL slug and certificate status" : "Issue status for this record"}</p>
            </div>
          </div>
          <div className={`orbit-ed-grid${showLinkIdField ? "" : " is-single"}`}>
            {showLinkIdField ? (
              <label className="orbit-ed-field" htmlFor="link-token">
                <span>Link ID (URL slug)</span>
                <div className="form-input-wrap">
                  <FieldIcon label="linkToken" />
                  <input
                    id="link-token"
                    className="form-control"
                    name="linkToken"
                    type="text"
                    value={linkId}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setLinkId(e.target.value.trim())}
                  />
                </div>
              </label>
            ) : null}
            <label className="orbit-ed-field" htmlFor="cert-status">
              <span>{kind === "certificate" ? "Certificate status" : "Status"}</span>
              <div className="form-input-wrap">
                <FieldIcon label="status" />
                <SelectField
                  id="cert-status"
                  className="form-control"
                  name="status"
                  value={status}
                  options={statusOptions}
                  onChange={setStatus}
                />
              </div>
            </label>
          </div>
        </section>

        {sections.map((section, index) => (
          <section
            key={section.title}
            className="orbit-ed-panel"
            id={`admin-section-${formSectionSlug(section.title)}`}
            data-form-section={formSectionSlug(section.title)}
          >
            <div className="orbit-ed-panel-head">
              <span className="orbit-ed-step">{index + 2}</span>
              <div>
                <h3>{section.title}</h3>
                <p>{sectionDesc(kind, section, values.Service || "")}</p>
              </div>
            </div>
            <div className="orbit-ed-grid">
              {section.fields.map((label) => (
                <label
                  key={label}
                  className={`orbit-ed-field${label === "Amount In Words" || isTextareaField(label) ? " is-wide" : ""}`}
                  htmlFor={`field-${formSectionSlug(label)}`}
                >
                  <span>
                    {label}
                    {isRequiredField(label, kind) ? (
                      <b className="orbit-ed-req" aria-hidden="true">
                        *
                      </b>
                    ) : null}
                  </span>
                  <FieldControl
                    label={label}
                    value={values[label] || ""}
                    kind={kind}
                    unlockAmount={kind === "certificate" && isFitnessVerification(values.Service || "")}
                    onChange={(next) => onFieldChange(label, next)}
                  />
                  {label === "Issue Date" ? (
                    <small>
                      {kind === "certificate"
                        ? `Expiry Date auto-fills to ${isFitnessVerification(values.Service || "") ? "1 year" : "6 months"} from this date.`
                        : `Auto-fills expiry · ${validityLabel(kind)}`}
                    </small>
                  ) : null}
                  {label === "Expiry Date" ? <small id="admin-expiry-hint">{expiryHintText(kind, issue, expiry, values.Service || "")}</small> : null}
                  {kind === "certificate" && label === "Tracking ID" ? (
                    <small>Form-I application ID and public follow URL.</small>
                  ) : null}
                  {kind === "certificate" && label === "Certificate Number" ? (
                    <small>Printed on Form-I. Nowshera starts with NOW020VF, Mardan with MRD001VF, Charsadda with CHR001VF, Dir Lower with LWR001VF, Buner with BNR001VF, Malakand with MLK001VF, Swabi with SWB001VF, Karak with KR001VF, Kohat with KHT001VF, and Peshawar with PES001VF.</small>
                  ) : null}
                  {label === "Amount" || label === "Amount In Words" ? (
                    <small>
                      {kind === "certificate" && isFitnessVerification(values.Service || "")
                        ? label === "Amount"
                          ? "Enter the custom fee for Fitness + Verification."
                          : "Filled from the custom fee."
                        : "Filled by the fee calculator."}
                    </small>
                  ) : null}
                </label>
              ))}
              {kind === "certificate" && section.title === "Vehicle" ? (
                <FitnessFeeCalculator
                  kind={values["Vehicle Kind"] || ""}
                  service={values.Service || ""}
                  amount={values.Amount || ""}
                  lateMonths={lateMonths}
                  onLateMonthsChange={(months) => {
                    preserveAmountOnce.current = false;
                    setLateMonths(months);
                  }}
                  onFeeChange={onFeeChange}
                />
              ) : null}
            </div>
          </section>
        ))}

        <footer className="orbit-ed-foot">
          <div className="orbit-ed-serial">
            <span>Public link</span>
            <strong>{publicPath}</strong>
            <small>{create ? "Assigned when you save" : "Live preview path"}</small>
          </div>
          <div className="orbit-ed-foot-actions">
            <button className="orbit-ed-btn is-primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : create ? "Create record" : "Save changes"}
            </button>
            {!create ? (
              <button className="orbit-ed-btn is-danger" type="button" onClick={() => void onDelete()}>
                Delete
              </button>
            ) : null}
          </div>
        </footer>
      </form>
    </div>
  );
}
