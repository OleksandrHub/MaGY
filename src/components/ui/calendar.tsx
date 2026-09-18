import * as React from "react"
import type { DayPicker } from "react-day-picker"
import type { Button } from "@/components/ui/button"
import { useI18nStore } from "@/i18n/useI18nStore"

type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}

const CalendarImpl = React.lazy(() =>
  import("./calendar-impl").then((m) => ({ default: m.Calendar }))
)

function Calendar(props: CalendarProps) {
  const language = useI18nStore((state) => state.language)

  return (
    <React.Suspense
      fallback={
        <div className="w-full p-3 flex items-center justify-center min-h-[18.5rem]">
          <div className="size-6 rounded-full border-[3px] border-magy-lime-primary/30 border-t-magy-lime-primary animate-spin" />
        </div>
      }
    >
      <CalendarImpl language={language} {...props} />
    </React.Suspense>
  )
}

export { Calendar }
export type { CalendarProps }
