import { cn } from "@/lib/utils";

type SkeletonProps = React.ComponentProps<"div">;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return <div aria-hidden className={cn("skeleton-pixel", className)} {...props} />;
}

type LoadingStatusProps = {
  label: string;
  className?: string;
  children: React.ReactNode;
};

export function LoadingStatus({ label, className, children }: LoadingStatusProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
