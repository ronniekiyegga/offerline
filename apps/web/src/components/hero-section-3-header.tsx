'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

import { BrandMark } from '@/components/workspace/sidebar'
import styles from './hero.module.css'

export function HeroHeader() {
    const [open, setOpen] = useState(false)
    useEffect(() => {
        if (!open) return
        const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
        window.addEventListener('keydown', close)
        return () => window.removeEventListener('keydown', close)
    }, [open])
    return (
        <header className={styles.header}>
            <div className={styles.headerLiner} aria-hidden="true"><Image src="/hero/7b28f.svg" alt="" width={32} height={32} unoptimized /></div>
            <nav aria-label="Main navigation" className={styles.nav}>
                <Link href="/" aria-label="Offerline home" className={styles.logo}><span className={styles.logoMark}><BrandMark /></span><span>Offerline</span></Link>
                <button type="button" className={styles.menuToggle} aria-expanded={open} aria-controls="hero-navigation" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}><span /><span /></button>
                <div id="hero-navigation" className={styles.navLinks} data-open={open}>
                    <a href="#features" onClick={() => setOpen(false)}>Features<span className={styles.chevron}><Image src="/hero/ac00d.svg" alt="" width={7.78334} height={4.19727} unoptimized /></span></a>
                    <a href="#audience" onClick={() => setOpen(false)}>Who’s it for</a>
                    <a href="https://github.com/ronniekiyegga/offerline">GitHub</a>
                    <Link href="/blog" onClick={() => setOpen(false)}>Blog</Link>
                </div>
                <div className={styles.headerActions}><Link href="/sign-in" prefetch={false}>Sign in</Link><Link href="/sign-up" prefetch={false} className={styles.headerCta}>Start tracking<Image src="/hero/6c63e.svg" alt="" width={10.8047} height={10.8047} unoptimized /></Link></div>
            </nav>
        </header>
    )
}
