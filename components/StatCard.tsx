import type { ComponentType } from "react";
import type { IconProps } from "@/components/icons";

interface StatCardProps {
  title: string;
  value: string;
  description?: string;
  icon?: ComponentType<IconProps>;
  trend?: string;
}

export default function StatCard({ title, value, description }: StatCardProps) {
  return (
    <div className="utility-card flex flex-col justify-between">
      <p className="type-caption text-[#7a7a7a]">{title}</p>
      <p className="mt-3 type-display-lg numeric-link text-[#1d1d1f]">{value}</p>
      {description && (
        <p className="mt-2 type-caption text-[#333333]">{description}</p>
      )}
    </div>
  );
}
