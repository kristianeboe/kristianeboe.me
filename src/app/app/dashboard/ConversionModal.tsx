"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authClient } from "@/server/better-auth/client";
import { useAnalytics } from "@/contexts/AnalyticsContext";

const credentials = z.object({
  username: z.string().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});
const registration = credentials.extend({
  username: z
    .string()
    .min(3, "Use at least 3 characters.")
    .max(32, "Use at most 32 characters."),
  password: z.string().min(8, "Use at least 8 characters."),
  name: z.string(),
  email: z.union([
    z.literal(""),
    z.email({
      pattern: z.regexes.html5Email,
      error: "Enter a valid email address.",
    }),
  ]),
});

interface ConversionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEmail?: string; // Pre-fill email if provided (e.g., from newsletter signup)
}

const BENEFITS = [
  { icon: Check, text: "Keep all your saved profiles" },
  { icon: Users, text: "Access from any device" },
  { icon: Sparkles, text: "Unlock premium features" },
];

export function ConversionModal({
  open,
  onOpenChange,
  initialEmail,
}: ConversionModalProps) {
  const router = useRouter();
  const { data: _session } = authClient.useSession();
  const { trackEvent } = useAnalytics();
  const [activeTab, setActiveTab] = useState<"create" | "signin">("create");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate a unique anonymous email for signup (different from current session email)
  // This prevents "email already exists" errors when upgrading anonymous accounts
  const generateUniqueAnonymousEmail = () => {
    // Use timestamp + random UUID for uniqueness
    const timestamp = Date.now();
    const randomId = crypto.randomUUID().slice(0, 8);
    return `guest-${timestamp}-${randomId}@anonymous.example.com`;
  };

  // Create account form fields
  const create = useForm({
    resolver: zodResolver(registration),
    defaultValues: {
      name: "",
      email: initialEmail ?? "",
      username: "",
      password: "",
    },
  });
  const username = create.watch("username");
  const [showEmailField, setShowEmailField] = useState(!!initialEmail);

  // Username availability checking
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [checkingUsername, setCheckingUsername] = useState(false);

  // Sign in form fields
  const signIn = useForm({
    resolver: zodResolver(credentials),
    defaultValues: { username: "", password: "" },
  });

  // Track when conversion modal opens
  useEffect(() => {
    if (open) {
      trackEvent("conversion_dialog_opened", {
        trigger: initialEmail ? "newsletter_signup" : "feature_gated",
      });
    }
  }, [open, initialEmail, trackEvent]);

  // Debounced username availability check
  useEffect(() => {
    const checkUsername = async () => {
      if (username.length >= 3) {
        setCheckingUsername(true);
        try {
          const { data } = await authClient.isUsernameAvailable({ username });
          setUsernameAvailable(data?.available ?? false);
        } catch (err) {
          console.error("Username check error:", err);
          setUsernameAvailable(null);
        } finally {
          setCheckingUsername(false);
        }
      } else {
        setUsernameAvailable(null);
        setCheckingUsername(false);
      }
    };

    const timer = setTimeout(() => void checkUsername(), 500);
    return () => clearTimeout(timer);
  }, [username]);

  const handleCreateAccount = async ({
    username,
    password,
    name,
    email: contact,
  }: z.output<typeof registration>) => {
    const email = contact || generateUniqueAnonymousEmail();
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: signUpError } = await authClient.signUp.email({
        email,
        password,
        name,
        username,
      });

      if (signUpError) {
        setError(signUpError.message ?? "Failed to create account");
        setIsLoading(false);
        return;
      }

      if (data) {
        // Better Auth automatically triggers onLinkAccount for anonymous users
        // Data transfer happens in the backend hook
        router.push("/app/dashboard");
        router.refresh();
        onOpenChange(false);
      }
    } catch (err) {
      console.error("Sign up error:", err);
      setError(
        err instanceof Error ? err.message : "An error occurred during sign up",
      );
      setIsLoading(false);
    }
  };

  const handleSignIn = async ({
    username: signinUsername,
    password: signinPassword,
  }: z.output<typeof credentials>) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: signInError } = await authClient.signIn.username({
        username: signinUsername,
        password: signinPassword,
      });

      if (signInError) {
        setError(signInError.message ?? "Failed to sign in");
        setIsLoading(false);
        return;
      }

      if (data) {
        // Track successful conversion via sign-in
        trackEvent("conversion_dialog_dismissed", { reason: "completed" });

        // Better Auth automatically triggers onLinkAccount for anonymous users
        // Data transfer happens in the backend hook
        router.push("/app/dashboard");
        router.refresh();
        onOpenChange(false);
      }
    } catch (err) {
      console.error("Sign in error:", err);
      setError(
        err instanceof Error ? err.message : "An error occurred during sign in",
      );
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    // Track modal dismissal (if not already tracked via conversion)
    if (!isLoading) {
      trackEvent("conversion_dialog_dismissed", { reason: "closed" });
    }

    setError(null);
    create.reset({
      username: "",
      password: "",
      email: initialEmail ?? "",
      name: "",
    });
    signIn.reset();
    setActiveTab("create");
    setUsernameAvailable(null);
    setCheckingUsername(false);
    setShowEmailField(!!initialEmail);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleClose}
      title="Create a free account"
      description="Save your profiles and access them from any device"
      size="sm"
    >
      <div className="space-y-6 py-2">
        {/* Error alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Benefits list */}
        <div className="space-y-3">
          {BENEFITS.map((benefit, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-full">
                <benefit.icon className="h-4 w-4" />
              </div>
              <span className="text-muted-foreground text-sm">
                {benefit.text}
              </span>
            </div>
          ))}
        </div>

        {/* Tabs for Create Account / Sign In */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "create" | "signin")}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create">Create Account</TabsTrigger>
            <TabsTrigger value="signin">Sign In</TabsTrigger>
          </TabsList>

          {/* Create Account Tab */}
          <TabsContent value="create" className="mt-4 space-y-4">
            <form
              method="post"
              noValidate
              onSubmit={create.handleSubmit(handleCreateAccount)}
              className="space-y-4"
            >
              {/* Username field with availability indicator */}
              <div className="space-y-2">
                <Label htmlFor="username" className="flex items-center gap-2">
                  Username
                  {checkingUsername && (
                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Checking...
                    </span>
                  )}
                  {!checkingUsername && usernameAvailable === false && (
                    <span className="text-destructive flex items-center gap-1 text-xs">
                      <XCircle className="h-3 w-3" />
                      Not available
                    </span>
                  )}
                  {!checkingUsername && usernameAvailable === true && (
                    <span className="flex items-center gap-1 text-xs text-green-600">
                      <CheckCircle2 className="h-3 w-3" />
                      Available!
                    </span>
                  )}
                </Label>
                <Input
                  id="username"
                  type="text"
                  {...create.register("username")}
                  aria-invalid={
                    !!create.formState.errors.username ||
                    usernameAvailable === false
                  }
                  aria-describedby={
                    create.formState.errors.username
                      ? "conversion-username-error"
                      : undefined
                  }
                  required
                  minLength={3}
                  maxLength={32}
                  placeholder="cooluser123"
                  disabled={isLoading}
                  className={
                    usernameAvailable === false
                      ? "border-destructive focus-visible:ring-destructive"
                      : usernameAvailable === true
                        ? "border-green-600 focus-visible:ring-green-600"
                        : ""
                  }
                />{" "}
                {create.formState.errors.username && (
                  <span
                    id="conversion-username-error"
                    className="text-destructive text-sm"
                    role="alert"
                  >
                    {create.formState.errors.username.message}
                  </span>
                )}
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  {...create.register("password")}
                  aria-invalid={!!create.formState.errors.password}
                  aria-describedby={
                    create.formState.errors.password
                      ? "conversion-password-error"
                      : undefined
                  }
                  required
                  minLength={8}
                  placeholder="••••••••"
                  disabled={isLoading}
                />{" "}
                {create.formState.errors.password && (
                  <span
                    id="conversion-password-error"
                    className="text-destructive text-sm"
                    role="alert"
                  >
                    {create.formState.errors.password.message}
                  </span>
                )}
              </div>

              {/* Name field (optional) */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-muted-foreground">
                  Name <span className="text-xs">(optional)</span>
                </Label>
                <Input
                  id="name"
                  type="text"
                  {...create.register("name")}
                  aria-invalid={!!create.formState.errors.name}
                  aria-describedby={
                    create.formState.errors.name
                      ? "conversion-name-error"
                      : undefined
                  }
                  placeholder="Your name"
                  disabled={isLoading}
                />{" "}
                {create.formState.errors.name && (
                  <span
                    id="conversion-name-error"
                    className="text-destructive text-sm"
                    role="alert"
                  >
                    {create.formState.errors.name.message}
                  </span>
                )}
              </div>

              {/* Email field (collapsible) */}
              {!showEmailField ? (
                <div className="text-muted-foreground text-sm">
                  <button
                    type="button"
                    onClick={() => setShowEmailField(true)}
                    className="text-primary hover:underline"
                  >
                    Need password reset? Add a real email
                  </button>
                  <p className="mt-1 text-xs">
                    Using temporary email for now. You can add a real one later
                    in settings.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm">
                    Email{" "}
                    <span className="text-muted-foreground text-xs">
                      (for password reset)
                    </span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    {...create.register("email")}
                    aria-invalid={!!create.formState.errors.email}
                    aria-describedby={
                      create.formState.errors.email
                        ? "conversion-email-error"
                        : undefined
                    }
                    placeholder="your.email@example.com"
                    disabled={isLoading}
                    className="text-sm"
                  />{" "}
                  {create.formState.errors.email && (
                    <span
                      id="conversion-email-error"
                      className="text-destructive text-sm"
                      role="alert"
                    >
                      {create.formState.errors.email.message}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmailField(false);
                      create.resetField("email", { defaultValue: "" });
                    }}
                    className="text-muted-foreground text-xs hover:underline"
                  >
                    Use temporary email instead
                  </button>
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={
                  isLoading || checkingUsername || usernameAvailable === false
                }
              >
                <Mail className="mr-2 h-4 w-4" />
                {isLoading ? "Creating..." : "Create Account"}
              </Button>
            </form>
          </TabsContent>

          {/* Sign In Tab */}
          <TabsContent value="signin" className="mt-4 space-y-4">
            <form
              method="post"
              noValidate
              onSubmit={signIn.handleSubmit(handleSignIn)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="signin-username">Username</Label>
                <Input
                  id="signin-username"
                  type="text"
                  {...signIn.register("username")}
                  aria-invalid={!!signIn.formState.errors.username}
                  aria-describedby={
                    signIn.formState.errors.username
                      ? "conversion-signinUsername-error"
                      : undefined
                  }
                  required
                  placeholder="cooluser123"
                  disabled={isLoading}
                />{" "}
                {signIn.formState.errors.username && (
                  <span
                    id="conversion-signinUsername-error"
                    className="text-destructive text-sm"
                    role="alert"
                  >
                    {signIn.formState.errors.username.message}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input
                  id="signin-password"
                  type="password"
                  {...signIn.register("password")}
                  aria-invalid={!!signIn.formState.errors.password}
                  aria-describedby={
                    signIn.formState.errors.password
                      ? "conversion-signinPassword-error"
                      : undefined
                  }
                  required
                  placeholder="••••••••"
                  disabled={isLoading}
                />{" "}
                {signIn.formState.errors.password && (
                  <span
                    id="conversion-signinPassword-error"
                    className="text-destructive text-sm"
                    role="alert"
                  >
                    {signIn.formState.errors.password.message}
                  </span>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        {/* Skip option */}
        <button
          onClick={handleClose}
          className="text-muted-foreground hover:text-foreground w-full text-center text-sm underline-offset-4 hover:underline"
        >
          Maybe later
        </button>
      </div>
    </Dialog>
  );
}
