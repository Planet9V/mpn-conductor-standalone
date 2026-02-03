import * as React from "react"
import { cn } from "@/lib/utils"

// Since Radix is not installed, building a custom functional slider
const Slider = React.forwardRef<
    HTMLInputElement,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
        value: number[]
        max?: number
        step?: number
        onValueChange?: (value: number[]) => void
    }
>(({ className, value, max = 100, step = 1, onValueChange, ...props }, ref) => (
    <div className={cn("relative flex w-full touch-none select-none items-center", className)}>
        <input
            type="range"
            min={0}
            max={max}
            step={step}
            value={value[0]}
            onChange={(e) => onValueChange?.([parseFloat(e.target.value)])}
            className="flex h-full w-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:ring-offset-background [&::-webkit-slider-thumb]:transition-colors [&::-webkit-slider-thumb]:focus-visible:outline-none [&::-webkit-slider-thumb]:focus-visible:ring-2 [&::-webkit-slider-thumb]:focus-visible:ring-ring [&::-webkit-slider-thumb]:focus-visible:ring-offset-2 [&::-webkit-slider-thumb]:disabled:pointer-events-none [&::-webkit-slider-thumb]:disabled:opacity-50"
            ref={ref}
            {...props}
        />
        <div className="absolute h-2 w-full rounded-full bg-secondary -z-10 overflow-hidden">
            <div
                className="h-full bg-primary"
                style={{ width: `${(value[0] / max) * 100}%` }}
            />
        </div>
    </div>
))
Slider.displayName = "Slider"

export { Slider }
