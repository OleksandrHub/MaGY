import { Toaster as SonnerToaster, type ToasterProps } from 'sonner';

// App-wide toast host, styled with the MaGY design tokens.
// Rendered once at the app root (outside the auth gate) so toasts
// work on the auth screens as well as inside the app.
export const Toaster = (props: ToasterProps) => (
  <SonnerToaster
    theme="dark"
    position="top-center"
    richColors={false}
    toastOptions={{
      classNames: {
        toast:
          '!bg-magy-surface !border !border-magy-border !text-magy-text font-body shadow-lg',
        title: 'text-sm',
        description: 'text-xs text-magy-muted',
        closeButton: '!bg-magy-surface-2 !text-magy-muted',
        actionButton: '!bg-magy-lime-primary !text-magy-dark-bg !font-bold',
      },
    }}
    {...props}
  />
);
