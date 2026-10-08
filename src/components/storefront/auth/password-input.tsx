'use client';

import React, { useState } from 'react';
import { EyeIcon, EyeSlashIcon } from '@/components/ui/icons';

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  toggleAriaLabel?: string;
}

/**
 * Reusable password input with show/hide toggle button.
 * Preserves standard form input behavior while giving users control over visibility.
 */
export function PasswordInput({
  id,
  name,
  className = 'w-full pl-4 pr-10 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors',
  toggleAriaLabel = 'Şifre görünürlüğünü değiştir',
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative flex items-center">
      <input
        {...props}
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        className={className}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={toggleAriaLabel}
        tabIndex={-1}
        className="absolute right-3 p-1 text-neutral-400 hover:text-neutral-700 transition-colors focus:outline-none"
      >
        {showPassword ? (
          <EyeSlashIcon className="w-4 h-4" />
        ) : (
          <EyeIcon className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
