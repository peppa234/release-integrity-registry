export default function Field({ id, label, hint, error, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline gap-2 text-[15px] font-semibold text-fg">
        {label}
        {required ? (
          <span className="font-mono text-[12px] font-medium text-lime">required</span>
        ) : (
          <span className="font-mono text-[12px] font-medium text-fg-2">optional</span>
        )}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[14px] text-fg-2">
          {hint}
        </p>
      )}
      <div className="mt-2.5">{children}</div>
      {error && (
        <p id={`${id}-err`} className="mt-2 text-[14px] text-revoked">
          {error}
        </p>
      )}
    </div>
  );
}
