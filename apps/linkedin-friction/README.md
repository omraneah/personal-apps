# LinkedIn Friction

Chrome extension (Manifest V3) that adds friction to LinkedIn on the laptop. Not deployed — load it locally.

## What it does

- **Countdown on open.** Full-screen 15-second countdown before any LinkedIn visit shows, with a present-moment message and a **Leave** button. Ticks only while the tab is visible.
- **Check-in every minute.** Every 60 seconds of visible time: "Are you sure you want to stay here?" with minutes spent — **Leave** or **Stay**. Switching tabs pauses the clock.
- **Fresh visit resets.** Away from LinkedIn in this tab for more than 30 seconds (navigated away, reloaded later): countdown again, clock back to zero.
- **Sign-out on close.** When the last LinkedIn tab closes, LinkedIn cookies and storage are cleared: signed out, no remembered "Welcome back" profile.

Wording and timings: constants at the top of `content.js`.

## Install

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. **Load unpacked** → select this folder (`personal-apps/apps/linkedin-friction`).

Pull + click the reload icon on the extension card to pick up changes.

## Manual Chrome settings

- Delete the saved LinkedIn password at `chrome://password-manager/passwords`; click **Never** when Chrome offers to save it again.
- If a Google "Sign in as…" prompt appears on LinkedIn, block `linkedin.com` at `chrome://settings/content/federatedIdentityApi`.

## Known gaps

- A LinkedIn tab left open skips the countdown on return.
- Navigating away from LinkedIn in the same tab does not sign out; only closing the last LinkedIn tab does.
- Desktop Chrome only — the LinkedIn mobile app is out of scope.
