import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AppHeader } from "@/components/AppHeader";

const SECTIONS = [
  {
    title: "جمع البيانات",
    body:
      "نجمع فقط المعلومات الضرورية لتقديم الخدمة، مثل الاسم والبريد الإلكتروني عند إنشاء حساب، وموقعك الجغرافي (بموافقتك) لحساب مواقيت الصلاة واتجاه القبلة والمساجد القريبة.",
  },
  {
    title: "استخدام البيانات",
    body:
      "تُستخدم بياناتك لتخصيص تجربتك داخل التطبيق فقط (مثل حفظ آخر موضع قراءة، والمفضلة، وإعدادات الحساب)، ولا تُستخدم لأغراض إعلانية.",
  },
  {
    title: "مشاركة البيانات",
    body: "لا نبيع أو نشارك بياناتك الشخصية مع أطراف ثالثة، باستثناء ما يلزم لتشغيل الخدمات الأساسية للتطبيق (مثل خوادم مواقيت الصلاة).",
  },
  {
    title: "التخزين المحلي",
    body: "يقوم التطبيق بتخزين بعض البيانات محليًا على جهازك (مثل تفضيلاتك ومحتوى القرآن المخزن) لتحسين الأداء والعمل دون اتصال بالإنترنت.",
  },
  {
    title: "حقوقك",
    body: "يمكنك حذف حسابك أو طلب بياناتك في أي وقت من خلال إعدادات التطبيق أو التواصل معنا.",
  },
];

export default function PrivacyScreen() {
  const colors = useThemeColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader title="سياسة الخصوصية" />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
      {SECTIONS.map((section) => (
        <View key={section.title} className="mb-5">
          <Text style={{ color: colors.textPrimary, textAlign: "right" }} className="mb-2 text-base font-bold">
            {section.title}
          </Text>
          <Text style={{ color: colors.textSecondary, textAlign: "right" }} className="text-sm leading-7">
            {section.body}
          </Text>
        </View>
      ))}
      </ScrollView>
    </View>
  );
}
