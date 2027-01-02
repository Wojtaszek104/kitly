"use client";

import { Check, Circle } from "lucide-react";
import { PasswordField } from "@/components/auth/password-field";
import { PASSWORD_RULES } from "@/lib/auth";
import { cx } from "@/lib/cx";

type Props = {
  label?: string;
  password: string;
  repeat: string;
  onPassword: (v: string) => void;
  onRepeat: (v: string) => void;
};

/** Nowe hasło, lista wymagań odhaczana w trakcie pisania i powtórzenie. */
export function NewPasswordFields({ label = "Hasło", password, repeat, onPassword, onRepeat }: Props) {
  // Dopiero gdy powtórzenie ma tyle znaków co hasło, żeby nie straszyć błędem w połowie pisania.
  const mismatch = repeat.length >= password.length && repeat !== "" && repeat !== password;
  return (
    <>
      <div className="flex flex-col gap-2">
        <PasswordField
          label={label}
          name="password"
          autoComplete="new-password"
          aria-describedby="password-rules"
          value={password}
          onChange={(e) => onPassword(e.target.value)}
        />
        <ul id="password-rules" className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {PASSWORD_RULES.map(({ label, test }) => {
            const met = test(password);
            const Icon = met ? Check : Circle;
            return (
              <li key={label} className={cx("flex items-start gap-1.5", met ? "text-leaf-deep" : "text-dim")}>
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {label}
                  {met && <span className="sr-only"> (spełnione)</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <PasswordField
          label="Powtórz hasło"
          name="repeat"
          autoComplete="new-password"
          aria-invalid={mismatch}
          value={repeat}
          onChange={(e) => onRepeat(e.target.value)}
        />
        <p role="status" className="text-sm font-semibold text-danger empty:hidden">
          {mismatch && "Hasła nie są takie same."}
        </p>
      </div>
    </>
  );
}
