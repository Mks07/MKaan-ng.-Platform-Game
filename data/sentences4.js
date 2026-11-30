// 4. sınıf: aşama 2 ve 3 içerikleri. Kurallar sentences.js ile aynıdır (data/CLAUDE.md).
//  fill  : aynı temanın başka hiçbir kelimesi boşluğa uymamalı.
//  build : kelimelerin yalnız bir doğru sırası olmalı.
window.SENTENCES_4 = {
  g4rules: {
    fill: [
      { s: "We measure lines with a ___.", a: "ruler", tr: "Çizgileri cetvelle ölçeriz." },
      { s: "Sharpen your pencil with a ___.", a: "sharpener", tr: "Kalemini kalemtıraşla aç." },
      { s: "Twenty and twenty is ___.", a: "forty", tr: "Yirmi ile yirmi kırk eder." },
      { s: "Forty and ten is ___.", a: "fifty", tr: "Kırk ile on elli eder." },
      { s: "My pencils and eraser are in my ___.", a: "pencil case", tr: "Kalemlerim ve silgim kalem kutumda." },
      { s: "It is dark here. Please ___ the light.", a: "turn on", tr: "Burası karanlık. Lütfen ışığı aç." }
    ],
    build: [
      { en: "Can I come in?", tr: "İçeri girebilir miyim?" },
      { en: "May I go out?", tr: "Dışarı çıkabilir miyim?" },
      { en: "Say that again.", tr: "Onu tekrar söyle." },
      { en: "Look at the board.", tr: "Tahtaya bak." },
      { en: "Go back to your place.", tr: "Yerine geri dön." },
      { en: "Can you open the window?", tr: "Pencereyi açabilir misin?" }
    ]
  },
  g4nation: {
    fill: [
      { s: "I am from Tokyo. My country is ___.", a: "Japan", tr: "Tokyoluyum. Ülkem Japonya." },
      { s: "She is from Berlin. She is ___.", a: "German", tr: "O Berlinli. O Alman." },
      { s: "The sun rises in the ___.", a: "east", tr: "Güneş doğudan doğar." },
      { s: "London is a big ___.", a: "city", tr: "Londra büyük bir şehirdir." },
      { s: "He is from Moscow. He is ___.", a: "Russian", tr: "O Moskovalı. O Rus." },
      { s: "Baghdad is in ___.", a: "Iraq", tr: "Bağdat Irak'tadır." }
    ],
    build: [
      { en: "Where are you from?", tr: "Nerelisin?" },
      { en: "I am from Japan.", tr: "Ben Japonyalıyım." },
      { en: "Is she from Germany?", tr: "O Almanyalı mı?" },
      { en: "Are you British?", tr: "Sen Britanyalı mısın?" },
      { en: "He is not Russian.", tr: "O Rus değil." },
      { en: "It is in the north.", tr: "O kuzeydedir." }
    ]
  },
  g4heroes: {
    fill: [
      { s: "Planes have wings. They can ___.", a: "fly", tr: "Uçakların kanatları var. Uçabilirler." },
      { s: "He has a new car, and he can ___ it fast.", a: "drive", tr: "Yeni bir arabası var ve onu hızlı sürebilir." },
      { s: "The ___ has black and white keys.", a: "piano", tr: "Piyanonun siyah ve beyaz tuşları vardır." },
      { s: "My ___ has two wheels.", a: "bike", tr: "Bisikletimin iki tekerleği var." },
      { s: "Use your camera and ___.", a: "take a photo", tr: "Kameranı kullan ve resim çek." },
      { s: "A ___ has six strings.", a: "guitar", tr: "Bir gitarın altı teli vardır." }
    ],
    build: [
      { en: "Can you play the piano?", tr: "Piyano çalabilir misin?" },
      { en: "She can ride a bike.", tr: "O bisiklete binebilir." },
      { en: "My hero can fly.", tr: "Benim kahramanım uçabilir." },
      { en: "He can speak English.", tr: "O İngilizce konuşabilir." },
      { en: "Whose bike is this?", tr: "Bu kimin bisikleti?" },
      { en: "This is my guitar.", tr: "Bu benim gitarım." }
    ]
  },
  g4free: {
    fill: [
      { s: "I fly my ___ on windy days.", a: "kite", tr: "Rüzgârlı günlerde uçurtmamı uçururum." },
      { s: "In ___, eleven players kick a ball.", a: "football", tr: "Futbolda on bir oyuncu topa vurur." },
      { s: "I need a pool for ___.", a: "swimming", tr: "Yüzme için havuza ihtiyacım var." },
      { s: "The king and queen are pieces in ___.", a: "chess", tr: "Şah ve vezir satrançta birer taştır." },
      { s: "We play with small glass balls. They are ___.", a: "marbles", tr: "Küçük cam toplarla oynarız. Onlar misket." },
      { s: "We play ___ with a small ball on a table.", a: "table tennis", tr: "Masada küçük bir topla masa tenisi oynarız." }
    ],
    build: [
      { en: "I like reading comics.", tr: "Çizgi roman okumayı severim." },
      { en: "Do you like dancing?", tr: "Dans etmeyi sever misin?" },
      { en: "She likes flying kites.", tr: "O uçurtma uçurmayı sever." },
      { en: "I dislike playing chess.", tr: "Satranç oynamayı sevmem." },
      { en: "He likes watching cartoons.", tr: "O çizgi film izlemeyi sever." },
      { en: "Can you say that again?", tr: "Onu tekrar söyleyebilir misin?" }
    ]
  },
  g4day: {
    fill: [
      { s: "We eat ___ in the morning.", a: "breakfast", tr: "Sabahleyin kahvaltı yaparız." },
      { s: "The day after Saturday is ___.", a: "Sunday", tr: "Cumartesiden sonraki gün pazardır." },
      { s: "My teacher gives me ___ to do at home.", a: "homework", tr: "Öğretmenim bana evde yapmam için ödev verir." },
      { s: "The swings and slides are at the ___.", a: "playground", tr: "Salıncaklar ve kaydıraklar oyun alanındadır." },
      { s: "It is late and I am sleepy, so I ___.", a: "go to bed", tr: "Geç oldu ve uykum var, bu yüzden yatarım." },
      { s: "We see the moon and stars at ___.", a: "night", tr: "Ayı ve yıldızları gece görürüz." }
    ],
    build: [
      { en: "What time is it?", tr: "Saat kaç?" },
      { en: "I wake up in the morning.", tr: "Sabahleyin uyanırım." },
      { en: "I have lunch at school.", tr: "Okulda öğle yemeği yerim." },
      { en: "I meet my friends at school.", tr: "Arkadaşlarımla okulda buluşurum." },
      { en: "I go to bed at night.", tr: "Gece yatarım." },
      { en: "I do my homework at home.", tr: "Ödevimi evde yaparım." }
    ]
  },
  g4science: {
    fill: [
      { s: "Ice can ___ in the hot sun.", a: "melt", tr: "Buz sıcak güneşte eriyebilir." },
      { s: "Water can ___ at zero degrees.", a: "freeze", tr: "Su sıfır derecede donabilir." },
      { s: "If you ___ black and white, you get gray.", a: "mix", tr: "Siyah ve beyazı karıştırırsan gri elde edersin." },
      { s: "A ___ works in a lab.", a: "scientist", tr: "Bilim insanı laboratuvarda çalışır." },
      { s: "Paint the picture with a ___.", a: "brush", tr: "Resmi bir fırçayla boya." },
      { s: "We ___ paper with scissors.", a: "cut", tr: "Kâğıdı makasla keseriz." }
    ],
    build: [
      { en: "What is in the cup?", tr: "Fincanın içinde ne var?" },
      { en: "Where is the brush?", tr: "Fırça nerede?" },
      { en: "It is behind the box.", tr: "O, kutunun arkasında." },
      { en: "Cut the paper.", tr: "Kâğıdı kes." },
      { en: "Do not mix it.", tr: "Onu karıştırma." },
      { en: "It is near the glass.", tr: "O, bardağın yakınında." }
    ]
  },
  g4jobs: {
    fill: [
      { s: "An animal doctor is a ___.", a: "vet", tr: "Hayvan doktoru veterinerdir." },
      { s: "A ___ cooks food in a restaurant.", a: "chef", tr: "Aşçı lokantada yemek pişirir." },
      { s: "A ___ brings your food in a restaurant.", a: "waiter", tr: "Garson lokantada yemeğini getirir." },
      { s: "Cows and sheep live on a ___.", a: "farm", tr: "İnekler ve koyunlar çiftlikte yaşar." },
      { s: "A ___ puts out fires.", a: "fireman", tr: "İtfaiyeci yangınları söndürür." },
      { s: "We send letters at the ___.", a: "post office", tr: "Mektupları postaneden göndeririz." }
    ],
    build: [
      { en: "What is your job?", tr: "Mesleğin ne?" },
      { en: "What does she do?", tr: "O ne iş yapıyor?" },
      { en: "Where does he work?", tr: "O nerede çalışıyor?" },
      { en: "I work at a hospital.", tr: "Ben hastanede çalışırım." },
      { en: "She likes teaching children.", tr: "O çocuklara öğretmeyi sever." },
      { en: "I am a farmer.", tr: "Ben çiftçiyim." }
    ]
  },
  g4clothes: {
    fill: [
      { s: "It is raining. Open your ___.", a: "umbrella", tr: "Yağmur yağıyor. Şemsiyeni aç." },
      { s: "Wear ___ to protect your eyes from the sun.", a: "sunglasses", tr: "Gözlerini güneşten korumak için güneş gözlüğü tak." },
      { s: "The season after winter is ___.", a: "spring", tr: "Kıştan sonraki mevsim ilkbahardır." },
      { s: "The hottest season is ___.", a: "summer", tr: "En sıcak mevsim yazdır." },
      { s: "I wear a ___ on my head.", a: "hat", tr: "Başıma şapka takarım." },
      { s: "I wear a ___ on my hand.", a: "glove", tr: "Elime eldiven takarım." }
    ],
    build: [
      { en: "What is the weather like?", tr: "Hava nasıl?" },
      { en: "Can I borrow your umbrella?", tr: "Şemsiyeni ödünç alabilir miyim?" },
      { en: "It is very rainy.", tr: "Hava çok yağmurlu." },
      { en: "It is snowy in winter.", tr: "Kışın hava karlıdır." },
      { en: "I need my coat.", tr: "Kabanıma ihtiyacım var." },
      { en: "Wear your gloves.", tr: "Eldivenlerini giy." }
    ]
  },
  g4friends: {
    fill: [
      { s: "My grandfather is eighty years ___.", a: "old", tr: "Büyükbabam seksen yaşında." },
      { s: "He has no hair. He is ___.", a: "bald", tr: "Onun saçı yok. O kel." },
      { s: "We see with our ___.", a: "eyes", tr: "Gözlerimizle görürüz." },
      { s: "The hair under his nose is a ___.", a: "moustache", tr: "Burnunun altındaki kıllar bıyıktır." },
      { s: "She covers her hair with a ___.", a: "headscarf", tr: "Saçını başörtüsüyle örter." },
      { s: "The opposite of short hair is ___ hair.", a: "long", tr: "Kısa saçın zıttı uzun saçtır." }
    ],
    build: [
      { en: "What does she look like?", tr: "Onun görünüşü nasıl?" },
      { en: "She has brown eyes.", tr: "Onun kahverengi gözleri var." },
      { en: "He has curly hair.", tr: "Onun kıvırcık saçı var." },
      { en: "My hair is short.", tr: "Benim saçım kısa." },
      { en: "Does he have a beard?", tr: "Onun sakalı var mı?" },
      { en: "Her legs are very long.", tr: "Onun bacakları çok uzun." }
    ]
  },
  g4food: {
    fill: [
      { s: "Bees make ___.", a: "honey", tr: "Arılar bal yapar." },
      { s: "I want some water. I am ___.", a: "thirsty", tr: "Biraz su istiyorum. Susadım." },
      { s: "I want to eat something. I am ___.", a: "hungry", tr: "Bir şey yemek istiyorum. Açım." },
      { s: "We make ___ from lemons.", a: "lemonade", tr: "Limondan limonata yaparız." },
      { s: "No, thanks. I can't eat more. I am ___.", a: "full", tr: "Hayır, teşekkürler. Daha fazla yiyemem. Tokum." },
      { s: "A ___ can swim in the sea.", a: "fish", tr: "Balık denizde yüzebilir." }
    ],
    build: [
      { en: "Do you want some milk?", tr: "Biraz süt ister misin?" },
      { en: "Would you like a sandwich?", tr: "Bir sandviç ister misin?" },
      { en: "Are you hungry?", tr: "Aç mısın?" },
      { en: "I want some tea.", tr: "Biraz çay istiyorum." },
      { en: "How about an apple?", tr: "Bir elmaya ne dersin?" },
      { en: "She is not thirsty.", tr: "O susamış değil." }
    ]
  }
};
