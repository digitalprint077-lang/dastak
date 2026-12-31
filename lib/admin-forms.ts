import { certificateNumberForDistrict } from "@/lib/admin-ids";
import { applyValidityToValues } from "@/lib/validity";

export const CERTIFICATE_STATUS_OPTIONS = ["Issued", "Pending", "Under Review", "Revoked", "Expired"];
export const APPLICATION_STATUS_OPTIONS = [
  "Application Submitted",
  "Under Review",
  "Exam Scheduled",
  "Certificate Ready - Available for Download",
  "Rejected",
  "On Hold",
];
export const DISTRICT_OPTIONS = [
  "Peshawar",
  "Nowshera",
  "Mardan",
  "Charsadda",
  "Dir Lower",
  "Buner",
  "Malakand",
  "Swabi",
  "Karak",
  "Kohat",
];
export const SERVICE_TYPE_OPTIONS = ["New Fitness", "New Fitness + Verification", "Renewal"];
export const CERTIFICATE_TYPE_OPTIONS = ["NEW FITNESS", "NEW FITNESS + VERIFICATION", "RENEWAL"];
export const VEHICLE_KIND_OPTIONS = ["HTV", "LTV"];
export const FUEL_TYPE_OPTIONS = ["PETROL", "DIESEL", "CNG", "LPG"];
export const SEATING_CAPACITY_OPTIONS = Array.from({ length: 70 }, (_, i) => String(i + 1));
/** Model year options for fitness certificate admin dropdown (newest first). */
export const VEHICLE_MODEL_OPTIONS = Array.from({ length: 2050 - 1970 + 1 }, (_, i) => String(2050 - i));
export const DATE_FIELD_LABELS = ["Issue Date", "Expiry Date", "Renewal From", "Renewal To", "Date of 1st Registration", "Renewed Upto", "Renewal Application Date", "Dated"];

export const FITNESS_FORM_SECTIONS = [
  {
    title: "Applicant",
    desc: "Owner name and district for this record",
    fields: ["Applicant Name", "Father Name", "District"],
  },
  {
    title: "Vehicle",
    desc: "Identity numbers, kind, and service type",
    fields: ["Registration Number", "Chassis Number", "Engine Number", "Vehicle Kind", "Service"],
  },
  {
    title: "Certificate",
    desc: "Numbers, dates, and application workflow",
    fields: ["Certificate Number", "Tracking ID", "Issue Date", "Expiry Date", "Application Status"],
  },
  {
    title: "A4 print certificate",
    desc: "Fields that appear on the printed Form-I",
    fields: [
      "Certificate Type",
      "Renewal From",
      "Renewal To",
      "Vehicle Model",
      "Registered Laden Weight",
      "Seating Capacity",
      "Vehicle Fuel Type",
      "Amount",
      "Amount In Words",
    ],
  },
];

export const PERMIT_STATUS_OPTIONS = ["Issued", "Pending", "Under Review", "Revoked", "Expired"];
export const PERMIT_TYPE_OPTIONS = [
  "P.Pu.C (Public Carriers Permit)",
  "P.Pr.C (Private Carriers Permit)",
  "Stage Carriage Permit",
  "Contract Carriage Permit",
];
export const PERMIT_DISTRICT_OPTIONS = [
  "Peshawar",
  "Nowshera",
  "Charsadda",
  "Mardan",
  "Swabi",
  "Kohat",
  "Hangu",
  "Karak",
  "Bannu",
  "Lakki Marwat",
  "Dera Ismail Khan",
  "Tank",
  "Abbottabad",
  "Haripur",
  "Mansehra",
  "Battagram",
  "Kohistan",
  "Swat",
  "Shangla",
  "Buner",
  "Dir Lower",
  "Dir Upper",
  "Chitral",
  "Malakand",
];
export const PERMIT_MAKER_OPTIONS = ["DAEWOO", "HINO", "NISSAN", "DONGFENG", "TOYOTA", "SUZUKI"];
export const PERMIT_MAKE_OPTIONS = [
  "PICKUP",
  "TRUCK",
  "TRUCK TRAILER",
  "SLEEPER BUS",
  "OIL TANKER",
  "OIL TANKER TRAILER",
  "GAS BOWSER",
  "GAS BOWSER TRAILER",
  "OPEN TRUCK",
  "MINI BUS",
  "MINI TRUCK",
];
export const PERMIT_MODEL_OPTIONS = Array.from({ length: 2070 - 1950 + 1 }, (_, i) => String(1950 + i));
export const PERMIT_LADEN_WEIGHT_OPTIONS = [
  "15000",
  "20000",
  "17000",
  "17500",
  "18000",
  "18500",
  "23000",
  "23200",
  "14200",
  "10920",
  "1250",
  "39500",
  "58500",
  "38500",
];

export const PERMIT_FORM_SECTIONS = [
  {
    title: "Permit",
    desc: "Permit number, type, and validity from issue date",
    fields: ["Route Permit No", "Tracking ID", "Permit Type", "Issue Date", "Expiry Date", "Dated", "Secretary"],
  },
  {
    title: "Permit holder",
    desc: "Name, father, CNIC, and contact",
    fields: ["Permit Holder", "Father Name", "CNIC", "Contact"],
  },
  {
    title: "Address",
    desc: "Current and permanent address",
    fields: ["District", "Current Address", "Current Address Line 2", "Permanent Address", "Permanent Address Line 2"],
  },
  {
    title: "Vehicle",
    desc: "Registration and vehicle particulars from the paper permit",
    fields: [
      "Vehicle Registration No",
      "Chassis No",
      "Date of 1st Registration",
      "Seating Capacity",
      "Laden Weight",
      "Maker",
      "Make",
      "Model",
    ],
  },
  {
    title: "Route",
    desc: "Authorized route/area and renewal notes",
    fields: ["Route", "Renewed Upto", "Renewal Application Date", "Conditions"],
  },
];

export const ARMS_FORM_SECTIONS = [
  {
    title: "License",
    desc: "Public license number, tracking ID, validity, and issuing district.",
    fields: ["License No", "Tracking ID", "Issue Date", "Expiry Date", "District"],
  },
  {
    title: "License holder",
    desc: "Identity fields shown on Arms License Details preview.",
    fields: ["Name", "Father Name", "CNIC", "Contact", "Person Category"],
  },
  {
    title: "Addresses",
    desc: "Current and permanent addresses as on the license.",
    fields: ["Current Address", "Permanent Address"],
  },
  {
    title: "Weapon",
    desc: "Weapon registration, bore, cartridges, restriction, and coverage.",
    fields: ["Weapon No", "Weapon Bore", "Cartridges", "Restriction", "Coverage"],
  },
];

export const PERMIT_CUSTOM_VALUE = "__custom__";

export function isPermitChoiceField(label: string, kind: string) {
  return (kind === "permit" || kind === "rta_permit" || kind === "pta_renewal") && (label === "Maker" || label === "Make" || label === "Laden Weight");
}

export function optionsForField(label: string, kind: "certificate" | "permit" | "rta_permit" | "pta_renewal" | "arms_license") {
  if (label === "District") {
    return kind === "certificate" ? DISTRICT_OPTIONS : PERMIT_DISTRICT_OPTIONS;
  }
  if (label === "Application Status") return APPLICATION_STATUS_OPTIONS;
  if (label === "Service") return SERVICE_TYPE_OPTIONS;
  if (label === "Certificate Type") return CERTIFICATE_TYPE_OPTIONS;
  if (label === "Vehicle Kind") return VEHICLE_KIND_OPTIONS;
  if (label === "Vehicle Model") return VEHICLE_MODEL_OPTIONS;
  if (label === "Vehicle Fuel Type") return FUEL_TYPE_OPTIONS;
  if (label === "Seating Capacity") return SEATING_CAPACITY_OPTIONS;
  if (label === "Permit Type") return PERMIT_TYPE_OPTIONS;
  if (label === "Maker") return PERMIT_MAKER_OPTIONS;
  if (label === "Make") return PERMIT_MAKE_OPTIONS;
  if (label === "Model") return PERMIT_MODEL_OPTIONS;
  if (label === "Laden Weight") return PERMIT_LADEN_WEIGHT_OPTIONS;
  if (label === "Person Category") return ["Private", "Government", "Official", "A", "B", "C"];
  return null;
}

export function isDateField(label: string) {
  return DATE_FIELD_LABELS.includes(label);
}

export function isTextareaField(label: string) {
  return (
    label === "Route" ||
    label === "Conditions" ||
    label === "Secretary" ||
    label === "Current Address" ||
    label === "Permanent Address" ||
    label === "Current Address Line 2" ||
    label === "Permanent Address Line 2"
  );
}

export function formSectionSlug(title: string) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeRegistryItem(row: any, kind: string) {
  const values = row?.values || {};
  const token = row.token || row.id || "";
  if (kind === "certificate") {
    const source = {
      ...values,
      District: values.District || row.district || "",
      "Certificate Number": values["Certificate Number"] || row.certificateNumber || "",
      "Registration Number": values["Registration Number"] || row.registration || row.registrationNumber || "",
      "Applicant Name": values["Applicant Name"] || row.applicant || "",
      "Tracking ID": values["Tracking ID"] || row.trackingId || "",
      "Issue Date": values["Issue Date"] || row.issueDate || "",
      "Expiry Date": values["Expiry Date"] || row.expiryDate || "",
      Remarks: values.Remarks || row.remarks || "",
    };
    const dated = applyValidityToValues("certificate", source);
    dated["Certificate Number"] = certificateNumberForDistrict(dated["Certificate Number"] || "", dated.District || "");
    return {
      token,
      name: dated["Applicant Name"] || row.applicant || "Untitled certificate",
      primary: dated["Registration Number"] || row.registration || row.registrationNumber || "No registration",
      chip: dated["Certificate Number"] || row.certificateNumber || "",
      district: dated.District || row.district || "",
      issueDate: dated["Issue Date"] || row.issueDate || "",
      expiryDate: dated["Expiry Date"] || row.expiryDate || "",
      status: row.status || dated["Certificate Status"] || "Issued",
      trackingId: dated["Tracking ID"] || row.trackingId || "",
      remarks: String(dated.Remarks || row.remarks || "").trim(),
      values: dated,
    };
  }
  if (kind === "arms_license") {
    return {
      token,
      name: values.Name || values["Holder Name"] || row.holder || "Untitled license",
      primary: values["License No"] || values["License Number"] || row.licenseNo || "No license no",
      chip: values["Weapon No"] || "",
      district: values.District || row.district || "",
      issueDate: values["Issue Date"] || row.issueDate || "",
      expiryDate: values["Expiry Date"] || row.expiryDate || "",
      status: row.status || values.Status || "Issued",
      trackingId: values["Tracking ID"] || row.trackingId || "",
      values,
    };
  }
  return {
    token,
    name: values["Permit Holder"] || row.holder || "Untitled permit",
    primary: values["Vehicle Registration No"] || row.registration || "No registration",
    chip: values["Route Permit No"] || values["P.St.P No"] || row.permitNo || "",
    district: values.District || row.district || "",
    issueDate: values["Issue Date"] || row.issueDate || "",
    expiryDate: values["Expiry Date"] || row.expiryDate || "",
    status: row.status || values.Status || "Issued",
    trackingId: values["Tracking ID"] || row.trackingId || "",
    values,
  };
}
