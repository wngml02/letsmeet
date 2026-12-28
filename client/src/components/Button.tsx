import type { ComponentProps } from "react";
import { Link } from "react-router";

type Variant = "gold" | "berry" | "outline" | "outlineGold";

const BASE =
  "flex h-[50px] w-full items-center justify-center rounded-[12px] text-[15px] font-semibold transition-opacity " +
  "active:opacity-80 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

/** 어두운 화면의 주 버튼은 gold, 흰 화면은 berry, 보조 버튼은 outline, 어두운 화면의 보조 버튼은 outlineGold */
const VARIANTS: Record<Variant, string> = {
  gold: "bg-gold text-ink",
  berry: "bg-berry text-white",
  outline: "border border-line text-ink",
  outlineGold: "border border-gold text-white",
};

export function Button({ variant, className = "", ...props }: ComponentProps<"button"> & { variant: Variant }) {
  return <button type="button" className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}

/** 모양은 버튼이지만 파일을 받거나 앱 밖으로 나가는 링크 */
export function ButtonAnchor({ variant, className = "", ...props }: ComponentProps<"a"> & { variant: Variant }) {
  return <a className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}

/** 모양은 버튼이지만 다른 화면으로 가는 링크 */
export function ButtonLink({ variant, className = "", ...props }: ComponentProps<typeof Link> & { variant: Variant }) {
  return <Link className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}
