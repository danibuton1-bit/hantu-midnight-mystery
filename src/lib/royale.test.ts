import { describe, expect, it } from 'vitest';
import { BANNERS, redemptionCost, spinCost } from './royale';

describe('Royale rules', () => {
  it('charges diamonds for a single spin', () => expect(spinCost(1)).toBe(9));
  it('charges discounted diamonds for five spins', () => expect(spinCost(5)).toBe(39));
  it('redeems a frame for 100 banner tokens', () => expect(redemptionCost('frame')).toBe(100));
  it('guarantees a character for 200 banner tokens', () => expect(redemptionCost('character')).toBe(200));
  it('keeps all three prepared characters in separate banners', () => expect(BANNERS.map(b => b.id)).toEqual(['alker', 'qilay', 'safa']));
});