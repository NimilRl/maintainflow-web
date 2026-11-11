import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, min, max, step, onKeyDown, ...props }, ref) => {
    const isNumber = type === "number"
    const resolvedMin = min !== undefined ? min : (isNumber ? 0 : undefined)
    const resolvedMax = max !== undefined ? max : (isNumber ? 999999999 : undefined)

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (isNumber) {
        if (e.key === "ArrowUp") {
          e.preventDefault()
          const currentVal = parseFloat(e.currentTarget.value) || 0
          const stepVal =
            typeof step === "number"
              ? step
              : step === "any"
              ? 1
              : parseFloat(step as string) || 1
          const nextVal = currentVal + stepVal
          if (resolvedMax === undefined || nextVal <= Number(resolvedMax)) {
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
              window.HTMLInputElement.prototype,
              "value"
            )?.set
            const formatted = Math.round(nextVal * 1000) / 1000
            nativeInputValueSetter?.call(e.currentTarget, String(formatted))
            e.currentTarget.dispatchEvent(new Event("input", { bubbles: true }))
            e.currentTarget.dispatchEvent(new Event("change", { bubbles: true }))
          }
        } else if (e.key === "ArrowDown") {
          e.preventDefault()
          const currentVal = parseFloat(e.currentTarget.value) || 0
          const stepVal =
            typeof step === "number"
              ? step
              : step === "any"
              ? 1
              : parseFloat(step as string) || 1
          const nextVal = currentVal - stepVal
          if (resolvedMin === undefined || nextVal >= Number(resolvedMin)) {
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
              window.HTMLInputElement.prototype,
              "value"
            )?.set
            const formatted = Math.round(nextVal * 1000) / 1000
            nativeInputValueSetter?.call(e.currentTarget, String(formatted))
            e.currentTarget.dispatchEvent(new Event("input", { bubbles: true }))
            e.currentTarget.dispatchEvent(new Event("change", { bubbles: true }))
          }
        }
      }
      onKeyDown?.(e)
    }

    return (
      <InputPrimitive
        ref={ref}
        type={type}
        min={resolvedMin}
        max={resolvedMax}
        step={step}
        aria-valuemin={
          isNumber
            ? (props["aria-valuemin"] ?? (resolvedMin !== undefined ? Number(resolvedMin) : undefined))
            : undefined
        }
        aria-valuemax={
          isNumber
            ? (props["aria-valuemax"] ?? (resolvedMax !== undefined ? Number(resolvedMax) : undefined))
            : undefined
        }
        data-slot="input"
        className={cn(
          "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          className
        )}
        onKeyDown={handleKeyDown}
        {...props}
      />
    )
  }
)

Input.displayName = "Input"

export { Input }
