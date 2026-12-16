import Image from 'next/image'
import Link from 'next/link'
import { Inter, Poppins } from 'next/font/google'

import { HeroHeader } from '@/components/hero-section-3-header'
import { HeroPreview } from '@/components/hero-preview'
import styles from './hero.module.css'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--hero-inter' })
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--hero-poppins' })

export default function HeroSection() {
    return (
        <section className={`${styles.hero} ${inter.variable} ${poppins.variable}`} aria-labelledby="hero-title">
            <div className={styles.stage}>
                <Image src="/hero/06371.png" alt="" width={650} height={1155} className={styles.planet} priority />
                <HeroHeader />
                <div className={styles.content}>
                    <span className={styles.beta}>Earlier Access beta</span>
                    <h1 id="hero-title">Know where your application<br className={styles.desktopBreak} /> stands and what to do next</h1>
                    <p className={styles.description}>Keep track of applications, interviews and follow-ups without losing sight of what needs your attention next.</p>
                    <div className={styles.actions}>
                        <Link href="/sign-up" className={styles.primary}>
                            <span className={styles.buttonGlow} aria-hidden="true"><Image src="/hero/1153f.svg" alt="" width={32} height={32} unoptimized /></span>
                            <span>Start tracking for free</span>
                        </Link>
                        <a href="https://github.com/ronniekiyegga/offerline" className={styles.github}><Image src="/hero/f4200.svg" width={14.5391} height={14.5391} alt="" unoptimized />View on GitHub</a>
                    </div>
                </div>
                <HeroPreview />
            </div>
        </section>
    )
}
