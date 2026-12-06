"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteAccount } from "./actions";

export function DeleteAccount() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" />}>Hesabımı sil</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hesabın silinsin mi?</DialogTitle>
          <DialogDescription>
            Hesabın, ilerlemen, serin ve oluşturduğun düellolar kalıcı olarak silinir. Bu işlem
            geri alınamaz.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Vazgeç</DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const result = await deleteAccount();
                if (result?.error) setError(result.error);
              })
            }
          >
            {pending ? "Siliniyor…" : "Evet, sil"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
