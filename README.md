# BCS Nexus

[Try the study app](https://ejajmahmud.github.io/bcs-nexus/) · বাংলা পাঠ, বিষয়ভিত্তিক অনুশীলন ও ব্যাখ্যা

**Papers opens 5,350 transcribed MCQs from BCS 10–50.** The site retrieves the pinned question file directly from the [community source](https://github.com/SangbitDas/bcs-dataset) and checks its SHA-256 before opening it. Select Save figures offline to cache 799 question and solution diagrams. Adapted sets are a separate practice mode.

The app includes original Bangla study notes, practice adapted from past BCS topics, a 1–1,095 day plan, daily streaks, completion badges, a revision schedule, local drafts and mistake review. In **Papers**, search by cycle number in Bangla or English. The practice questions use rewritten wording and choices. They are separate from any privately sourced archive. Editorial answers still require official-key review.

## BCS 365 and the offline archive

Choose **Study plan** for the year, or the cover on Home to open the first unfinished day. Each day includes a reading and 14–15 past questions once the full bank is installed. The 409 reading assignments draw on 100 lessons, 220 adapted exercises and 89 written solutions or outlines. The 52 optional weekly tests reuse that week's questions. Exam hall also has a timed mode for each of the 41 past sets. Practice timing is one minute per question. Unresolved keys stay out of scores.

The 51st special medical set has 200 prompts with Bangla explanations, 144 provisional scored answers and 56 held for review. Comparison and paper source details are available in the app. Dental coverage and official keys are incomplete.

**Papers → লিখিত ও পদসংশ্লিষ্ট প্রশ্নপত্র → Install study pack** accepts a local `.bcspack` on the study site. The importer checks the complete file before caching the bank, 799 figures and 248 pages from 83 written papers, 15 technical papers and one special set. The debug build includes these files directly. Browser storage is local to the browser profile and site. Removing site data clears downloads and study progress. The repository contains the reader, the inventory, source references and study notes. The original third-party page images and personal builds stay outside the repository.

## Practice studio

Use the [updated dashboard](https://ejajmahmud.github.io/bcs-nexus/study.html) to open the question bank, a subject, or a mixed set. Home search includes transcribed questions, lessons, adapted exercises and year numbers. Topic drills are keyword matches across the bank. Topics overlap.

* **Timed tests** draw 10, 25, 50, 100 or 200 questions from the eligible two-source pool. A subject test uses 10. You can revisit and change choices until time expires or you submit. Scores are for practice, one point per correct answer. The last test keeps a question-by-question review, and the last 20 scores are saved locally.
* **Flashcards** use the 100 lesson concepts and the explanations from 220 adapted exercises. Review intervals are 1, 3 and 7 days. The 320 cards reuse those materials.
* **Saved resources** brings past-paper bookmarks, adapted questions and your own lesson notes together.

The app packages Plus Jakarta Sans and Noto Sans Bengali locally. Their license files are included alongside the fonts.

Bangla typography uses **Li Shohid Shafkat Samir Unicode**, copyright 2024 Lipighor Font Foundry, shared here with project-owner-confirmed permission. [Web font- lipighor.com](https://lipighor.com/). Separate font licenses apply.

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
