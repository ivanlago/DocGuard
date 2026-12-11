import Image from "next/image";
import Link from "next/link";

export function Brand({ href }: { href: string }) {
  return <Link href={href} className="brand" aria-label="Expirion">
    <Image src="/brand/expirion-icon.png" width={40} height={40} alt="" />
    <span>Expir<span>ion</span></span>
  </Link>;
}
