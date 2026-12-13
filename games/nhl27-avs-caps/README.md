# NHL 27: Avalanche vs. Capitals (Minecraft-logic loop) · Arcade Cabinet game #2

Unofficial fan concept. Speculative modeling only.

WSH @ COL (NHL game 2026020524) played as relational beats through Caitlyn's Dec 8 Minecraft-logic loop: Hopper → water stream → hopper-repeater sorter → storage boxes + super smelter → comparator / crafting block (working backwards) → back into the Hopper.

- `index.html`: the game (copied from the finished NHL 27 Minecraft-logic build; only the knowledge-window hookup changed).
- `data/avs-vs-caps-live.json`: the real NHL API data for the game (boxscore, play-by-play, season stats).

Inside the Oroboro World Arcade Cabinet (`window.Oroboro.arcade.play('nhl27-avs-caps')`, or 🕹 Arcade beside the World / Chat / Log tabs), the game uses the live World page itself (`window.parent`) as its knowledge window. Every beat goes through that page's own Ledger, Hopper, sorter, storage boxes, super smelter (selfAnswer), comparator and `Oroboro.strategy`, so no copy of the world is kept here. Opened on its own, it loads the same World page (`../../index.html`) in a hidden frame instead.
