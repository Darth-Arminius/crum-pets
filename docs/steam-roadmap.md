# Crum Pets: the road to Steam

A planning note for taking Crum Pets from a cosy web gift into a proper
store release. The decisions below are agreed; the dates are not. This
file is deliberately public-safe: no company names, tax details or
banking specifics live here, only the product and technical plan.

## Vision

- A couple of quid, cosy pet care game on Steam, for Windows and Linux,
  playable on Steam Deck.
- The free web version stays free, shared on itch.io as the launchpad
  and the hype funnel.
- The Steam version is the full, feature-rich game.
- Mobile app stores stay parked. We revisit only if demand gets loud
  after Steam, and otherwise it stays parked for good.

## Decisions

1. **Desktop wrapper: Electron.** Keeps the TypeScript and Phaser engine
   exactly as it is; electron-builder produces the Windows installer and
   the Linux build from the same codebase. Tauri was considered and
   passed over for now: its Linux WebKitGTK layer is a WebGL gamble we
   do not need to take.
2. **Native Linux build, not Proton-only.** The Steam Deck runs the
   native build directly. Proton stays as the safety net for the Windows
   build, but nothing depends on it.
3. **Steam Deck Verified is a goal, not a blocker.** The game is mouse
   and touch today; adding a gamepad layer (stick moves the cursor,
   buttons click) lands once the game is feature complete. The Verified
   badge is worth it for the couch crowd, so it is a real milestone,
   just a later one.
4. **Free slice on the web, full game on Steam.** itch.io hosts the free
   version for hype and followers, and the existing CRUM1 save codes are
   the bridge from the free game into the paid one. The feature-rich
   version is cordoned off as the paid full game.
5. **Asset provenance audit before any store form.** Every sprite, font,
   sound and music track must be original, commissioned, or genuinely
   licence-free with the paperwork to prove it. This is a gate on the
   whole plan, not a nice-to-have.
6. **Mobile stays parked** until after Steam, and only if the demand
   earns it.

## Business and legal (summary, details kept private)

- We trade under an existing UK limited company. A studio name for the
  store page may be adopted; the question is open.
- Valve acts as merchant of record on Steam: they collect and remit VAT
  and sales tax in most territories, and pay us a royalty, which the
  company files corporation tax on.
- Steamworks costs $100 per game, recouped once the game earns $1,000.
  The tax interview and bank details are handled in the account, not in
  this repo.
- Age rating through Valve's IARC and PEGI questionnaire: PEGI 3 and
  ESRB E are the expected landing, free and quick.
- A trademark search for the game name before store pages go live;
  registration is optional early on.
- Privacy policy: the game collects nothing and keeps everything on the
  player's machine, which makes the policy and the GDPR story trivial.
- Refunds follow Steam's two-hour, fourteen-day window; a game this
  size should see a near-zero refund rate.

## Release checklist (when the day comes)

### Technical

- [ ] Electron shell: window size, save folder, quit behaviour, single
      instance.
- [ ] Save migration audit: localStorage into the app data folder, plus
      the CRUM1 code import path for web players.
- [ ] Windows installer and Linux build from a tagged build script.
- [ ] Gamepad input layer for the Verified badge (later milestone).
- [ ] Optional Steamworks extras: achievements, cloud saves, rich
      presence.
- [ ] Decide repo privacy and where the free web build deploys from:
      GitHub Pages needs a paid plan for private repos, so the free
      build may ship from a separate public repo or from itch.io.

### Store

- [ ] Asset provenance audit complete and filed.
- [ ] Steam page live two to three months before launch: capsule art,
      trailer, screenshots.
- [ ] IARC and PEGI questionnaire.
- [ ] Privacy policy page.
- [ ] Pricing in the £4.99 to £7.99 band, with regional pricing.
- [ ] Launch discount, and a decision on a Steam Next Fest demo.

### Marketing

- [ ] itch.io free version, with followers and the save-code bridge.
- [ ] Cosy community outreach: r/playmygame, cosy-game curators, small
      streamers.
- [ ] The origin story: a Christmas gift that grew up. It sells itself.

## Open questions

- Studio name on the store page, or the company name?
- Which features are the Steam-exclusive bells and whistles:
  achievements, cloud saves, Pupcakes tycoon depth?
- Does the free web version cap at a slice, or stay the whole early
  game?