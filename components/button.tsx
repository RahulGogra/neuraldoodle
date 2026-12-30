import type { ButtonHTMLAttributes } from "react";

const variants = {
    primary: "bg-[#006A71] text-white hover:bg-[#00565c]",
    secondary: "border border-[#006A71] text-[#006A71] hover:bg-[#E2F5F6]",
    danger: "bg-[#B52B27] text-white hover:bg-[#962320]",
};

export const buttonClass = (variant: keyof typeof variants = "primary") =>
    `inline-flex items-center justify-center rounded-lg px-4 py-2 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof variants;
}

export const Button = ({ variant, className = "", type = "button", ...props }: ButtonProps) => (
    <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />
);
