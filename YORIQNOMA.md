# Geo Gat Akademiya: tizim yo'riqnomasi

**Geo Gat Akademiya** topografiya, kartografiya va GAT (geografik axborot tizimlari) fanlarini onlayn o'rgatadigan veb-platforma. Talaba mavzuni bosqichma-bosqich o'rganadi, amaliy topshiriq bajaradi, test topshiradi va ball yig'adi. Bundan tashqari, interaktiv xaritalar, 3D xarita, AI yordamchi va geografik o'yin bor.

Hozirgi kontent: 3 ta fan, 36 ta mavzu (topografiya 8, kartografiya 9, GAT 19), 36 ta test (har birida 10 tadan savol) va 28 ta topshiriq.

## 1. Umumiy arxitektura

Loyihaning o'z serveri yo'q. Bu brauzerda ishlaydigan bir sahifali ilova (SPA): u Firebase va boshqa tashqi xizmatlarga to'g'ridan-to'g'ri murojaat qiladi.

```mermaid
flowchart LR
  U[Foydalanuvchi] --> A[React ilova, brauzerda]
  A --> FA[Firebase Auth: kirish va parol]
  A --> FS[Firestore: profil, ball, natijalar]
  A --> ST[Firebase Storage: avatar, nazariya, slaydlar]
  A --> LS[localStorage: mavzu bosqichlari, kesh]
  A --> M[OpenStreetMap, ArcGIS, Google Street View]
  A --> AI[OpenAI API]
  A --> YT[YouTube]
```

Ma'lumotlar uch joyda turadi:

| Joy | Nima saqlanadi |
|---|---|
| Kod ichida (`src/data/`) | Fanlar, mavzular, testlar, topshiriqlar, taqdimot havolalari |
| Firebase | Foydalanuvchilar, ballar, test natijalari, GIS ishlari, o'yin xonalari, fayllar |
| Brauzer (`localStorage`) | Mavzu ichidagi bosqichlar, kun/tun rejimi, nazariya keshi, 3D loyihalar |

## 2. Texnologiyalar

| Texnologiya | Vazifasi |
|---|---|
| React 18 | Interfeys |
| Vite 5 | Ishlab chiqish serveri va yig'ish (build) |
| React Router 6 | Sahifalar orasida o'tish, himoyalangan yo'llar |
| Tailwind CSS 3, PostCSS, Autoprefixer | Dizayn, kun/tun rejimi |
| Firebase 10 | Autentifikatsiya, Firestore bazasi, fayl ombori |
| Leaflet + OpenStreetMap | 2D xaritalar, o'lchash, chizish |
| ArcGIS Maps SDK for JavaScript 4.29 | 2D/3D xarita (CDN orqali yuklanadi) |
| Google Maps / Street View | O'yindagi ko'cha panoramalari |
| OpenAI API (`gpt-4o-mini`) | AI yordamchi va mavzu tahlili |
| YouTube IFrame API | Video dars va uning tugaganini aniqlash |
| Google Docs Viewer | Taqdimotlarni sahifada ko'rsatish |
| i18next | Tarjimalar (uz, ru, en) |
| Recharts | Admin paneldagi grafiklar |
| lucide-react, react-hot-toast, clsx | Ikonkalar, bildirishnomalar, CSS klasslar |
| Vercel (`vercel.json`) | Joylashtirish sozlamasi |

## 3. Papkalar tuzilishi

```text
geoedu/
├── index.html              Kirish HTML fayli
├── firestore.rules         Firestore xavfsizlik qoidalari
├── vercel.json             Barcha yo'llarni index.html ga yo'naltiradi
├── scratch/                Kontentni bir martalik yangilash skriptlari
├── dist/                   Yig'ilgan tayyor versiya
└── src/
    ├── main.jsx            Ilova boshlanishi
    ├── App.jsx             Barcha yo'llar va kirish himoyasi
    ├── context/            AuthContext (foydalanuvchi, ball), ThemeContext
    ├── firebase/config.js  Firebase ulanishi
    ├── data/               mockData.js (o'quv kontenti), presentationsData.js
    ├── i18n/               Tarjimalar
    ├── components/         Layout, Sidebar, Header
    └── pages/              Sahifalar (har bir bo'lim alohida papkada)
```

Eng muhim fayl: `src/context/AuthContext.jsx`. Kirish, ro'yxatdan o'tish, profilni yangilash hamda ball va test natijalarini saqlash shu yerda.

## 4. Tizim qanday ishlaydi

### 4.1. Kirish va rollar

1. Foydalanuvchi email va parol bilan ro'yxatdan o'tadi. Hisob Firebase Auth'da, profil esa Firestore'ning `users/{uid}` hujjatida yaratiladi.
2. Yangi foydalanuvchi har doim `student` rolini oladi.
3. Kirmagan odam ichki sahifalarni ochsa, `/login` ga yo'naltiriladi.
4. `/admin` bo'limi faqat `admin` va `teacher` rollariga ochiladi. Bu ikki rolning huquqlari hozir bir xil.

Birinchi administratorni tayinlash uchun Firebase Console'da `users/{uid}` hujjatidagi `role` maydonini `admin` ga o'zgartiring.

### 4.2. Mavzuni o'rganish

Mavzu ichidagi bo'limlar ketma-ket ochiladi:

| Bo'lim | Qachon ochiladi |
|---|---|
| Nazariy | Doim ochiq |
| Video darslik | Nazariya oxirigacha o'qilganda (sahifa pastiga tushilganda) |
| Taqdimot | Video oxirigacha ko'rilganda |
| Amaliy | Taqdimot slaydi ochilganda (taqdimot bo'lmasa, darhol) |
| Test | Amaliy topshiriq bajarilganda |
| AI Tahlil | Doim ochiq |

**Keyingi mavzu** oldingi mavzuning testidan o'tilgandan keyin ochiladi.

Nazariya matni Storage'dagi `topics/{mavzuId}.html` faylidan olinadi va brauzerda keshlanadi. Bu fayl yuklanmasa, `mockData.js` dagi qisqa matn ishlatiladi.

### 4.3. Testlar

- Har bir testda 10 ta savol, 15 daqiqa vaqt; o'tish chegarasi 70%.
- Vaqt tugasa, test o'zi topshiriladi.
- Qayta topshirilsa, eski natija va uning balli yangisi bilan almashadi.
- Testdan o'tilsa, mavzu tugallangan hisoblanadi.

### 4.4. Ball, reyting va sertifikat

| Harakat | Ball |
|---|---|
| Testdagi har bir to'g'ri javob | 10 |
| GIS laboratoriya yoki keys sahifasidagi amaliy ishni yakunlash | 100 |
| O'yinning bir raundi | masofaga qarab 0–100 |

- **Reyting**: `totalScore` bo'yicha eng yuqori 50 foydalanuvchi.
- **Sertifikat**: fanning barcha mavzulari tugallanib, shu fan testlarining o'rtacha natijasi kamida 70% bo'lsa beriladi.

### 4.5. GAT va xarita bo'limlari

| Bo'lim | Yo'l | Imkoniyatlari |
|---|---|---|
| Xarita vositalari | `/map-tools` | Marker qo'yish, masofa va maydon o'lchash, koordinata nusxalash, shakl chizish |
| GIS laboratoriya | `/gis-lab` | Nuqta, chiziq, poligon chizish; bufer; GeoJSON nusxalash; ishlar tarixi |
| GIS keyslar | `/gis-case-study` | 4 ta loyiha: yo'llar, maktab, shifoxona, yer qoplami |
| ArcGIS 3D | `/arcgis-3d` | 2D/3D xarita, KML va GeoJSON yuklash, 3D obyektlar bilan shahar qurish |
| AI yordamchi | `/ai-assistant` | GAT bo'yicha savol-javob va namoyishlar |

Keyslar haqiqiy hisob-kitobga asoslangan:

- **Yo'llar**: eng qisqa yo'l Dijkstra algoritmi bilan topiladi. Vaqt transport tezligiga qarab hisoblanadi: avtomobil 40, tez yordam 60, velosiped 15, piyoda 5 km/soat.
- **Maktab**: joy uchta shart bilan baholanadi: mavjud maktabdan 1 km dan uzoq, yo'lga 300 m gacha, aholi markaziga 800 m gacha.

AI yordamchi OpenAI kaliti bilan jonli javob beradi. Kalit `.env` da bo'lmasa, foydalanuvchi o'z kalitini kiritishi mumkin (u brauzerda saqlanadi). Kalitsiz faqat tayyor savollarning tayyor javoblari chiqadi.

### 4.6. O'yin (`/gamification`)

Foydalanuvchiga joy ko'rsatiladi, u esa uni xaritadan topadi. O'yin 5 raunddan iborat.

- **Yakka**: mashhur joylar, O'zbekiston ko'chalari yoki dunyo ko'chalari.
- **Jang**: o'yinchi xona ochadi, boshqalar `GAT-1234` ko'rinishidagi kod bilan qo'shiladi. O'yin holati Firestore'ning `georooms` kolleksiyasi orqali real vaqtda sinxronlanadi.

150 metrdan yaqin javob 100 ball, 150 km va undan uzoq javob 0 ball beradi.

### 4.7. Admin panel (`/admin`)

| Sahifa | Hozirgi holati |
|---|---|
| Foydalanuvchilar | Firestore bilan ishlaydi: ko'rish, qidirish, qo'shish, tahrirlash, o'chirish (6-bo'limdagi cheklovga qarang) |
| Fanlar | Faqat ko'rish; tahrirlash tugmalari namoyish uchun |
| Testlar | O'chirish faqat ekranda ishlaydi, sahifa yangilansa qaytadi |
| Statistika | Ko'rsatkich va grafiklar kodga yozilgan namunaviy raqamlar |

### 4.8. Alohida admin ilovasi (`admin/`)

Manzil: https://geo-gat-admin.vercel.app. Asosiy sayt bilan bitta Firebase bazasidan foydalanadi. Faqat `admin` va `teacher` rollari kira oladi.

| Bo'lim | Imkoniyati |
|---|---|
| Umumiy holat | Bazadan hisoblangan haqiqiy statistika |
| Foydalanuvchilar | Qidirish, natijalarni ko'rish, CSV; qo'shish, rol berish, tozalash va o'chirish (faqat admin) |
| Mavzular | Nom, video, nazariya, PDF/PPTX taqdimot; yangi mavzu qo'shish |
| Testlar | Savollar, javoblar, vaqt va o'tish foizi |

Tahrirlar `content_topics` va `content_tests` kolleksiyalariga yoziladi. Asosiy sayt ochilganda ularni `src/data/` dagi dastlabki kontent ustiga qo'yadi (`mergeContent.js`, `loadContent.js`).

Lokal ishga tushirish (`admin/` papkasida): `npm install`, keyin `npm run dev`, manzil `http://localhost:5174`.

Qayta joylash (`admin/` papkasida): `npx vercel build --prod`, keyin `npx vercel deploy --prebuilt --prod`.

## 5. Ishga tushirish

### 5.1. Lokal kompyuterda

Node.js kerak (yo'riqnoma tayyorlanayotganda yig'ish Node 24 da tekshirilgan).

```bash
npm install
```

Loyiha ildizida `.env` faylini yarating:

```ini
VITE_DEMO_MODE=false

VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Ixtiyoriy
VITE_GOOGLE_MAPS_API_KEY=
VITE_OPENAI_API_KEY=
```

`VITE_` bilan boshlangan barcha qiymatlar brauzerga chiqadi, shuning uchun ommaviy saytda `VITE_OPENAI_API_KEY` ni ishlatmang.

```bash
npm run dev
```

Ilova odatda `http://localhost:5173` manzilida ochiladi.

### 5.2. Firebase sozlamalari

1. Authentication bo'limida **Email/Password** usulini yoqing.
2. Firestore bazasini yarating va `firestore.rules` ni joylang.
3. Storage'ni yoqing. Ishlatiladigan papkalar: `avatars/`, `topics/`, `presentations/`, `materials/`. Storage qoidalari repozitoriyda yo'q, ularni Console'da sozlash kerak.

Firestore kolleksiyalari:

| Kolleksiya | Mazmuni |
|---|---|
| `users` | Profil, rol, ball, test natijalari, tugallangan mavzular, markerlar |
| `gis_labs` | Laboratoriya ishlari |
| `gis_cases` | Saqlangan keyslar |
| `georooms` | O'yin xonalari |

### 5.3. Saytga joylash

```bash
npm run build
```

Natija `dist/` papkasida paydo bo'ladi. Vercel'da build buyrug'i `npm run build`, chiqish papkasi `dist`; `.env` dagi o'zgaruvchilarni Vercel sozlamalariga ham kiriting.

### 5.4. Kontentni o'zgartirish

| Nimani | Qayerda |
|---|---|
| Fan, mavzu, test, topshiriq, video havolasi | `src/data/mockData.js` |
| Taqdimot havolasi | `src/data/presentationsData.js` |
| Nazariya matni | Storage: `topics/{mavzuId}.html` |
| Amaliy topshiriq | `src/pages/Subjects/components/InteractivePracticalTask.jsx` |
| Interfeys matnlari | `src/i18n/index.js` |

`src/` dagi o'zgarishlardan keyin saytni qayta yig'ib joylash kerak.

## 6. Ma'lum kamchiliklar

Bular kodni o'qish orqali aniqlangan. Firebase Console'dagi amaldagi qoidalar repozitoriydagidan farq qilishi mumkin.

### Xavfsizlik

1. **Talaba o'zini admin qila oladi.** `firestore.rules` foydalanuvchiga o'z hujjatining barcha maydonlarini, jumladan `role` va `totalScore` ni o'zgartirishga ruxsat beradi.
2. **Test javoblari brauzerda.** To'g'ri javoblar ilova kodi bilan birga yuklanadi va natija ham brauzerda hisoblanadi.

### Ishlamaydigan yoki chala joylar

3. **Firestore qoidalari to'liq emas.** Ular faqat `users` ni qamraydi. Shu qoidalar bilan `gis_labs`, `gis_cases` va `georooms` yopiq bo'ladi, admin esa boshqa foydalanuvchini tahrirlay yoki o'chira olmaydi. Admin yangi foydalanuvchi qo'shsa, hisob ochiladi, lekin profil yozilmaydi.
4. **Saqlangan keyslar ro'yxati yuklanmaydi.** `GISCaseStudyPage.jsx:518` da `snap` o'zgaruvchisi e'lon qilinmagan (`getDocs` chaqiruvi tushib qolgan).
5. **Demo rejim ishlamaydi.** `VITE_DEMO_MODE=true` bo'lsa Firebase ulanmaydi, lekin `AuthContext` baribir unga murojaat qilib xato beradi.
6. **Til almashtirish tugmasi yo'q.** Tarjimalar bor, lekin ilova doim o'zbekcha ochiladi.
7. **Sertifikat yuklanmaydi.** Tugma faqat xabar ko'rsatadi, fayl yaratmaydi.
8. **Topshiriq yuborish saqlanmaydi.** Holat sahifa yangilanganda yo'qoladi.
9. **Ayrim amaliy xaritalarda plitkalar noto'g'ri.** `InteractivePracticalTask.jsx:718` va `:807` da OpenStreetMap manzili `{z}/{y}/{x}` deb yozilgan, to'g'risi `{z}/{x}/{y}`.
10. **Mavzu bosqichlari qurilmaga bog'liq.** Ular `localStorage` da turadi: boshqa qurilmaga o'tmaydi va bitta brauzerdagi foydalanuvchilar orasida aralashadi.
