# Pounce! Upstream PWA -> Native Mobile Sync Log

This file tracks which upstream commits from `mauriciogc/pounce` have been ported to the native Godot 4 mobile app in `mobile/`.

## Current Sync Target
- **Upstream Commit**: `11679d2` (`Tu gato y poses: la ficha de premio por pieza dice cómo se gana (aros del centro y nombre de la pieza) en vez de enseñar la pieza`)
- **PWA Root Status**: Synced cleanly via `git fetch upstream && git merge --ff-only upstream/main` (zero conflicts).

## Sync History
- `1772373` -> Initial Phase 1 baseline.
- `56c7743` -> Synced to PWA root; adapted TV bird channel (`tvOn`/`tvOff`), melting ice with fish (`ice`/`drip`), painted fragile box, wicker basket with folded towels, and Album/Wardrobe polish.
- `12f8fe1` -> Synced to PWA root; adapted `INTRO_EVERY = 3`.
- `c4194a8..11679d2` -> Synced 5 visual polish commits (painted skins for blankets, rug, bag, pot, chairs, balloon crate, nightstand, plates, bucket, chest, aquarium, toaster, train, vacuum, fan, jack-in-the-box, scratching post, and piece-unlock hint text).

## Porting Status
- **Phase 1 (Core Playable MVP)**: Complete
- **Phase 2 (All 28 Plain Furniture + 17 Living Pieces + Reactions & SFX)**: Complete (`mobile/scripts/props/props_catalog.gd`, `mobile/scripts/audio/sound_synth.gd`)
- **Phase 3 (Cover, Poses, 3D Album, 3D Wardrobe with 20 Coats & 18 Accessories, Expert Mode)**: Complete (`mobile/scripts/core/unlock.gd`, `mobile/scripts/cat/wardrobe.gd`, `mobile/scripts/game/cover_poses.gd`, `mobile/scripts/game/game_controller.gd`, `mobile/scripts/ui/game_ui.gd`)
