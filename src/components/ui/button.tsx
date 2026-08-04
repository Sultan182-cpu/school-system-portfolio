import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background-color,color,border-color,box-shadow,transform] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 active:translate-y-px",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--primary)] text-white shadow-sm hover:bg-[var(--primary-hover)] hover:shadow-md",
        interactive:
          "bg-[var(--interactive)] text-white shadow-sm hover:bg-[var(--interactive-hover)] hover:shadow-md",
        outline:
          "border border-[var(--outline-strong)] bg-white text-[var(--primary)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]",
        ghost:
          "bg-transparent text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)]",
        danger:
          "bg-[var(--danger)] text-white hover:bg-[#9e171c]",
      },
      size: {
        default: "min-h-11 px-4",
        sm: "min-h-9 rounded-lg px-3 text-xs",
        lg: "min-h-13 px-6 text-base",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
