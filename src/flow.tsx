import { useId, useMemo, type CSSProperties } from 'react';
import { cx } from './cx.js';

/* FlowDiagram: draws a flow of steps as selectable cards joined by labelled arrows. */

export interface FlowNode {
  /** Unique identifier for this node within the diagram. */
  id: string;
  /** Visible heading on the card. */
  title: string;
  /** Optional short summary or preview text shown beneath the title. */
  body?: string;
  /** Optional short metadata or type badge (for example "Question", "Condition", "Action"). */
  badge?: string;
  /** Optional validation problems or errors belonging to this node. */
  problems?: readonly string[];
}

export interface FlowEdge {
  /** Source node id. */
  from: string;
  /** Target node id. */
  to: string;
  /** Optional label drawn along the connector (for example a choice or condition). */
  label?: string;
}

export interface FlowLayoutOptions {
  /** Card width in pixels (default 228). */
  nodeWidth?: number;
  /** Minimum card height in pixels (default 104). */
  nodeHeight?: number;
  /** Horizontal gap between layers in pixels (default 108). */
  columnGap?: number;
  /** Vertical gap between cards in the same layer in pixels (default 28). */
  rowGap?: number;
  /** Outer canvas padding in pixels (default 24). Keeps focus rings and routed loops unclipped. */
  padding?: number;
}

export interface FlowPositionedNode {
  node: FlowNode;
  /** Zero-based layer (column) index from left to right. */
  layer: number;
  /** Zero-based vertical order within its layer. */
  row: number;
  /** Whether this node is unreachable from the start node. */
  unreachable: boolean;
  /** Left edge in canvas coordinates (px). */
  x: number;
  /** Top edge in canvas coordinates (px). */
  y: number;
  /** Card width (px). */
  width: number;
  /** Assigned card height (px). */
  height: number;
}

export type FlowEdgeKind = 'forward' | 'back' | 'self';

export interface FlowPositionedEdge {
  /** Deterministic key for React rendering. */
  id: string;
  edge: FlowEdge;
  kind: FlowEdgeKind;
  /** SVG path `d` attribute connecting the source and target cards. */
  path: string;
  /** Horizontal center for the optional edge label pill. */
  labelX: number;
  /** Vertical center for the optional edge label pill. */
  labelY: number;
  /** Source port X coordinate. */
  fromX: number;
  /** Source port Y coordinate. */
  fromY: number;
  /** Target port X coordinate (arrowhead tip). */
  toX: number;
  /** Target port Y coordinate (arrowhead tip). */
  toY: number;
}

export interface FlowLayout {
  nodes: FlowPositionedNode[];
  edges: FlowPositionedEdge[];
  /** Total canvas width in pixels. */
  width: number;
  /** Total canvas height in pixels. */
  height: number;
  /** Number of reachable layers (columns), or 0 when no nodes are reachable. */
  layerCount: number;
  /** Number of unreachable/disconnected nodes placed in the separate band. */
  unreachableCount: number;
  /** Vertical coordinate where the unreachable band starts, or null when all nodes are reachable. */
  unreachableBandY: number | null;
}

const DEFAULT_NODE_WIDTH = 228;
const DEFAULT_NODE_HEIGHT = 104;
const DEFAULT_COLUMN_GAP = 108;
const DEFAULT_ROW_GAP = 28;
const DEFAULT_PADDING = 24;
const LANE_SPACING = 36;
const SELF_LOOP_ARCH = 42;
const UNREACHABLE_BAND_GAP = 40;
const UNREACHABLE_HEADER_HEIGHT = 28;
const MAX_VISIBLE_PROBLEMS = 2;

function clampDimension(value: number | undefined, fallback: number, min: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.round(value));
}

function cleanProblems(problems?: readonly string[]): string[] {
  if (!problems || problems.length === 0) return [];
  return problems.map((p) => p.trim()).filter(Boolean);
}

function estimateNodeHeight(
  node: FlowNode,
  isStart: boolean,
  unreachable: boolean,
  minHeight: number,
): number {
  let height = 28; // top + bottom padding and border
  const hasMetaRow = isStart || unreachable || Boolean(node.badge?.trim());
  if (hasMetaRow) height += 26;

  const titleLines = node.title.trim().length > 26 ? 2 : 1;
  height += titleLines * 20;

  const body = node.body?.trim();
  if (body) {
    const bodyLines = Math.min(3, Math.max(1, Math.ceil(body.length / 30)));
    height += 6 + bodyLines * 18;
  }

  const problems = cleanProblems(node.problems);
  if (problems.length > 0) {
    const shown = Math.min(MAX_VISIBLE_PROBLEMS, problems.length);
    const hasMore = problems.length > MAX_VISIBLE_PROBLEMS;
    height += 12 + 12 + shown * 18 + (hasMore ? 16 : 0);
  }

  const rounded = Math.ceil((height + 4) / 2) * 2;
  return Math.max(minHeight, rounded);
}

interface SubgraphResult {
  orderedIds: string[];
  layerOf: Map<string, number>;
  rowOf: Map<string, number>;
  layers: string[][];
  edgeKinds: Map<number, FlowEdgeKind>;
}

/**
 * Assigns deterministic left-to-right layers for a set of nodes using DFS cycle-breaking
 * followed by longest-path DAG layering and parent-barycenter row ordering.
 */
function layoutSubgraph(
  nodeIds: readonly string[],
  indexedEdges: readonly { index: number; edge: FlowEdge }[],
  preferredRoots: readonly string[],
): SubgraphResult {
  const idSet = new Set(nodeIds);
  const outgoing = new Map<string, { index: number; edge: FlowEdge }[]>();
  const inDegree = new Map<string, number>();
  for (const id of nodeIds) {
    outgoing.set(id, []);
    inDegree.set(id, 0);
  }

  for (const item of indexedEdges) {
    if (!idSet.has(item.edge.from) || !idSet.has(item.edge.to)) continue;
    outgoing.get(item.edge.from)!.push(item);
    if (item.edge.from !== item.edge.to) {
      inDegree.set(item.edge.to, (inDegree.get(item.edge.to) ?? 0) + 1);
    }
  }

  const visitState = new Map<string, 0 | 1 | 2>();
  for (const id of nodeIds) visitState.set(id, 0);

  const discoveryOrder = new Map<string, number>();
  const orderedIds: string[] = [];
  const edgeKinds = new Map<number, FlowEdgeKind>();
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  const dagInDeg = new Map<string, number>();
  for (const id of nodeIds) {
    dagOut.set(id, []);
    dagIn.set(id, []);
    dagInDeg.set(id, 0);
  }

  const dfs = (u: string) => {
    visitState.set(u, 1);
    discoveryOrder.set(u, orderedIds.length);
    orderedIds.push(u);

    for (const item of outgoing.get(u)!) {
      const v = item.edge.to;
      if (u === v) {
        edgeKinds.set(item.index, 'self');
        continue;
      }
      const state = visitState.get(v) ?? 0;
      if (state === 1) {
        edgeKinds.set(item.index, 'back');
        continue;
      }
      edgeKinds.set(item.index, 'forward');
      dagOut.get(u)!.push(v);
      dagIn.get(v)!.push(u);
      dagInDeg.set(v, (dagInDeg.get(v) ?? 0) + 1);
      if (state === 0) dfs(v);
    }
    visitState.set(u, 2);
  };

  for (const root of preferredRoots) {
    if (idSet.has(root) && visitState.get(root) === 0) dfs(root);
  }
  for (const id of nodeIds) {
    if (visitState.get(id) === 0 && (inDegree.get(id) ?? 0) === 0) dfs(id);
  }
  for (const id of nodeIds) {
    if (visitState.get(id) === 0) dfs(id);
  }

  // Kahn's topological sort for longest-path DAG layering.
  const remainingIn = new Map(dagInDeg);
  const queue: string[] = [];
  for (const id of orderedIds) {
    if ((remainingIn.get(id) ?? 0) === 0) queue.push(id);
  }

  const layerOf = new Map<string, number>();
  for (const id of orderedIds) layerOf.set(id, 0);

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++]!;
    const uLayer = layerOf.get(u) ?? 0;
    for (const v of dagOut.get(u)!) {
      const candidate = uLayer + 1;
      if (candidate > (layerOf.get(v) ?? 0)) layerOf.set(v, candidate);
      const nextDeg = (remainingIn.get(v) ?? 1) - 1;
      remainingIn.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  const maxLayer = orderedIds.reduce((m, id) => Math.max(m, layerOf.get(id) ?? 0), 0);
  const layers: string[][] = Array.from({ length: maxLayer + 1 }, () => []);
  for (const id of orderedIds) {
    layers[layerOf.get(id) ?? 0]!.push(id);
  }

  // Order rows inside each layer using the mean parent row (barycenter) to minimize crossings.
  const rowOf = new Map<string, number>();
  layers[0]?.forEach((id, idx) => rowOf.set(id, idx));

  for (let col = 1; col < layers.length; col++) {
    const colIds = layers[col]!;
    const score = new Map<string, number>();
    for (const id of colIds) {
      const parents = dagIn.get(id) ?? [];
      if (parents.length === 0) {
        score.set(id, discoveryOrder.get(id) ?? 0);
      } else {
        let sum = 0;
        for (const p of parents) sum += rowOf.get(p) ?? 0;
        score.set(id, sum / parents.length);
      }
    }
    colIds.sort((a, b) => {
      const diff = (score.get(a) ?? 0) - (score.get(b) ?? 0);
      if (Math.abs(diff) > 1e-6) return diff;
      return (discoveryOrder.get(a) ?? 0) - (discoveryOrder.get(b) ?? 0);
    });
    colIds.forEach((id, idx) => rowOf.set(id, idx));
  }

  return { orderedIds, layerOf, rowOf, layers, edgeKinds };
}

function segmentIntersectsNode(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  node: FlowPositionedNode,
  margin = 10,
): boolean {
  const minX = node.x - margin;
  const maxX = node.x + node.width + margin;
  const minY = node.y - margin;
  const maxY = node.y + node.height + margin;

  if (Math.max(x1, x2) < minX || Math.min(x1, x2) > maxX) return false;
  if (Math.max(y1, y2) < minY || Math.min(y1, y2) > maxY) return false;

  // Sample along the straight chord (and cubic midpoint) to check vertical clearance.
  for (let step = 1; step <= 7; step++) {
    const t = step / 8;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (x >= minX && x <= maxX && y >= minY && y <= maxY) return true;
  }
  return false;
}

function roundedOrthogonalPath(points: readonly [number, number][], radius = 10): string {
  if (points.length < 2) return '';
  const parts: string[] = [`M ${points[0]![0]} ${points[0]![1]}`];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const next = points[i + 1]!;
    const dx1 = curr[0] - prev[0];
    const dy1 = curr[1] - prev[1];
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];
    const len2 = Math.hypot(dx2, dy2);
    if (len1 < 0.01 || len2 < 0.01) continue;
    const r = Math.min(radius, len1 / 2, len2 / 2);
    const sx = curr[0] - (dx1 / len1) * r;
    const sy = curr[1] - (dy1 / len1) * r;
    const ex = curr[0] + (dx2 / len2) * r;
    const ey = curr[1] + (dy2 / len2) * r;
    parts.push(`L ${roundCoord(sx)} ${roundCoord(sy)}`);
    parts.push(`Q ${roundCoord(curr[0])} ${roundCoord(curr[1])} ${roundCoord(ex)} ${roundCoord(ey)}`);
  }
  const last = points[points.length - 1]!;
  parts.push(`L ${roundCoord(last[0])} ${roundCoord(last[1])}`);
  return parts.join(' ');
}

function roundCoord(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Pure deterministic left-to-right layered layout helper for `FlowDiagram`.
 *
 * Places reachable nodes in left-to-right columns starting from `start`, routes skip-layer
 * forward edges and loop back-edges cleanly outside card rectangles, and retains any
 * unreachable/disconnected nodes in a separate band beneath the main flow.
 */
export function layoutFlow(
  nodes: readonly FlowNode[],
  edges: readonly FlowEdge[],
  start?: string,
  options: FlowLayoutOptions = {},
): FlowLayout {
  const nodeWidth = clampDimension(options.nodeWidth, DEFAULT_NODE_WIDTH, 140);
  const nodeHeight = clampDimension(options.nodeHeight, DEFAULT_NODE_HEIGHT, 64);
  const columnGap = clampDimension(options.columnGap, DEFAULT_COLUMN_GAP, 48);
  const rowGap = clampDimension(options.rowGap, DEFAULT_ROW_GAP, 16);
  const padding = clampDimension(options.padding, DEFAULT_PADDING, 16);

  // Deduplicate nodes by id (preserving first occurrence order).
  const uniqueNodes: FlowNode[] = [];
  const nodeMap = new Map<string, FlowNode>();
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || node.id.length === 0 || nodeMap.has(node.id)) continue;
    nodeMap.set(node.id, node);
    uniqueNodes.push(node);
  }

  if (uniqueNodes.length === 0) {
    return {
      nodes: [],
      edges: [],
      width: padding * 2,
      height: padding * 2,
      layerCount: 0,
      unreachableCount: 0,
      unreachableBandY: null,
    };
  }

  const validEdges: { index: number; edge: FlowEdge }[] = [];
  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i]!;
    if (nodeMap.has(edge.from) && nodeMap.has(edge.to)) {
      validEdges.push({ index: i, edge });
    }
  }

  // Determine reachable roots and run BFS reachability from them.
  const outgoingAll = new Map<string, string[]>();
  const inDegAll = new Map<string, number>();
  for (const node of uniqueNodes) {
    outgoingAll.set(node.id, []);
    inDegAll.set(node.id, 0);
  }
  for (const { edge } of validEdges) {
    outgoingAll.get(edge.from)!.push(edge.to);
    if (edge.from !== edge.to) {
      inDegAll.set(edge.to, (inDegAll.get(edge.to) ?? 0) + 1);
    }
  }

  let reachableRoots: string[];
  if (start !== undefined) {
    reachableRoots = nodeMap.has(start) ? [start] : [];
  } else {
    const zeroIn = uniqueNodes.filter((n) => (inDegAll.get(n.id) ?? 0) === 0).map((n) => n.id);
    reachableRoots = zeroIn.length > 0 ? zeroIn : [uniqueNodes[0]!.id];
  }

  const reachableSet = new Set<string>();
  const bfsQueue = [...reachableRoots];
  for (const root of bfsQueue) reachableSet.add(root);
  let bfsHead = 0;
  while (bfsHead < bfsQueue.length) {
    const curr = bfsQueue[bfsHead++]!;
    for (const next of outgoingAll.get(curr)!) {
      if (!reachableSet.has(next)) {
        reachableSet.add(next);
        bfsQueue.push(next);
      }
    }
  }

  const reachableIds = uniqueNodes.filter((n) => reachableSet.has(n.id)).map((n) => n.id);
  const unreachableIds = uniqueNodes.filter((n) => !reachableSet.has(n.id)).map((n) => n.id);

  const reachableSub = reachableIds.length > 0
    ? layoutSubgraph(reachableIds, validEdges, reachableRoots)
    : null;
  const unreachableSub = unreachableIds.length > 0
    ? layoutSubgraph(unreachableIds, validEdges, [])
    : null;

  const effectiveStart = start !== undefined ? start : reachableRoots[0];

  // Combine edge classifications from reachable and unreachable subgraphs.
  const edgeKinds = new Map<number, FlowEdgeKind>();
  if (reachableSub) {
    for (const [idx, kind] of reachableSub.edgeKinds) edgeKinds.set(idx, kind);
  }
  if (unreachableSub) {
    for (const [idx, kind] of unreachableSub.edgeKinds) edgeKinds.set(idx, kind);
  }

  // Reserve extra left/right channel space when loop/bypass corridors flank the outermost layers.
  let needsLeftChannel = false;
  let needsRightChannel = false;
  const reachableMaxLayer = reachableSub ? reachableSub.layers.length - 1 : -1;
  const unreachableMaxLayer = unreachableSub ? unreachableSub.layers.length - 1 : -1;

  for (const { index, edge } of validEdges) {
    const kind = edgeKinds.get(index) ?? 'forward';
    if (kind === 'back') {
      const targetLayer = reachableSub?.layerOf.get(edge.to) ?? unreachableSub?.layerOf.get(edge.to) ?? 0;
      const sourceLayer = reachableSub?.layerOf.get(edge.from) ?? unreachableSub?.layerOf.get(edge.from) ?? 0;
      const maxL = reachableSet.has(edge.from) ? reachableMaxLayer : unreachableMaxLayer;
      if (targetLayer === 0) needsLeftChannel = true;
      if (sourceLayer === maxL) needsRightChannel = true;
    } else if (kind === 'self') {
      const row = reachableSub?.rowOf.get(edge.from) ?? unreachableSub?.rowOf.get(edge.from) ?? 0;
      const layer = reachableSub?.layerOf.get(edge.from) ?? unreachableSub?.layerOf.get(edge.from) ?? 0;
      const maxL = reachableSet.has(edge.from) ? reachableMaxLayer : unreachableMaxLayer;
      if (row > 0) {
        if (layer === 0) needsLeftChannel = true;
        if (layer === maxL) needsRightChannel = true;
      }
    }
  }

  const baseX = padding + (needsLeftChannel ? 28 : 0);

  // Build preliminary positions for reachable nodes (relative y = 0) to detect obstructed skip edges.
  const positionedById = new Map<string, FlowPositionedNode>();
  const reachablePositioned: FlowPositionedNode[] = [];
  let maxReachableColHeight = 0;

  if (reachableSub) {
    const colHeights = reachableSub.layers.map((colIds) => {
      let h = 0;
      colIds.forEach((id, rowIdx) => {
        const node = nodeMap.get(id)!;
        h += estimateNodeHeight(node, id === effectiveStart, false, nodeHeight);
        if (rowIdx > 0) h += rowGap;
      });
      return h;
    });
    maxReachableColHeight = Math.max(0, ...colHeights);

    reachableSub.layers.forEach((colIds, colIdx) => {
      const x = baseX + colIdx * (nodeWidth + columnGap);
      let y = Math.round((maxReachableColHeight - colHeights[colIdx]!) / 2);
      colIds.forEach((id, rowIdx) => {
        const node = nodeMap.get(id)!;
        const height = estimateNodeHeight(node, id === effectiveStart, false, nodeHeight);
        const pos: FlowPositionedNode = {
          node,
          layer: colIdx,
          row: rowIdx,
          unreachable: false,
          x,
          y,
          width: nodeWidth,
          height,
        };
        positionedById.set(id, pos);
        reachablePositioned.push(pos);
        y += height + rowGap;
      });
    });
  }

  // Detect skip-layer forward edges in the reachable graph that would cross an intermediate card,
  // plus row-0 self-loops that arch above the top of the reachable graph.
  const topBypassIndices = new Set<number>();
  let hasReachableTopSelfLoop = false;
  let reachableBackCount = 0;

  for (const { index, edge } of validEdges) {
    if (!reachableSet.has(edge.from) || !reachableSet.has(edge.to)) continue;
    const kind = edgeKinds.get(index) ?? 'forward';
    const fromPos = positionedById.get(edge.from)!;
    const toPos = positionedById.get(edge.to)!;

    if (kind === 'self') {
      if (fromPos.row === 0) hasReachableTopSelfLoop = true;
      else reachableBackCount++;
    } else if (kind === 'back') {
      reachableBackCount++;
    } else if (toPos.layer > fromPos.layer + 1) {
      const x1 = fromPos.x + fromPos.width;
      const y1 = fromPos.y + fromPos.height / 2;
      const x2 = toPos.x;
      const y2 = toPos.y + toPos.height / 2;
      const crossesIntermediate = reachablePositioned.some(
        (candidate) =>
          candidate.node.id !== edge.from &&
          candidate.node.id !== edge.to &&
          candidate.layer > fromPos.layer &&
          candidate.layer < toPos.layer &&
          segmentIntersectsNode(x1, y1, x2, y2, candidate),
      );
      if (crossesIntermediate) {
        topBypassIndices.add(index);
      }
    }
  }

  const topBypassCount = topBypassIndices.size;
  const topLaneSpace = topBypassCount > 0 ? topBypassCount * LANE_SPACING + 16 : 0;
  const selfLoopHeadroom = hasReachableTopSelfLoop ? SELF_LOOP_ARCH + 8 : 0;
  const reachableTopY = padding + topLaneSpace + selfLoopHeadroom;

  for (const pos of reachablePositioned) {
    pos.y += reachableTopY;
  }

  const reachableBottomY = reachablePositioned.length > 0
    ? Math.max(...reachablePositioned.map((p) => p.y + p.height))
    : padding;

  const reachableBackBaseY = reachableBottomY + 34;
  const afterReachableY = reachableBackCount > 0
    ? reachableBackBaseY + (reachableBackCount - 1) * LANE_SPACING + 22
    : reachableBottomY;

  // Position unreachable nodes in a clean band beneath the reachable graph (and its back-edge lanes).
  const unreachablePositioned: FlowPositionedNode[] = [];
  let unreachableBandY: number | null = null;
  let unreachableBottomY = afterReachableY;

  if (unreachableSub && unreachableIds.length > 0) {
    unreachableBandY = reachablePositioned.length > 0
      ? afterReachableY + UNREACHABLE_BAND_GAP
      : padding;
    const cardsStartY = unreachableBandY + UNREACHABLE_HEADER_HEIGHT;

    unreachableSub.layers.forEach((colIds, colIdx) => {
      const x = baseX + colIdx * (nodeWidth + columnGap);
      let y = cardsStartY;
      colIds.forEach((id, rowIdx) => {
        const node = nodeMap.get(id)!;
        const height = estimateNodeHeight(node, false, true, nodeHeight);
        const pos: FlowPositionedNode = {
          node,
          layer: colIdx,
          row: rowIdx,
          unreachable: true,
          x,
          y,
          width: nodeWidth,
          height,
        };
        positionedById.set(id, pos);
        unreachablePositioned.push(pos);
        y += height + rowGap;
      });
    });
    unreachableBottomY = Math.max(...unreachablePositioned.map((p) => p.y + p.height));
  }

  const allPositioned = [...reachablePositioned, ...unreachablePositioned];

  // Spread forward edge exit/entry ports along card sides so edges fan out neatly without crossing.
  const forwardOutByNode = new Map<string, { index: number; targetY: number }[]>();
  const forwardInByNode = new Map<string, { index: number; sourceY: number }[]>();
  const parallelGroups = new Map<string, number[]>();

  for (const { index, edge } of validEdges) {
    const kind = edgeKinds.get(index) ?? 'forward';
    if (kind !== 'forward') continue;
    const fromPos = positionedById.get(edge.from);
    const toPos = positionedById.get(edge.to);
    if (!fromPos || !toPos) continue;

    if (!topBypassIndices.has(index)) {
      const outList = forwardOutByNode.get(edge.from) ?? [];
      outList.push({ index, targetY: toPos.y + toPos.height / 2 });
      forwardOutByNode.set(edge.from, outList);

      const inList = forwardInByNode.get(edge.to) ?? [];
      inList.push({ index, sourceY: fromPos.y + fromPos.height / 2 });
      forwardInByNode.set(edge.to, inList);

      const pairKey = `${edge.from}->${edge.to}`;
      const pair = parallelGroups.get(pairKey) ?? [];
      pair.push(index);
      parallelGroups.set(pairKey, pair);
    }
  }

  const exitPortY = new Map<number, number>();
  const entryPortY = new Map<number, number>();

  for (const [nodeId, list] of forwardOutByNode) {
    const pos = positionedById.get(nodeId)!;
    list.sort((a, b) => a.targetY - b.targetY || a.index - b.index);
    const span = Math.min(pos.height * 0.48, (list.length - 1) * 18);
    list.forEach((item, i) => {
      const offset = list.length === 1 ? 0 : -span / 2 + (span * i) / (list.length - 1);
      exitPortY.set(item.index, pos.y + pos.height / 2 + offset);
    });
  }

  for (const [nodeId, list] of forwardInByNode) {
    const pos = positionedById.get(nodeId)!;
    list.sort((a, b) => a.sourceY - b.sourceY || a.index - b.index);
    const span = Math.min(pos.height * 0.48, (list.length - 1) * 18);
    list.forEach((item, i) => {
      const offset = list.length === 1 ? 0 : -span / 2 + (span * i) / (list.length - 1);
      entryPortY.set(item.index, pos.y + pos.height / 2 + offset);
    });
  }

  // Route every valid edge into an SVG path and non-overlapping label anchor.
  const positionedEdges: FlowPositionedEdge[] = [];
  let topBypassLane = 0;
  let reachableBackLane = 0;
  let unreachableBackLane = 0;

  for (const { index, edge } of validEdges) {
    const fromPos = positionedById.get(edge.from);
    const toPos = positionedById.get(edge.to);
    if (!fromPos || !toPos) continue;

    const kind = edgeKinds.get(index) ?? 'forward';
    const edgeId = `${edge.from}->${edge.to}#${index}`;

    if (kind === 'self') {
      if (fromPos.row === 0 && !fromPos.unreachable) {
        const fromX = roundCoord(fromPos.x + fromPos.width * 0.68);
        const fromY = roundCoord(fromPos.y);
        const toX = roundCoord(fromPos.x + fromPos.width * 0.32);
        const toY = roundCoord(fromPos.y - 2);
        const archY = roundCoord(fromPos.y - SELF_LOOP_ARCH);
        const path = `M ${fromX} ${fromY} C ${fromX} ${archY}, ${toX} ${archY}, ${toX} ${toY}`;
        positionedEdges.push({
          id: edgeId,
          edge,
          kind,
          path,
          labelX: roundCoord(fromPos.x + fromPos.width * 0.5),
          labelY: roundCoord(fromPos.y - SELF_LOOP_ARCH + 6),
          fromX,
          fromY,
          toX,
          toY,
        });
      } else {
        const lane = fromPos.unreachable ? unreachableBackLane++ : reachableBackLane++;
        const baseY = fromPos.unreachable ? unreachableBottomY + 34 : reachableBackBaseY;
        const laneY = roundCoord(baseY + lane * LANE_SPACING);
        const stub = 18 + (lane % 3) * 8;
        const fromX = roundCoord(fromPos.x + fromPos.width);
        const fromY = roundCoord(fromPos.y + fromPos.height * 0.72);
        const toX = roundCoord(fromPos.x - 2);
        const toY = roundCoord(fromPos.y + fromPos.height * 0.72);
        const rightX = roundCoord(fromPos.x + fromPos.width + stub);
        const leftX = roundCoord(fromPos.x - stub);
        const path = roundedOrthogonalPath([
          [fromX, fromY],
          [rightX, fromY],
          [rightX, laneY],
          [leftX, laneY],
          [leftX, toY],
          [toX, toY],
        ]);
        positionedEdges.push({
          id: edgeId,
          edge,
          kind,
          path,
          labelX: roundCoord((leftX + rightX) / 2),
          labelY: laneY,
          fromX,
          fromY,
          toX,
          toY,
        });
      }
      continue;
    }

    if (kind === 'back') {
      const inUnreachable = fromPos.unreachable || toPos.unreachable;
      const lane = inUnreachable ? unreachableBackLane++ : reachableBackLane++;
      const baseY = inUnreachable ? unreachableBottomY + 34 : reachableBackBaseY;
      const laneY = roundCoord(baseY + lane * LANE_SPACING);
      const stub = 18 + (lane % 3) * 8;
      const fromX = roundCoord(fromPos.x + fromPos.width);
      const fromY = roundCoord(fromPos.y + fromPos.height * 0.72);
      const toX = roundCoord(toPos.x - 2);
      const toY = roundCoord(toPos.y + toPos.height * 0.72);
      const corridorRight = roundCoord(fromPos.x + fromPos.width + stub);
      const corridorLeft = roundCoord(toPos.x - stub);
      const path = roundedOrthogonalPath([
        [fromX, fromY],
        [corridorRight, fromY],
        [corridorRight, laneY],
        [corridorLeft, laneY],
        [corridorLeft, toY],
        [toX, toY],
      ]);
      positionedEdges.push({
        id: edgeId,
        edge,
        kind,
        path,
        labelX: roundCoord((corridorRight + corridorLeft) / 2),
        labelY: laneY,
        fromX,
        fromY,
        toX,
        toY,
      });
      continue;
    }

    if (topBypassIndices.has(index)) {
      const lane = topBypassLane++;
      const laneY = roundCoord(padding + 14 + lane * LANE_SPACING);
      const stub = 18 + (lane % 3) * 8;
      const fromX = roundCoord(fromPos.x + fromPos.width);
      const fromY = roundCoord(fromPos.y + fromPos.height * 0.28);
      const toX = roundCoord(toPos.x - 2);
      const toY = roundCoord(toPos.y + toPos.height * 0.28);
      const corridorRight = roundCoord(fromPos.x + fromPos.width + stub);
      const corridorLeft = roundCoord(toPos.x - stub);
      const path = roundedOrthogonalPath([
        [fromX, fromY],
        [corridorRight, fromY],
        [corridorRight, laneY],
        [corridorLeft, laneY],
        [corridorLeft, toY],
        [toX, toY],
      ]);
      positionedEdges.push({
        id: edgeId,
        edge,
        kind,
        path,
        labelX: roundCoord((corridorRight + corridorLeft) / 2),
        labelY: laneY,
        fromX,
        fromY,
        toX,
        toY,
      });
      continue;
    }

    // Standard left-to-right smooth Bezier connector.
    const fromX = roundCoord(fromPos.x + fromPos.width);
    const fromY = roundCoord(exitPortY.get(index) ?? fromPos.y + fromPos.height / 2);
    const toX = roundCoord(toPos.x - 2);
    const toY = roundCoord(entryPortY.get(index) ?? toPos.y + toPos.height / 2);

    const pair = parallelGroups.get(`${edge.from}->${edge.to}`) ?? [index];
    const pairIdx = pair.indexOf(index);
    const parallelShift = pair.length > 1 ? (pairIdx - (pair.length - 1) / 2) * 26 : 0;

    const dx = Math.max(36, (toX - fromX) * 0.5);
    const cx1 = roundCoord(fromX + dx);
    const cy1 = roundCoord(fromY + parallelShift);
    const cx2 = roundCoord(toX - dx);
    const cy2 = roundCoord(toY + parallelShift);
    const path = `M ${fromX} ${fromY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${toX} ${toY}`;

    const labelX = roundCoord(0.125 * fromX + 0.375 * cx1 + 0.375 * cx2 + 0.125 * toX);
    const labelY = roundCoord(0.125 * fromY + 0.375 * cy1 + 0.375 * cy2 + 0.125 * toY);

    positionedEdges.push({
      id: edgeId,
      edge,
      kind,
      path,
      labelX,
      labelY,
      fromX,
      fromY,
      toX,
      toY,
    });
  }

  // Lightly separate any labelled forward edge pills that share almost the same anchor.
  const placedLabels: { x: number; y: number }[] = [];
  for (const pe of positionedEdges) {
    if (!pe.edge.label?.trim()) continue;
    let tries = 0;
    while (
      tries < 4 &&
      placedLabels.some((prev) => Math.abs(prev.x - pe.labelX) < 84 && Math.abs(prev.y - pe.labelY) < 22)
    ) {
      pe.labelY = roundCoord(pe.labelY + (tries % 2 === 0 ? 22 : -22 * (tries + 1)));
      tries++;
    }
    placedLabels.push({ x: pe.labelX, y: pe.labelY });
  }

  // Calculate total canvas bounds encompassing all cards, routed lanes, and label pills.
  let maxX = Math.max(...allPositioned.map((p) => p.x + p.width)) + (needsRightChannel ? 28 : 0);
  let maxY = Math.max(
    afterReachableY,
    unreachableBottomY + (unreachableBackLane > 0 ? 34 + (unreachableBackLane - 1) * LANE_SPACING + 22 : 0),
  );

  for (const pe of positionedEdges) {
    maxX = Math.max(maxX, pe.fromX + 24, pe.toX + 24, pe.labelX + 56);
    maxY = Math.max(maxY, pe.labelY + 18);
  }

  return {
    nodes: allPositioned,
    edges: positionedEdges,
    width: Math.ceil(maxX + padding),
    height: Math.ceil(maxY + padding),
    layerCount: reachableSub ? reachableSub.layers.length : 0,
    unreachableCount: unreachablePositioned.length,
    unreachableBandY,
  };
}

export interface FlowDiagramProps {
  /** Required accessible name for the diagram region (for example "Support chat script"). */
  label: string;
  /** Nodes drawn as selectable cards. */
  nodes: readonly FlowNode[];
  /** Directed connectors drawn between node ids. */
  edges: readonly FlowEdge[];
  /** Id of the entry node placed in layer 0. Defaults to the first root node when omitted. */
  start?: string;
  /** Id of the currently selected node, if any. */
  selected?: string | null;
  /** Called when a user selects a node card via click or keyboard. */
  onSelect?: (id: string) => void;
  /** Optional layout spacing overrides forwarded to `layoutFlow`. */
  layoutOptions?: FlowLayoutOptions;
  /** Text shown when `nodes` is empty. */
  emptyLabel?: string;
  /** Pill text used to mark the starting node (default "Start"). */
  startLabel?: string;
  /** Heading and pill text used for unreachable nodes (default "Unreachable"). */
  unreachableLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Draws a directed flow of steps as selectable Canopy cards joined by labelled arrows.
 *
 * Uses pure left-to-right layered layout (`layoutFlow`), real `<button>` cards with WCAG 2.5.3
 * compliant accessible names, token-backed `--cn-*` styling, and self-contained horizontal scrolling.
 */
export function FlowDiagram({
  label,
  nodes,
  edges,
  start,
  selected = null,
  onSelect,
  layoutOptions,
  emptyLabel = 'No steps yet.',
  startLabel = 'Start',
  unreachableLabel = 'Unreachable',
  className,
  style,
}: FlowDiagramProps) {
  const reactId = useId();
  const markerPrefix = `cn-flow-arrow-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const forwardMarkerId = `${markerPrefix}-fwd`;
  const backMarkerId = `${markerPrefix}-back`;
  const accentMarkerId = `${markerPrefix}-accent`;

  const layout = useMemo(
    () => layoutFlow(nodes, edges, start, layoutOptions),
    [nodes, edges, start, layoutOptions],
  );

  const titleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of layout.nodes) map.set(item.node.id, item.node.title);
    return map;
  }, [layout.nodes]);

  const effectiveStart = start !== undefined
    ? start
    : layout.nodes.find((item) => !item.unreachable && item.layer === 0)?.node.id;

  if (layout.nodes.length === 0) {
    return (
      <div className={cx('cn-flow', className)} role="region" aria-label={label} style={style}>
        <div className="cn-flow-empty">{emptyLabel}</div>
      </div>
    );
  }

  return (
    <div className={cx('cn-flow', className)} role="region" aria-label={label} style={style}>
      <div
        className="cn-flow-canvas"
        style={{ width: `${layout.width}px`, height: `${layout.height}px` }}
      >
        {layout.unreachableBandY !== null ? (
          <div
            className="cn-flow-band"
            style={{ top: `${layout.unreachableBandY}px` }}
            aria-hidden="true"
          >
            <span className="cn-flow-band-label">{unreachableLabel}</span>
          </div>
        ) : null}

        <svg
          className="cn-flow-edges"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          aria-hidden="true"
        >
          <defs>
            <marker
              id={forwardMarkerId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 0 1 L 8 4 L 0 7 Z" className="cn-flow-arrowhead" />
            </marker>
            <marker
              id={backMarkerId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 0 1 L 8 4 L 0 7 Z" className="cn-flow-arrowhead cn-flow-arrowhead-back" />
            </marker>
            <marker
              id={accentMarkerId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 0 1 L 8 4 L 0 7 Z" className="cn-flow-arrowhead cn-flow-arrowhead-active" />
            </marker>
          </defs>
          {layout.edges.map((item) => {
            const isRelatedToSelected =
              selected !== null &&
              (item.edge.from === selected || item.edge.to === selected);
            const isLoop = item.kind === 'back' || item.kind === 'self';
            const markerId = isRelatedToSelected
              ? accentMarkerId
              : isLoop
                ? backMarkerId
                : forwardMarkerId;
            return (
              <path
                key={item.id}
                d={item.path}
                className="cn-flow-edge"
                data-kind={item.kind}
                data-active={isRelatedToSelected ? 'true' : undefined}
                markerEnd={`url(#${markerId})`}
              />
            );
          })}
        </svg>

        {layout.edges.map((item) => {
          const edgeLabel = item.edge.label?.trim();
          if (!edgeLabel) return null;
          const isRelatedToSelected =
            selected !== null &&
            (item.edge.from === selected || item.edge.to === selected);
          const fromTitle = titleById.get(item.edge.from) ?? item.edge.from;
          const toTitle = titleById.get(item.edge.to) ?? item.edge.to;
          return (
            <span
              key={`label-${item.id}`}
              className="cn-flow-edge-label"
              data-kind={item.kind}
              data-active={isRelatedToSelected ? 'true' : undefined}
              style={{ left: `${item.labelX}px`, top: `${item.labelY}px` }}
            >
              <span className="cn-visually-hidden">{fromTitle} to {toTitle}: </span>
              {edgeLabel}
            </span>
          );
        })}

        {layout.nodes.map((item) => {
          const { node } = item;
          const isSelected = selected === node.id;
          const isStart = !item.unreachable && node.id === effectiveStart;
          const problems = cleanProblems(node.problems);
          const hasProblems = problems.length > 0;
          const visibleProblems = problems.slice(0, MAX_VISIBLE_PROBLEMS);
          const hiddenProblems = problems.slice(MAX_VISIBLE_PROBLEMS);
          const badge = node.badge?.trim();

          return (
            <button
              key={node.id}
              type="button"
              className="cn-flow-node"
              aria-pressed={isSelected}
              data-selected={isSelected ? 'true' : undefined}
              data-start={isStart ? 'true' : undefined}
              data-problem={hasProblems ? 'true' : undefined}
              data-unreachable={item.unreachable ? 'true' : undefined}
              style={{
                left: `${item.x}px`,
                top: `${item.y}px`,
                width: `${item.width}px`,
                height: `${item.height}px`,
              }}
              onClick={() => onSelect?.(node.id)}
              onFocus={(event) => {
                event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
              }}
            >
              {isStart || item.unreachable || badge ? (
                <span className="cn-flow-node-meta">
                  {isStart ? (
                    <span className="cn-flow-pill cn-flow-pill-start">{startLabel}</span>
                  ) : null}
                  {item.unreachable ? (
                    <span className="cn-flow-pill cn-flow-pill-muted">{unreachableLabel}</span>
                  ) : null}
                  {badge ? <span className="cn-flow-pill">{badge}</span> : null}
                </span>
              ) : null}
              <span className="cn-flow-node-title">{node.title}</span>
              {node.body?.trim() ? (
                <span className="cn-flow-node-body">{node.body.trim()}</span>
              ) : null}
              {hasProblems ? (
                <span className="cn-flow-node-problems">
                  <span className="cn-visually-hidden">
                    {problems.length === 1 ? '1 problem: ' : `${problems.length} problems: `}
                  </span>
                  {visibleProblems.map((problem, idx) => (
                    <span key={idx} className="cn-flow-problem-item">
                      <svg
                        className="cn-flow-problem-icon"
                        viewBox="0 0 16 16"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="8" cy="8" r="6.25" />
                        <path d="M8 5v3.5" />
                        <circle cx="8" cy="11.2" r="0.6" fill="currentColor" stroke="none" />
                      </svg>
                      <span className="cn-flow-problem-text">{problem}</span>
                    </span>
                  ))}
                  {hiddenProblems.length > 0 ? (
                    <>
                      <span className="cn-flow-problem-more" aria-hidden="true">
                        +{hiddenProblems.length} more
                      </span>
                      <span className="cn-visually-hidden">
                        {`; ${hiddenProblems.join('; ')}`}
                      </span>
                    </>
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
