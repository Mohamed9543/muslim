import React from "react";
import { Linking, Text, View } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";
import { Card, ListRow, ScreenScroll, SectionHeader } from "@/components/ui";
import { APP_VERSION } from "@/config/env";
import { MUSHAF_EDITION } from "@/services/mushafSource";
import { ExternalLink } from "lucide-react-native";

const SOURCES: Array<{ title: string; body: string; url?: string }> = [
  {
    title: `${MUSHAF_EDITION.title} — ${MUSHAF_EDITION.subtitle}`,
    body: "صور صفحات مصحف تونسي مطبوع برواية قالون (الصفحات 2–604) تُعرض كما هي دون أي تعديل. لم تُعثر بعدُ على رخصة إعادة توزيع صريحة لهذه الطبعة، لذلك تُشارَك مراجع الصفحات لا صورها.",
  },
  {
    title: "النص المكتوب للقرآن والبحث — رواية حفص عن عاصم",
    body: "من خدمة alquran.cloud (إصدار quran-uthmani للعرض وquran-simple للبحث). يُوسم النص في كل مكان بأنه برواية حفص، ولا يُقدَّم على أنه رواية قالون.",
    url: "https://alquran.cloud",
  },
  {
    title: "التلاوات الصوتية",
    body: "من mp3quran.net. كل قارئ موسوم بروايته (قالون عن نافع أو حفص عن عاصم) كما يصرّح بها المصدر.",
    url: "https://mp3quran.net",
  },
  {
    title: "الأذكار والأدعية — حصن المسلم",
    body: "للشيخ سعيد بن علي بن وهف القحطاني، كما نشره موقع hisnmuslim.com، مع رقم كل ذكر في الكتاب.",
    url: "https://www.hisnmuslim.com",
  },
  {
    title: "الأحاديث النبوية",
    body: "من مجموعة hadith-api المفتوحة (fawazahmed0، رخصة Unlicense). الأحكام منقولة كما هي مع اسم المحدّث، ولا يُضاف حكم غير موجود في المصدر.",
    url: "https://github.com/fawazahmed0/hadith-api",
  },
  {
    title: "مواقيت الصلاة والقبلة",
    body: "تُحسب على جهازك بمكتبة adhan المفتوحة المصدر. طريقة تونس: الفجر والعشاء بزاوية 18°.",
    url: "https://github.com/batoulapps/adhan-js",
  },
  {
    title: "المساجد القريبة",
    body: "بيانات © مساهمو OpenStreetMap (رخصة ODbL) عبر Overpass API.",
    url: "https://www.openstreetmap.org/copyright",
  },
  {
    title: "الخطوط",
    body: "Cairo للواجهة وAmiri Quran للنص القرآني (رخصة SIL Open Font License).",
  },
];

export default function AboutScreen() {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="عن نور" />
      <ScreenScroll>
        <View style={{ alignItems: "center", paddingVertical: 20 }}>
          <Text style={{ color: colors.primary, fontSize: 40, fontWeight: "700", lineHeight: 60 }}>نور</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 15 }}>رفيقك اليومي للقرآن والذكر والصلاة</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 6 }}>الإصدار {APP_VERSION}</Text>
        </View>
        <Card>
          <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 26, textAlign: "right" }}>
            نور تطبيق عربي يتمحور حول المصحف التونسي برواية قالون عن نافع المدني، ويجمع معه مواقيت الصلاة والقبلة والأذكار والأدعية والأحاديث وخطط الختم. يعمل دون حساب، وتُحفظ بياناتك على جهازك.
          </Text>
        </Card>

        <SectionHeader title="المصادر والتراخيص" />
        {SOURCES.map((s) =>
          s.url ? (
            <ListRow key={s.title} title={s.title} subtitle={s.body} onPress={() => Linking.openURL(s.url!).catch(() => {})} showChevron={false} trailing={<ExternalLink size={16} color={colors.textMuted} />} />
          ) : (
            <ListRow key={s.title} title={s.title} subtitle={s.body} showChevron={false} />
          )
        )}

        <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 16, lineHeight: 20 }}>
          إن لاحظت خطأً في أي نص فالرجاء إبلاغنا. لا يُولَّد أي نص ديني في هذا التطبيق آليًا.
        </Text>
      </ScreenScroll>
    </View>
  );
}
