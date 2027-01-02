import Image from "next/image";
import { brand, summer } from "./season";
// Uploads have already been resized and sanitized before storage.
export default function Photo({ src, alt, priority = false }) {
  return (
    <Image
      unoptimized
      priority={priority}
      decoding={priority ? "sync" : "async"}
      width={1200}
      height={800}
      src={src}
      alt={alt}
    />
  );
}
export const Logo = () => (
  <Image
    unoptimized
    priority
    width={913}
    height={263}
    src={summer() ? "/sand/logo.svg" : "/logo.svg"}
    alt={brand()}
  />
);
