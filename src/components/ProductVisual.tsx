import Image from "next/image";

const GRADIENTS: Record<string, string> = {
  "high-tech": "from-indigo-100 via-violet-100 to-sky-100",
  gaming: "from-violet-200 via-fuchsia-100 to-indigo-100",
  decoration: "from-amber-50 via-rose-50 to-violet-100",
  beaute: "from-pink-100 via-rose-50 to-fuchsia-100",
  mode: "from-stone-100 via-rose-50 to-violet-100",
  bijoux: "from-amber-50 via-pink-50 to-violet-100",
  sport: "from-emerald-50 via-teal-50 to-violet-100",
  cuisine: "from-orange-50 via-amber-50 to-rose-100",
  maison: "from-sky-50 via-violet-50 to-rose-50",
  animaux: "from-lime-50 via-amber-50 to-violet-100",
  loisirs: "from-yellow-50 via-pink-50 to-violet-100",
  gadgets: "from-cyan-50 via-violet-100 to-fuchsia-100",
  accessoires: "from-rose-50 via-violet-50 to-indigo-100",
};

export function ProductVisual({
  image,
  emoji,
  sub,
  title,
  size = "md",
  priority = false,
}: {
  image: string | null;
  emoji: string;
  sub: string;
  title: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
}) {
  if (image) {
    return (
      <div className="relative h-full w-full bg-white">
        <Image
          src={image}
          alt={title}
          fill
          priority={priority}
          sizes={size === "lg" ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 640px) 50vw, 240px"}
          className="object-contain p-4"
        />
      </div>
    );
  }
  const text = size === "lg" ? "text-[9rem]" : size === "sm" ? "text-4xl" : "text-6xl";
  return (
    <div
      role="img"
      aria-label={`Illustration : ${title}`}
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${GRADIENTS[sub] ?? GRADIENTS.gadgets}`}
    >
      <span className={`${text} drop-shadow-sm transition-transform duration-500 group-hover:scale-110`}>{emoji}</span>
    </div>
  );
}
