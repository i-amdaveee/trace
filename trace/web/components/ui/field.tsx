import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function Field({
  label,
  type = "text",
  placeholder,
  helper,
  error,
  children,
  textarea = false,
  maxChars,
  value,
  ...rest
}: {
  label: string;
  placeholder?: string;
  helper?: string;
  error?: string;
  children?: ReactNode;
  textarea?: boolean;
  maxChars?: number;
  value?: string;
}) {
  const isError = !!error;
  const charsRemaining = maxChars !== undefined ? maxChars - (children?.toString().length || 0) : undefined;

  return (
    <div className="space-y-2">
      <label className="text-[14px] font-semibold text-ink-900">{label}</label>

      <div>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          className={`block w-full rounded-xl px-3 py-2
            transition-colors focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500
            outline-none ${textarea ? "min-h-[120px] resize-none" : ""}
            ${!textarea ? "h-12" : ""}
            ${isError ? "border-danger-600" : ""}
            ${!isError ? "placeholder-gray-400" : ""}
            ${rest.className}`
        }/> 
        {textarea && <textarea className="block w-full rounded-xl px-3 py-2 h-24 resize-none outline-none transition-colors focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500" />}
      </div>

      {helper && <p className="text-[14px] text-ink-600">{helper}</p>}

      {isError && (
        <div className="flex items-start">
          <AlertCircle className="w-4 h-4 text-danger-600 flex-shrink-0 mt-0.5" aria-hidden />
          <span className="text-[14px] text-danger-600 ml-3">{error}</span>
        </div>
      </div>
    </div>
  );
}