"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLAN_NAME, PLAN_ORDER } from "@/lib/plans";
import { setPlan, type AdminState } from "../actions";

/** yyyy-mm-dd in Turkey, for the date input. */
const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }) : "";

export function PlanForm({
  user,
  plan,
  until,
  source,
  expired,
}: {
  user: string;
  plan: string;
  until: string | null;
  source: string;
  expired: boolean;
}) {
  const [state, action, pending] = useActionState<AdminState, FormData>(setPlan, undefined);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="user" value={user} />
      <select name="plan" defaultValue={plan} className="h-11 rounded-xl border-2 border-input bg-card px-3 text-sm">
        {PLAN_ORDER.map((p) => (
          <option key={p} value={p}>{PLAN_NAME[p]}</option>
        ))}
      </select>
      <label className="flex items-center gap-1 text-sm text-muted-foreground">
        bitiş
        <Input type="date" name="until" defaultValue={day(until)} className="w-40" />
      </label>
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet"}</Button>
      <span className="text-xs text-muted-foreground">
        {plan !== "free" && (source === "admin" ? "admin verdi" : "mağaza")}
        {expired && " · süresi doldu (free sayılıyor)"}
      </span>
      {state?.error && <p role="alert" className="w-full text-sm text-destructive">{state.error}</p>}
      {state?.message && <p role="status" className="w-full text-sm text-success">{state.message}</p>}
    </form>
  );
}
