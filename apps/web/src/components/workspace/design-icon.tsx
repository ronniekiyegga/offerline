import Image from "next/image";

import assets from "./design-assets.json";

type Name = keyof typeof assets.light;

export function DesignIcon({ name }: { name: Name }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center">
      <Image {...assets.light[name]} alt="" unoptimized className="block dark:hidden" />
      <Image {...assets.dark[name]} alt="" unoptimized className="hidden dark:block" />
    </span>
  );
}
