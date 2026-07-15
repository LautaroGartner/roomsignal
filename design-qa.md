# Room Signal mobile density QA

- Source visual truth: `/Users/lautarogartner/.codex/generated_images/019f5845-36bf-7d20-9c74-f7d081545a14/exec-dde9a675-d39e-41fc-ad7a-2473b61eb729.png`
- Real-device failure evidence: `/Users/lautarogartner/Downloads/IMG_3587.PNG`, `/Users/lautarogartner/Downloads/IMG_3588.PNG`, `/Users/lautarogartner/Downloads/IMG_3589.PNG`, `/Users/lautarogartner/Downloads/IMG_3590.PNG`
- Implementation screenshots: `/tmp/roomsignal-mobile-signal.png`, `/tmp/roomsignal-safari-visible-viewport.png`, `/tmp/roomsignal-mobile-people.png`, `/tmp/roomsignal-mobile-messages.png`, `/tmp/roomsignal-mobile-thread.png`, `/tmp/roomsignal-mobile-profile.png`, `/tmp/roomsignal-safari-profile-bottom.png`
- Full-view comparison: `/tmp/roomsignal-design-comparison.png`
- Viewports: 390 × 844; 390 × 556 reduced-height Safari approximation; 1280 × 800 desktop regression check
- State: live event, populated signal and people screens, empty and populated messages, sent thread message, profile top and scrolled bottom

## Full-view comparison evidence

The normalized reference and 390 × 844 implementation were opened together in `/tmp/roomsignal-design-comparison.png`. The implementation preserves the reference hierarchy, dark palette, fixed four-tab navigation, one prioritized person, match context, offer/need context, and primary message action. The implementation is intentionally denser so the primary action remains visible when Safari exposes only about 556 CSS pixels of page height.

## Focused-region comparison evidence

`/tmp/roomsignal-safari-visible-viewport.png` is the focused above-the-fold comparison for the failure visible in `IMG_3587.PNG`: at 390 × 556 the Message control, See everyone affordance, and fixed navigation are all visible without overlap. `/tmp/roomsignal-safari-profile-bottom.png` confirms the recovery form can scroll completely above the fixed navigation.

## Required fidelity surfaces

- Fonts and typography: Geist and Geist Mono remain consistent with the product. Mobile display type is reduced to 25px with tighter line height; labels retain readable weights and no primary copy clips.
- Spacing and layout rhythm: repeated event summary removed; header is 54px, navigation 62px, card spacing compressed, and controls retain at least 44px height. No horizontal overflow was observed.
- Colors and tokens: existing black, graphite, blue, mint, muted text, and border tokens are preserved. Contrast remains consistent with the source.
- Image quality and assets: no raster imagery is required. The existing Room Signal brand mark is preserved, and interface icons continue to use the project's Lucide library.
- Copy and content: event, person, offer, need, availability, message, empty-state, and session copy are intact. A neutral `Suggested`/`New signal` label replaces the misleading fallback `50 match` value.

## Comparison history

### Pass 1 — blocked

- P1: `IMG_3587.PNG` placed the Message action below the visible Safari area and behind the fixed navigation.
- P2: Signal repeated the event name and used oversized typography, consuming the first viewport.
- P2: `IMG_3590.PNG` left the profile recovery controls behind the navigation until substantial scrolling.
- P2: the no-conversation Messages state had no explanation.

Fixes: removed the repeated event summary; compacted the mobile header, headings, signal card, lists, profile fields, and navigation; added safe-area-aware document clearance; converted offer/need to a compact two-column block; added an empty Messages state; refreshed the service worker cache immediately.

### Pass 2 — passed

- At 390 × 556, Message and See everyone render above navigation.
- At 390 × 844, Signal, People, Messages, thread, and profile screens fit without horizontal clipping.
- Profile recovery fields scroll fully clear of navigation.
- A conversation was opened from People and a message was sent; the thread and list preview updated.
- Browser console contained zero errors and zero warnings.
- Desktop at 1280 × 800 retained the existing desktop layout.

## Intentional deviations / P3 follow-up

- The reference's inert `Meet now` button remains omitted; the working Message action is the single primary CTA.
- Offer and Looking for are side-by-side on phones to protect the visible primary action under expanded Safari browser chrome.

final result: passed
