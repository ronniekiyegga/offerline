import type { Metadata } from "next";
import { Suspense } from "react";

import { ToastProvider } from "@/components/workspace/toasts";
import { Workspace } from "@/components/workspace/workspace";

export const metadata: Metadata = {
  title: "Pipeline · Offerline",
};

export default function WorkspacePage() {
  return (
    <ToastProvider>
      {/* useSearchParams needs a Suspense boundary. */}
      <Suspense fallback={<div className="h-dvh bg-canvas" />}>
        <Workspace />
      </Suspense>
    </ToastProvider>
  );
}
