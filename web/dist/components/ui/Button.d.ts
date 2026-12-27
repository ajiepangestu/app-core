import React, { ReactNode } from 'react';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';
export type ButtonVariant = 'primary' | 'outline' | 'default' | 'secondary' | 'danger' | 'ghost' | 'link' | 'chip' | 'chipActive';
export type ButtonRounded = 'default' | 'sm' | 'md' | 'lg' | 'full';
export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'size' | 'onClick'> {
    children?: ReactNode;
    size?: ButtonSize;
    variant?: ButtonVariant;
    rounded?: ButtonRounded;
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
    disabled?: boolean;
    loading?: boolean;
    iconOnly?: boolean;
    fullWidth?: boolean;
    className?: string;
}
export declare const Button: React.FC<ButtonProps>;
export default Button;
