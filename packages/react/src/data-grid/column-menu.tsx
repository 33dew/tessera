"use client";

import { type ReactElement, type Ref, useRef } from "react";
import { Icon } from "../internal/icons.tsx";
import { Menu } from "../menu.tsx";
import {
  type DataGridColumn,
  type DataGridSort,
  getColumnTitle,
  isColumnSortable,
} from "./model.ts";
import type { DataGridInstance } from "./use-data-grid.ts";

/** Texts of the column menu, for translation. */
export interface DataGridColumnMenuLabels {
  columnMenu: (column: string) => string;
  sortAscending: string;
  sortDescending: string;
  clearSort: string;
  filter: string;
  pinStart: string;
  pinEnd: string;
  unpin: string;
  groupBy: (column: string) => string;
  ungroupBy: (column: string) => string;
  autosize: string;
  hideColumn: string;
}

export const defaultDataGridColumnMenuLabels: DataGridColumnMenuLabels = {
  columnMenu: (column) => `${column} column menu`,
  sortAscending: "Sort ascending",
  sortDescending: "Sort descending",
  clearSort: "Clear sort",
  filter: "Filter…",
  pinStart: "Pin to left",
  pinEnd: "Pin to right",
  unpin: "Unpin",
  groupBy: (column) => `Group by ${column}`,
  ungroupBy: (column) => `Stop grouping by ${column}`,
  autosize: "Autosize column",
  hideColumn: "Hide column",
};

export function isColumnGroupable<Row>(column: DataGridColumn<Row>): boolean {
  if (column.accessor === undefined) return false;
  return column.groupable ?? column.type !== "number";
}

export function isColumnHideable<Row>(column: DataGridColumn<Row>): boolean {
  return column.hideable ?? !column.rowHeader;
}

function setColumnSort(
  sort: DataGridSort,
  columnId: string,
  direction: "ascending" | "descending" | null,
): DataGridSort {
  const index = sort.findIndex((item) => item.columnId === columnId);
  if (direction === null) return sort.filter((item) => item.columnId !== columnId);
  if (index === -1) return [{ columnId, direction }];
  return sort.map((item, position) => (position === index ? { columnId, direction } : item));
}

export interface ColumnMenuProps<Row> {
  grid: DataGridInstance<Row>;
  column: DataGridColumn<Row>;
  labels: DataGridColumnMenuLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filterable: boolean;
  resizable: boolean;
  onFilter: () => void;
  onAutosize: () => void;
  /** Hides the column and moves focus to a neighbouring header. */
  onHide: () => void;
  /** Where focus goes when the menu closes without opening a filter. */
  onRestoreFocus: () => void;
  triggerRef?: Ref<HTMLButtonElement>;
}

/** The menu behind a header's ⌄ button: sort, filter, pin, group, autosize and hide. */
export function ColumnMenu<Row>({
  grid,
  column,
  labels,
  open,
  onOpenChange,
  filterable,
  resizable,
  onFilter,
  onAutosize,
  onHide,
  onRestoreFocus,
  triggerRef,
}: ColumnMenuProps<Row>): ReactElement {
  const title = getColumnTitle(column);
  const sortable = isColumnSortable(column);
  const direction = grid.sort.find((item) => item.columnId === column.id)?.direction ?? null;
  const pin = grid.getColumnPin(column.id);
  const groupable = isColumnGroupable(column);
  const grouped = grid.grouping.includes(column.id);
  const restore = useRef(true);
  return (
    <Menu.Root open={open} onOpenChange={onOpenChange}>
      <Menu.Trigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="ts-dg-column-menu-button"
          aria-label={labels.columnMenu(title)}
          tabIndex={-1}
        >
          <Icon name="chevronDown" />
        </button>
      </Menu.Trigger>
      <Menu.Content
        align="end"
        aria-label={labels.columnMenu(title)}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (restore.current) onRestoreFocus();
          restore.current = true;
        }}
      >
        {sortable ? (
          <>
            <Menu.RadioGroup
              value={direction}
              onValueChange={(value) =>
                grid.setSort(
                  setColumnSort(grid.sort, column.id, value as "ascending" | "descending"),
                )
              }
            >
              <Menu.RadioItem value="ascending">{labels.sortAscending}</Menu.RadioItem>
              <Menu.RadioItem value="descending">{labels.sortDescending}</Menu.RadioItem>
            </Menu.RadioGroup>
            <Menu.Item
              icon={<Icon name="x" />}
              disabled={direction === null}
              onSelect={() => grid.setSort(setColumnSort(grid.sort, column.id, null))}
            >
              {labels.clearSort}
            </Menu.Item>
          </>
        ) : null}
        {filterable ? (
          <>
            {sortable ? <Menu.Separator /> : null}
            <Menu.Item
              icon={<Icon name="filter" />}
              onSelect={() => {
                restore.current = false;
                onFilter();
              }}
            >
              {labels.filter}
            </Menu.Item>
          </>
        ) : null}
        {column.pinnable === false ? null : (
          <>
            <Menu.Separator />
            {pin === "start" ? null : (
              <Menu.Item
                icon={<Icon name="pinStart" />}
                onSelect={() => grid.setColumnPin(column.id, "start")}
              >
                {labels.pinStart}
              </Menu.Item>
            )}
            {pin === "end" ? null : (
              <Menu.Item
                icon={<Icon name="pinEnd" />}
                onSelect={() => grid.setColumnPin(column.id, "end")}
              >
                {labels.pinEnd}
              </Menu.Item>
            )}
            {pin === null ? null : (
              <Menu.Item
                icon={<Icon name="pin" />}
                onSelect={() => grid.setColumnPin(column.id, null)}
              >
                {labels.unpin}
              </Menu.Item>
            )}
          </>
        )}
        <Menu.Separator />
        {groupable ? (
          <Menu.Item
            icon={<Icon name="group" />}
            onSelect={() =>
              grid.setGrouping(
                grouped
                  ? grid.grouping.filter((id) => id !== column.id)
                  : [...grid.grouping, column.id],
              )
            }
          >
            {grouped ? labels.ungroupBy(title) : labels.groupBy(title)}
          </Menu.Item>
        ) : null}
        {resizable ? (
          <Menu.Item icon={<Icon name="width" />} onSelect={onAutosize}>
            {labels.autosize}
          </Menu.Item>
        ) : null}
        {isColumnHideable(column) ? (
          <Menu.Item
            icon={<Icon name="eyeOff" />}
            onSelect={() => {
              restore.current = false;
              onHide();
            }}
          >
            {labels.hideColumn}
          </Menu.Item>
        ) : null}
      </Menu.Content>
    </Menu.Root>
  );
}
