# Rebuilding Gmail's web client in 72 hours

Round 1 entry for the [haX.baby Clone Hackathon](https://hax.baby/clone) by team All Stars: [Saud Satopay](https://github.com/SaudSatopay) and [Mohammed Kaif](https://github.com/smkaif392).

**[Read the dossier (PDF, 13 pages)](Clone-Hackathon-Round-1-Dossier.pdf)**

In Gmail almost everything can be taken back: an archive, a label, even a sent message. The plan builds undo first, then hangs every screen off it. The dossier covers layout, components, data model, the send workflow, twelve edge cases with their tests, and an hour-by-hour schedule.

## The undo model

[`ops.ts`](ops.ts) is the state model from pages 6 and 7. Every label or draft change is an operation with an inverse, and an operation records only what really changed. [`ops.test.ts`](ops.test.ts) checks three things:

- 500 random edit histories undo to their exact start and redo to their exact end.
- Undoing a bulk archive does not put mail back in the inbox if it was not there before.
- Every unsent message can still be sent or returned to draft, and a sent one is final.

Run it with Node 22.18 or later. There is nothing to install.

```
node --test ops.test.ts
```

This is a study, not a Gmail clone. The finale product is revealed on 3 January 2027 and will be built from scratch in its own repository.

## AI disclosure

Under our direction, Claude Code researched and drafted the dossier and this README, wrote the model and its tests, and modelled the illustrations in Blender.

Not affiliated with Google. Gmail's behaviour comes from Google's public help pages, listed on the last page of the dossier. No Google code or assets are used.
