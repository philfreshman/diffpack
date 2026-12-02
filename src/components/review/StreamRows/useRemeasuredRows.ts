import type { Virtualizer } from "@tanstack/react-virtual";
import { type RefObject, useLayoutEffect, useRef } from "react";
import { offsetWithin } from "#/components/review/streamGeometry.ts";
import type { FileModel } from "#/lib/diff/fileModel.ts";
import { keepsRowsAbove } from "#/lib/diff/rowPrefix.ts";

type StreamVirtualizer = Virtualizer<HTMLDivElement, Element>;

interface RowLayout {
	rows: FileModel["rows"];
	columns: number;
}

interface HeldRow {
	index: number;
	top: number;
}

export function useRemeasuredRows(
	virtualizer: StreamVirtualizer,
	{ rows, columns }: RowLayout,
	bodyRef: RefObject<HTMLDivElement | null>,
	scrollerRef: RefObject<HTMLDivElement | null>,
): void {
	const heldRef = useRef<HeldRow | null>(null);
	const measuredRef = useRef<RowLayout | null>(null);
	const lastSeenBodyTopRef = useRef<number | null>(null);

	useLayoutEffect(() => {
		const body = bodyRef.current;
		const scroller = scrollerRef.current;
		const held = heldRef.current;
		heldRef.current = null;
		if (body && scroller && held) putBack(virtualizer, held, scroller, body);
	});

	useLayoutEffect(() => {
		const scroller = scrollerRef.current;
		const measured = measuredRef.current;
		const lastSeenBodyTop = lastSeenBodyTopRef.current;
		measuredRef.current = { rows, columns };
		if (!scroller || lastSeenBodyTop === null) return;

		const top = rowAtLastSeenTop(virtualizer, scroller, lastSeenBodyTop);
		const held = top && staysInPlace(top, measured, rows) ? top : null;
		remeasure(virtualizer);
		if (held) drawAround(virtualizer, held);
		heldRef.current = held;
	}, [virtualizer, rows, columns, scrollerRef]);

	useLayoutEffect(() => {
		const body = bodyRef.current;
		const scroller = scrollerRef.current;
		lastSeenBodyTopRef.current =
			body && scroller ? offsetWithin(scroller, body) : null;
	});
}

export function coversOffset(
	virtualizer: StreamVirtualizer,
	offset: number,
): boolean {
	const start = virtualizer.options.scrollMargin;

	return start <= offset && offset < start + virtualizer.getTotalSize();
}

function staysInPlace(
	row: HeldRow,
	measured: RowLayout | null,
	rows: FileModel["rows"],
): boolean {
	return (
		measured !== null &&
		measured.columns > 0 &&
		keepsRowsAbove(measured.rows, rows, row.index)
	);
}

function remeasure(virtualizer: StreamVirtualizer): void {
	virtualizer.measure();

	for (const [key, row] of virtualizer.elementsCache) {
		if (!row.isConnected) continue;
		const height = virtualizer.options.measureElement(
			row,
			undefined,
			virtualizer,
		);
		virtualizer.itemSizeCache.set(key, height);
	}
}

function rowAtLastSeenTop(
	virtualizer: StreamVirtualizer,
	scroller: HTMLElement,
	lastSeenBodyTop: number,
): HeldRow | null {
	const offset = viewportTopFrom(virtualizer, scroller, lastSeenBodyTop);
	if (!coversOffset(virtualizer, offset)) return null;

	const row = virtualizer.getVirtualItemForOffset(offset);

	return row ? { index: row.index, top: row.start - offset } : null;
}

function drawAround(
	virtualizer: StreamVirtualizer,
	{ index, top }: HeldRow,
): void {
	virtualizer.scrollOffset = startOf(virtualizer, index) - top;
}

function putBack(
	virtualizer: StreamVirtualizer,
	{ index, top }: HeldRow,
	scroller: HTMLElement,
	body: HTMLElement,
): void {
	const wanted = startOf(virtualizer, index) - top;
	const shift = Math.round(
		wanted - measuredViewportTop(virtualizer, scroller, body),
	);
	if (shift !== 0) scroller.scrollTop += shift;
}

function measuredViewportTop(
	virtualizer: StreamVirtualizer,
	scroller: HTMLElement,
	body: HTMLElement,
): number {
	return viewportTopFrom(virtualizer, scroller, offsetWithin(scroller, body));
}

function viewportTopFrom(
	virtualizer: StreamVirtualizer,
	scroller: HTMLElement,
	bodyTop: number,
): number {
	return virtualizer.options.scrollMargin + scroller.scrollTop - bodyTop;
}

function startOf(virtualizer: StreamVirtualizer, index: number): number {
	virtualizer.getTotalSize();

	return virtualizer.measurementsCache[index]?.start ?? 0;
}
