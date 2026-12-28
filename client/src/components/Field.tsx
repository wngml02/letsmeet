import type { ComponentProps } from "react";

/** 이름표가 붙은 입력칸. 글씨가 16px보다 작으면 아이폰이 화면을 확대하므로 16px로 둡니다. */
export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block min-w-0">
      <span className="text-[13px] text-sub">{label}</span>
      <input
        className="mt-2 block h-[48px] w-full min-w-0 appearance-none rounded-[10px] border border-line bg-white px-3.5 text-[16px] text-ink placeholder:text-sub/60 focus:border-ok focus:outline-none"
        {...props}
      />
    </label>
  );
}
