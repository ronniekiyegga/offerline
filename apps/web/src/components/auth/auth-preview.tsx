import Image from "next/image";
import { memo } from "react";

import { BrandMark } from "@/components/workspace/sidebar";
import assets from "./preview-assets.json";
import styles from "./auth.module.css";

export function AuthAsset({ name }: { name: keyof typeof assets }) {
  const asset = assets[name];
  return <Image src={asset.src} width={asset.width} height={asset.height} alt="" unoptimized />;
}

type PreviewCard = {
  company: string; initials: string; color: string; role: string;
  step: string; mode: string; location: string; due: string; elapsed: string; tone?: string;
};

const columns: { title: string; count: number; summary: string; color: string; tint: string; cards: PreviewCard[] }[] = [
  { title: "Saved", count: 2, summary: "Next due Fri 16 Oct", color: "#c9c9d0", tint: "#c9c9d01f", cards: [
    { company: "Lumen Grid", initials: "LG", color: "#00a98e", role: "Senior TypeScript Engineer", step: "Apply before the role closes", mode: "Hybrid", location: "London", due: "Fri 16 Oct", elapsed: "3d in stage" },
    { company: "Arden Analytics", initials: "AA", color: "#8260df", role: "Data Platform Engineer", step: "", mode: "Remote", location: "UK", due: "No due date", elapsed: "9d in stage" },
  ] },
  { title: "Applied", count: 2, summary: "1 overdue", color: "#7ab0ff", tint: "#3b82f62e", cards: [
    { company: "Brightwell", initials: "B", color: "#ef7527", role: "Product Engineer", step: "Follow up with the recruiter", mode: "On-site", location: "London", due: "Overdue 3d", elapsed: "12d in stage", tone: "#ff8a9b" },
    { company: "Tallow Studio", initials: "TS", color: "#a86c3b", role: "Full-Stack Engineer", step: "Confirm interview time", mode: "Hybrid", location: "London", due: "Sat 17 Oct", elapsed: "4d in stage" },
  ] },
  { title: "Screening", count: 1, summary: "Next due Wed 14 Oct", color: "#bba5ff", tint: "#8b5cf633", cards: [
    { company: "Quill & Co", initials: "QC", color: "#3181e5", role: "Frontend Engineer", step: "Submit take-home assignment", mode: "Remote", location: "UK", due: "Wed 14 Oct", elapsed: "2d in stage" },
  ] },
  { title: "Interviewing", count: 2, summary: "1 overdue · 1 due today", color: "#f6b95c", tint: "#f59e0b2b", cards: [
    { company: "Northwind Labs", initials: "NL", color: "#267c78", role: "Full-Stack Engineer, Platform", step: "Prepare system design notes", mode: "Hybrid", location: "London", due: "Today", elapsed: "5d in stage", tone: "#a9aaff" },
    { company: "Halcyon Health", initials: "HH", color: "#5861bf", role: "Senior Full-Stack Engineer", step: "Send thank-you note to the panel", mode: "Hybrid", location: "London", due: "Overdue 2d", elapsed: "8d in stage", tone: "#ff8a9b" },
  ] },
  { title: "Offer", count: 1, summary: "1 due today", color: "#5be08e", tint: "#22c55e29", cards: [
    { company: "Meridian Pay", initials: "MP", color: "#5b5bd6", role: "Software Engineer II", step: "Review offer details and benefits", mode: "Hybrid", location: "London", due: "Today", elapsed: "Moved today", tone: "#a9aaff" },
  ] },
];

const PreviewBoard = memo(function PreviewBoard() {
  return (
    <div className={styles.previewMain} aria-hidden="true">
      <div className={styles.previewHeader}><AuthAsset name="imgComponent253" /><span>Pipeline</span><small>8 active · 1 offer</small></div>
      <div className={styles.previewTools}>
        <span>Active ⌄</span><span><AuthAsset name="imgIcon2" /> Filter</span><span><AuthAsset name="imgIcon3" /> Group: Stage</span><span><AuthAsset name="imgIcon4" /> Sort: Next step due</span>
      </div>
      <div className={styles.columns}>
        {columns.map(column => <div key={column.title} className={styles.column}>
          <div className={styles.columnHeading}><span style={{ color: column.color, background: column.tint }}><i />{column.title}</span><small>{column.count}</small><b><AuthAsset name="imgIcon5" /></b></div>
          <p className={styles.columnSummary}>{column.summary}</p>
          {column.cards.map(card => <div className={styles.card} key={card.company}>
            <div className={styles.company}><span style={{ background: card.color }}>{card.initials}</span>{card.company}<small>···</small></div>
            <strong>{card.role}</strong>
            <div className={styles.nextStep}><AuthAsset name="imgIcon6" /><span>{card.step || "No next step yet"}</span>{!card.step && <em>Needs a step</em>}</div>
            <div className={styles.tags}><span>{card.mode}</span>{card.location}</div>
            <div className={styles.cardFooter}><span style={{ color: card.tone }}><AuthAsset name={card.tone === "#ff8a9b" ? "imgIcon14" : card.tone === "#a9aaff" ? "imgIcon32" : "imgIcon7"} />{card.due}</span><span><AuthAsset name="imgIcon8" />{card.elapsed}</span></div>
          </div>)}
        </div>)}
      </div>
      <div className={styles.previewFooter}><span>+ Add application</span><span>8 applications</span><span>5 stages</span></div>
    </div>
  );
});

export function AuthPreview({ name, email }: { name: string; email: string }) {
  return (
    <aside className={styles.preview} aria-label="Workspace preview">
      <div className={styles.previewCaption}>Your workspace, so far<div className={styles.dots} aria-hidden="true"><i /><i /><i /></div></div>
      <div className={styles.workspace}>
        <div className={styles.previewSidebar}>
          <div aria-hidden="true">
            <div className={styles.previewBrand}><BrandMark /><div><strong>Offerline</strong><span>Personal workspace</span></div><AuthAsset name="imgAkarIconsChevronVertical" /></div>
            <div className={styles.previewSearch}><AuthAsset name="imgIcon" /><span>Search</span><AuthAsset name="imgHugeiconsCommand" /> K</div>
            <div className={styles.previewNav}>
              {([['Today', '4', 'imgComponent248'], ['Pipeline', '8', 'imgComponent249'], ['Closed', '3', 'imgComponent250'], ['History', '5', 'imgComponent251']] as const).map(([label, count, icon]) => <div key={label} data-active={label === 'Pipeline'}><AuthAsset name={icon} />{label}<small>{count}</small></div>)}
            </div>
          </div>
          <div className={styles.previewAccount}>
            <div className={styles.previewSettings} aria-hidden="true"><AuthAsset name="imgComponent252" />Settings</div>
            <div className={styles.identity}>
              <Image src="/auth/e49de.png" width={25} height={25} alt="" className={styles.avatar} />
              <div><span data-testid="preview-name" title={name}>{name || "Your name"}</span><small data-testid="preview-email" title={email}>{email || "you@example.com"}</small></div>
            </div>
          </div>
        </div>
        <PreviewBoard />
      </div>
    </aside>
  );
}
