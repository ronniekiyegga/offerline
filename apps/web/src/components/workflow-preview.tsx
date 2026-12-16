import { LockKeyhole } from "lucide-react";
import Image from "next/image";

import { WorkflowStrip } from "@/components/workflow-strip";

export default function WorkflowPreview() {
  return (
    <div className="overflow-hidden">
      <section className="relative px-4 pb-4 pt-32 lg:pt-44" aria-labelledby="workflow-preview-title">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <h2 id="workflow-preview-title" className="relative z-10 mx-auto max-w-2xl text-balance text-4xl font-medium tracking-tight sm:text-5xl">
                <span className="text-muted-foreground">A simple routine.</span> From saving a role to following up.
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-balance leading-7 text-muted-foreground">
                Save an opportunity, update its stage and decide what to do next. Keep the details together as interviews, decisions and follow-ups unfold.
              </p>
            </div>
            <WorkflowStrip />
          </div>

          <div className="relative mx-auto mt-12 max-w-7xl overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 px-5 py-16 shadow-2xl shadow-black/40 sm:px-10 lg:py-24">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_top,#3f3f46_0,transparent_48%)] opacity-60" />
            <div className="relative mx-auto max-w-5xl rounded-2xl border border-white/10 bg-black/50 p-4 backdrop-blur sm:p-6">
              <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Example workspace</p>
                  <p className="mt-1 text-sm text-zinc-200">Compare roles without opening every card</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400"><LockKeyhole className="size-3.5" /> Your personal workspace</div>
              </div>
              <Image
                src="/product/pipeline-list.webp"
                alt="Example Offerline list view: eight applications with their company, role, stage, next step and due date, with overdue items in red"
                width={2400}
                height={828}
                sizes="(min-width: 1024px) 1024px, 100vw"
                className="h-auto w-full rounded-xl border border-white/10"
              />
            </div>
          </div>
      </section>
    </div>
  );
}
