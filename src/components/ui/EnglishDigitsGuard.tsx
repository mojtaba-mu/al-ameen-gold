'use client';

import { useEffect } from 'react';
import {
  ARABIC_DIGITS_GLOBAL_REGEX,
  ARABIC_DIGITS_REGEX,
} from '@/lib/format';

/**
 * Globally blocks Arabic-Indic (٠-٩) and Persian (۰-۹) digits in every input/textarea
 * across the entire platform. When a user presses an Arabic numeral key, nothing is typed
 * until they switch to English numerals (0-9).
 */
export function EnglishDigitsGuard() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key && ARABIC_DIGITS_REGEX.test(e.key)) {
        e.preventDefault();
      }
    };

    const handleBeforeInput = (e: InputEvent) => {
      if (e.data && ARABIC_DIGITS_REGEX.test(e.data)) {
        e.preventDefault();
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target;
      if (
        !(target instanceof HTMLInputElement) &&
        !(target instanceof HTMLTextAreaElement)
      ) {
        return;
      }
      const pasted = e.clipboardData?.getData('text') || '';
      if (!ARABIC_DIGITS_REGEX.test(pasted)) return;

      e.preventDefault();
      const cleaned = pasted.replace(ARABIC_DIGITS_GLOBAL_REGEX, '');
      if (!cleaned) return;

      const start = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      const nextValue =
        target.value.slice(0, start) + cleaned + target.value.slice(end);

      // Use native value setter so React controlled inputs receive the change event
      const proto =
        target instanceof HTMLTextAreaElement
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      setter?.call(target, nextValue);
      target.setSelectionRange(start + cleaned.length, start + cleaned.length);
      target.dispatchEvent(new Event('input', { bubbles: true }));
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('beforeinput', handleBeforeInput, true);
    document.addEventListener('paste', handlePaste, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('beforeinput', handleBeforeInput, true);
      document.removeEventListener('paste', handlePaste, true);
    };
  }, []);

  return null;
}
