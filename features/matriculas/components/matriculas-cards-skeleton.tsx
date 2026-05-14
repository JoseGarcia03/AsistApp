import Skeleton from "@/components/ui/skeleton";

export default function MatriculasCardsSkeleton() {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {Array.from({ length: 5 }).map((_, idx) => (
        <li
          key={idx}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-32" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-6 w-6 rounded" />
            </div>
          </div>
          <Skeleton className="mt-3 h-3 w-28" />
        </li>
      ))}
    </ul>
  );
}
