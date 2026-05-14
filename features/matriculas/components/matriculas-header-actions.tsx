"use client";

import Link from "next/link";
import { UserPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";

interface MatriculasHeaderActionsProps {
  label?: string;
}

export default function MatriculasHeaderActions({
  label = "Matricular alumnos",
}: MatriculasHeaderActionsProps) {
  const searchParams = useSearchParams();

  const buildHref = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("matricular", "true");
    return `?${params.toString()}`;
  };

  return (
    <Link href={buildHref()} className="btn-primary">
      <UserPlus size={16} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
