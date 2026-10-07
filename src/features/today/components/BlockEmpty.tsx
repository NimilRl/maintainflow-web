/**
 * @file BlockEmpty.tsx
 * @description Calm empty state for a Today block ("Nothing overdue").
 * Deliberately quiet: muted icon, no border alarm, no call to action.
 */
import { CircleCheck } from "lucide-react";

export interface BlockEmptyProps {
  title: string;
  text: string;
}

export function BlockEmpty({ title, text }: BlockEmptyProps) {
  return (
    <div data-testid="today-empty" className="flex items-center gap-3 px-4 py-5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <CircleCheck className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

export default BlockEmpty;
