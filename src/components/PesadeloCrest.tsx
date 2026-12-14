"use client";

import Image from "next/image";

interface PesadeloCrestProps {
  className?: string;
  size?: number;
}

export function PesadeloCrest({
  className = "h-10 w-10",
  size = 96,
}: PesadeloCrestProps) {
  return (
    <Image
      src="/logo-pesadelo.png"
      alt="Escudo Atlética Pesadelo AAAEFGA"
      width={size}
      height={size}
      priority
      className={`object-contain select-none ${className}`}
    />
  );
}
