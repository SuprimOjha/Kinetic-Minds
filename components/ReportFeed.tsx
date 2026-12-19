
import { MapPin, Clock, ArrowUpRight } from "lucide-react";

const reports = [
  {
    id: "GP-DEMO-001",
    title: "Smoke observed near industrial area",
    location: "Biratnagar, Morang",
    category: "Air quality",
    status: "Under review",
    time: "Demo entry",
  },
  {
    id: "GP-DEMO-002",
    title: "Unusual water colour reported",
    location: "Duhabi, Sunsari",
    category: "Water quality",
    status: "Evidence pending",
    time: "Demo entry",
  },
  {
    id: "GP-DEMO-003",
    title: "Dust and emissions observation",
    location: "Budhiganga, Morang",
    category: "Air quality",
    status: "Under review",
    time: "Demo entry",
  },
];

export default function ReportFeed() {
  return (
    <div className="divide-y divide-slate-100">
      {reports.map((report) => (
        <div
          key={report.id}
          className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-700">
                {report.id}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                {report.category}
              </span>
            </div>

            <h3 className="mt-2 font-medium text-slate-900">
              {report.title}
            </h3>

            <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin size={13} />
                {report.location}
              </span>
              <span className="flex items-center gap-1">
                <Clock size={13} />
                {report.time}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700">
              {report.status}
            </span>
            <ArrowUpRight size={17} className="text-slate-400" />
          </div>
        </div>
      ))}
    </div>
  );
}
