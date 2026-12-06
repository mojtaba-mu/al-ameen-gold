'use client';

import React, { useRef } from 'react';
import {
  ARABIC_DIGITS_REGEX,
  formatInputWithCommas,
} from '@/lib/format';

interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'inputMode'
  > {
  value: string;
  onChange: (rawValue: string) => void;
  allowDecimal?: boolean;
}

/**
 * English-only numeric input with automatic thousands commas (e.g. 1,250,000.5).
 * Blocks Arabic/Persian digits completely — nothing is written until English digits are used.
 */
export function NumericInput({
  value,
  onChange,
  allowDecimal = true,
  className = '',
  placeholder = '0',
  ...rest
}: NumericInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue = formatInputWithCommas(value);

  const sanitize = (input: string): string => {
    // Strip commas first, then keep ONLY ASCII digits 0-9 and optionally one dot
    let result = '';
    let dotSeen = false;
    for (const ch of input) {
      if (ch >= '0' && ch <= '9') {
        result += ch;
      } else if (allowDecimal && ch === '.' && !dotSeen) {
        dotSeen = true;
        result += ch;
      }
      // Arabic/Persian digits and any other characters are ignored completely
    }
    return result;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (ARABIC_DIGITS_REGEX.test(e.key)) {
      e.preventDefault();
      return;
    }
    rest.onKeyDown?.(e);
  };

  const handleBeforeInput = (
    e: React.FormEvent<HTMLInputElement> & { data?: string | null }
  ) => {
    const data = e.data;
    if (data && ARABIC_DIGITS_REGEX.test(data)) {
      e.preventDefault();
      return;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const rawTyped = el.value;
    const selectionStart = el.selectionStart ?? rawTyped.length;

    // Count how many valid raw chars existed before the cursor
    const rawBeforeCursor = sanitize(rawTyped.slice(0, selectionStart));
    const nextRaw = sanitize(rawTyped);

    onChange(nextRaw);

    // Restore caret position accounting for inserted/removed commas
    const nextFormatted = formatInputWithCommas(nextRaw);
    let targetCaret = 0;
    let seenRawChars = 0;
    for (let i = 0; i < nextFormatted.length; i++) {
      if (seenRawChars >= rawBeforeCursor.length) break;
      if (nextFormatted[i] !== ',') {
        seenRawChars++;
      }
      targetCaret = i + 1;
    }

    requestAnimationFrame(() => {
      if (inputRef.current && document.activeElement === inputRef.current) {
        inputRef.current.setSelectionRange(targetCaret, targetCaret);
      }
    });
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      dir="ltr"
      autoComplete="off"
      value={displayValue}
      placeholder={placeholder}
      onKeyDown={handleKeyDown}
      onBeforeInput={handleBeforeInput}
      onChange={handleChange}
      className={`text-left ${className}`}
      {...rest}
    />
  );
}
