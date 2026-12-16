import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

const members = [
    {
        name: 'Graduate engineers',
        role: 'Keep track of your first applications',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Career switchers',
        role: 'Keep different opportunities organised',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Senior engineers',
        role: 'Track each interview process',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Product designers',
        role: 'Plan portfolio reviews and follow-ups',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Data analysts',
        role: 'Keep take-home deadlines in view',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Engineering managers',
        role: 'Keep context across interview rounds',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Contractors',
        role: 'Plan your next contract',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    },
    {
        name: 'Returners',
        role: 'Build a routine for your return',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80',
    },
]

export default function TeamSection() {
    return (
        <section className="py-16 md:py-20">
            <div className="mx-auto max-w-7xl px-6">
                <div className="grid grid-cols-[auto_1fr] items-center gap-4">
                    <span className="text-muted-foreground block text-sm">Who it’s for</span>
                    <span className="bg-border h-px w-full" />
                </div>
                <div className="mt-12 grid gap-4 md:mt-24 md:grid-cols-2 md:gap-6 lg:gap-12">
                    <div className="sm:w-2/5">
                        <h2 className="text-4xl font-medium tracking-tight">Your search, at your pace.</h2>
                    </div>
                    <div className="space-y-4">
                        <p className="text-muted-foreground text-lg">Whether you are applying for your first role, changing direction or planning your next contract, keep a personal record of the opportunities you want to pursue.</p>
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={<Link href="#features">Explore the features</Link>}
                        />
                    </div>
                </div>
                <div className="mt-12 md:mt-24">
                    <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
                        {members.map((member, index) => (
                            <div
                                key={index}
                                className="group"
                            >
                                <div className="aspect-square overflow-hidden transition-all duration-200 [clip-path:inset(0_0_0_0_round_12px)] group-hover:[clip-path:inset(0_0_4px_0_round_16px)]">
                                    <Image
                                        className="size-full object-cover object-top grayscale"
                                        src={member.avatar}
                                        alt={member.name}
                                        width="826"
                                        height="1239"
                                        sizes="(max-width: 768px) 100vw, 280px"
                                    />
                                </div>
                                <div className="pt-3">
                                    <h3 className="font-medium">{member.name}</h3>
                                    <p className="text-muted-foreground inline-block text-sm">{member.role}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
