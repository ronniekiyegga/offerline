'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import styles from './hero.module.css'

const previews = [
    { label: 'Pipeline', src: '/hero/pipeline-preview.jpeg', alt: 'Offerline application pipeline with stages and next steps' },
    { label: 'Next steps', src: '/product/feature-next-actions.webp', alt: 'Application cards with next actions and due dates' },
    { label: 'History', src: '/product/feature-history.webp', alt: 'A chronological record of application stage changes and next steps' },
] as const

export function HeroPreview() {
    const [selected, setSelected] = useState(0)
    return (
        <>
            <div className={styles.previewControls}>
                <div className={styles.switchRow}><div className={styles.switch} role="group" aria-label="Product preview">
                    {previews.map((preview, index) => <button key={preview.label} type="button" aria-pressed={selected === index} aria-controls="hero-product-preview" onClick={() => setSelected(index)}><i aria-hidden="true" />{preview.label}</button>)}
                </div></div>
                <div id="audience" className={styles.audience}><p>Built for every kind of job search</p><div>{['Graduates', 'Career switchers', 'Senior Engineers', 'Contractors'].map(label => <span key={label}>{label}</span>)}</div></div>
            </div>
            <div className={styles.subhero}>
                <div className={styles.subheroFill} />
                <div className={styles.edgeBack} aria-hidden="true" />
                <div className={styles.edgeFront} aria-hidden="true" />
                <div className={styles.subheroContent}>
                    <h2>Built for the whole job search.</h2>
                    <p>One place for every application. Capture a role the moment you find it. Never miss a follow-up.</p>
                    <Link href="/sign-up" className={styles.getStarted}>Get Started</Link>
                    <div id="hero-product-preview" className={styles.productImage}>
                        <Image key={previews[selected].src} src={previews[selected].src} alt={previews[selected].alt} width={selected === 0 ? 5400 : 1189.578} height={selected === 0 ? 3129 : 687.905} sizes="(max-width: 767px) calc(100vw - 60px), (max-width: 1100px) calc(100vw - 92px), calc(100vw - 292px)" />
                    </div>
                </div>
            </div>
        </>
    )
}
