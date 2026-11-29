// Her temanın 2. ve 3. aşama içerikleri.
//  fill  : Boşluk doldurma. "a" (cevap) mutlaka o temanın words listesindeki bir "en" olmalı.
//          TEK DOĞRU CEVAP: Seçenekler aynı temanın diğer kelimeleridir ve yanlış seçim can götürür.
//          Temanın öbür 19 kelimesinin hiçbiri boşluğa uymamalı; words.js değişirse yeniden denetleyin.
//  build : Cümle kurma. Kelimeler boşlukla ayrılır; sondaki . ? ! otomatik eklenir.
//          Bir cümlede aynı kelime iki kez geçmemeli. En fazla 6 kelime önerilir.
//          Kelimelerin yalnız bir doğru sırası olmalı.
window.SENTENCES = {
  school: {
    fill: [
      { s: "The Eiffel Tower is in ___.", a: "France", tr: "Eyfel Kulesi Fransa'dadır." },
      { s: "We buy food and drinks in the school ___.", a: "canteen", tr: "Yiyecek ve içecekleri okul kantininden alırız." },
      { s: "We read and borrow books in the school ___.", a: "library", tr: "Okul kütüphanesinde kitap okur ve ödünç alırız." },
      { s: "Our team plays football on the ___.", a: "sports field", tr: "Takımımız spor sahasında futbol oynar." },
      { s: "Students wear a ___ at our school.", a: "uniform", tr: "Okulumuzda öğrenciler üniforma giyer." },
      { s: "Join the ___ and learn to play chess.", a: "chess club", tr: "Satranç kulübüne katıl ve satranç oynamayı öğren." }
    ],
    build: [
      { en: "You mustn't run in the corridor.", tr: "Koridorda koşmamalısın." },
      { en: "You can't shout in the library.", tr: "Kütüphanede bağıramazsın." },
      { en: "Do you like solving problems?", tr: "Problem çözmeyi sever misin?" },
      { en: "What is your favourite club?", tr: "En sevdiğin kulüp hangisi?" },
      { en: "Please follow the school rules.", tr: "Lütfen okul kurallarına uy." },
      { en: "I am from Italy.", tr: "İtalyalıyım." }
    ]
  },
  classroom: {
    fill: [
      { s: "It is a ___ past four.", a: "quarter", tr: "Saat dördü çeyrek geçiyor." },
      { s: "A ___ gives us the meanings of words.", a: "dictionary", tr: "Sözlük bize kelimelerin anlamlarını verir." },
      { s: "Put your rubbish in the ___, please.", a: "rubbish bin", tr: "Çöpünü çöp kutusuna koy lütfen." },
      { s: "I carry my pens and rubber in my ___.", a: "pencil case", tr: "Kalemlerimi ve silgimi kalem kutumda taşırım." },
      { s: "The day after Sunday is ___.", a: "Monday", tr: "Pazardan sonraki gün pazartesidir." },
      { s: "I like numbers. My favourite lesson is ___.", a: "maths", tr: "Sayıları severim. En sevdiğim ders matematik." }
    ],
    build: [
      { en: "What time is it?", tr: "Saat kaç?" },
      { en: "It is half past ten.", tr: "Saat on buçuk." },
      { en: "What time does Maths start?", tr: "Matematik saat kaçta başlar?" },
      { en: "There is a new student.", tr: "Yeni bir öğrenci var." },
      { en: "Can you lend me your rubber?", tr: "Bana silgini ödünç verir misin?" },
      { en: "We have got an Art lesson.", tr: "Resim dersimiz var." }
    ]
  },
  personal: {
    fill: [
      { s: "I wear ___ on my hands in winter.", a: "gloves", tr: "Kışın ellerime eldiven giyerim." },
      { s: "I smell flowers with my ___.", a: "nose", tr: "Çiçekleri burnumla koklarım." },
      { s: "Open your ___. It is raining!", a: "umbrella", tr: "Şemsiyeni aç. Yağmur yağıyor!" },
      { s: "She can't see well. She needs ___.", a: "glasses", tr: "İyi göremiyor. Gözlüğe ihtiyacı var." },
      { s: "His hair isn't straight. It is ___.", a: "curly", tr: "Saçı düz değil. Kıvırcık." },
      { s: "I hate fish, so I ___ eat it.", a: "never", tr: "Balıktan nefret ederim, bu yüzden onu asla yemem." }
    ],
    build: [
      { en: "She wears a blue coat.", tr: "O mavi bir palto giyer." },
      { en: "I always brush my teeth.", tr: "Dişlerimi her zaman fırçalarım." },
      { en: "He never wears a hat.", tr: "O asla şapka takmaz." },
      { en: "How often do you draw?", tr: "Ne sıklıkla resim çizersin?" },
      { en: "Her hair is curly.", tr: "Onun saçı kıvırcık." },
      { en: "Do you wear glasses?", tr: "Gözlük takar mısın?" }
    ]
  },
  family: {
    fill: [
      { s: "We sleep in a ___ in the forest.", a: "tent", tr: "Ormanda bir çadırda uyuruz." },
      { s: "I ___ my teeth every morning.", a: "brush", tr: "Her sabah dişlerimi fırçalarım." },
      { s: "My dad catches fish. His hobby is ___.", a: "fishing", tr: "Babam balık yakalar. Hobisi balık tutma." },
      { s: "She takes photos with her ___.", a: "camera", tr: "Kamerasıyla fotoğraf çeker." },
      { s: "My new ___ has got two wheels.", a: "bicycle", tr: "Yeni bisikletimin iki tekerleği var." },
      { s: "The children are ___ in the pool now.", a: "swimming", tr: "Çocuklar şu anda havuzda yüzüyor." }
    ],
    build: [
      { en: "She is brushing her teeth.", tr: "O dişlerini fırçalıyor." },
      { en: "We are camping in the forest.", tr: "Ormanda kamp yapıyoruz." },
      { en: "My father is cooking dinner.", tr: "Babam akşam yemeği yapıyor." },
      { en: "What are you doing?", tr: "Ne yapıyorsun?" },
      { en: "Is he playing the guitar?", tr: "O gitar çalıyor mu?" },
      { en: "This bicycle is mine.", tr: "Bu bisiklet benim." }
    ]
  },
  neighbourhood: {
    fill: [
      { s: "I eat my soup with a ___.", a: "spoon", tr: "Çorbamı kaşıkla içerim." },
      { s: "The ___ keeps our milk cold.", a: "fridge", tr: "Buzdolabı sütümüzü soğuk tutar." },
      { s: "The ___ takes us to the tenth floor.", a: "lift", tr: "Asansör bizi onuncu kata çıkarır." },
      { s: "There are a lot of people here. It is ___.", a: "crowded", tr: "Burada çok insan var. Kalabalık." },
      { s: "This chair isn't metal. It is ___.", a: "wooden", tr: "Bu sandalye metal değil. Ahşap." },
      { s: "I want to ___ a bike for two hours.", a: "hire", tr: "İki saatliğine bir bisiklet kiralamak istiyorum." }
    ],
    build: [
      { en: "There is a big garden.", tr: "Büyük bir bahçe var." },
      { en: "Are there any shops here?", tr: "Burada hiç dükkân var mı?" },
      { en: "My flat is bigger than yours.", tr: "Benim dairem seninkinden daha büyük." },
      { en: "This castle is more famous.", tr: "Bu kale daha ünlü." },
      { en: "I like Tom's new house.", tr: "Tom'un yeni evini beğeniyorum." },
      { en: "We cycle to the park.", tr: "Parka bisikletle gideriz." }
    ]
  },
  world: {
    fill: [
      { s: "I ___ eggs in hot water for ten minutes.", a: "boil", tr: "Yumurtaları sıcak suda on dakika kaynatırım." },
      { s: "This yellow fruit is a ___.", a: "lemon", tr: "Bu sarı meyve bir limon." },
      { s: "Can I ___ the bill in cash, please?", a: "pay", tr: "Hesabı nakit ödeyebilir miyim lütfen?" },
      { s: "We give the waiter some money as a ___.", a: "tip", tr: "Garsona bahşiş olarak biraz para veririz." },
      { s: "After the main dish, I want cake for ___.", a: "dessert", tr: "Ana yemekten sonra tatlı olarak kek isterim." },
      { s: "Read the ___ and cook the dish step by step.", a: "recipe", tr: "Tarifi oku ve yemeği adım adım pişir." }
    ],
    build: [
      { en: "Can I pay in cash?", tr: "Nakit ödeyebilir miyim?" },
      { en: "Can I order a salad?", tr: "Bir salata sipariş edebilir miyim?" },
      { en: "How many lemons do you need?", tr: "Kaç limona ihtiyacın var?" },
      { en: "How much salt do you need?", tr: "Ne kadar tuza ihtiyacın var?" },
      { en: "She has got a new recipe.", tr: "Onun yeni bir tarifi var." },
      { en: "Have you got any garlic?", tr: "Hiç sarımsağın var mı?" }
    ]
  },
  nature: {
    fill: [
      { s: "A ___ has got a very long neck.", a: "giraffe", tr: "Zürafanın çok uzun bir boynu vardır." },
      { s: "An ___ has got tusks and big ears.", a: "elephant", tr: "Filin uzun dişleri ve büyük kulakları vardır." },
      { s: "Planes and birds can ___.", a: "fly", tr: "Uçaklar ve kuşlar uçabilir." },
      { s: "A ___ hasn't got any legs. It is a reptile.", a: "snake", tr: "Yılanın hiç bacağı yoktur. O bir sürüngendir." },
      { s: "The blue ___ is the biggest animal in the world.", a: "whale", tr: "Mavi balina dünyanın en büyük hayvanıdır." },
      { s: "Fish swim in this long ___.", a: "river", tr: "Balıklar bu uzun nehirde yüzer." }
    ],
    build: [
      { en: "Tigers can run very fast.", tr: "Kaplanlar çok hızlı koşabilir." },
      { en: "Where do lions live?", tr: "Aslanlar nerede yaşar?" },
      { en: "Birds must travel long distances.", tr: "Kuşlar uzun mesafeler gitmek zorundadır." },
      { en: "What is the fastest animal?", tr: "En hızlı hayvan hangisidir?" },
      { en: "Whales are bigger than sharks.", tr: "Balinalar köpek balıklarından daha büyüktür." },
      { en: "Monkeys can climb tall trees.", tr: "Maymunlar uzun ağaçlara tırmanabilir." }
    ]
  },
  universe: {
    fill: [
      { s: "Winter is the coldest ___ of the year.", a: "season", tr: "Kış yılın en soğuk mevsimidir." },
      { s: "There is water on all sides of an ___.", a: "island", tr: "Bir adanın her yanında su vardır." },
      { s: "The Sahara is a very hot ___.", a: "desert", tr: "Sahra çok sıcak bir çöldür." },
      { s: "Asia is the biggest ___ in the world.", a: "continent", tr: "Asya dünyanın en büyük kıtasıdır." },
      { s: "We are going to ___ our bags tonight.", a: "pack", tr: "Bu akşam bavullarımızı hazırlayacağız." },
      { s: "Cars cross the river on this long ___.", a: "bridge", tr: "Arabalar nehri bu uzun köprüden geçer." }
    ],
    build: [
      { en: "I am going to visit Rome.", tr: "Roma'yı ziyaret edeceğim." },
      { en: "What are you going to do?", tr: "Ne yapacaksın?" },
      { en: "Where are you going to stay?", tr: "Nerede kalacaksın?" },
      { en: "He is going to invite us.", tr: "O bizi davet edecek." },
      { en: "They are going to relax.", tr: "Onlar dinlenecek." },
      { en: "This lake is very peaceful.", tr: "Bu göl çok huzurlu." }
    ]
  }
};
