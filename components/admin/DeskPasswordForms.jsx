"use client";

import { useFormState, useFormStatus } from "react-dom";
import { requestReset, resetPassword } from "@/app/agt-master/actions";

const INPUT =
  "mt-2 w-full border-b border-bone/35 bg-transparent py-3.5 text-[18px] font-medium text-bone outline-none focus:border-steel";
const LABEL = "font-mono text-[14px] font-semibold uppercase tracking-[0.12em] text-bone";

function Submit({ children, pendingText }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-solid mt-8" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

export function ForgotForm() {
  const [state, action] = useFormState(requestReset, null);
  return (
    <form action={action} className="mt-10 max-w-md">
      <p className="text-[16px] leading-relaxed text-bone-600">
        We will email a one-time reset link to the yard inbox. It expires in 30 minutes.
      </p>
      {state?.error ? <p className="mt-4 text-[16px] font-medium text-sand">{state.error}</p> : null}
      {state?.done ? <p className="mt-4 text-[16px] font-medium text-bone">{state.done}</p> : null}
      <Submit pendingText="Sending">Email me a reset link</Submit>
    </form>
  );
}

export function ResetForm({ token }) {
  const [state, action] = useFormState(resetPassword, null);
  return (
    <form action={action} className="mt-10 max-w-md">
      <input type="hidden" name="token" value={token} />
      <label className="block">
        <span className={LABEL}>New password</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className={INPUT} />
      </label>
      <label className="mt-6 block">
        <span className={LABEL}>Repeat it</span>
        <input name="confirm" type="password" autoComplete="new-password" minLength={8} required className={INPUT} />
      </label>
      {state?.error ? <p className="mt-4 text-[16px] font-medium text-sand">{state.error}</p> : null}
      <Submit pendingText="Saving">Save new password</Submit>
    </form>
  );
}
