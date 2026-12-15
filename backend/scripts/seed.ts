/**
 * Seeds demo data for local development:
 *  - 10 demo users (bcrypt-hashed passwords), including a fixed demo account
 *  - PrayerSettings for several users
 *  - Khatma + KhatmaProgress records for several users
 *  - Quran/Dua/Hadith favorites for several users
 *  - Dhikr (adhkar/tasbeeh) and Dua seed content
 *
 * Religious-content note: the Dhikr/Dua entries below are limited to
 * widely-published, extremely standard short supplications/tasbeeh phrases
 * that are reproduced identically across mainstream Islamic references
 * (short prophetic duas for eating, entering/leaving the house, sleeping,
 * etc., and single-phrase tasbeeh such as "SubhanAllah"). Anything the
 * author was not fully confident about verbatim (e.g. longer duas, or
 * anything overlapping with Quranic ayah text) was deliberately left out
 * rather than guessed. Hadith content is NOT seeded generously here - see
 * scripts/seed-hadith.ts for why only a tiny placeholder set exists.
 *
 * Usage: npm run seed
 */
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db';
import { User } from '../src/models/User';
import { PrayerSettings } from '../src/models/PrayerSettings';
import { Khatma } from '../src/models/Khatma';
import { KhatmaProgress } from '../src/models/KhatmaProgress';
import { QuranFavorite } from '../src/models/QuranFavorite';
import { Dhikr } from '../src/models/Dhikr';
import { Dua } from '../src/models/Dua';

const SALT_ROUNDS = 10;

const DEMO_USERS = [
  { name: 'Demo User', email: 'demo@noor.app', password: 'Demo123456!' },
  { name: 'أحمد محمد', email: 'ahmed1@noor.app', password: 'Password123!' },
  { name: 'فاطمة علي', email: 'fatima2@noor.app', password: 'Password123!' },
  { name: 'محمد حسن', email: 'mohamed3@noor.app', password: 'Password123!' },
  { name: 'عائشة يوسف', email: 'aisha4@noor.app', password: 'Password123!' },
  { name: 'عمر خالد', email: 'omar5@noor.app', password: 'Password123!' },
  { name: 'زينب سعيد', email: 'zainab6@noor.app', password: 'Password123!' },
  { name: 'يوسف إبراهيم', email: 'youssef7@noor.app', password: 'Password123!' },
  { name: 'مريم عبدالله', email: 'mariam8@noor.app', password: 'Password123!' },
  { name: 'خالد ناصر', email: 'khaled9@noor.app', password: 'Password123!' },
];

// ---------------------------------------------------------------------------
// Dhikr seed content - see the religious-content note above.
// ---------------------------------------------------------------------------
const DHIKR_SEED = [
  { arabicText: 'سُبْحَانَ اللَّهِ', transliteration: 'SubhanAllah', translation: 'Glory be to Allah', category: 'tasbeeh', repeatCount: 33, source: 'ذكر مأثور مشهور' },
  { arabicText: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', translation: 'All praise is due to Allah', category: 'tasbeeh', repeatCount: 33, source: 'ذكر مأثور مشهور' },
  { arabicText: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', translation: 'Allah is the Greatest', category: 'tasbeeh', repeatCount: 34, source: 'ذكر مأثور مشهور' },
  { arabicText: 'لَا إِلَهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illallah', translation: 'There is no god but Allah', category: 'tasbeeh', repeatCount: 100, source: 'ذكر مأثور مشهور' },
  { arabicText: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', translation: 'I seek forgiveness from Allah', category: 'tasbeeh', repeatCount: 100, source: 'ذكر مأثور مشهور' },
  { arabicText: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wala quwwata illa billah', translation: 'There is no might nor power except with Allah', category: 'tasbeeh', repeatCount: 10, source: 'ذكر مأثور مشهور' },
  { arabicText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', transliteration: 'Subhanallahi wa bihamdihi', translation: 'Glory be to Allah and praise Him', category: 'tasbeeh', repeatCount: 100, source: 'صحيح البخاري ومسلم' },
  { arabicText: 'سُبْحَانَ اللَّهِ الْعَظِيمِ', transliteration: "Subhanallahil 'Azeem", translation: 'Glory be to Allah, the Magnificent', category: 'tasbeeh', repeatCount: 1, source: 'صحيح البخاري ومسلم' },
  { arabicText: 'سُبْحَانَ اللَّهِ', transliteration: 'SubhanAllah', translation: 'Glory be to Allah', category: 'after_prayer', repeatCount: 33, source: 'صحيح مسلم' },
  { arabicText: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', translation: 'All praise is due to Allah', category: 'after_prayer', repeatCount: 33, source: 'صحيح مسلم' },
  { arabicText: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', translation: 'Allah is the Greatest', category: 'after_prayer', repeatCount: 34, source: 'صحيح مسلم' },
  {
    arabicText: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    transliteration: 'Asbahna wa asbahal mulku lillah...',
    translation: 'We have reached the morning and with it all dominion belongs to Allah...',
    category: 'morning',
    repeatCount: 1,
    source: 'صحيح مسلم',
  },
  {
    arabicText: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    transliteration: 'Amsayna wa amsal mulku lillah...',
    translation: 'We have reached the evening and with it all dominion belongs to Allah...',
    category: 'evening',
    repeatCount: 1,
    source: 'صحيح مسلم',
  },
];

// ---------------------------------------------------------------------------
// Dua seed content - see the religious-content note above.
// ---------------------------------------------------------------------------
const DUA_SEED = [
  { arabicText: 'بِسْمِ اللَّهِ', transliteration: 'Bismillah', translation: 'In the name of Allah', category: 'eating_before', source: 'سنن أبي داود والترمذي' },
  { arabicText: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', transliteration: 'Alhamdu lillahil-lathee at\'amanee hatha...', translation: 'Praise be to Allah who fed me this and provided it for me without any might or power on my part', category: 'eating_after', source: 'سنن أبي داود والترمذي' },
  { arabicText: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا', transliteration: "Bismillahi walajna...", translation: 'In the name of Allah we enter, in the name of Allah we leave, and upon Allah our Lord we depend', category: 'home_entering', source: 'سنن أبي داود' },
  { arabicText: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'Bismillahi tawakkaltu alallah...', translation: 'In the name of Allah, I place my trust in Allah, there is no might nor power except with Allah', category: 'home_leaving', source: 'سنن أبي داود والترمذي' },
  { arabicText: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', transliteration: 'Allahumma iftah lee abwaba rahmatik', translation: 'O Allah, open the doors of Your mercy for me', category: 'masjid_entering', source: 'صحيح مسلم' },
  { arabicText: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', transliteration: 'Allahumma innee as-aluka min fadlik', translation: 'O Allah, I ask You from Your bounty', category: 'masjid_leaving', source: 'صحيح مسلم' },
  { arabicText: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', transliteration: "Bismika Allahumma amootu wa ahya", translation: 'In Your name, O Allah, I die and I live', category: 'sleep_before', source: 'صحيح البخاري' },
  { arabicText: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', transliteration: 'Alhamdu lillahil-lathee ahyana...', translation: 'Praise be to Allah who gave us life after having taken it from us and unto Him is the resurrection', category: 'sleep_waking', source: 'صحيح البخاري' },
  { arabicText: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', transliteration: "Allahumma innee a'oothu bika minal-khubthi wal-khaba'ith", translation: 'O Allah, I seek refuge in You from male and female devils', category: 'bathroom_entering', source: 'صحيح البخاري ومسلم' },
  { arabicText: 'غُفْرَانَكَ', transliteration: 'Ghufranak', translation: 'I seek Your forgiveness', category: 'bathroom_leaving', source: 'سنن أبي داود والترمذي' },
  { arabicText: 'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', transliteration: 'Alhamdu lillahil-lathee kasanee hatha...', translation: 'Praise be to Allah who has clothed me with this and provided it for me with no power or might on my part', category: 'clothing_new', source: 'سنن أبي داود والترمذي' },
  { arabicText: 'اللَّهُمَّ صَيِّبًا نَافِعًا', transliteration: "Allahumma sayyiban nafi'an", translation: 'O Allah, (bring) beneficial rain clouds', category: 'rain', source: 'صحيح البخاري' },
  { arabicText: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ', transliteration: "Allahumma innee a'oothu bika minal-hammi wal-hazan", translation: 'O Allah, I seek refuge in You from anxiety and grief', category: 'distress', source: 'صحيح البخاري' },
  { arabicText: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', transliteration: "A'oothu billahi minash-shaytanir-rajeem", translation: 'I seek refuge in Allah from the accursed devil', category: 'before_recitation', source: 'الاستعاذة المعروفة قبل تلاوة القرآن' },
  { arabicText: 'يَرْحَمُكَ اللَّهُ', transliteration: 'Yarhamuk Allah', translation: 'May Allah have mercy on you', category: 'sneezing_response', source: 'صحيح البخاري' },
  { arabicText: 'يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ', transliteration: 'Yahdeekumullahu wa yuslihu balakum', translation: 'May Allah guide you and rectify your condition', category: 'sneezing_reply', source: 'صحيح البخاري' },
];

async function seedUsers() {
  const users = [];
  for (const u of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(u.password, SALT_ROUNDS);
    const user = await User.findOneAndUpdate(
      { email: u.email },
      { name: u.name, email: u.email, passwordHash },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    users.push(user);
  }
  console.log(`[seed] upserted ${users.length} users (demo login: demo@noor.app / Demo123456!)`);
  return users;
}

async function seedPrayerSettings(users: any[]) {
  const cities = [
    { city: 'Cairo', country: 'Egypt', latitude: 30.0444, longitude: 31.2357 },
    { city: 'Riyadh', country: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753 },
    { city: 'Mecca', country: 'Saudi Arabia', latitude: 21.3891, longitude: 39.8579 },
    { city: 'Istanbul', country: 'Turkey', latitude: 41.0082, longitude: 28.9784 },
    { city: 'Amman', country: 'Jordan', latitude: 31.9454, longitude: 35.9284 },
  ];

  let count = 0;
  for (let i = 0; i < cities.length; i++) {
    const user = users[i];
    if (!user) continue;
    await PrayerSettings.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        ...cities[i],
        calcMethod: 4,
        madhab: i % 2 === 0 ? 'shafi' : 'hanafi',
        notificationsEnabled: true,
        notifyBefore: 10,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    count++;
  }
  console.log(`[seed] upserted ${count} PrayerSettings records`);
}

async function seedKhatmas(users: any[]) {
  let khatmaCount = 0;
  let progressCount = 0;

  for (let i = 0; i < Math.min(4, users.length); i++) {
    const user = users[i];
    const khatma = await Khatma.create({
      userId: user._id,
      title: `ختمة رمضان ${1447 + i}`,
      targetDays: 30,
      startDate: new Date(),
      status: i === 0 ? 'completed' : 'active',
    });
    khatmaCount++;

    for (let day = 1; day <= 3; day++) {
      const date = new Date();
      date.setDate(date.getDate() - (3 - day));
      await KhatmaProgress.create({
        khatmaId: khatma._id,
        userId: user._id,
        date: date.toISOString().slice(0, 10),
        juzCompleted: [day],
        pagesRead: day * 20,
      });
      progressCount++;
    }
  }

  console.log(`[seed] created ${khatmaCount} Khatma records with ${progressCount} progress entries`);
}

async function seedQuranFavorites(users: any[]) {
  const sampleAyahs = [
    { surah: 1, ayah: 1 },
    { surah: 2, ayah: 255 }, // Ayat al-Kursi reference (text itself is served via QuranProvider, not stored here)
    { surah: 36, ayah: 1 },
    { surah: 55, ayah: 1 },
    { surah: 112, ayah: 1 },
  ];

  let count = 0;
  for (let i = 0; i < Math.min(5, users.length); i++) {
    const favorite = sampleAyahs[i % sampleAyahs.length];
    await QuranFavorite.findOneAndUpdate(
      { userId: users[i]._id, ...favorite },
      { userId: users[i]._id, ...favorite },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    count++;
  }
  console.log(`[seed] upserted ${count} QuranFavorite records`);
}

async function seedDhikrAndDua() {
  await Dhikr.deleteMany({});
  await Dhikr.insertMany(DHIKR_SEED);
  console.log(`[seed] inserted ${DHIKR_SEED.length} Dhikr entries`);

  await Dua.deleteMany({});
  await Dua.insertMany(DUA_SEED);
  console.log(`[seed] inserted ${DUA_SEED.length} Dua entries`);
}

async function main(): Promise<void> {
  await connectDB();

  try {
    const users = await seedUsers();
    await seedPrayerSettings(users);
    await seedKhatmas(users);
    await seedQuranFavorites(users);
    await seedDhikrAndDua();

    console.log('[seed] done.');
    console.log('[seed] NOTE: run `npm run seed:hadith` separately for the tiny hadith placeholder set.');
  } finally {
    await disconnectDB();
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed] failed:', err);
    process.exit(1);
  });
