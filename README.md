# BCS Nexus

[Try the study app](https://ejajmahmud.github.io/bcs-nexus/) · বাংলা পাঠ, বিষয়ভিত্তিক অনুশীলন ও ব্যাখ্যা

**Papers opens 5,350 transcribed MCQs from BCS 10–50.** The site retrieves the pinned question file directly from the [community source](https://github.com/SangbitDas/bcs-dataset) and checks its SHA-256 before opening it. Select Save figures offline to cache 799 question and solution diagrams. Adapted sets are a separate practice mode.

The app includes original Bangla study notes, practice adapted from past BCS topics, a 1–1,095 day plan, daily streaks, completion badges, a revision schedule, local drafts and mistake review. In **Papers**, search by cycle number in Bangla or English. The practice questions use rewritten wording and choices. They are separate from any privately sourced archive. Editorial answers still require official-key review.

## Offline use

The [exam inventory](docs/coverage.csv) shows scoring and answer-review counts for each collected sitting. The library now has 100 lessons in 12 categories, including written responses and viva practice. Two of the new lessons draw on [article 7 of the Constitution](https://bdlaws.minlaw.gov.bd/act-367/section-24555.html) and [article 18 of the UN Charter](https://legal.un.org/repertory/art18.shtml).

Wait for App cached and the question count, then tap Save figures offline and wait for the completion message. Add it to your home screen from a supported browser. Browser storage keeps bookmarks and notes local to this origin. Clearing site data removes them. The app sends no study answers to a server. GitHub Pages serves the static files.

## Build

Open this Gradle project in Android Studio with SDK 36 and use JDK 17 or newer. The Android app packages the same assets and requests no Internet permission. Run the following from the repository root.

```sh
node tests/check.cjs
node tools/site.cjs  # core-only build
./gradlew :app:assembleRelease
```

The unsigned release APK is built from the public content. App signing is up to the builder. A research-only debug variant can carry a separate local question pack. The public study preview uses the source publisher’s hosted archive directly. The repository excludes the raw research bundle and local progress. The study pack is intended for personal, non-commercial research. See the Credits screen for attribution and data terms. Use the release variant for the public pack.

The Learn tab contains subject notes and practice prompts for written and oral preparation. Coverage is partial. Check the applicable [BPSC notice](https://bpsc.gov.bd/) for the rules for your specific sitting.

Interface icons by [Lucide](app/src/main/assets/LUCIDE-LICENSE.txt). BCS Nexus is an independent study project.

### Research build

The production study preview is generated using the local debug inventory and SHA-256 of the pinned source JSON. It includes the index, offline controls, supplements and key comparison results. The full third-party question file and image files are read from their original public host. A browser fetches the full pinned 5,350-question study set directly, checks its digest and caches it. Choose Save figures offline to store the 799 additional figures. Removal or replacement of the upstream file can prevent a fresh installation. The independent practice mode works without it. The source bank and independent editorial answer lists are not official BPSC answer keys.

## Preparation goals

Tap the streak or Preparation target on Home to choose 1–1,095 days or an end date. An answer or completed lesson counts once per local day. A skipped reveal is excluded. The plan divides remaining unique study items by the days left, rounding up. Progress shows completion awards for reading, 7 and 30-day streaks and each exam set. Scores and completion are separate.
