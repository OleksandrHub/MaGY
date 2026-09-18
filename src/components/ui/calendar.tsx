import * as React from "react"
import type { DayPicker } from "react-day-picker"
import type { Button } from "@/components/ui/button"

type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}

const CalendarImpl = React.lazy(() =>
  import("./calendar-impl").then((m) => ({ default: m.Calendar }))
)

function Calendar(props: CalendarProps) {
  return (
    <React.Suspense
      fallback={
        <div className="w-full p-3 flex items-center justify-center min-h-[17rem]">
          <div className="size-6 rounded-full border-[3px] border-magy-lime-primary/30 border-t-magy-lime-primary animate-spin" />
        </div>
      }
    >
      <CalendarImpl {...props} />
    </React.Suspense>
  )
}

export { Calendar }
export type { CalendarProps }
