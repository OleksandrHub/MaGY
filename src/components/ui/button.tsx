import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[10px] border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "border-primary/45 bg-primary/15 text-magy-lime-text hover:bg-primary/25",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const SOFT_ACCENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?<![\w:-])bg-magy-lime-(?:primary|secondary)!?(?![\w/-])/g, 'bg-magy-lime-primary/15! text-magy-lime-text! border-magy-lime-primary/45!'],
  [/(?<![\w:-])bg-magy-error!?(?![\w/-])/g, 'bg-magy-error/15! text-magy-error-text! border-magy-error/30!'],
  [/(?<![\w:-])bg-magy-warning!?(?![\w/-])/g, 'bg-magy-warning/15! text-magy-warning-text! border-magy-warning/30!'],
  [/(?<![\w:-])bg-magy-success!?(?![\w/-])/g, 'bg-magy-success/15! text-magy-success! border-magy-success/30!'],
];

const LIME_HOVER = /(?<![\w-])hover:bg-magy-lime-(?:primary|secondary)!?(?![\w/-])/g;

const NEUTRAL_ACCENT = /(?<![\w:-])bg-magy-(?:violet|teal)-(?:primary|secondary)!?(?![\w/-])/;
const NEUTRAL_HOVER = /(?<![\w-])hover:bg-magy-(?:violet|teal)-(?:primary|secondary)!?(?![\w/-])/g;
const ON_ACCENT_TEXT = /(?<![\w:-])text-magy-dark-bg!?(?![\w/-])/g;

const calmClassName = (className?: string): string | undefined => {
  if (!className) return className;
  let result = className;
  let soft = false;
  SOFT_ACCENTS.forEach(([pattern, replacement]) => {
    if (!pattern.test(result)) return;
    pattern.lastIndex = 0;
    soft = true;
    result = result.replace(pattern, replacement);
  });
  if (soft) result = result.replace(LIME_HOVER, 'hover:bg-magy-lime-primary/25!').replace(ON_ACCENT_TEXT, '');
  if (NEUTRAL_ACCENT.test(result)) {
    result = result
      .replace(new RegExp(NEUTRAL_ACCENT.source, 'g'), 'bg-magy-surface-2! border-magy-border!')
      .replace(NEUTRAL_HOVER, 'hover:bg-magy-surface-hover!')
      .replace(ON_ACCENT_TEXT, 'text-magy-text!');
  }
  return result;
};

const calmAccents = (className: ButtonPrimitive.Props['className']): ButtonPrimitive.Props['className'] =>
  typeof className === 'function'
    ? (state) => calmClassName(className(state))
    : calmClassName(className);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={(state) => {
        const resolved = calmAccents(className);
        const extra = typeof resolved === 'function' ? resolved(state) : resolved;
        return cn(buttonVariants({ variant, size, className: extra }));
      }}
      {...props}
    />
  )
}

export { Button, buttonVariants }
