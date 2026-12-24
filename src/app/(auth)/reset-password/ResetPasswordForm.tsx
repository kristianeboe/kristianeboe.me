"use client";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authClient } from "@/server/better-auth/client";

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async ({ password }: z.output<typeof schema>) => {
    setIsLoading(true);
    setError(null);

    if (!token) {
      setError("Invalid or missing reset token");
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
      });

      if (error) {
        setError(error.message ?? "Failed to reset password");
      } else {
        setSuccess(true);
        // Redirect to sign-in after 2 seconds
        setTimeout(() => {
          router.push("/signin?message=password_reset_success");
        }, 2000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <XCircle className="mx-auto h-16 w-16 text-red-600" />
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-900">Invalid Link</h3>
          <p className="text-gray-600">
            No reset token found. Please check your email for the correct link.
          </p>
        </div>
        <Button
          onClick={() => router.push("/signin")}
          className="bg-rose-600 hover:bg-rose-500"
        >
          Go to Sign In
        </Button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-900">
            Password Reset!
          </h3>
          <p className="text-gray-600">
            Your password has been successfully reset.
          </p>
          <p className="text-sm text-gray-500">
            Redirecting to sign in page...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form
        method="post"
        noValidate
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="password">New Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            required
            minLength={8}
            disabled={isLoading}
            autoComplete="new-password"
            {...form.register("password")}
            aria-invalid={!!form.formState.errors.password}
            aria-describedby={
              form.formState.errors.password ? "password-error" : undefined
            }
          />
          {form.formState.errors.password && (
            <span
              role="alert"
              className="text-destructive text-sm"
              id="password-error"
            >
              {form.formState.errors.password.message}
            </span>
          )}
          <p className="text-xs text-gray-500">At least 8 characters</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm New Password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            required
            minLength={8}
            disabled={isLoading}
            autoComplete="new-password"
            {...form.register("confirmPassword")}
            aria-invalid={!!form.formState.errors.confirmPassword}
            aria-describedby={
              form.formState.errors.confirmPassword
                ? "confirmPassword-error"
                : undefined
            }
          />
          {form.formState.errors.confirmPassword && (
            <span
              role="alert"
              className="text-destructive text-sm"
              id="confirmPassword-error"
            >
              {form.formState.errors.confirmPassword.message}
            </span>
          )}
        </div>

        <Button
          type="submit"
          className="w-full bg-rose-600 hover:bg-rose-500"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Resetting password...
            </>
          ) : (
            "Reset Password"
          )}
        </Button>
      </form>
    </div>
  );
}
