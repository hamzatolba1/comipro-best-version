import Image from "next/image";

export function BrandLogo({
  compact = false,
  onDark = false,
}: {
  compact?: boolean;
  onDark?: boolean;
}) {
  return (
    <span
      className={`brand-logo ${onDark ? "brand-logo-on-dark" : ""} relative block shrink-0 overflow-hidden ${compact ? "h-[62px] w-[106px]" : "h-[72px] w-[124px]"}`}
    >
      <Image
        src="/brand/comipro-official.png"
        alt="COMIPRO"
        fill
        sizes={compact ? "106px" : "124px"}
        className="object-cover"
      />
      <Image
        src="/brand/comipro-official.png"
        alt=""
        aria-hidden="true"
        fill
        sizes={compact ? "106px" : "124px"}
        className="brand-logo-dark-wordmark object-cover"
      />
    </span>
  );
}
