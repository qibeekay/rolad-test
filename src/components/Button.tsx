import React, { type ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "inverted" | "outlined";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className = "",
      variant = "primary",
      size = "md",
      icon,
      iconPosition = "left",
      isLoading = false,
      disabled,
      ...props
    },
    ref,
  ) => {
    // Base classes for typography, layout, focus states
    const baseClasses =
      "inline-flex items-center justify-center font-sans font-semibold rounded transition-all duration-150 select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-teal/20 disabled:opacity-50 disabled:cursor-not-allowed";

    // Variant styles matching the design guide screenshot
    const variantClasses = {
      primary:
        "bg-brand-teal text-white hover:bg-brand-teal/95 active:bg-brand-teal/90 border border-brand-teal",
      secondary:
        "bg-[#E7E5DD]/50 text-charcoal hover:bg-[#E7E5DD]/70 active:bg-[#E7E5DD]/90 border border-transparent",
      inverted:
        "bg-[#232323] text-white hover:bg-[#232323]/95 active:bg-black border border-[#232323]",
      outlined:
        "bg-transparent border border-charcoal text-charcoal hover:bg-charcoal/5 active:bg-charcoal/10",
    };

    // Sizes setup
    const sizeClasses = {
      sm: "px-3 py-1.5 text-xs gap-1.5",
      md: "px-4.5 py-2 text-sm gap-2",
      lg: "px-6 py-3 text-base gap-2.5",
    };

    const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={combinedClasses}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {!isLoading && icon && iconPosition === "left" && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
        <span>{children}</span>
        {!isLoading && icon && iconPosition === "right" && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
