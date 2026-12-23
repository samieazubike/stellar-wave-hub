"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { isFreighterMissingError } from "@/lib/freighter-errors";

type WalletAction = () => Promise<unknown>;

export function useWalletMissingDialog() {
  const [retryAction, setRetryAction] = useState<WalletAction | null>(null);

  function handleWalletError(error: unknown, retry: WalletAction): boolean {
    if (!isFreighterMissingError(error)) return false;
    setRetryAction(() => retry);
    return true;
  }

  async function retryWalletAction() {
    const retry = retryAction;
    setRetryAction(null);
    await retry?.();
  }

  return {
    handleWalletError,
    dialog: (
      <AlertDialog
        open={retryAction !== null}
        onOpenChange={(open) => {
          if (!open) setRetryAction(null);
        }}
      >
        <AlertDialogContent className="max-w-md border border-nova/30 bg-cosmos p-7 shadow-[0_24px_90px_rgba(0,0,0,.55)]">
          <AlertDialogHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-nova/30 bg-nova/10 text-nova-bright">
              <svg
                aria-hidden="true"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="6" width="18" height="13" rx="2" />
                <path d="M7 10h10M7 14h5" />
              </svg>
            </div>
            <AlertDialogTitle>Freighter isn&apos;t installed</AlertDialogTitle>
            <AlertDialogDescription>
              Install the Freighter wallet extension, then come back and retry
              your action.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-xl border border-dust/40 bg-space/70 p-4 text-sm text-moonlight">
            <span className="font-semibold text-starlight">Using testnet?</span>{" "}
            Open Freighter&apos;s network selector and switch to Stellar
            Testnet before retrying. If you just installed Freighter, reload
            this tab first.
          </div>

          <a
            href="https://www.freighter.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-nova-bright underline decoration-nova/40 underline-offset-4 hover:text-starlight"
          >
            Install Freighter
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 3h7v7" />
              <path d="M10 14 21 3" />
              <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
            </svg>
          </a>

          <AlertDialogFooter className="mt-7">
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction onClick={() => void retryWalletAction()}>
              Retry action
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  };
}
