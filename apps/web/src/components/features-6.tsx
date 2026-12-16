import { Bell, LineChart, Users, ArrowLeftRight } from 'lucide-react'
import Image from 'next/image'

export default function FeaturesSection() {
    return (
        <section className="py-16 md:py-20">
            <div className="mx-auto max-w-7xl space-y-12 px-6">
                <h2 className="text-muted-foreground relative z-10 max-w-4xl text-balance text-4xl font-medium tracking-tight lg:text-5xl">
                    <span className="text-foreground">See the progress. Find the gaps.</span> <br /> Switch between board and list.
                </h2>
                <div className="relative -mx-6 overflow-hidden px-3 pt-3 md:-mx-8">
                    <div className="mask-radial-at-top-left mask-radial-from-65% mask-radial-[100%_60%] z-1 absolute inset-3 size-64 rounded-tl-3xl border-l border-t md:size-96 lg:inset-4"></div>
                    <div className="min-w-2xl aspect-88/36 mask-b-from-75% mask-b-to-95% relative">
                        <Image
                            src="/product/board-upper.webp"
                            className="absolute inset-0 z-10"
                            alt="Brightwell application card selected, with an overdue follow-up"
                            width={2797}
                            height={1137}
                        />
                        <Image
                            src="/product/board-back.webp"
                            alt="Offerline pipeline board with applications grouped by stage"
                            width={2797}
                            height={1137}
                            className="opacity-75"
                        />
                    </div>
                </div>
                <div className="max-sm:*:not-last:border-b max-sm:*:not-last:pb-3 mt-12 grid gap-3 *:max-w-xs sm:grid-cols-2 md:mt-16 md:gap-y-6 lg:mt-24 lg:grid-cols-4 lg:gap-6">
                    <p className="text-muted-foreground text-balance">
                        <span className="text-foreground font-medium">
                            <ArrowLeftRight className="inline size-4 -translate-y-0.5" /> Move things forward.
                        </span>{' '}
                        Drag a card to its next stage, or move it from the application details.
                    </p>

                    <p className="text-muted-foreground text-balance">
                        <span className="text-foreground font-medium">
                            <Bell className="inline size-4 -translate-y-0.5" /> Find what matters.
                        </span>{' '}
                        Search by company or role, then filter by stage or next-step status.
                    </p>

                    <p className="text-muted-foreground text-balance">
                        <span className="text-foreground font-medium">
                            <Users className="inline size-4 -translate-y-0.5" /> Keep the context.
                        </span>{' '}
                        Record a reason when a role moves back, so the change makes sense later.
                    </p>

                    <p className="text-muted-foreground text-balance">
                        <span className="text-foreground font-medium">
                            <LineChart className="inline size-4 -translate-y-0.5" /> Keep a clear view.
                        </span>{' '}
                        Sort by company, recent updates or next-step due date.
                    </p>
                </div>
            </div>
        </section>
    )
}
