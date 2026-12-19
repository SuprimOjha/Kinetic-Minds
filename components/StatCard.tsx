import type { ComponentType } from "react";
import type { IconProps } from "@/components/icons";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: ComponentType<IconProps>;
  trend?: string;
}

export default function StatCard({ title, value, description, trend }: StatCardProps) {
  return (
    <div className="stat-card">
      <p className="type-caption text-slate-500">{title}</p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <p className="stat-value tabular-nums text-slate-900">{value}</p>
        <span className="min-w-0 truncate type-micro-legal text-slate-400" title={description}>{description}</span>
      </div>
      {trend && <p className="mt-2 truncate type-micro-legal text-slate-500" title={trend}>{trend}</p>}
    </div>
  );
}
