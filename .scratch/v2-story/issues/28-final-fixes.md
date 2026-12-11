# 28: Final fixes before shipping (branch v2-round2)

Ten small changes, one commit each (see `git log`): door caption only while the door opens, shorter "come closer" arrow, book description, game story captions (shown once, typewriter, mixed type), shelf photo captions and smaller gallery photos, the CEDT frame sentence, the readable sticky note in scene 4, a soft circle reveal after the lamp, `/skip` renamed to `/details` with a redirect, and a particle transition before `/details`.

- [x] Tests added for each (see `__tests__/`): `story-captions`, `shelf-captions`, `shelf-logo-text`, `scene-four-note`, `scene-six-reveal`, `details-route`, `leave-transition`, and additions to the story shell, book, gallery and strict mode dialog tests.
- [x] Release notes and the things only a human can check are in `docs/RELEASE-v2.md`.
- Open points for the Owner: no text exists for the eyes-opening part of scene 1; the third school photo is a beach but its caption says "inside the CRU grounds"; pushing on past the end of scene 6 (not just reaching it) starts the way out, because the contact form is at the end.
