import React from 'react';

/** Red error text shown under a form field. Renders nothing when empty. */
export const FormError: React.FC<{ message?: string; className?: string }> = ({ message, className }) =>
  message ? (
    <p className={`text-xs text-magy-error-text mt-1 ${className ?? ''}`} role="alert">
      {message}
    </p>
  ) : null;
