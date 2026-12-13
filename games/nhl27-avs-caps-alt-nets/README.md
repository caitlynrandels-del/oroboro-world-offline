# NHL 27: Avalanche vs. Capitals · ALTERNATING NETS (Arcade Cabinet game #3)

Unofficial fan concept. Speculative modeling only.

Same Minecraft-logic game as `../nhl27-avs-caps/` (kept intact as "Fixed Ends"), but both teams and both goalies switch ends every period, matching the real game 2026020524 (WSH @ COL): the real play-by-play has homeTeamDefendingSide = right in P1, left in P2, right in P3, so COL defends the right net (+1) in P1/P3 and the left net (-1) in P2; WSH is always opposite. In OT the teams change ends again (left for COL).

- Each beat's Hopper rink-state item and each line item state which net each team/goalie is defending and attacking (and note the long-change end swap); a "rink ends" item drops into the Hopper at every period start.
- `LIVE.shots`: every shot on goal and goal as `{ period, clock, remaining, elapsedSec, team, shooter, goalie, goalieSide, isGoal, attackingSide, attackingNet, x, y }`. Ice x/y come from tonight's real shot coordinates (location pool only), normalized then oriented to the net the shooter attacks that period.
- `LIVE.ends`: per-period defending/attacking sides; `LIVE.playLog[].attSide`: attacking side of the team with the puck on each beat.
- Same cabinet bridge as the fixed-ends game (window.parent knowledge window inside the cabinet; ../../index.html when opened alone).
