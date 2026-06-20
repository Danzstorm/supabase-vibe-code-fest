const STYLES: Record<string, string> = {
  principiante: "bg-green-900 text-green-300",
  intermedio: "bg-yellow-900 text-yellow-300",
  avanzado: "bg-red-900 text-red-300",
};

export default function LevelBadge({ level }: { level: string | null }) {
  const key = level ?? "principiante";
  return (
    <span
      className={`text-xs font-medium px-2 py-1 rounded-full ${STYLES[key] ?? STYLES.principiante}`}
    >
      {level}
    </span>
  );
}
