"use client";

import AsistenciaSessionPanel from "./asistencia-session-panel";
import type { SessionPanelItem } from "../types";

interface AsistenciaPageClientProps {
  assignments: SessionPanelItem[];
  today: Date;
}

export default function AsistenciaPageClient({
  assignments,
  today,
}: AsistenciaPageClientProps) {
  return <AsistenciaSessionPanel assignments={assignments} today={today} />;
}
