export default function StatsSection() {
    return (
        <section className="py-16 md:py-20">
            <div className="mx-auto max-w-7xl px-6">
                <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                    <h2 className="text-muted-foreground max-w-4xl text-balance text-4xl font-medium tracking-tight lg:text-5xl">
                        <span className="text-foreground">A place for every outcome.</span> <br /> Keep your active search focused.
                    </h2>
                    <div className="flex flex-col gap-32 md:mx-auto xl:gap-44">
                        <p className="text-muted-foreground text-balance text-lg">Move accepted, rejected and withdrawn applications to Closed. Their notes and history stay available, while your pipeline keeps the roles you are still pursuing in view.</p>

                        <div className="grid gap-12 md:grid-cols-3 md:gap-12">
                            <div className="space-y-3 border-t pt-6">
                                <div className="text-4xl font-semibold tracking-tight">5</div>
                                <p className="text-muted-foreground">Active stages</p>
                            </div>
                            <div className="space-y-3 border-t pt-6">
                                <div className="text-4xl font-semibold tracking-tight">3</div>
                                <p className="text-muted-foreground">Closed outcomes</p>
                            </div>
                            <div className="space-y-3 border-t pt-6">
                                <div className="text-4xl font-semibold tracking-tight">1</div>
                                <p className="text-muted-foreground">Current next step per role</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
