import Image from "next/image";
// Uploads have already been resized and sanitized before storage.
export default function Photo({ src, alt }) {
  return <Image unoptimized width={1200} height={800} src={src} alt={alt} />;
}
