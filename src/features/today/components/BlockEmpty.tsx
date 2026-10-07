/**
 * @file BlockEmpty.tsx
 * @description Calm one-line empty state for a Today block ("Nothing else today.").
 * Deliberately small and quiet: a muted check and one sentence, no card, no call to action.
 */
import { CircleCheck } from "lucide-react";

export interface BlockEmptyProps {
  text: string;
}

export function BlockEmpty({ text }: BlockEmptyProps) {
  return (
    <p data-testid="today-empty" className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
      <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

export default BlockEmpty;
