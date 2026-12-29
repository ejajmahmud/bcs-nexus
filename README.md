# BCS Nexus

[Try the study app](https://ejajmahmud.github.io/bcs-nexus/) · বাংলা পাঠ, বিষয়ভিত্তিক অনুশীলন ও ব্যাখ্যা

The public edition includes original Bangla study notes, practice adapted from past BCS topics, a revision schedule, local drafts and mistake review. In **Papers**, search by cycle number in Bangla or English. The practice questions use rewritten wording and choices. They are separate from any privately sourced archive. Editorial answers still require official-key review.

## Offline use

Open the site once and wait for the offline-ready message. Add it to your home screen from a supported browser. Browser storage keeps bookmarks and notes local to this origin. Clearing site data removes them. The app sends no study answers to a server. GitHub Pages serves the static files.

## Build

Open this Gradle project in Android Studio with SDK 36 and use JDK 17 or newer. The Android app packages the same assets and requests no Internet permission. Run the following from the repository root.

```sh
node tests/check.cjs
node tools/site.cjs
./gradlew :app:assembleRelease
```

The unsigned release APK is built from the public content. App signing is up to the builder. A research-only debug variant can carry a separate local question pack. The source material for that variant is excluded from this repository and Pages. Use the release variant for the public pack.

The Learn tab contains subject notes and practice prompts for written and oral preparation. Coverage is partial. Check the applicable [BPSC notice](https://bpsc.gov.bd/) for the rules for your specific sitting.

Interface icons by [Lucide](app/src/main/assets/LUCIDE-LICENSE.txt). BCS Nexus is an independent study project.
