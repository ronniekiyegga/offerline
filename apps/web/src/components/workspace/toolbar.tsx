"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown } from "lucide-react";

import { DesignIcon } from "./design-icon";
import { ThemeControl } from "./theme-control";

import { SORT_LABEL, type FlagKey, type SortKey } from "@/lib/applications/filters";
import { STAGE_DOT, STAGE_LABEL, type Stage } from "@/lib/applications/types";
import type { WorkspaceLayout } from "@/lib/applications/use-workspace-params";
import { cn } from "@/lib/utils";

import { controlButton, focusRing, menuItem, menuPopup, primaryButton } from "./primitives";

const FLAG_LABEL: Record<FlagKey, string> = { overdue: "Overdue next step", "needs-step": "Needs a step" };

type Props = {
  closed: boolean;
  stages: readonly Stage[];
  selectedStages: Stage[];
  flags: FlagKey[];
  sort: SortKey;
  overdueCount: number;
  onClosedChange: (closed: boolean) => void;
  onStagesChange: (stages: Stage[]) => void;
  onFlagsChange: (flags: FlagKey[]) => void;
  onSortChange: (sort: SortKey) => void;
  onClearFilters: () => void;
};

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

const checkIndicator = <Check className="ml-auto size-3.5" />;

export function Toolbar(props: Props) {
  const filterCount = props.selectedStages.length + props.flags.length;
  return (
    <div className="flex items-center gap-2 overflow-x-auto border-b border-line px-3 py-2.5 [scrollbar-width:none] sm:px-4">
      <Menu.Root>
        <Menu.Trigger className={controlButton}>
          {props.closed ? "Closed" : "Active"}
          <ChevronDown aria-hidden />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="start" className="z-50">
            <Menu.Popup className={menuPopup}>
              <Menu.RadioGroup
                value={props.closed ? "closed" : "active"}
                onValueChange={(value) => props.onClosedChange(value === "closed")}
              >
                {(["active", "closed"] as const).map((status) => (
                  <Menu.RadioItem key={status} value={status} className={menuItem} closeOnClick>
                    {status === "active" ? "Active applications" : "Closed applications"}
                    <Menu.RadioItemIndicator className="ml-auto">{checkIndicator}</Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Menu.Root>
        <Menu.Trigger className={cn(controlButton, filterCount > 0 && "border-brand/60 text-ink")}>
          <DesignIcon name="filter" />
          Filter
          {filterCount > 0 ? <span className="rounded-tag bg-brand px-1.5 text-micro text-brand-ink">{filterCount}</span> : null}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="start" className="z-50">
            <Menu.Popup className={menuPopup}>
              <Menu.Group>
                <Menu.GroupLabel className="px-2.5 py-1 text-caption text-ink-muted">Stage</Menu.GroupLabel>
                {props.stages.map((stage) => (
                  <Menu.CheckboxItem
                    key={stage}
                    className={menuItem}
                    checked={props.selectedStages.includes(stage)}
                    onCheckedChange={() => props.onStagesChange(toggle(props.selectedStages, stage))}
                  >
                    <span aria-hidden className={cn("size-1.5 rounded-full", STAGE_DOT[stage])} />
                    {STAGE_LABEL[stage]}
                    <Menu.CheckboxItemIndicator className="ml-auto">{checkIndicator}</Menu.CheckboxItemIndicator>
                  </Menu.CheckboxItem>
                ))}
              </Menu.Group>
              <Menu.Separator className="my-1 h-px bg-line" />
              <Menu.Group>
                <Menu.GroupLabel className="px-2.5 py-1 text-caption text-ink-muted">Next step</Menu.GroupLabel>
                {(Object.keys(FLAG_LABEL) as FlagKey[]).map((flag) => (
                  <Menu.CheckboxItem
                    key={flag}
                    className={menuItem}
                    checked={props.flags.includes(flag)}
                    onCheckedChange={() => props.onFlagsChange(toggle(props.flags, flag))}
                  >
                    {FLAG_LABEL[flag]}
                    <Menu.CheckboxItemIndicator className="ml-auto">{checkIndicator}</Menu.CheckboxItemIndicator>
                  </Menu.CheckboxItem>
                ))}
              </Menu.Group>
              {filterCount > 0 ? (
                <>
                  <Menu.Separator className="my-1 h-px bg-line" />
                  <Menu.Item
                    className={menuItem}
                    onClick={() => {
                      props.onClearFilters();
                    }}
                  >
                    Clear filters
                  </Menu.Item>
                </>
              ) : null}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <span className={cn(controlButton, "hidden cursor-default hover:text-ink-nav sm:inline-flex")}>
        <DesignIcon name="group" />
        Group: Stage
      </span>

      <Menu.Root>
        <Menu.Trigger className={controlButton}>
          <DesignIcon name="sort" />
          <span className="whitespace-nowrap">Sort: {SORT_LABEL[props.sort]}</span>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="start" className="z-50">
            <Menu.Popup className={menuPopup}>
              <Menu.RadioGroup
                value={props.sort}
                onValueChange={(value) => props.onSortChange(value as SortKey)}
              >
                {(Object.keys(SORT_LABEL) as SortKey[]).map((sortKey) => (
                  <Menu.RadioItem key={sortKey} value={sortKey} className={menuItem} closeOnClick>
                    {SORT_LABEL[sortKey]}
                    <Menu.RadioItemIndicator className="ml-auto">{checkIndicator}</Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      {props.overdueCount > 0 ? (
        <span className="ml-auto hidden shrink-0 items-center gap-2 text-meta whitespace-nowrap text-ink-nav md:inline-flex">
          <span aria-hidden className="size-1.5 rounded-full bg-overdue" />
          {props.overdueCount} next {props.overdueCount === 1 ? "step" : "steps"} overdue
        </span>
      ) : null}
    </div>
  );
}

type HeaderProps = {
  title: string;
  summary: string | null;
  layout: WorkspaceLayout | null;
  onLayoutChange: (layout: WorkspaceLayout) => void;
  onAdd: () => void;
  leading?: React.ReactNode;
};

export function WorkspaceHeader({ title, summary, layout, onLayoutChange, onAdd, leading }: HeaderProps) {
  return (
    <div className="flex min-h-[61px] shrink-0 items-center gap-[9px] border-b border-line px-3 py-3 sm:px-[18px]">
      {leading}
      <span aria-hidden className="hidden size-8 place-items-center rounded-control border border-edge bg-panel text-ink-muted sm:grid">
        <DesignIcon name="heading" />
      </span>
      <h1 className="text-title text-ink">{title}</h1>
      {summary ? <span className="hidden rounded-tag bg-chip px-2 py-0.5 text-caption text-ink-muted sm:inline">{summary}</span> : null}
      <div className="ml-auto flex items-center gap-2">
        {layout ? (
          <div role="group" aria-label="Layout" className="flex rounded-control border border-edge bg-panel p-0.5">
            {(
              [
                ["list", "List", <DesignIcon key="i" name="list" />],
                ["board", "Board", <DesignIcon key="i" name="board" />],
              ] as const
            ).map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={layout === value}
                onClick={() => onLayoutChange(value)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2 text-ui text-ink-muted hover:text-ink",
                  layout === value && "bg-raised text-ink shadow-card",
                  focusRing,
                )}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
              </button>
            ))}
          </div>
        ) : null}
        <ThemeControl />
        <button type="button" onClick={onAdd} className={primaryButton}>
          <DesignIcon name="add" />
          Add
        </button>
      </div>
    </div>
  );
}
