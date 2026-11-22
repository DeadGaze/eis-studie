import { groupFor, blockConditions } from './groups.js';
import { seedFor } from './random.js';
import { seededShuffle } from './shuffle.js';
import { PRACTICE_SCENE, PRACTICE_PER_POSITION } from './clips.js';

export const CLIPS_PER_BLOCK = 6;

/**
 * Build the full, deterministic session plan for one participant.
 *
 * @param {number} id       participant ID
 * @param {object[]} clips  typed clips from validateClips (must be ok)
 * @returns {{id: number, group: number, blocks: Array<{
 *   block: 1|2, position: 'R'|'L', satz: 'A'|'B', seed: number,
 *   practices: object[] (two in block 1, none in block 2), trials: object[]}>}}
 */
export function buildSessionPlan(id, clips) {
  const group = groupFor(id);

  const blocks = blockConditions(group).map(({ block, position, satz }) => {
    // The two practice clips run once, before block 1, in the position of block 1
    // (SPEC §2, 22.11.), always in the order uebung1, uebung2. Block 2 has none.
    let practices = [];
    if (block === 1) {
      practices = clips
        .filter((c) => c.szene === PRACTICE_SCENE && c.position === position)
        .sort((a, b) => (a.datei < b.datei ? -1 : 1));
      if (practices.length !== PRACTICE_PER_POSITION) {
        throw new Error(
          `Position ${position}: ${practices.length} Übungsclips, erwartet ${PRACTICE_PER_POSITION}`,
        );
      }
    }

    // Sort by scene so the row order in clips.csv cannot change the result.
    const blockClips = clips
      .filter((c) => c.satz === satz && c.position === position)
      .sort((a, b) => a.szene - b.szene);
    if (blockClips.length !== CLIPS_PER_BLOCK) {
      throw new Error(
        `Satz ${satz}, Position ${position}: ${blockClips.length} Clips, erwartet ${CLIPS_PER_BLOCK}`,
      );
    }

    const seed = seedFor(id, block);
    return {
      block,
      position,
      satz,
      seed,
      practices,
      trials: seededShuffle(blockClips, seed),
    };
  });

  return { id, group, blocks };
}
