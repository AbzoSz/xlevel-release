import { Monitor } from "lucide-react";

const logos: Record<string, string> = {
  asus: "asus",
  msi: "msi",
  dell: "dell",
  gigabyte: "gigabyte",
  philips: "philips",
  aiwa: "aiwa",
  aoc: "aoc",
  "cooler master": "coolermaster",
  lenovo: "lenovo",
  samsung: "samsung",
};

export function MonitorBrandLogo({ brand }: { brand: string }) {
  const logo = logos[brand.trim().toLowerCase()];
  return logo ? (
    <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl bg-white p-3 ring-1 ring-black/5" aria-hidden="true">
      {/* Local brand marks retain their colours and proportions in both themes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/manufacturers/${logo}.webp`} alt="" width={72} height={40} className="h-10 w-full object-contain" />
    </span>
  ) : <Monitor className="size-9 shrink-0 text-brand" aria-hidden="true" />;
}
