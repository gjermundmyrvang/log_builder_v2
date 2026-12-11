import type { ComponentProps, ReactNode } from 'react';

export const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

export const inputCls =
  'w-full border border-line bg-white px-2.5 py-1.5 text-sm text-ink outline-none transition focus:border-ink focus:ring-1 focus:ring-ink';

export function Panel({ title, action, children, className }: {
  title: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={cx(' border border-line bg-sheet p-4 print:break-inside-avoid', className)}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold leading-none">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Label({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-mute">{text}</span>
      {children}
    </label>
  );
}

const variants = {
  solid: 'bg-ink text-sheet hover:bg-ink/85',
  ghost: 'border border-line bg-white hover:bg-paper',
  danger: 'border border-line bg-white text-bad hover:bg-bad/10',
};

export function Btn({ variant = 'solid', className, ...rest }: ComponentProps<'button'> & {
  variant?: keyof typeof variants;
}) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        ' px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 print:hidden',
        variants[variant],
        className,
      )}
    />
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <p role="alert" className="mt-1 text-sm text-bad">{children}</p> : null;
}
