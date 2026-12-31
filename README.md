# BCS Nexus

[Try the study app](https://ejajmahmud.github.io/bcs-nexus/) · বাংলা পাঠ, বিষয়ভিত্তিক অনুশীলন ও ব্যাখ্যা

**BCS 365** organizes study by exam, subject and date. It includes 5,350 transcribed preliminary questions, written papers, technical material and the 51st specialist medical and dental sections. Web and Android editions use the same study catalogue.

The app includes original Bangla study notes, practice adapted from past BCS topics, a 1–1,095 day plan, daily streaks, completion badges, a revision schedule, local drafts and mistake review. In **Papers**, search by cycle number in Bangla or English. The practice questions use rewritten wording and choices. They are separate from any privately sourced archive. Editorial answers still require official-key review.

## BCS 365 and the offline archive

The plan spreads the 5,350 preliminary questions over 365 days. There are 14–15 questions per day. The 41 historical test sets and 52 weekly revision tests draw on this bank. Separate practice pages cover written, technical and special papers. In **Papers**, the first MCQ set opens immediately. The **Written and technical** section displays the sources, status and answer confidence.

The archive currently includes 135 records, including 33 written archive transcripts and three additional specialty sets. Test years 31–34 have 33 added written transcriptions. Full coverage still depends on access to original exam papers and answer keys. The 51st medical set has 200 questions, the dental section 90 publicly available items, and the two 49th CSE and ICT sections have 96 questions each. They are practice copies with Bangla explanations. Some items remain ungraded. Official answer verification is incomplete. Items labelled as scans, transcriptions or solutions retain separate source links. The collection contains no guarantee of official approval.

**Offline access** starts automatically on the first online visit. There is no setup file to select. The study bank, questions, explanations, calendar, 799 figures and 269 paper pages load from the same site. Wait for the completion indicator that shows the number of papers and questions to confirm the browser has cached them. Interrupted downloads resume when you reconnect. Offline availability depends on the browser’s storage quota. The Android debug APK contains the complete archive.

## Practice studio

Use the [updated dashboard](https://ejajmahmud.github.io/bcs-nexus/study.html) to open the question bank, a subject, or a mixed set. Home search includes transcribed questions, lessons, adapted exercises and year numbers. Topic drills are keyword matches across the bank. Topics overlap.

* **Timed tests** draw 10, 25, 50, 100 or 200 questions from the eligible two-source pool. A subject test uses 10. You can revisit and change choices until time expires or you submit. Scores are for practice, one point per correct answer. The last test keeps a question-by-question review, and the last 20 scores are saved locally.
* **Flashcards** use the 100 lesson concepts and the explanations from 220 adapted exercises. Review intervals are 1, 3 and 7 days. The 320 cards reuse those materials.
* **Saved resources** brings past-paper bookmarks, adapted questions and your own lesson notes together.

The app packages Plus Jakarta Sans and Noto Sans Bengali locally. Their license files are included alongside the fonts.

Bangla typography uses **Li Shohid Shafkat Samir Unicode**, copyright 2024 Lipighor Font Foundry, shared here with project-owner-confirmed permission. [Web font- lipighor.com](https://lipighor.com/). Separate font licenses apply.

## Offline use

The [exam inventory](docs/coverage.csv) shows scoring and answer-review counts for each collected sitting. The library now has 100 lessons in 12 categories, including written responses and viva practice. Two of the new lessons draw on [article 7 of the Constitution](https://bdlaws.minlaw.gov.bd/act-367/section-24555.html) and [article 18 of the UN Charter](https://legal.un.org/repertory/art18.shtml).

Annual preparation includes collected prelim, written and subject-specific materials. Answer source attribution and uncertainty flags appear under each section. Set a preparation deadline under **Goals**. Check the year dashboard for progress. The app tracks individual practice answers and highlights unfinished units.

## Build

Open this Gradle project in Android Studio with SDK 36 and use JDK 17 or newer. The Android app packages the same assets and requests no Internet permission. Run the following from the repository root.

```sh
node tests/check.cjs
node tools/site.cjs --study  # include the study archive
./gradlew :app:assembleRelease
```

The linked site uses the archive and generated content manifest. Keep the source inputs and annotated sheets under the paths expected by the importer. Do not rebuild the full edition from incomplete inputs. Check the provenance of any added data and the answer sources before publishing.

The Learn tab contains subject notes and practice prompts for written and oral preparation. Coverage is partial. Check the applicable [BPSC notice](https://bpsc.gov.bd/) for the rules for your specific sitting.

Interface icons by [Lucide](app/src/main/assets/LUCIDE-LICENSE.txt). BCS Nexus is an independent study project.

### Research build

The production study preview is generated using the local debug inventory and SHA-256 of the pinned source JSON. It includes the index, offline controls, supplements and key comparison results. The full third-party question file and image files are read from their original public host. A browser fetches the full pinned 5,350-question study set directly, checks its digest and caches it. Choose Save figures offline to store the 799 additional figures. Removal or replacement of the upstream file can prevent a fresh installation. The independent practice mode works without it. The source bank and independent editorial answer lists are not official BPSC answer keys.

## Preparation goals

Tap the streak or Preparation target on Home to choose 1–1,095 days or an end date. An answer or completed lesson counts once per local day. A skipped reveal is excluded. The plan divides remaining unique study items by the days left, rounding up. Progress shows completion awards for reading, 7 and 30-day streaks and each exam set. Scores and completion are separate.
