# Oud

Learn the oud by sight and by ear, at **portfolio.boringsystems.app/oud**. Client-only: no backend, no sign-in; settings persist in `localStorage`.

## What it does

| Section | What you get |
|---|---|
| **The oud** | The whole instrument drawn to typical proportions, parts named, left and right hands placed, every first-position note on the neck. Tap a string to hear it open; the close-up neck below names every spot with its finger. |
| **Neck & maqamat** | Neck map drawn to string physics, 6 courses in Arabic tuning (Do Sol Ré La Fa Do). Pick a maqam (Ajam, Nahawand, Hijaz, Bayati, Rast) to see every note in first position, coloured by lower jins / ghammaz / upper jins. Click any spot to hear it. An anatomy bar spaces one octave by real distance, with intervals in tones. |
| **Play along** | 9 lessons: Foundations → Scales → Phrases. Three modes (Listen, Play along, Solo), tempo, loop, click or Maqsum backing, count-in. A scrolling lane and the neck show the current and next note with course, finger and risha stroke. |
| **Rhythm** | 5 iqa'at (Maqsum, Baladi, Saidi, Malfuf, Samai Thaqil) as a rotating cycle and a counting grid, plus Dum/Tak pads (keys D and T). |
| **Theory** | Side panel that follows the current view: reading the neck, the selected maqam, the 8 common ajnas, risha basics, dum/tak, a glossary. |

Header toggles: note names (Do Ré Mi / C D E), flip the neck (bass on top by default, as the oud is held), show or hide theory, language (English / Arabic). Space plays and stops.

A small whole-oud drawing sits beside the maqam heading and the play-along "now" card: the sounding string glows from the finger to the bridge, the finger that presses it lights up, and the risha shows the stroke.

## Arabic

- The switch turns the page right to left and every word Arabic, note names included (دو ري مي…, with drawn accidentals on the reading side).
- Pictures of the instrument and of time keep their direction in both languages: neck, whole-oud drawing, anatomy bar, play-along lane, rhythm grid. Lists and text follow the language.
- Copy sits next to the component that shows it, as a `TEXT = { en, ar }` table read with `useText`; data carries `Localized` pairs (`_lib/i18n.ts`).
- Arabic text uses IBM Plex Sans Arabic (loaded only when shown), never letter-spaced; Amiri stays for display names.

## Where the code is

| Path | Holds |
|---|---|
| `app/oud/_lib/music.ts` | Notes, pitch, tuning, neck positions, finger suggestions |
| `app/oud/_lib/maqamat.ts` | Maqamat, ajnas, each note's role in its maqam |
| `app/oud/_lib/lessons.ts` | Lesson data and the `phrase("D3:1 E~3:.5 …")` reader |
| `app/oud/_lib/rhythms.ts` | Iqa'at |
| `app/oud/_lib/audio.ts` | Web Audio engine: Karplus–Strong oud (doubled courses), dum, tak, click |
| `app/oud/_lib/transport.ts` | Look-ahead scheduler on the audio clock |
| `app/oud/_lib/i18n.ts` | Locale, `Localized` text pairs, names in either language |
| `app/oud/_components/oud-figure.tsx` | The whole-oud drawing, labelled or compact, with hands |
| `app/oud/_components/` | UI: shell, oud view, neck, explorer, play-along, rhythm, theory |
| `app/oud/oud.css` | Tokens and the few custom styles; scanned separately from `globals.css` |

## Extending

- **Lesson:** append to `LESSONS` in `lessons.ts`. Notes use `phrase()`: `note:beats` tokens, `~` = half-flat, `-` = rest. Positions, fingers and strokes are derived.
- **Maqam:** append to `MAQAMAT` with ascending notes (and descending if different), the lower and upper jins, and the degree where the upper jins starts.
- **Iqa':** append to `IQAAT` with a `D T -` pattern and steps per beat.

## Known limits

- Quarter-tones are exactly halfway (24-tone equal temperament); real intonation varies by region and maqam.
- Finger numbers are first-position suggestions; a teacher may adjust them.
- Sound is synthesized: no recording or pitch detection of your own playing yet.
- Part names in Arabic (الأنف، الفرس، الملاوي…) vary by region; the drawing uses common ones.
