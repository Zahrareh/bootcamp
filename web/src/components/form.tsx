"use client";

import { createContext, useContext, useId, useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/app/actions";

const Status = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/** Calls a server action and keeps what the user typed when it is refused. */
export function Form({ action, children, onDone, className = "stack" }: {
  action: (form: FormData) => Promise<FormState>;
  children: ReactNode;
  onDone?: (state: FormState) => void;
  className?: string;
}) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  return (
    <form
      noValidate
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const { currentTarget: form, nativeEvent } = event;
        if (pending) return;
        const data = new FormData(form, (nativeEvent as SubmitEvent).submitter);
        start(async () => {
          let result: FormState;
          try {
            result = (await action(data)) ?? {};
          } catch (error) {
            if ((error as { digest?: string }).digest?.startsWith("NEXT_")) throw error;
            result = { error: "ارتباط برقرار نشد. چیزی که نوشتید سر جایش است؛ دوباره بزنید." };
          }
          setState(result);
          onDone?.(result);
          if (result.field) form.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
        });
      }}
    >
      <Status value={{ state, pending }}>
        {children}
        {state.error && !state.field && <p className="error-box" role="alert">{state.error}</p>}
      </Status>
    </form>
  );
}

export function FieldError({ name, id }: { name: string; id?: string }) {
  const { state } = useContext(Status);
  return state.field === name ? <p className="error" id={id} role="alert">{state.error}</p> : null;
}

export function useInvalid(name: string): boolean {
  return useContext(Status).state.field === name;
}

type FieldProps = {
  name: string; label: string; hint?: ReactNode; defaultValue?: string | number;
  options?: { value: string | number; label: string }[]; placeholder?: string;
  multiline?: boolean; numeric?: boolean; onChange?: (value: string) => void;
};

export function Field({ name, label, hint, options, multiline, numeric, onChange, placeholder, defaultValue }: FieldProps) {
  const id = useId();
  const invalid = useInvalid(name);
  const props = {
    id, name, defaultValue, className: "input", "aria-invalid": invalid,
    "aria-describedby": `${id}-hint ${id}-error`,
    onChange: (event: { target: { value: string } }) => onChange?.(event.target.value),
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {options ? (
        <select {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : multiline ? <textarea {...props} placeholder={placeholder} />
        : <input {...props} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} autoComplete="off" />}
      {hint && <p className="small muted" id={`${id}-hint`}>{hint}</p>}
      <FieldError name={name} id={`${id}-error`} />
    </div>
  );
}

export function Submit({ children, tone = "", name, value }: {
  children: ReactNode; tone?: "" | "quiet" | "danger"; name?: string; value?: string;
}) {
  const { pending } = useContext(Status);
  return (
    <button className={`button ${tone}`} name={name} value={value} disabled={pending}>
      {pending ? "کمی صبر کنید…" : children}
    </button>
  );
}
