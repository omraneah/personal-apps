"use client";

import type { ReactNode } from "react";
import { nameIn, otherName } from "../_lib/i18n";
import { AJNAS, jinsName, toneOfDegree, type Maqam, type Tone } from "../_lib/maqamat";
import { COURSES, inTones, spokenName } from "../_lib/music";
import type { Iqa } from "../_lib/rhythms";
import { NoteName } from "./glyphs";
import { useLocale, useNameStyle, useText } from "./hooks";

export type View = "oud" | "neck" | "play" | "rhythm";

const TEXT = {
  en: {
    theory: "Theory",
    hide: "Hide",
    neckTitle: "Reading the neck",
    neck: (tuning: string): ReactNode[] => [
      <>
        <strong>Six courses.</strong> Courses 1–5 are pairs of strings played as one; course 6, the bass, is single
        (some ouds pair it too).
      </>,
      <>
        <strong>Arabic tuning</strong>, course 1 → 6: {tuning}. Neighbours are a fourth apart, except courses 4 and 5:
        a major third.
      </>,
      <>
        <strong>No frets.</strong> The dot is where the fingertip goes. Move a few millimetres and the note changes;
        that is how quarter-tones live on the oud.
      </>,
      <>
        <strong>Fingers:</strong> 1 index · 2 middle · 3 ring · 4 little. In first position, 1 takes the tone, 2 the
        minor third, 3 the major third. The fourth is usually the next course, open.
      </>,
      <>Bass course on top, as it sits when you hold the oud. Use Flip in the header to reverse it.</>,
    ],
    maqam: (name: string) => `Maqam ${name}`,
    jinsLine: (lower: string, upper: string) => (
      <>
        <strong>Lower jins:</strong> {lower}. <strong>Upper jins:</strong> {upper}, from the ghammaz.
      </>
    ),
    ajnasTitle: "The building blocks (ajnas)",
    ajnasIntro: "A maqam is two ajnas stacked. Learn these shapes and every maqam becomes a combination.",
    ajnasNote: "Width = distance. Teal steps contain a quarter-tone.",
    quarterTitle: "Between the piano keys",
    quarter: [
      <>
        Arabic music uses notes the piano doesn&apos;t have. The <strong>half-flat</strong> is drawn as a flat with a
        stroke through it.
      </>,
      <>
        Here they sit exactly halfway. In practice the pitch shifts with region and maqam: your ear and a teacher have
        the final word.
      </>,
    ],
    practiceTitle: "How to practise a lesson",
    practice: [
      ["Listen", "Hear it and follow the dots. Sing along if you can."],
      ["Play along", "The oud guides quietly while you play with it."],
      ["Solo", "Only the click and the moving map. You carry the melody."],
    ],
    practiceTip: "Slow it down until every note is clean, then raise the tempo a few bpm at a time.",
    rishaTitle: "The risha (plectrum)",
    risha: [
      <>
        <em>Risha</em> means feather. Hold it between thumb and index, with a little of the tip showing.
      </>,
      <>
        <strong>↓ down-stroke on the beat, ↑ up-stroke between beats.</strong> The arrows on each note follow that
        rule.
      </>,
      <>Strike both strings of a course together; keep the motion small, from the wrist.</>,
      <>Posture and grip are hard to self-correct: one session with a teacher pays off early.</>,
    ],
    dumTakTitle: "Dum and tak",
    dumTak: [
      <>
        <strong>Dum</strong>: deep, struck in the centre of the drum. <strong>Tak</strong>: high and dry, struck at
        the rim.
      </>,
      <>
        An <strong>iqa&apos;</strong> is a cycle of dums, taks and silences that repeats under the melody.
      </>,
      <>Say it before you play it: speak the syllables in time, then tap them on a table.</>,
    ],
    glossary: "Glossary",
  },
  ar: {
    theory: "النظرية",
    hide: "إخفاء",
    neckTitle: "قراءة الزند",
    neck: (tuning: string): ReactNode[] => [
      <>
        <strong>ستة أوتار.</strong> الأوتار 1–5 أزواج، كل زوج يُعزف كوتر واحد؛ والوتر 6، الغليظ، مفرد (وبعض الأعواد
        تجعله زوجًا أيضًا).
      </>,
      <>
        <strong>الدوزان العربي</strong>، من الوتر 1 إلى 6: {tuning}. بين كل وترين متجاورين رابعة تامة، إلا الوترين 4
        و5: بينهما ثالثة كبيرة.
      </>,
      <>
        <strong>بلا دساتين.</strong> النقطة هي مكان رأس الإصبع. حرّكه بضعة مليمترات فتتغيّر النوتة؛ هكذا تعيش أرباع
        الصوت على العود.
      </>,
      <>
        <strong>الأصابع:</strong> 1 السبابة · 2 الوسطى · 3 البنصر · 4 الخنصر. في الوضعية الأولى يأخذ 1 الصوت الكامل،
        و2 الثالثة الصغيرة، و3 الثالثة الكبيرة. أما الرابعة فهي غالبًا الوتر التالي مطلقًا.
      </>,
      <>الوتر الغليظ في الأعلى، كما يكون حين تحمل العود. زر «اقلب» في الأعلى يعكسه.</>,
    ],
    maqam: (name: string) => `مقام ${name}`,
    jinsLine: (lower: string, upper: string) => (
      <>
        <strong>الجنس الأسفل:</strong> {lower}. <strong>الجنس الأعلى:</strong> {upper}، من الغمّاز.
      </>
    ),
    ajnasTitle: "لبنات البناء (الأجناس)",
    ajnasIntro: "المقام جنسان فوق بعضهما. تعلّم هذه الأشكال، فيصير كل مقام تركيبًا منها.",
    ajnasNote: "العرض = المسافة. الخطوات الفيروزية فيها ربع صوت.",
    quarterTitle: "بين مفاتيح البيانو",
    quarter: [
      <>
        تستعمل الموسيقى العربية نوتات ليست في البيانو. يُرسم <strong>نصف البيمول</strong> كبيمول يشطره خط.
      </>,
      <>هنا تقع في المنتصف تمامًا. أما في الواقع فتتغيّر الدرجة حسب المنطقة والمقام: الكلمة الأخيرة لأذنك ولأستاذك.</>,
    ],
    practiceTitle: "كيف تتمرّن على درس",
    practice: [
      ["استمع", "استمع وتابع النقاط. غنِّ معه إن استطعت."],
      ["اعزف معه", "العود يرشدك بصوت خافت وأنت تعزف معه."],
      ["منفرد", "المترونوم والخريطة المتحركة فقط. اللحن عليك."],
    ],
    practiceTip: "أبطئ حتى تصفو كل نوتة، ثم ارفع السرعة بضع نبضات في كل مرة.",
    rishaTitle: "الريشة",
    risha: [
      <>كانت الريشة في الأصل ريشة طائر. أمسكها بين الإبهام والسبابة، ويظهر قليل من طرفها.</>,
      <>
        <strong>↓ ضربة نازلة على النبضة، ↑ ضربة صاعدة بين النبضات.</strong> الأسهم على كل نوتة تتبع هذه القاعدة.
      </>,
      <>اضرب وتري الزوج معًا؛ واجعل الحركة صغيرة، من الرسغ.</>,
      <>يصعب أن تصحّح جلستك ومسكتك وحدك: حصة واحدة مع أستاذ تفيدك مبكرًا.</>,
    ],
    dumTakTitle: "دُم وتَك",
    dumTak: [
      <>
        <strong>دُم</strong>: غليظ، يُضرب في وسط الطبلة. <strong>تَك</strong>: حاد وجاف، يُضرب على الحافة.
      </>,
      <>
        <strong>الإيقاع</strong> دورة من الدُّم والتَّك والسكتات تتكرر تحت اللحن.
      </>,
      <>قُله قبل أن تعزفه: انطق المقاطع في وقتها، ثم انقرها على الطاولة.</>,
    ],
    glossary: "المصطلحات",
  },
};

export function TheoryPanel({
  view,
  maqam,
  iqa,
  onClose,
}: {
  view: View;
  /** The maqam in focus: the selected one on the Neck tab, the lesson's on Play along. */
  maqam?: Maqam;
  iqa: Iqa;
  onClose: () => void;
}) {
  const t = useText(TEXT);
  return (
    <aside
      aria-label={t.theory}
      className="rounded-2xl border border-line bg-panel/90 p-5 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:w-[360px] xl:shrink-0 xl:overflow-y-auto"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t.theory}</h2>
        <button type="button" onClick={onClose} className="text-sm text-faint hover:text-ink">
          {t.hide}
        </button>
      </div>

      {view === "oud" && (
        <>
          <ReadingTheNeck />
          <Section title={t.rishaTitle}>
            <Points items={t.risha} />
          </Section>
        </>
      )}
      {view === "neck" && (
        <>
          <ReadingTheNeck />
          {maqam && <MaqamCard maqam={maqam} />}
          <Ajnas />
          <Section title={t.quarterTitle}>
            <Points items={t.quarter} />
          </Section>
        </>
      )}
      {view === "play" && (
        <>
          <Practice />
          <Section title={t.rishaTitle}>
            <Points items={t.risha} />
          </Section>
          {maqam && <MaqamCard maqam={maqam} />}
        </>
      )}
      {view === "rhythm" && (
        <>
          <Section title={t.dumTakTitle}>
            <Points items={t.dumTak} />
          </Section>
          <IqaCard iqa={iqa} />
        </>
      )}
      <Glossary />
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-line pt-4">
      <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-faint">{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-dim [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}

function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ReadingTheNeck() {
  const t = useText(TEXT);
  const style = useNameStyle();
  const locale = useLocale();
  const tuning = COURSES.map((c) => spokenName(c.open, style, locale)).join(" · ");
  return (
    <Section title={t.neckTitle}>
      <Points items={t.neck(tuning)} />
    </Section>
  );
}

const CHIP_TONE: Record<Tone, string> = {
  tonic: "bg-tonic text-night",
  lower: "bg-lower text-night",
  upper: "bg-upper text-night",
  pivot: "bg-linear-to-r from-lower from-50% to-upper to-50% text-night",
  plain: "bg-raised text-ink",
};

/** The other language's name, small beside the main one: Arabic script gets the calligraphic face. */
function OtherName({ text, big = false }: { text: string; big?: boolean }) {
  const locale = useLocale();
  if (locale === "ar") return <span className="text-xs text-faint">{text}</span>;
  return <span className={`font-arabic ${big ? "text-2xl text-upper" : "text-base text-faint"}`}>{text}</span>;
}

function MaqamCard({ maqam }: { maqam: Maqam }) {
  const t = useText(TEXT);
  const locale = useLocale();
  return (
    <Section title={t.maqam(nameIn(maqam, locale))}>
      <p className="flex items-baseline gap-2">
        <OtherName text={otherName(maqam, locale)} big />
        <span>{maqam.feel[locale]}</span>
      </p>
      {/* Lists follow the reading direction; only pictures of the instrument and of time stay left to right. */}
      <div className="flex flex-wrap gap-1">
        {maqam.ascending.map((n, degree) => (
          <NoteName
            key={degree}
            note={n}
            className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${CHIP_TONE[toneOfDegree(maqam, degree)]}`}
          />
        ))}
      </div>
      <Points
        items={[
          t.jinsLine(jinsName(maqam.lower.name, locale), jinsName(maqam.upper.name, locale)),
          ...maqam.points.map((point) => point[locale]),
        ]}
      />
    </Section>
  );
}

function Ajnas() {
  const t = useText(TEXT);
  const locale = useLocale();
  const widest = 5;
  return (
    <Section title={t.ajnasTitle}>
      <p>{t.ajnasIntro}</p>
      <ul className="space-y-2.5">
        {AJNAS.map((jins) => {
          const span = jins.steps.reduce((a, b) => a + b, 0);
          return (
            <li key={jins.name} className="grid grid-cols-[124px_1fr] items-center gap-3">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-ink">{nameIn(jins, locale)}</span>
                <OtherName text={otherName(jins, locale)} />
              </span>
              <span className="flex h-6 gap-0.5" style={{ width: `${(span / widest) * 100}%` }}>
                {jins.steps.map((step, i) => (
                  <span
                    key={i}
                    dir="ltr"
                    style={{ flexGrow: step }}
                    className={`flex items-center justify-center rounded text-[11px] font-semibold ${
                      step >= 3 ? "bg-hot/80 text-night" : step % 1 !== 0 ? "bg-lower/70 text-night" : "bg-raised text-dim"
                    }`}
                  >
                    {inTones(step)}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-faint">{t.ajnasNote}</p>
    </Section>
  );
}

function Practice() {
  const t = useText(TEXT);
  return (
    <Section title={t.practiceTitle}>
      <ol className="space-y-2">
        {t.practice.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-raised text-[11px] text-ink">
              {i + 1}
            </span>
            <span>
              <strong>{title}.</strong> {text}
            </span>
          </li>
        ))}
      </ol>
      <p>{t.practiceTip}</p>
    </Section>
  );
}

function IqaCard({ iqa }: { iqa: Iqa }) {
  const locale = useLocale();
  return (
    <Section title={`${nameIn(iqa, locale)} · ${iqa.meter}`}>
      <p className="flex items-baseline gap-2">
        <OtherName text={otherName(iqa, locale)} big />
        <span>{iqa.feel[locale]}</span>
      </p>
    </Section>
  );
}

/** Term (English transliteration), Arabic term, meaning in English, meaning in Arabic. */
const GLOSSARY: [string, string, string, string][] = [
  [
    "Maqam",
    "مقام",
    "A melodic mode: a scale plus the habits of how melodies move through it.",
    "نمط لحني: سلّم، ومعه عادات حركة الألحان فيه.",
  ],
  [
    "Jins",
    "جنس",
    "A 3–5 note building block (plural ajnas). Maqamat are built by stacking them.",
    "لبنة من 3 إلى 5 نوتات (الجمع: أجناس). تُبنى المقامات بتركيبها فوق بعضها.",
  ],
  ["Qarar", "قرار", "The tonic: the note a maqam starts from and comes home to.", "النوتة التي يبدأ منها المقام ويعود إليها."],
  [
    "Ghammaz",
    "غمّاز",
    "The pivot note where the upper jins starts; melodies often rest there.",
    "النوتة المحورية التي يبدأ منها الجنس الأعلى؛ وكثيرًا ما تستريح عندها الألحان.",
  ],
  ["Sayr", "سير", "The typical path a melody takes through a maqam.", "المسار المعتاد الذي يسلكه اللحن في المقام."],
  ["Iqa'", "إيقاع", "A rhythmic cycle of dum, tak and rests.", "دورة إيقاعية من الدُّم والتَّك والسكتات."],
  ["Taqsim", "تقسيم", "An improvised, unmetered exploration of a maqam.", "ارتجال حرّ بلا وزن يستكشف المقام."],
  [
    "Tarab",
    "طرب",
    "The deep emotional state good music brings to its listeners.",
    "الحالة الوجدانية العميقة التي تبعثها الموسيقى الجيدة في سامعيها.",
  ],
  ["Risha", "ريشة", "The plectrum.", "أداة النقر على الأوتار."],
];

function Glossary() {
  const t = useText(TEXT);
  const ar = useLocale() === "ar";
  return (
    <details className="group mt-5 border-t border-line pt-4">
      <summary className="cursor-pointer list-none text-[11px] font-medium uppercase tracking-[0.16em] text-faint hover:text-dim">
        {t.glossary}{" "}
        <span className={`inline-block transition ${ar ? "group-open:-rotate-90" : "group-open:rotate-90"}`}>
          {ar ? "‹" : "›"}
        </span>
      </summary>
      <dl className="mt-3 space-y-2.5 text-sm">
        {GLOSSARY.map(([term, arabic, meaning, meaningAr]) => (
          <div key={term}>
            <dt className="flex items-baseline gap-2 text-ink">
              {ar ? arabic : term} <OtherName text={ar ? term : arabic} />
            </dt>
            <dd className="text-dim">{ar ? meaningAr : meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
