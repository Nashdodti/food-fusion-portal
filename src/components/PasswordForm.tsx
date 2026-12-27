import { FormEvent, ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { unlock } from "@/lib/recipes";
import { cn } from "@/lib/utils";

interface PasswordFormProps {
  onUnlock: () => void;
  submitLabel: string;
  destructive?: boolean;
  /** Extra buttons, placed before the submit button. */
  children?: ReactNode;
}

/** Asks for the recipe password. The server decides whether it is right. */
export const PasswordForm = ({ onUnlock, submitLabel, destructive, children }: PasswordFormProps) => {
  const id = useId();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password.trim()) {
      setError("Enter the password");
      return;
    }
    setChecking(true);
    setError("");
    try {
      await unlock(password.trim());
      onUnlock();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="space-y-2">
        <Label htmlFor={id} className="text-base">
          Password
        </Label>
        <Input
          id={id}
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("h-12 md:text-base", error && "border-destructive")}
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {children}
        <Button type="submit" variant={destructive ? "destructive" : "default"} className="h-11 px-5" disabled={checking}>
          {checking ? "Checking..." : submitLabel}
        </Button>
      </div>
    </form>
  );
};
