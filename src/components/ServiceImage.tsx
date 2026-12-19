/// <reference types="vite/client" />
import React from "react";
import {
  Droplets,
  Hammer,
  Zap,
  Wrench,
  Paintbrush,
  Flame,
  Trees,
  Settings,
  HardHat,
} from "lucide-react";
import { toAssetSlug } from "../data/serviceCatalog";
import { cn } from "../lib/utils";

const SERVICE_ASSET_GLOB = import.meta.glob(
  "/src/assets/services/**/*.{png,jpg,jpeg,webp}",
  { eager: true, import: "default" }
) as Record<string, string>;

const EXTENSIONS = ["png", "jpg", "jpeg", "webp"] as const;

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  plumber: Droplets,
  mason: Hammer,
  electrician: Zap,
  carpenter: Wrench,
  painter: Paintbrush,
  welder: Flame,
  gardener: Trees,
  mechanic: Settings,
};

interface ServiceImageProps {
  category: string;
  subCategory: string;
  slug: string;
  imageUrl?: string;
  alt?: string;
  size?: "sm" | "md";
  className?: string;
}

function findLocalServiceAsset(
  catSlug: string,
  subCatSlug: string,
  itemSlug: string
): string | null {
  for (const ext of EXTENSIONS) {
    const target = `/src/assets/services/${catSlug}/${subCatSlug}/${itemSlug}.${ext}`;
    if (SERVICE_ASSET_GLOB[target]) {
      return SERVICE_ASSET_GLOB[target];
    }
    const lowerMatch = Object.entries(SERVICE_ASSET_GLOB).find(
      ([path]) => path.toLowerCase() === target
    );
    if (lowerMatch) {
      return lowerMatch[1];
    }
  }
  return null;
}

export default function ServiceImage({
  category,
  subCategory,
  slug,
  imageUrl,
  alt,
  size = "md",
  className,
}: ServiceImageProps) {
  const catSlug = toAssetSlug(category);
  const subCatSlug = toAssetSlug(subCategory);
  const itemSlug = toAssetSlug(slug);

  const localAsset = findLocalServiceAsset(catSlug, subCatSlug, itemSlug);
  const remoteUrl =
    !localAsset && imageUrl && imageUrl.startsWith("http") ? imageUrl : null;
  const resolvedSrc = localAsset || remoteUrl;

  const expectedPath = `${catSlug}/${subCatSlug}/${itemSlug}.png`;
  const Icon = CATEGORY_ICONS[catSlug] || HardHat;

  if (resolvedSrc) {
    return (
      <div
        className={cn(
          "aspect-square overflow-hidden bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700",
          size === "sm" ? "rounded-xl" : "rounded-2xl",
          className
        )}
      >
        <img
          src={resolvedSrc}
          alt={alt || slug}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      title={`Add image: ${expectedPath}`}
      className={cn(
        "aspect-square bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex flex-col items-center justify-center text-center select-none overflow-hidden",
        size === "sm" ? "rounded-xl p-1" : "rounded-2xl p-2",
        className
      )}
    >
      <Icon
        className={cn(
          "text-[#6E42E5] dark:text-violet-400 shrink-0",
          size === "sm" ? "w-4 h-4" : "w-6 h-6"
        )}
      />
      <span
        className={cn(
          "font-mono font-semibold text-slate-500 dark:text-slate-400 max-w-full",
          size === "sm"
            ? "text-[7px] leading-none truncate mt-0.5 px-0.5"
            : "text-[9px] leading-tight break-all line-clamp-2 mt-1.5"
        )}
      >
        {size === "sm" ? `${itemSlug}.png` : expectedPath}
      </span>
    </div>
  );
}
