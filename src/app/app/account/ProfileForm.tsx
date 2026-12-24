"use client";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTRPC } from "@/trpc/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const schema = z.object({
  name: z.string().trim(),
  displayUsername: z.string().trim(),
});

export function ProfileForm() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: user } = useQuery(trpc.user.me.queryOptions());

  const form = useForm({
    resolver: zodResolver(schema),
    values: {
      name: user?.name ?? "",
      displayUsername: user?.displayUsername ?? "",
    },
    resetOptions: { keepDirtyValues: true },
  });
  const updateProfile = useMutation(
    trpc.user.updateProfile.mutationOptions({
      onSuccess: () => {
        void queryClient.invalidateQueries(trpc.user.me.queryOptions());
      },
    }),
  );

  const handleSubmit = ({ name, displayUsername }: z.output<typeof schema>) => {
    updateProfile.mutate({
      name: name || undefined,
      displayUsername: displayUsername || undefined,
    });
  };

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          type="text"
          placeholder="Your name"
          {...form.register("name")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="displayUsername">Display Username</Label>
        <Input
          id="displayUsername"
          type="text"
          placeholder="Your display username"
          {...form.register("displayUsername")}
        />
      </div>

      <Button type="submit" disabled={updateProfile.isPending}>
        {updateProfile.isPending ? "Saving..." : "Save Changes"}
      </Button>

      {updateProfile.isSuccess && (
        <p className="text-sm text-green-600">Profile updated successfully!</p>
      )}
      {updateProfile.isError && (
        <p className="text-destructive text-sm">
          Error: {updateProfile.error.message}
        </p>
      )}
    </form>
  );
}
