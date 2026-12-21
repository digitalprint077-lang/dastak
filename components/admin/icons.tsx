"use client";

import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  List,
  BarChart3,
  Plus,
  FileText,
  Route,
  RefreshCw,
  Bus,
  Shield,
  Power,
  BookOpen,
  Lock,
  LogOut,
  Eye,
  Globe,
  MapPin,
  ArrowRight,
  Trash2,
  SunMoon,
  Search,
  Bell,
  Settings,
  ChevronDown,
  PanelLeftClose,
  PanelLeft,
  ChevronsLeft,
  ChevronsRight,
  Smartphone,
  Monitor,
  QrCode,
  Download,
  Printer,
} from "lucide-react";

function wrap(IconCmp: LucideIcon, size = 18) {
  return function LucideAdminIcon() {
    return <IconCmp size={size} strokeWidth={1.75} aria-hidden="true" />;
  };
}

export const IcoDashboard = wrap(LayoutDashboard);
export const IcoRegistry = wrap(List);
export const IcoAnalytics = wrap(BarChart3);
export const IcoPlus = wrap(Plus);
export const IcoCert = wrap(FileText);
export const IcoRoute = wrap(Route);
export const IcoRenewal = wrap(RefreshCw);
export const IcoRta = wrap(Bus);
export const IcoArms = wrap(Shield);
export const IcoPower = wrap(Power);
export const IcoRecords = wrap(BookOpen);
export const IcoLock = wrap(Lock);
export const IcoLogout = wrap(LogOut);
export const IcoPreview = wrap(Eye);
export const IcoGlobe = wrap(Globe);
export const IcoPin = wrap(MapPin);
export const IcoArrow = wrap(ArrowRight);
export const IcoTrash = wrap(Trash2);
export const IcoSunMoon = wrap(SunMoon);
export const IcoSearch = wrap(Search);
export const IcoBell = wrap(Bell);
export const IcoSettings = wrap(Settings);
export const IcoChevron = wrap(ChevronDown);
export const IcoPanelClose = wrap(PanelLeftClose);
export const IcoPanelOpen = wrap(PanelLeft);
export const IcoCollapse = wrap(ChevronsLeft);
export const IcoExpand = wrap(ChevronsRight);
export const IcoPhone = wrap(Smartphone, 15);
export const IcoDesktop = wrap(Monitor, 15);
export const IcoScan = wrap(QrCode, 16);
export const IcoDownload = wrap(Download, 16);
export const IcoPrint = wrap(Printer, 16);

/** Colored glass icon well for rail / cards */
export function IconWell({
  children,
  tone = "rose",
}: {
  children: React.ReactNode;
  tone?: "rose" | "teal" | "amber" | "cyan" | "violet" | "mint";
}) {
  return <span className={`ag-icon-well ag-icon-well-${tone}`}>{children}</span>;
}
