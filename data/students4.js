// 4. sınıf öğrencileri. Öğrenci girişinde yalnızca bu adlar kabul edilir
// (büyük/küçük harf fark etmez). Adın yazımı sonradan değişirse öğrencinin eski kaydı görünmez olur.
// Listedeki her şey rakamsa giriş ekranı numara sorar; liste BOŞSA her ad girebilir.
window.STUDENTS_4 = [
  "SÜLEYMAN ALİ", "MAHMUD", "AKİF ALİ", "ARAS EYÜP", "ASYA", "BUĞRA EREN",
  "BULUT ARAS", "CANER", "CESUR", "EMİR", "HİRANUR", "NESRİN",
  "OKTAY", "ÖMER", "SILA", "FATMA", "ABİR"
];

// Avatar türü: ad -> "kiz" / "erkek" (yazılmayan nötr avatar alır)
window.STUDENT_GENDERS_4 = {
  "SÜLEYMAN ALİ": "erkek", "MAHMUD": "erkek", "AKİF ALİ": "erkek", "ARAS EYÜP": "erkek",
  "ASYA": "kiz", "BUĞRA EREN": "erkek", "BULUT ARAS": "erkek", "CANER": "erkek",
  "CESUR": "erkek", "EMİR": "erkek", "HİRANUR": "kiz", "NESRİN": "kiz",
  "OKTAY": "erkek", "ÖMER": "erkek", "SILA": "kiz", "FATMA": "kiz", "ABİR": "kiz"
};

// 4. sınıf canavar adları (sayısı canavar sayısını belirler; giriş yapanın kendi adı kullanılmaz)
window.ENEMY_NAMES_4 = window.STUDENTS_4.slice();
