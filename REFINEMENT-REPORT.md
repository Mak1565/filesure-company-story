# Financial storytelling refinements

## Changes

- The overview now derives a short narrative from unflagged accounts, covering losses, profitability, recovery and historical highs where supported. It identifies missing and flagged years.
- Annual milestones now include valid revenue changes and reported profit transitions. Comparisons remain withheld across gaps and flagged periods.
- Both charts retain their original scales. Labels identify missing accounts and review periods, and the review notice shows the flagged values as reported. Keyboard tooltips expose the same information.
- A compact overview summary links the resolved and unresolved counts to the relevant expandable findings.
- Navigation now accounts for the sticky header and the page bottom. Mobile year labels stagger when adjacent labels would overlap.

## Verification

| Check | Result |
| --- | --- |
| Vitest | 74 passed |
| Playwright | 19 passed |
| TypeScript and production build | Passed |
| Independent Python audit | Passed |
| Responsive checks | 360, 390, 768, 1024 and 1440 px passed |
| Visual inspection | Desktop and mobile screenshots reviewed |
| Console and overflow checks | Passed at all five widths |
| Dataset SHA-256 | Both copies unchanged |

The checksum remains `ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c`.

## Issues corrected

The scroll-spy threshold initially missed sections positioned below the sticky header. The threshold now matches the scroll offset, with explicit handling at the page bottom. Visual inspection also revealed overlapping mobile year labels, which now use staggered positions. Tests cover navigation, direct finding links and keyboard chart tooltips.

The approved source ambiguities remain unresolved. No public deployment or submission was made.
