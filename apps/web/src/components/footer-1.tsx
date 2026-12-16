import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { LogoIcon } from '@/components/logo'

const repositoryUrl = 'https://github.com/ronniekiyegga/offerline'

const communityLinks = [
    { href: repositoryUrl, label: 'GitHub' },
    { href: `${repositoryUrl}/issues`, label: 'Report an issue' },
    { href: `${repositoryUrl}/blob/main/SECURITY.md`, label: 'Security policy' },
]

const footerLinks = [
    {
        name: 'Product',
        links: [
            { href: '#features', label: 'Features' },
            { href: '#audience', label: 'Who it’s for' },
        ],
    },
    {
        name: 'Project',
        links: [
            { href: `${repositoryUrl}#readme`, label: 'About' },
            { href: `${repositoryUrl}/blob/main/docs/product/product-brief.md`, label: 'Product brief' },
            { href: `${repositoryUrl}/tree/main/docs/architecture/adr`, label: 'Architecture decisions' },
        ],
    },
    {
        name: 'Legal',
        links: [
            { href: `${repositoryUrl}/blob/main/LICENSE`, label: 'Licence' },
            { href: '#', label: 'Privacy policy' },
            { href: '#', label: 'Terms of use' },
            { href: '#', label: 'Cookie policy' },
        ],
    },
]

export default function Footer() {
    return (
        <footer>
            <div className="mx-auto max-w-7xl space-y-16 px-6 pb-16 pt-32">
                <div className="grid grid-cols-2 gap-x-3 gap-y-12 sm:grid-cols-4 lg:grid-cols-5">
                    <div className="max-lg:col-span-full">
                        <Link
                            href="/"
                            aria-label="Offerline home"
                        >
                            <LogoIcon uniColor />
                        </Link>
                    </div>

                    {footerLinks.map((linksGroup, index) => (
                        <div key={index}>
                            <span className="text-sm font-medium">{linksGroup.name}</span>
                            <ul className="mt-4 list-inside space-y-4">
                                {linksGroup.links.map((link, index) => (
                                    <li key={index}>
                                        <Link
                                            href={link.href}
                                            className="hover:text-primary text-muted-foreground text-sm duration-150"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    <div>
                        <span className="text-sm font-medium">Community</span>
                        <ul className="mt-4 list-inside space-y-4">
                            {communityLinks.map((link, index) => (
                                <li key={index}>
                                    <Link
                                        href={link.href}
                                        className="hover:text-primary text-muted-foreground text-sm duration-150"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        <form className="mt-12 w-full max-w-xs">
                            <div className="space-y-2.5">
                                <Label
                                    className="block text-sm font-medium"
                                    htmlFor="email"
                                >
                                    Product updates — coming soon
                                </Label>
                                <Input
                                    className="text-sm"
                                    placeholder="you@example.com"
                                    type="email"
                                    id="email"
                                    disabled
                                    name="email"
                                />
                            </div>
                            <Button
                                type="button"
                                disabled
                                className="mt-3"
                                size="sm"
                            >
                                <span>Coming soon</span>
                            </Button>
                        </form>
                    </div>
                </div>
                <div className="mt-16">
                    <span className="text-muted-foreground block text-sm">&copy; Offerline 2026</span>
                </div>
            </div>
        </footer>
    )
}
