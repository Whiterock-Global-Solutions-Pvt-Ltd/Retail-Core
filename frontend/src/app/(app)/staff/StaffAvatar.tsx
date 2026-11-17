import { cn } from "@/lib/utils";
import { initials } from "@/lib/staff";

/** Employee photo, or their initials when there is no photo. */
export function StaffAvatar({ name, photoUrl, size = "md" }: { name: string; photoUrl?: string; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-16 text-xl" }[size];
  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- local preview / uploaded photo URL
    return <img src={photoUrl} alt="" className={cn("shrink-0 rounded-full object-cover", box)} />;
  }
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand", box)}>
      {initials(name)}
    </span>
  );
}