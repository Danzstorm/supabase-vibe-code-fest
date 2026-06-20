"use client";

import Link from "next/link";
import LevelBadge from "./LevelBadge";

type Props = {
  slug: string;
  name: string;
  description: string;
  level: string | null;
  duration_hours: number | null;
  price_usd: number;
  index?: number;
};

export default function CourseCard({
  slug,
  name,
  description,
  level,
  duration_hours,
  price_usd,
  index = 0,
}: Props) {
  return (
    <Link
      href={`/cursos/${slug}`}
      className="group bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-orange-500 transition-all hover:shadow-lg hover:shadow-orange-500/5 active:scale-[0.98] block"
    >
      <div className="flex items-start justify-between mb-3">
        <LevelBadge level={level} />
        <span className="text-gray-500 text-sm">{duration_hours}h</span>
      </div>
      <h2 className="text-lg font-semibold text-white mb-2 group-hover:text-orange-300 transition-colors">
        {name}
      </h2>
      <p className="text-gray-400 text-sm line-clamp-3 mb-4 group-hover:text-gray-300 transition-colors">
        {description}
      </p>
      <div className="text-orange-400 font-bold text-xl">${price_usd} USD</div>
    </Link>
  );
}
