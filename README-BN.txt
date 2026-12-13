CERTIVERIFY — SETUP GUIDE (বাংলা)
=================================

প্রজেক্টে যা আছে
----------------
index.html          মূল ওয়েবসাইট
style.css           Black & Gold Luxury design
app.js              Login, certificate create, QR-less verify link ও verification logic
firebase-config.js  Firebase config এবং Admin UID বসানোর জায়গা
firestore.rules     Database security rules

গুরুত্বপূর্ণ
------------
এই Starter-এ certificate তৈরি, database-এ save, ID দিয়ে verify, verification URL এবং QR code তৈরি করা আছে।
Firebase config এবং security rules ঠিকমতো না বসালে login বা verification কাজ করবে না।
GitHub Pages-এ HTTPS থাকায় clipboard/secure browser features কাজ করার উপযোগী পরিবেশ পাওয়া যায়।

ধাপ ১ — Firebase Project তৈরি
------------------------------
1. https://console.firebase.google.com/ খুলুন।
2. Add project চাপুন, নাম দিন CertiVerify।
3. Project তৈরি হলে Project Overview থেকে Web app (</>) যোগ করুন।
4. App nickname: CertiVerify Web।
5. Firebase যে config object দেখাবে, তা কপি করুন।

ধাপ ২ — Authentication চালু
----------------------------
1. Firebase Console > Build > Authentication > Get started।
2. Sign-in method থেকে Email/Password enable করুন।
3. Users tab > Add user।
4. নিজের Admin email ও শক্তিশালী password দিয়ে user তৈরি করুন।
5. তৈরি হওয়া user-এর UID কপি করুন। UID password নয়; তবুও অপ্রয়োজনে প্রকাশ করবেন না।

ধাপ ৩ — firebase-config.js পূরণ
-------------------------------
ফাইলে placeholder-গুলোর জায়গায় Firebase Web App config বসান।
ADMIN_UID-তে ধাপ ২-এর Admin UID বসান।
ফাইল Save করুন।

ধাপ ৪ — Firestore Database
--------------------------
1. Firebase Console > Build > Firestore Database > Create database।
2. Production mode নির্বাচন করুন।
3. Database তৈরি হলে Rules tab খুলুন।
4. এই প্রজেক্টের firestore.rules ফাইলের সম্পূর্ণ content কপি করুন।
5. Rules-এর PASTE_ADMIN_USER_UID-কে Admin UID দিয়ে বদলান।
6. Publish চাপুন।

নিরাপত্তা: এই নিয়মে সাধারণ visitor শুধু নির্দিষ্ট certificate document ID দিয়ে read করতে পারে; সব certificate list করতে পারে না। Create/update/delete শুধু নির্ধারিত Admin UID করতে পারে। ADMIN_UID app-এর config-এ বসানোই যথেষ্ট নয়—Firestore rules-এও একই UID বসাতে হবে।

ধাপ ৫ — লোকালি চালানো
---------------------
ES module ও Firebase CDN import ব্যবহৃত হওয়ায় file-এ double-click করে খোলার বদলে local web server ব্যবহার করুন।
Python ইনস্টল থাকলে project folder-এ Terminal/CMD খুলে চালান:

    python -m http.server 8000

তারপর browser-এ খুলুন:

    http://localhost:8000

ধাপ ৬ — GitHub Pages-এ ফ্রি Publish
-----------------------------------
1. GitHub-এ নতুন public repository তৈরি করুন, যেমন certiverify।
2. index.html, style.css, app.js, firebase-config.js আপলোড করুন।
3. Settings > Pages > Deploy from a branch নির্বাচন করুন।
4. Branch: main এবং folder: /(root) দিয়ে Save করুন।
5. GitHub যে URL দেবে সেটি খুলুন।

নোট: firestore.rules ফাইল GitHub Pages-এ upload করলেই database rules deploy হয় না। Firebase Console-এর Firestore Rules tab-এ আলাদা করে publish করতে হবে। README-BN.txt চাইলে repository-তে রাখতে পারেন, কিন্তু website-এর জন্য দরকার নেই।

ধাপ ৭ — প্রথম পরীক্ষা
---------------------
1. Website খুলে Admin > নিজের Admin email/password দিয়ে sign in করুন।
2. একটি test certificate তৈরি করুন।
3. দেখানো verification URL খুলুন। Verified Certificate দেখা উচিত।
4. অন্য একটি random ID দিয়ে পরীক্ষা করুন। Not Verified দেখানো উচিত।

সীমাবদ্ধতা ও পরবর্তী উন্নতি
--------------------------
- এই starter certificate record তৈরি ও verify করে; certificate revoke/void UI এখনো নেই।
- QR code তৈরির জন্য qrcodejs CDN ব্যবহার করা হয়েছে; QR scan করলে public verification link খুলবে।
- Public verification-এ শুধু প্রয়োজনীয় certificate fields প্রকাশ করা হয়—তবু recipient name ও issuer public হবে, তাই ব্যক্তিগত/গোপন তথ্য দেবেন না।
- Firebase usage free Spark plan-এর সীমার মধ্যে রাখুন; quota/plan পরিবর্তন হলে খরচ হতে পারে। Billing account যুক্ত করার আগে usage ও pricing বুঝে নিন।
- Production launch-এর আগে admin account-এ শক্তিশালী password ও 2-step verification চালু করুন।
- এটি certificate-এর database record যাচাই করে; কোনো প্রতিষ্ঠান বা ব্যক্তির প্রকৃত অনুমোদন নিজে থেকে প্রমাণ করে না।
