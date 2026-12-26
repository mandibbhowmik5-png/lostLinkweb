import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Calendar, ShieldCheck, Package } from "lucide-react";
import { Badge } from "../ui/UIPrimitives";
import { formatDate } from "../../utils/format";

export function ItemCard({ item }) {
  const imageUrl = item?.images?.[0]?.url;

  return (
    <Link
      to={`/items/${item._id}`}
      className="group glass-card overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-glow"
    >
      <div className="relative h-48 bg-slate-100 dark:bg-navy-850 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-600">
            <Package className="h-10 w-10 mb-1" />
            <span className="text-xs font-medium">{item.category}</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge status={item.status} />
        </div>

        {item.blockchain?.isRegistered && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-navy-950/85 border border-emerald-400/50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
            <ShieldCheck className="h-3 w-3" /> On-Chain
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
          <span>{item.category}</span>
          <span className="font-mono text-slate-500 dark:text-slate-400">{item.itemCode}</span>
        </div>

        <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-500 transition">
          {item.title}
        </h3>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">
          {item.description}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">{item.location}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {formatDate(item.eventDate)}
          </span>
        </div>
      </div>
    </Link>
  );
}
