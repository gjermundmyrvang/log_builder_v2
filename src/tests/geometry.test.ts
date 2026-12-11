import { describe, expect, it } from 'vitest';
import { makeExample } from '../lib/example';
import { resolveLogs } from '../lib/geometry';
import type { LogSpec, Material, Project } from '../types';

const material: Material = { widthMm: 40, heightMm: 40, pricePerMetre: 10 };
const fixed = (mm: number) => ({ kind: 'fixed' as const, mm });
const project = (logs: LogSpec[]): Project => ({ material, parameters: [], logs });

const base: LogSpec = { id: 'a', length: fixed(1000), dir: '+x', attach: null };

describe('attachment', () => {
  it('starts a child on the parent surface, not inside it', () => {
    const child: LogSpec = { id: 'b', length: fixed(500), dir: '+y', attach: { parentId: 'a', position: 0.5 } };
    const v = resolveLogs(project([base, child]));
    expect(v.ok).toBe(true);
    expect(v.resolved[1].min[1]).toBeCloseTo(40); // top face of the base log
  });

  it('keeps a start-attached child flush with the parent end', () => {
    const child: LogSpec = { id: 'b', length: fixed(500), dir: '+y', attach: { parentId: 'a', position: 0 } };
    const v = resolveLogs(project([base, child]));
    expect(v.resolved[1].min[0]).toBeCloseTo(0);
  });

  it('allows going backwards from the start of a log', () => {
    const back: LogSpec = { id: 'b', length: fixed(300), dir: '-x', attach: { parentId: 'a', position: 0 } };
    expect(resolveLogs(project([base, back])).ok).toBe(true);
  });
});

describe('overlap rules', () => {
  it('rejects a child that grows into its parent', () => {
    const inward: LogSpec = { id: 'b', length: fixed(300), dir: '+x', attach: { parentId: 'a', position: 0 } };
    expect(resolveLogs(project([base, inward])).ok).toBe(false);
  });

  it('rejects two logs on the same spot', () => {
    const one: LogSpec = { id: 'b', length: fixed(500), dir: '+y', attach: { parentId: 'a', position: 0.5 } };
    const two: LogSpec = { id: 'c', length: fixed(400), dir: '+y', attach: { parentId: 'a', position: 0.5 } };
    const v = resolveLogs(project([base, one, two]));
    expect(v.errors['c']).toMatch(/Overlaps Log 2/);
  });

  it('rejects logs below the ground', () => {
    const down: LogSpec = { id: 'b', length: fixed(300), dir: '-y', attach: { parentId: 'a', position: 0.5 } };
    expect(resolveLogs(project([base, down])).errors['b']).toMatch(/ground/);
  });

  it('lets faces touch', () => {
    const end: LogSpec = { id: 'b', length: fixed(500), dir: '+x', attach: { parentId: 'a', position: 1 } };
    expect(resolveLogs(project([base, end])).ok).toBe(true);
  });
});

describe('example project', () => {
  it('is valid and the top beam fits exactly between the posts', () => {
    const ex = makeExample(material);
    const v = resolveLogs({ material, ...ex });
    expect(v.ok).toBe(true);
    expect(v.resolved).toHaveLength(4);
  });

  it('rejects a parameter change that would cause an overlap', () => {
    const ex = makeExample(material);
    const longer = ex.parameters.map((p) => (p.name === 'between' ? { ...p, valueMm: p.valueMm + 50 } : p));
    expect(resolveLogs({ material, parameters: longer, logs: ex.logs }).ok).toBe(false);
  });
});
