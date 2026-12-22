// Gayet Basit içerik paneli. Veriler /api/panel üzerinden, giriş Cloudflare Access ile.
(() => {
  "use strict";

  // ---------- Sabitler ----------
  const STAGES = [
    ["fikir", "Fikir"],
    ["metin", "Metin hazır"],
    ["cekilecek", "Üretilecek"],
    ["kurguda", "Üretildi, kurguda"],
    ["hazir", "Kurgulandı, hazır"],
    ["planlandi", "Planlandı"],
    ["yayinda", "Paylaşıldı"],
  ];
  const TYPES = [
    ["poster", "Poster"],
    ["vitrin", "Vitrin"],
    ["nasil", "Nasıl yaptım"],
    ["gundem", "Gündem"],
    ["diger", "Diğer"],
  ];
  const FORMATS = [
    ["reel", "Reel"],
    ["karosel", "Karosel"],
    ["tekli", "Tekli görsel"],
    ["story", "Story"],
  ];
  const AUTOMATION = [
    ["yok", "Yok"],
    ["kurulacak", "Kurulacak"],
    ["hazir", "Kuruldu"],
  ];
  // Panelde görünen platformlar. Gizlenenlerin (TikTok, YouTube Shorts, Threads, LinkedIn) verisi silinmez.
  const PLATFORMS_VISIBLE = ["instagram", "pinterest"];
  const PLATFORMS_ALL = [
    ["instagram", "Instagram"],
    ["tiktok", "TikTok"],
    ["youtube", "YouTube Shorts"],
    ["threads", "Threads"],
    ["linkedin", "LinkedIn"],
    ["pinterest", "Pinterest"],
  ];
  const PLATFORMS = PLATFORMS_ALL.filter(([k]) => PLATFORMS_VISIBLE.includes(k));
  const LIB_CATS = ["Referans", "Karakter", "Mekan", "Obje", "Kıyafet", "Prompt", "Müzik", "Şablon", "Diğer"];
  const LEAD_STATUS = [
    ["taslak", "Taslak"],
    ["hazir", "Hazır"],
    ["yayinda", "Sitede"],
  ];
  const STRATEGY = [
    ["yolharitasi", "Yol haritası", "Ana akış, temalar, kitle ve yayın kuralı."],
    ["hedefler", "Hedefler", "Kasım 2027 hedefleri, ara hedefler, ölçütler."],
    ["kitle", "Kitle", "Kimin için üretiyoruz, ne arıyorlar, neden takip ederler."],
    ["karisim", "İçerik karışımı", "Vitrin, nasıl yaptım ve gündem oranları; hangi gün hangisi."],
    ["seriler", "Seriler", "Sektör serileri, hayali markalar, sıra."],
    ["ton", "Ses ve ton", "Nasıl konuşuyoruz, caption kuralları, dil."],
    ["gorsel", "Görsel dil", "Renkler, kapak düzeni, yazı kullanımı."],
    ["ritim", "Yayın ritmi", "Haftada kaç gönderi, saatler, story planı."],
    ["kurallar", "Kurallar", "Asla yapmadıklarımız, dikkat edilecekler."],
  ];
  const DEFAULT_SETTINGS = {
    series: ["Kahve", "Tatil", "Giyim", "Takı", "Emlak"],
    defaultTime: "19:00",
    mix: { vitrin: 60, nasil: 30, gundem: 10 },
  };
  const WD_TR = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const WD_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // ---------- Dil ----------
  // Sadece arayüz çevrilir; Atakan'ın girdiği veriler olduğu gibi kalır.
  const readLang = () => {
    const m = document.cookie.match(/(?:^|;\s*)gb_lang=(tr|en)/);
    if (m) return m[1];
    try { const v = localStorage.getItem("gb_lang"); if (v === "tr" || v === "en") return v; } catch {}
    return "tr";
  };
  let LANG = readLang();
  const saveLang = (lang) => {
    LANG = lang;
    const host = location.hostname.endsWith("gayetbasit.com") ? "; domain=.gayetbasit.com" : "";
    document.cookie = `gb_lang=${lang}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}${host}`;
    try { localStorage.setItem("gb_lang", lang); } catch {}
  };
  const EN = {
      " (kopya)": " (copy)",
      "%{p} / hedef %{t}": "{p}% / target {t}%",
      "+ Bağlantı": "+ Link",
      "+ Ekle": "+ Add",
      "+ Fikir": "+ Idea",
      "+ Gönderi": "+ Post",
      "+ Kayıt": "+ Entry",
      "Acil": "Urgent",
      "Adsız": "Untitled",
      "Adsız fikir": "Untitled idea",
      "Adsız gönderi": "Untitled post",
      "Aklına geleni buraya at. Olgunlaşınca \"Gönderiye çevir\" ile takvime taşı.": "Drop whatever comes to mind here. When it's ready, move it to the calendar with \"Turn into post.\"",
      "Ana hedef": "Main goal",
      "Ana sayfa": "Home",
      "Ayarlar kaydedildi": "Settings saved",
      "Ayarları kaydet": "Save settings",
      "Aç": "Open",
      "Aşama": "Stage",
      "Aşamalar": "Stages",
      "Bağlantı yok ya da oturum bitti. Sayfayı yenile.": "No connection or your session ended. Refresh the page.",
      "Başlık": "Title",
      "Bilgi": "Info",
      "Boş": "Empty",
      "Bu ay için planlı gönderi yok. Hedef: vitrin %{a}, nasıl yaptım %{b}, gündem %{c}.": "No posts planned for this month. Target: showcase {a}%, how I made it {b}%, trending {c}%.",
      "Bu ay neyi başarmak istiyoruz?": "What do we want to achieve this month?",
      "Bu ayın karışımı": "This month's mix",
      "Bu ayın odağı": "This month's focus",
      "Bu bölümde kayıt yok.": "No entries in this section.",
      "Bu hafta": "This week",
      "Bugün için planlı gönderi yok.": "No post planned for today.",
      "Bugün paylaşılacak ama hazır değil.": "Goes out today but isn't ready.",
      "Bugünün paylaşımı": "Today's post",
      "Caption": "Caption",
      "Caption henüz yok.": "No caption yet.",
      "Caption yok.": "No caption.",
      "Caption'ı kopyala": "Copy caption",
      "Claude ile": "With Claude",
      "Dosya okunamadı": "Couldn't read the file",
      "Düzenle": "Edit",
      "Fikir": "Idea",
      "Fikir masası boş.": "The idea desk is empty.",
      "Fikir masasına at ya da doğrudan \"+ Gönderi\" ile aç.": "Drop it on the idea desk or open it directly with \"+ Post.\"",
      "Gecikti": "Late",
      "Giriş ve güvenlik": "Sign-in and security",
      "Giriş yapan:": "Signed in as:",
      "Gönderi": "Post",
      "Gönderi silinsin mi? Bu geri alınamaz.": "Delete this post? This can't be undone.",
      "Gönderinin yolu": "A post's path",
      "Gönderiye bir yorum kelimesi ve gönderilecek link yazarsın. Panel bunları saklar ve otomasyon kurulmadıysa seni uyarır. DM'i gönderen ayrı bir Instagram aracıdır; panel kendisi mesaj göndermez.": "You add a comment keyword and the link to send to a post. The panel stores them and warns you if the automation isn't set up. A separate Instagram tool sends the DM; the panel doesn't send messages itself.",
      "Gönderiye çevir": "Turn into post",
      "Gönderiye çevrildi, tarih ver": "Turned into a post, give it a date",
      "Görsel işlenemedi": "Couldn't process the image",
      "Görsel ya da video üretimi bekliyor.": "Waiting for image or video production.",
      "Görsel yüklendi, kaydetmeyi unutma": "Image uploaded, don't forget to save",
      "Görsel yüklenemedi": "Couldn't upload the image",
      "Görsel yükleniyor...": "Uploading image...",
      "Görseli kaldır": "Remove image",
      "Hangi gönderi hangi platforma da gidecek? İşaretlediğin anda kaydedilir.": "Which post also goes to which platform? It's saved as soon as you check it.",
      "Hangi seri, hangi hafta, neye dikkat edeceğiz?": "Which series, which week, what should we watch out for?",
      "Henüz bağlantı yok.": "No links yet.",
      "Henüz gönderi yok.": "No posts yet.",
      "Henüz lead magnet yok.": "No lead magnets yet.",
      "Her gönderinin bir türü (vitrin, nasıl yaptım, gündem) ve istersen bir serisi olur. Serileri Ayarlar'dan değiştirebilirsin. Ana sayfadaki karışım çubuğu bu ayın oranını hedefle karşılaştırır.": "Every post has a type (showcase, how I made it, trending) and, if you like, a series. You can change the series in Settings. The mix bar on the home page compares this month's ratio with the target.",
      "Her şey yolunda. Bekleyen bir şey yok.": "All good. Nothing is waiting.",
      "Instagram ızgarasının planlı haliyle nasıl görüneceği. En yeni sol üstte. Kapak görseli eklemediğin gönderilerde kapak metni görünür.": "How the Instagram grid will look as planned. Newest is top left. Posts without a cover image show their cover text.",
      "Kapak görseli yükle": "Upload cover image",
      "Kapak metni": "Cover text",
      "Kapak metni ve caption yazıldı.": "Cover text and caption are written.",
      "Kapak metni:": "Cover text:",
      "Kapak yok": "No cover",
      "Kapat": "Close",
      "Karışım": "Mix",
      "Karışım hedefi (%)": "Mix target (%)",
      "Kaydedildi": "Saved",
      "Kaydedildi. Karışım toplamı %{n}, 100 olması iyi olur.": "Saved. The mix adds up to {n}%; it works best at 100.",
      "Kaydedilemedi: ": "Couldn't save: ",
      "Kaydediliyor...": "Saving...",
      "Kaydet": "Save",
      "Kaynağı aç": "Open resource",
      "Kelime:": "Keyword:",
      "Kopyala": "Copy",
      "Kopyalandı": "Copied",
      "Kopyasını oluştur": "Duplicate",
      "Kullanan gönderiler:": "Used by posts:",
      "Kurgulandı, hazır": "Edited, ready",
      "Kısa, kendine not gibi": "Short, like a note to yourself",
      "Menüyü aç": "Open menu",
      "Metin hazır": "Copy ready",
      "Metni kopyala": "Copy text",
      "Mevcut tüm veri silinip yedek yüklenecek. Emin misin?": "All current data will be deleted and the backup loaded. Are you sure?",
      "Notlar (senaryo, sahne listesi, müzik)": "Notes (script, shot list, music)",
      "Onay": "Approval",
      "Onay bekliyor": "Awaiting approval",
      "Onay bekliyor.": "Awaiting approval.",
      "Oturum": "Session",
      "Oturumun bitmiş olabilir. Sayfayı yenileyip tekrar giriş yap.": "Your session may have ended. Refresh the page and sign in again.",
      "Panel menüsü": "Panel menu",
      "Panele yalnızca senin e-postanla, Cloudflare'in gönderdiği tek kullanımlık kodla girilir. Veriler sitenin herkese açık kodunda değil, ayrı ve korumalı bir depoda durur. Ayarlar'dan yedeğini indirebilirsin.": "You sign in to the panel only with your email and the one-time code Cloudflare sends. The data isn't in the site's public code; it lives in a separate, protected store. You can download a backup from Settings.",
      "Paylaşıldı. Gönderi linkini ekle.": "Posted. Add the post link.",
      "Paylaşıma hazır. Kapak görselini eklemeyi unutma.": "Ready to post. Don't forget to add the cover image.",
      "Planı Claude ile konuştuğunda, hazırlanan yedek dosyasını Ayarlar'daki \"Yedeği yükle\" ile panele ekleyebilirsin.": "When you talk the plan through with Claude, you can add the prepared backup file to the panel with \"Upload backup\" in Settings.",
      "Platformlar": "Platforms",
      "Referans": "Reference",
      "Referanslar, karakterler, mekanlar, promptlar, müzikler, şablonlar.": "References, characters, locations, prompts, music, templates.",
      "Seriler (virgülle ayır)": "Series (separate with commas)",
      "Seriler ve notlar": "Series and notes",
      "Seriler ve saat": "Series and time",
      "Seriler ve türler": "Series and types",
      "Seç": "Choose",
      "Sil": "Delete",
      "Silinsin mi? Bu geri alınamaz.": "Delete it? This can't be undone.",
      "Sonraki 3 gün": "Next 3 days",
      "Sonraki aşama": "Next stage",
      "Sonraki ›": "Next ›",
      "Story'ler sayılmaz. Toplam {n} gönderi.": "Stories aren't counted. {n} posts in total.",
      "Sık açtığın sayfalar: Drive klasörleri, Canva, Higgsfield, Magnific, Instagram.": "Pages you open often: Drive folders, Canva, Higgsfield, Magnific, Instagram.",
      "Tarih yok": "No date",
      "Tarihi geçti, hala \"{stage}\" aşamasında.": "Its date has passed and it's still at \"{stage}.\"",
      "Tarihsiz gönderiler Aşama panosunda durur.": "Posts without a date stay on the Stage board.",
      "Tasarım": "Design",
      "Telefonda küçük önizleme için. Asıl dosya Drive'da kalsın.": "For a small preview on your phone. Keep the original file in Drive.",
      "Tüm panel verisini (gönderiler, fikirler, kapaklar) tek dosya olarak indir ya da bir yedeği geri yükle.": "Download all panel data (posts, ideas, covers) as one file, or restore a backup.",
      "Tümü": "All",
      "Varsayılan paylaşım saati": "Default posting time",
      "Vazgeç": "Cancel",
      "Yarın paylaşılacak, caption boş.": "Goes out tomorrow, caption is empty.",
      "Yayında": "Published",
      "Yazdıkların, alandan çıkınca kendiliğinden kaydedilir.": "What you write is saved automatically when you leave the field.",
      "Yedek": "Backup",
      "Yedeği indir": "Download backup",
      "Yedeği yükle": "Upload backup",
      "Yeni gönderi": "New post",
      "Yorum kelimesi ve DM": "Comment keyword and DM",
      "Yorum kelimesiyle DM'den gönderilecek kaynaklar: kılavuz, paket, şablon. Panel kelimeyi ve linki saklar, DM'i kendisi göndermez.": "Resources sent by DM for a comment keyword: guide, pack, template. The panel stores the keyword and link; it doesn't send the DM itself.",
      "Yükleniyor...": "Loading...",
      "Yüklerken mevcut verinin tamamını sil": "Delete all current data when uploading",
      "\"{kw}\" kelimesi için DM otomasyonu henüz kurulmadı.": "DM automation for the keyword \"{kw}\" isn't set up yet.",
      "bilinmiyor": "unknown",
      "geciken": "late",
      "onay bekleyen": "awaiting approval",
      "yayına hazır": "ready to publish",
      "yayında": "published",
      "{n} gönderi": "{n} posts",
      "{n} kayıt yüklendi": "{n} entries loaded",
      "Çıkış yap": "Sign out",
      "Önceki aşama": "Previous stage",
      "Üretildi, kurguda": "Produced, in editing",
      "Üretilecek": "To produce",
      "Üretim bitti, kurgu sürüyor.": "Production is done, editing is in progress.",
      "‹ Önceki": "‹ Previous",
      "Vitrin": "Showcase",
      "Nasıl yaptım": "How I made it",
      "Gündem": "Trending",
      "Diğer": "Other",
      "Reel": "Reel",
      "Karosel": "Carousel",
      "Tekli görsel": "Single image",
      "Story": "Story",
      "Yok": "None",
      "Kurulacak": "To set up",
      "Kuruldu": "Set up",
      "Karakter": "Character",
      "Mekan": "Location",
      "Obje": "Object",
      "Kıyafet": "Outfit",
      "Prompt": "Prompt",
      "Müzik": "Music",
      "Şablon": "Template",
      "Taslak": "Draft",
      "Hazır": "Ready",
      "Sitede": "On the site",
      "Hedefler": "Goals",
      "Kasım 2027 hedefleri, ara hedefler, ölçütler.": "November 2027 goals, milestones, metrics.",
      "Kitle": "Audience",
      "Kimin için üretiyoruz, ne arıyorlar, neden takip ederler.": "Who we make it for, what they're looking for, why they follow.",
      "İçerik karışımı": "Content mix",
      "Vitrin, nasıl yaptım ve gündem oranları; hangi gün hangisi.": "Showcase, how I made it and trending ratios; which goes on which day.",
      "Seriler": "Series",
      "Sektör serileri, hayali markalar, sıra.": "Sector series, made-up brands, order.",
      "Ses ve ton": "Voice and tone",
      "Nasıl konuşuyoruz, caption kuralları, dil.": "How we talk, caption rules, language.",
      "Görsel dil": "Visual language",
      "Renkler, kapak düzeni, yazı kullanımı.": "Colors, cover layout, use of text.",
      "Yayın ritmi": "Posting rhythm",
      "Haftada kaç gönderi, saatler, story planı.": "Posts per week, times, story plan.",
      "Kurallar": "Rules",
      "Asla yapmadıklarımız, dikkat edilecekler.": "What we never do, what to watch out for.",
      "Günlük": "Daily",
      "Plan": "Plan",
      "Takvim": "Calendar",
      "Üretim": "Production",
      "Üretim paneli": "Production studio",
      "Üretim projesini aç": "Open production project",
      "Aşama panosu": "Stage board",
      "Metinler": "Copy",
      "Feed önizleme": "Feed preview",
      "Aylık plan": "Monthly plan",
      "Strateji": "Strategy",
      "Lead magnet": "Lead magnet",
      "Fikir masası": "Idea desk",
      "Bildirimler": "Notifications",
      "Kütüphane": "Library",
      "Bağlantılar": "Links",
      "Nasıl çalışır": "How it works",
      "Ayarlar": "Settings",
      "Kütüphane kaydı": "Library entry",
      "Bağlantı": "Link",
      "Tür": "Type",
      "Seri": "Series",
      "Referans linki": "Reference link",
      "Not": "Note",
      "Ad": "Name",
      "Kategori": "Category",
      "Link": "Link",
      "Not ya da prompt metni": "Note or prompt text",
      "Adres": "Address",
      "Durum": "Status",
      "Yorum kelimesi": "Comment keyword",
      "Kaynak linki": "Resource link",
      "Tarih": "Date",
      "Saat": "Time",
      "Format": "Format",
      "DM otomasyonu": "DM automation",
      "DM'de gönderilecek link": "Link to send in the DM",
      "Tasarım linki (Canva, Drive)": "Design link (Canva, Drive)",
      "Üretim dosyaları linki": "Production files link",
      "Yayınlanan gönderi linki": "Published post link",
      "Instagram": "Instagram",
      "TikTok": "TikTok",
      "YouTube Shorts": "YouTube Shorts",
      "Threads": "Threads",
      "LinkedIn": "LinkedIn",
      "Pinterest": "Pinterest",
      "Üretim arşivi": "Production archive",
      "Üretimler": "Productions",
      "+ Üretim ekle": "+ Add production",
      "Önizleme görseli linki": "Preview image link",
      "Üretim linki": "Production link",
      "Kaldır": "Remove",
      "{n} üretim": "{n} productions",
      "Higgsfield ve Magnific üretimlerinin linkleri. Üretimi panel yapmaz, kredi harcamaz; burada sadece linkler ve önizlemeler durur.": "Links to Higgsfield and Magnific productions. The panel doesn't produce anything or spend credits; it only keeps links and previews here.",
      "Henüz üretim eklenmedi. Gönderi kartında \"Üretimler\" bölümünden ekleyebilirsin.": "No productions yet. You can add them in the \"Productions\" section of a post card.",
      "Gönderisiz": "No post",
      "Claude'a not": "Note to Claude",
      "Claude'a notlar": "Notes to Claude",
      "Plan, revize ya da soru yaz. Köprü kurulduktan sonra Claude bu notları okuyup yanıtını buraya bırakır.": "Write a plan, revision or question. Once the bridge is set up, Claude reads these notes and leaves its answer here.",
      "Notun": "Your note",
      "İlgili gönderi (isteğe bağlı)": "Related post (optional)",
      "Notu kaydet": "Save note",
      "Zamanlandı": "Scheduled",
      "Onaylandı, paylaşım saatine kuruldu.": "Approved and set for its posting time.",
      "Poster": "Poster",
      "Yol haritası": "Roadmap",
      "Ana akış, temalar, kitle ve yayın kuralı.": "Main flow, themes, audience and posting rule.",
      "Sabah": "Morning",
      "Gün içi": "Daytime",
      "Akşam": "Evening",
      "Saat paylaşım aralığının dışında ({a} - {b}).": "The time is outside the posting window ({a} - {b}).",
      "Saat, {g} dakikalık dilimlerden birine denk gelmiyor.": "The time doesn't fall on one of the {g}-minute slots.",
      "Sabah diliminde \"{t}\" teması var. Sabahlar pozitif temalara ayrılmış.": "The morning slot has the \"{t}\" theme. Mornings are for positive themes.",
      "Akşam diliminde \"{t}\" teması var. Akşamlar ders, pişmanlık ve daha iyi olma temalarına ayrılmış.": "The evening slot has the \"{t}\" theme. Evenings are for lessons, regret and becoming better.",
      "Aynı gün ve saatte başka bir gönderi var.": "Another post is set for the same day and time.",
      "Saat dilimleri": "Time slots",
      "Tema": "Theme",
      "Yayın kuralı": "Posting rule",
      "Paylaşımlar {a} ile {b} arasında, {g} dakika arayla: günde {n} dilim.": "Posts go out between {a} and {b}, every {g} minutes: {n} slots a day.",
      "Kuralı Ayarlar'dan değiştirebilirsin. Kurala uymayan gönderiler Bildirimler'de görünür.": "You can change the rule in Settings. Posts that break it show up in Alerts.",
      "İlk paylaşım": "First post",
      "Son paylaşım sınırı": "Latest posting time",
      "Aralık (dakika)": "Gap (minutes)",
      "Sabah dilimi bitişi": "Morning slot ends",
      "Akşam dilimi başlangıcı": "Evening slot starts",
      "Temalar (her satıra bir tema: Tema | sabah, aksam ya da serbest)": "Themes (one per line: Theme | sabah, aksam or serbest)",
      "Kuralı kaydet": "Save rule",
      "Kural kaydedildi": "Rule saved",
      "Claude'dan gelenler": "From Claude",
      "Claude yazdı": "Written by Claude",
      "Claude'un önerisi": "Claude's suggestion",
      "Öneriyi taslağa al": "Use as draft",
      "Kabul edildi": "Accepted",
      "Sen": "You",
      "Instagram kontrolü": "Instagram check",
      "Son değiştiren: {who} · {t}": "Last changed by: {who} · {t}",
      "Aşamayı sen değiştirmezsen paylaşım Instagram'da görünür görünmez Paylaşıldı'ya geçer.": "If you don't change the stage, it moves to Published as soon as the post shows up on Instagram.",
      "Instagram'da aç": "Open on Instagram",
      "Planlandı": "Scheduled",
      "Paylaşıldı": "Published",
      "paylaşıldı": "published",
      "Onaylandı": "Approved",
      "Onaylandı, paylaşım saatini bekliyor. Gönderide Onaylandı'yı seçince kart buraya geçer.": "Approved and waiting for its posting time. Picking Approved on a post moves the card here.",
      "Instagram'da yayında. Gönderi linkini ekle.": "Live on Instagram. Add the post link.",
      "Onay vermediğin gönderi. Kartta kalır, paylaşılmaz.": "A post you didn't approve. It stays on the board and isn't posted.",
      "Reddedildi": "Rejected",
      "Claude'un hazırladığı yeni kayıtlar ve değişiklikler. Sen kabul edene kadar hiçbir şey panele işlenmez.": "New entries and changes Claude prepared. Nothing is added to the panel until you accept it.",
      "Değişiklik: {t}": "Change: {t}",
      "Yeni kayıt": "New entry",
      "Kabul et": "Accept",
      "Tümünü kabul et ({n})": "Accept all ({n})",
      "{n} öneri işlendi": "{n} suggestions applied",
      "Reddet": "Reject",
      "Claude'dan henüz bir şey gelmedi.": "Nothing from Claude yet.",
      "Claude köprüsü": "Claude bridge",
      "Şimdi eşitle": "Sync now",
      "Köprü henüz kurulmadı. Özel veri deposu ve anahtar eklenince panel 5 dakikada bir Claude ile eşitlenir.": "The bridge isn't set up yet. Once the private data repository and key are added, the panel syncs with Claude every 5 minutes.",
      "Son eşitleme: {t}. Gelen kayıt: {n}.": "Last sync: {t}. Entries received: {n}.",
      "Son eşitleme başarısız ({t}): {e}": "Last sync failed ({t}): {e}",
      "İşlendi": "Applied",
      "Eşitleniyor...": "Syncing...",
      "Eşitlendi": "Synced",
      "Eşitlenemedi: {e}": "Sync failed: {e}",
      "Not boş olamaz": "The note can't be empty",
      "Yeni": "New",
      "Okundu": "Read",
      "Yapıldı": "Done",
      "Claude'un yanıtı": "Claude's answer",
      "Yapıldı işaretle": "Mark as done",
      "Henüz not yok.": "No notes yet.",
      "Instagram DM'leri": "Instagram DMs",
      "Gelen DM ve yorumlar. Panel hiçbir mesajı kendisi göndermez; yanıt taslağını burada yazıp Instagram'dan sen gönderirsin.": "Incoming DMs and comments. The panel never sends a message itself; you write a reply draft here and send it yourself from Instagram.",
      "Henüz mesaj yok. Instagram bağlantısı kurulunca yeni DM ve yorumlar burada görünür.": "No messages yet. Once Instagram is connected, new DMs and comments show up here.",
      "DM": "DM",
      "Yorum": "Comment",
      "Giden": "Sent",
      "Okundu işaretle": "Mark as read",
      "Yanıt taslağı": "Reply draft",
      "Taslağı kaydet": "Save draft",
      "Taslağı kopyala": "Copy draft",
      "Eşleşen yorum kelimesi: {kw}. Önerilen link: {link}": "Matching comment keyword: {kw}. Suggested link: {link}",
      "Ek: {t}": "Attachment: {t}",
      "Tümünü okundu yap": "Mark all as read",
      "%{p} · hedef yok": "{p}% · no target",
      "Hedef yok": "No target",
      "Story'ler ve reddedilen gönderiler sayılmaz. Toplam {n} gönderi.": "Stories and rejected posts aren't counted. {n} posts in total.",
      "Boş bıraktığın türün hedefi yoktur; çubukta sadece gerçek payı görünür.": "A type you leave empty has no target; the bar shows only its actual share.",
      "Seçimi bitir": "Done selecting",
      "Haftayı seç": "Select week",
      "Günü seç": "Select day",
      "Kartlara dokunarak seç, bir günün tamamı için gün başlığındaki \"Günü seç\" düğmesine bas. İşlem alttaki çubuktan yapılır.": "Tap cards to select them, or press \"Select day\" under a day's header for the whole day. Act from the bar at the bottom.",
      "{n} seçili": "{n} selected",
      "Onayla": "Approve",
      "Onay bekliyor'a al": "Set to awaiting approval",
      "Aşamayı değiştir": "Change stage",
      "Seçimi temizle": "Clear selection",
      "{n} gönderi güncellendi": "{n} posts updated",
      "{n} paylaşılmış gönderi atlandı": "{n} published posts skipped",
      "{n} gönderi reddedilsin mi? İstediğin zaman geri alabilirsin.": "Reject {n} posts? You can undo it any time.",
      "Tüm seriler": "All series",
      "Tüm temalar": "All themes",
      "Buraya taşıdığın kart onaylanmış sayılır.": "A card you move here counts as approved.",
      "Instagram kontrolü kartları 5 dakikada bir buraya kendisi taşır.": "The Instagram check moves cards here by itself every 5 minutes.",
      "ve {n} eski paylaşım daha": "and {n} older posts",
      "Onay vermediğin gönderiler. Kartı açıp Onay bekliyor'a alırsan panoya döner.": "Posts you didn't approve. Open a card and set it to awaiting approval to put it back on the board.",
      "Kartı oklarla bir sonraki aşamaya taşı. Paylaşıldı'ya Instagram kontrolü taşır; elle yaptığın değişiklik her zaman önce gelir.": "Move a card to the next stage with the arrows. The Instagram check moves cards to Published; a change you make by hand always comes first.",
      "Yaklaşanlar": "Upcoming",
      "Bu filtrede gönderi yok.": "No posts in this filter.",
      "Instagram en fazla 2200 karakter kabul eder.": "Instagram accepts at most 2,200 characters.",
      "Instagram en fazla 30 etiket kabul eder.": "Instagram accepts at most 30 hashtags.",
      "Posterdeki cümle:": "Line on the poster:",
      "{n} karakter · {h} etiket": "{n} characters · {h} hashtags",
      "Instagram bağlı: paylaşılan gönderiler 5 dakikada bir kendiliğinden Paylaşıldı olur ve linki eklenir. Diğer platformlar henüz bağlı değil; işaretler sadece planındır ve işaretlediğin anda kaydedilir.": "Instagram is connected: published posts turn Published by themselves every 5 minutes and get their link. The other platforms aren't connected yet; the checks are just your plan and are saved as soon as you tick them.",
      "Instagram'da yayında. Instagram kontrolü kartı 5 dakikada bir kendisi buraya taşır ve linki ekler.": "Live on Instagram. The Instagram check moves the card here by itself every 5 minutes and adds the link.",
      "Toplu onay": "Bulk approval",
      "Takvimde \"Seç\" düğmesine bas, kartları ya da bir günün tamamını seç; alttaki çubuktan onayla, reddet ya da aşamayı değiştir. Aynı kurallar geçerli: onaylanan kart Planlandı olur, kararların Claude'a gider.": "On the calendar, press \"Select,\" pick cards or a whole day, then approve, reject or change the stage from the bar at the bottom. The same rules apply: an approved card becomes Scheduled, and your decisions go to Claude.",
      "Seriler, türler ve temalar": "Series, types and themes",
      "Her gönderinin bir türü (poster, vitrin, nasıl yaptım, gündem), istersen bir serisi ve bir teması olur. Temalar ve saat dilimleri yayın kuralından gelir; kuralı Ayarlar'dan değiştirebilirsin.": "Every post has a type (poster, showcase, how I made it, trending) and, if you like, a series and a theme. Themes and time slots come from the posting rule; you can change the rule in Settings.",
      "Panel 5 dakikada bir Claude ile eşitlenir. Claude'un hazırladıkları \"Claude'dan gelenler\"de onayını bekler; senin onay kararların ve notların Claude'a gider.": "The panel syncs with Claude every 5 minutes. What Claude prepares waits for your OK in \"From Claude\"; your approval decisions and notes go to Claude."
  };
  const T = (s, v) => {
    let o = LANG === "en" && EN[s] !== undefined ? EN[s] : s;
    if (v) for (const k of Object.keys(v)) o = o.split("{" + k + "}").join(String(v[k]));
    return o;
  };
  const wd = () => (LANG === "en" ? WD_EN : WD_TR);
  const months = () => (LANG === "en" ? MONTHS_EN : MONTHS_TR);

  // ---------- Durum ----------
  const state = { items: new Map(), email: null, weekStart: null, monthCursor: null, libFilter: "", feedOnlyIg: true, prodFilter: "", prodTheme: "", textFilter: "yaklasan", platFilter: "yaklasan", selMode: false, sel: new Set() };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const label = (list, key) => { const hit = list.find((x) => x[0] === key); return hit ? T(hit[1]) : (key || ""); };
  const uid = (p) => p + "_" + (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "").slice(0, 16) : Math.random().toString(36).slice(2, 18));
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");

  // ---------- Tarih ----------
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const w = (x.getDay() + 6) % 7; return addDays(x, -w); };
  const todayStr = () => ymd(new Date());
  const niceDate = (s) => {
    if (!s) return T("Tarih yok");
    const d = parse(s); const w = wd()[(d.getDay() + 6) % 7];
    return LANG === "en" ? `${w}, ${months()[d.getMonth()].slice(0, 3)} ${d.getDate()}` : `${d.getDate()} ${months()[d.getMonth()]} ${w}`;
  };

  // ---------- Sunucu ----------
  async function api(path, opts = {}) {
    const headers = { "x-panel": "1" };
    let body = opts.body;
    if (body !== undefined && !(body instanceof Blob)) { headers["content-type"] = "application/json"; body = JSON.stringify(body); }
    if (body instanceof Blob) headers["content-type"] = body.type;
    let res;
    try {
      res = await fetch("/api/panel/" + path, { method: opts.method || "GET", headers, body, credentials: "same-origin", redirect: "manual" });
    } catch (e) {
      throw new Error(T("Bağlantı yok ya da oturum bitti. Sayfayı yenile."));
    }
    if (res.type === "opaqueredirect" || res.status === 401 || res.status === 403) throw new Error(T("Oturumun bitmiş olabilir. Sayfayı yenileyip tekrar giriş yap."));
    if (!res.ok) { let m = res.status; try { m = (await res.json()).error || m; } catch {} throw new Error(T("Kaydedilemedi: ") + m); }
    return res.json();
  }

  function setSync(text) { $("#sync").textContent = text; }
  let toastTimer;
  function toast(text) {
    const t = $("#toast"); t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  const list = (kind) => [...state.items.values()].filter((i) => i.kind === kind);
  const get = (id) => state.items.get(id);
  const settings = () => ({ ...DEFAULT_SETTINGS, ...(get("settings")?.data || {}) });

  // ---------- Yayın kuralı (saat dilimleri ve temalar) ----------
  // Kuralın kendisi koda değil, panel verisine ("rules" kaydı) yazılır.
  const PARTS = [["sabah", "Sabah"], ["serbest", "Gün içi"], ["aksam", "Akşam"]];
  const rules = () => ({ start: "", end: "", gap: 0, morningEnd: "", nightStart: "", themes: [], ...(get("rules")?.data || {}) });
  const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const fmtMin = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  function ruleSpan(r = rules()) {
    const s0 = toMin(r.start), e0 = toMin(r.end);
    if (s0 === null || e0 === null) return null;
    return { s: s0, e: e0 <= s0 ? e0 + 1440 : e0 };
  }
  const adj = (m, sp) => (m < sp.s ? m + 1440 : m);
  function slots(r = rules()) {
    const sp = ruleSpan(r); const g = Number(r.gap) || 0;
    if (!sp || g < 5) return [];
    const out = []; for (let m = sp.s; m <= sp.e; m += g) out.push(fmtMin(m));
    return out;
  }
  function partOf(time, r = rules()) {
    const sp = ruleSpan(r); const m0 = toMin(time);
    if (!sp || m0 === null) return "";
    const m = adj(m0, sp);
    if (m > sp.e) return "disari";
    const me = toMin(r.morningEnd), ns = toMin(r.nightStart);
    if (me !== null && m <= adj(me, sp)) return "sabah";
    if (ns !== null && m >= adj(ns, sp)) return "aksam";
    return "serbest";
  }
  const themeOf = (name, r = rules()) => (r.themes || []).find((x) => x.name === name);

  async function save(id, kind, data) {
    setSync(T("Kaydediliyor..."));
    try {
      const r = await api("items/" + id, { method: "PUT", body: { kind, data } });
      state.items.set(id, { id, kind, data, updated: r.updated });
      setSync(T("Kaydedildi"));
      return true;
    } catch (e) { setSync(""); toast(e.message); return false; }
  }
  async function remove(id) {
    try { await api("items/" + id, { method: "DELETE" }); state.items.delete(id); return true; }
    catch (e) { toast(e.message); return false; }
  }

  // ---------- Gönderi yardımcıları ----------
  const posts = () => list("post").sort((a, b) => ((a.data.date || "9999") + (a.data.time || "")).localeCompare((b.data.date || "9999") + (b.data.time || "")));
  const postsOn = (day) => posts().filter((p) => p.data.date === day);
  // Onay kararı: bekliyor | onaylandi | reddedildi. Eski kayıtlardaki "approval" alanından türetilir.
  const STAGE_BY = { atakan: "Sen", instagram: "Instagram kontrolü", claude: "Claude" };
  const DECISIONS = [["bekliyor", "Onay bekliyor"], ["onaylandi", "Onaylandı"], ["reddedildi", "Reddedildi"]];
  const decisionOf = (d) => d.decision || (d.approval ? "bekliyor" : (d.stage === "planlandi" || d.stage === "yayinda" ? "onaylandi" : "bekliyor"));
  // Kartta görünen durum: Paylaşıldı, Reddedildi, Onay bekliyor, Planlandı.
  function statusOf(d) {
    if (d.stage === "yayinda") return ["paylasildi", "Paylaşıldı"];
    const dec = decisionOf(d);
    if (dec === "reddedildi") return ["reddedildi", "Reddedildi"];
    if (dec === "bekliyor") return ["bekliyor", "Onay bekliyor"];
    return ["planlandi", "Planlandı"];
  }
  // Onay ve aşama değişikliği için tek kural (form, toplu işlem, üretim panosu):
  // Onaylandı -> Planlandı; Planlandı'dan onay geri alınırsa -> Kurgulandı, hazır;
  // Planlandı'ya taşınan kart onaylanmış sayılır; elle yapılan her aşama değişikliği "Sen" olarak kaydedilir.
  function applyChange(d, { decision, stage } = {}) {
    const out = { ...d };
    const now = Date.now();
    const prevDec = decisionOf(d);
    if (stage && stage !== out.stage) out.stage = stage;
    if (stage === "planlandi" && !decision && prevDec !== "onaylandi") decision = "onaylandi";
    if (decision) {
      if (decision !== prevDec) out.decidedAt = now;
      out.decision = decision; out.approval = decision === "bekliyor";
      if (decision !== prevDec && out.stage !== "yayinda") {
        if (decision === "onaylandi" && !stage) out.stage = "planlandi";
        if (decision !== "onaylandi" && out.stage === "planlandi") out.stage = "hazir";
      }
    }
    if (out.stage !== d.stage) { out.stageBy = "atakan"; out.stageAt = now; }
    return out;
  }
  const seriesList = () => [...new Set([...posts().map((p) => p.data.series).filter(Boolean), ...(settings().series || [])])];
  const partLabel = (time) => { const k = partOf(time); return k && k !== "disari" ? label(PARTS, k) : ""; };
  const isLate = (p) => p.data.date && p.data.date < todayStr() && p.data.stage !== "yayinda" && decisionOf(p.data) !== "reddedildi";
  function coverHtml(p, cls = "") {
    const d = p.data;
    const img = d.coverImg ? `<img src="/api/panel/img/${esc(d.coverImg)}" alt="" loading="lazy">` : "";
    return `<div class="cover t-${esc(d.type || "diger")} ${cls}">${img}${img ? "" : esc(d.coverText || d.title || T("Kapak yok"))}</div>`;
  }
  function pcard(p, opts = {}) {
    const d = p.data;
    const late = isLate(p) ? `<span class="chip warn">${T("Gecikti")}</span>` : "";
    const [sk, sl] = statusOf(d);
    const early = !["planlandi", "yayinda"].includes(d.stage);
    const pick = opts.pick ? ` data-pick="${esc(p.id)}" aria-pressed="${state.sel.has(p.id)}"` : ` data-open="${esc(p.id)}"`;
    return `<button class="pcard t-${esc(d.type || "diger")}${opts.pick ? " pickable" : ""}"${pick}>
      ${opts.thumb ? coverHtml(p, "thumb") : ""}
      <span class="pt">${esc(d.title || T("Adsız gönderi"))}</span>
      <span class="meta">${d.time ? `<b>${esc(d.time)}</b>` : ""}<span>${esc(label(FORMATS, d.format))}</span>${d.series ? `<span>· ${esc(d.series)}</span>` : ""}</span>
      ${d.theme ? `<span class="meta"><span class="chip theme">${esc(d.theme)}</span></span>` : ""}
      <span class="meta">${early ? `<span class="chip st-${esc(d.stage)}">${esc(label(STAGES, d.stage))}</span>` : ""}<span class="chip ds-${sk}">${esc(T(sl))}</span>${late}${(d.productions || []).length ? `<span class="chip">${T("{n} üretim", { n: d.productions.length })}</span>` : ""}</span>
    </button>`;
  }

  // ---------- Menü ----------
  const ROUTES = [
    ["Günlük", null],
    ["", "Ana sayfa"], ["dm", "Instagram DM'leri"], ["claude", "Claude'a not"], ["gelenler", "Claude'dan gelenler"], ["takvim", "Takvim"], ["studyo", "Üretim paneli"], ["uretim", "Aşama panosu"], ["metinler", "Metinler"], ["platformlar", "Platformlar"], ["feed", "Feed önizleme"],
    ["Plan", null],
    ["aylik", "Aylık plan"], ["strateji", "Strateji"], ["lead", "Lead magnet"], ["fikir", "Fikir masası"], ["uretimler", "Üretim arşivi"],
    ["Diğer", null],
    ["bildirimler", "Bildirimler"], ["kutuphane", "Kütüphane"], ["baglantilar", "Bağlantılar"], ["nasil", "Nasıl çalışır"], ["ayarlar", "Ayarlar"],
  ];
  const alertHooks = [];
  function alerts() {
    const t = todayStr(); const tomorrow = ymd(addDays(new Date(), 1));
    const out = [];
    for (const p of posts()) {
      const d = p.data;
      if (isLate(p)) out.push({ p, level: "warn", text: T("Tarihi geçti, hala \"{stage}\" aşamasında.", { stage: label(STAGES, d.stage) }) });
      else if (d.date === t && d.stage !== "yayinda" && d.stage !== "hazir" && d.stage !== "planlandi") out.push({ p, level: "warn", text: T("Bugün paylaşılacak ama hazır değil.") });
      else if (d.date === tomorrow && !String(d.caption || "").trim()) out.push({ p, level: "info", text: T("Yarın paylaşılacak, caption boş.") });
      if (decisionOf(d) === "reddedildi") continue;
      if (decisionOf(d) === "bekliyor") out.push({ p, level: "info", text: T("Onay bekliyor.") });
      if (d.time && d.stage !== "yayinda") {
        const r = rules(); const part = partOf(d.time, r);
        if (part === "disari") out.push({ p, level: "warn", text: T("Saat paylaşım aralığının dışında ({a} - {b}).", { a: r.start, b: r.end }) });
        else if (part) {
          if (slots(r).length && !slots(r).includes(d.time)) out.push({ p, level: "info", text: T("Saat, {g} dakikalık dilimlerden birine denk gelmiyor.", { g: r.gap }) });
          const th = d.theme ? themeOf(d.theme, r) : null;
          if (th && part === "sabah" && th.slot === "aksam") out.push({ p, level: "warn", text: T("Sabah diliminde \"{t}\" teması var. Sabahlar pozitif temalara ayrılmış.", { t: d.theme }) });
          if (th && part === "aksam" && th.slot !== "aksam") out.push({ p, level: "warn", text: T("Akşam diliminde \"{t}\" teması var. Akşamlar ders, pişmanlık ve daha iyi olma temalarına ayrılmış.", { t: d.theme }) });
        }
        if (d.date && posts().some((o) => o.id !== p.id && o.data.date === d.date && o.data.time === d.time)) out.push({ p, level: "warn", text: T("Aynı gün ve saatte başka bir gönderi var.") });
      }
      if (d.keyword && d.automation !== "hazir" && d.stage !== "yayinda" && d.date && d.date <= ymd(addDays(new Date(), 3))) out.push({ p, level: "info", text: T("\"{kw}\" kelimesi için DM otomasyonu henüz kurulmadı.", { kw: d.keyword }) });
    }
    for (const hook of alertHooks) out.push(...hook());
    return out;
  }
  const unreadDm = () => list("dm").filter((m) => !m.data.read && !m.data.outgoing).length;
  const openNotes = () => list("cnote").filter((m) => m.data.reply && m.data.status !== "yapildi").length;
  const waitingProps = () => list("proposal").filter((m) => (m.data.status || "bekliyor") === "bekliyor").length;
  function renderMenu(active) {
    const n = alerts().filter((a) => a.level === "warn").length;
    $("#menu").innerHTML = ROUTES.map(([k, t]) => t === null
      ? `<div class="grp">${esc(T(k))}</div>`
      : `<a href="#/${k}" ${k === active ? 'aria-current="page"' : ""}><span>${esc(T(t))}</span>${k === "bildirimler" && n ? `<span class="count">${n}</span>` : ""}${k === "dm" && unreadDm() ? `<span class="count">${unreadDm()}</span>` : ""}${k === "claude" && openNotes() ? `<span class="count">${openNotes()}</span>` : ""}${k === "gelenler" && waitingProps() ? `<span class="count">${waitingProps()}</span>` : ""}</a>`).join("");
  }

  // ---------- Görünümler ----------
  const views = {};

  views[""] = () => {
    const t = todayStr();
    const todays = postsOn(t);
    const next = [1, 2, 3].map((i) => ymd(addDays(new Date(), i)));
    const all = posts();
    const waiting = all.filter((p) => p.data.stage !== "yayinda" && decisionOf(p.data) === "bekliyor");
    const late = all.filter(isLate);
    const counts = STAGES.map(([k, l]) => [T(l), all.filter((p) => p.data.stage === k).length]);
    const todayHtml = todays.length ? todays.map((p) => {
      const d = p.data;
      return `<div class="box today">${coverHtml(p)}<div class="grid" style="gap:.5rem">
        <div class="row"><b style="font-family:Anton;font-size:1.6rem;font-weight:400">${esc(d.time || "--:--")}</b><span class="chip st-${esc(d.stage)}">${esc(label(STAGES, d.stage))}</span><span class="chip">${esc(label(TYPES, d.type))}</span><span class="chip">${esc(label(FORMATS, d.format))}</span></div>
        <h3>${esc(d.title || T("Adsız gönderi"))}</h3>
        ${d.caption ? `<div class="caption">${esc(d.caption)}</div>` : `<p class="muted small">${T("Caption henüz yok.")}</p>`}
        <div class="row">${d.caption ? `<button class="btn sm" data-copy="${esc(p.id)}">${T("Caption'ı kopyala")}</button>` : ""}<button class="btn sm ghost" data-open="${esc(p.id)}">${T("Aç")}</button>${safeUrl(d.designLink) ? `<a class="btn sm ghost" href="${esc(safeUrl(d.designLink))}" target="_blank" rel="noopener">${T("Tasarım")}</a>` : ""}</div>
      </div></div>`;
    }).join("") : `<div class="empty">${T("Bugün için planlı gönderi yok.")}</div>`;
    return `
      <section><p class="kicker">${esc(niceDate(t))}</p><h2 class="sec">${T("Bugünün paylaşımı")}</h2><div class="grid">${todayHtml}</div></section>
      <section class="grid g4">
        <a class="box stat orange" href="#/bildirimler" style="text-decoration:none"><b>${waiting.length}</b><span>${T("onay bekleyen")}</span></a>
        <a class="box stat ink" href="#/bildirimler" style="text-decoration:none"><b>${late.length}</b><span>${T("geciken")}</span></a>
        <div class="box stat"><b>${all.filter((p) => p.data.stage === "hazir").length}</b><span>${T("yayına hazır")}</span></div>
        <div class="box stat"><b>${all.filter((p) => p.data.stage === "yayinda").length}</b><span>${T("paylaşıldı")}</span></div>
      </section>
      <section><h2 class="sec">${T("Sonraki 3 gün")}</h2><div class="grid g3">${next.map((d) => `<div class="day"><h3><span>${esc(niceDate(d))}</span></h3>${postsOn(d).map((p) => pcard(p)).join("") || `<p class="muted small">${T("Boş")}</p>`}<button class="add" data-new="${d}">${T("+ Ekle")}</button></div>`).join("")}</div></section>
      <section class="grid g2">
        <div class="box"><h2 class="sec">${T("Aşamalar")}</h2><table><tbody>${counts.map(([l, n]) => `<tr><td>${esc(l)}</td><td class="c"><b>${n}</b></td></tr>`).join("")}</tbody></table></div>
        <div class="box"><h2 class="sec">${T("Bu ayın karışımı")}</h2>${mixHtml(new Date())}</div>
      </section>`;
  };

  function mixHtml(date) {
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
    const ps = posts().filter((p) => (p.data.date || "").startsWith(key) && p.data.format !== "story" && (decisionOf(p.data) !== "reddedildi" || p.data.stage === "yayinda"));
    const total = ps.length;
    const target = settings().mix || {};
    if (!total) return `<p class="muted small">${T("Bu ay için planlı gönderi yok. Hedef: vitrin %{a}, nasıl yaptım %{b}, gündem %{c}.", { a: target.vitrin ?? 0, b: target.nasil ?? 0, c: target.gundem ?? 0 })}</p>`;
    return `<div class="mix">${TYPES.filter(([k]) => k !== "diger").map(([k, l]) => {
      const n = ps.filter((p) => p.data.type === k).length; const pct = Math.round((n / total) * 100);
      const has = target[k] !== undefined && target[k] !== null && target[k] !== ""; const tg = has ? Number(target[k]) : 0;
      return `<div><div class="lab"><span>${esc(T(l))} · ${T("{n} gönderi", { n })}</span><span>${has ? T("%{p} / hedef %{t}", { p: pct, t: tg }) : T("%{p} · hedef yok", { p: pct })}</span></div><div class="bar2"><i style="width:${pct}%"></i>${has ? `<u style="left:${Math.min(tg, 100)}%"></u>` : ""}</div></div>`;
    }).join("")}<p class="muted small">${T("Story'ler ve reddedilen gönderiler sayılmaz. Toplam {n} gönderi.", { n: total })}</p></div>`;
  }

  views.takvim = () => {
    if (!state.weekStart) state.weekStart = mondayOf(new Date());
    const days = [...Array(7)].map((_, i) => addDays(state.weekStart, i));
    const end = days[6];
    const t = todayStr();
    const sm = state.selMode;
    return `
      <div class="row"><button class="btn ghost sm" data-week="-1">${T("‹ Önceki")}</button><button class="btn ghost sm" data-week="0">${T("Bu hafta")}</button><button class="btn ghost sm" data-week="1">${T("Sonraki ›")}</button>
      <span class="kicker">${LANG === "en" ? `${months()[days[0].getMonth()]} ${days[0].getDate()} - ${months()[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}` : `${days[0].getDate()} ${months()[days[0].getMonth()]} - ${end.getDate()} ${months()[end.getMonth()]} ${end.getFullYear()}`}</span>
      <span style="flex:1"></span>${sm ? `<button class="btn ghost sm" data-pickweek="1">${T("Haftayı seç")}</button>` : ""}<button class="btn sm ${sm ? "" : "ghost"}" id="selToggle" aria-pressed="${sm}">${sm ? T("Seçimi bitir") : T("Seç")}</button></div>
      ${sm ? `<p class="muted small">${T("Kartlara dokunarak seç, bir günün tamamı için gün başlığındaki \"Günü seç\" düğmesine bas. İşlem alttaki çubuktan yapılır.")}</p>` : ""}
      <div class="week ${sm ? "selecting" : ""}">${days.map((d, i) => { const s = ymd(d); const ps = postsOn(s); return `<div class="day ${s === t ? "is-today" : ""}"><h3><span>${wd()[i]}</span><b>${d.getDate()}</b></h3>${sm && ps.length ? `<button class="daypick" data-pickday="${s}">${T("Günü seç")}</button>` : ""}${ps.map((p) => pcard(p, { thumb: true, pick: sm })).join("")}${sm ? "" : `<button class="add" data-new="${s}">${T("+ Ekle")}</button>`}</div>`; }).join("")}</div>
      <p class="muted small">${T("Tarihsiz gönderiler Aşama panosunda durur.")}</p>
      ${sm ? bulkBar() : ""}`;
  };

  function bulkBar() {
    const n = state.sel.size;
    return `<div class="bulkbar" id="bulkbar"><b id="selCount">${T("{n} seçili", { n })}</b>
      <div class="row"><button class="btn sm" data-bulk="onaylandi" ${n ? "" : "disabled"}>${T("Onayla")}</button><button class="btn sm danger" data-bulk="reddedildi" ${n ? "" : "disabled"}>${T("Reddet")}</button><button class="btn sm ghost" data-bulk="bekliyor" ${n ? "" : "disabled"}>${T("Onay bekliyor'a al")}</button>
      <select id="bulkStage" ${n ? "" : "disabled"} aria-label="${T("Aşamayı değiştir")}"><option value="">${T("Aşamayı değiştir")}</option>${STAGES.map(([k, l]) => `<option value="${k}">${esc(T(l))}</option>`).join("")}</select>
      <button class="btn sm ghost" id="selClear" ${n ? "" : "disabled"}>${T("Seçimi temizle")}</button></div></div>`;
  }
  function refreshBulk() {
    const bar = $("#bulkbar"); if (bar) bar.outerHTML = bulkBar();
    $$("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", state.sel.has(b.dataset.pick)));
  }
  async function bulkApply(change) {
    const ids = [...state.sel].filter((id) => get(id));
    let done = 0, skipped = 0;
    const jobs = [];
    for (const id of ids) {
      const p = get(id);
      // Paylaşılmış bir gönderinin onayı geri alınmaz ya da reddedilmez.
      if (change.decision && change.decision !== "onaylandi" && p.data.stage === "yayinda") { skipped++; continue; }
      const next = applyChange(p.data, change);
      if (JSON.stringify(next) === JSON.stringify(p.data)) { done++; continue; }
      jobs.push(() => save(id, "post", next).then((ok) => { if (ok) done++; }));
    }
    for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((f) => f()));
    state.sel.clear(); state.selMode = false; render();
    toast(T("{n} gönderi güncellendi", { n: done }) + (skipped ? " · " + T("{n} paylaşılmış gönderi atlandı", { n: skipped }) : ""));
  }

  views.uretim = () => {
    const f = state.prodFilter, th = state.prodTheme;
    const ps = posts().filter((p) => (!f || p.data.series === f) && (!th || p.data.theme === th));
    const live = ps.filter((p) => decisionOf(p.data) !== "reddedildi" || p.data.stage === "yayinda");
    const rejected = ps.filter((p) => !live.includes(p));
    const themes = (rules().themes || []).map((x) => x.name);
    const mv = (p, i) => `<div class="mv">${i > 0 ? `<button data-mv="${esc(p.id)}" data-to="${STAGES[i - 1][0]}" aria-label="${T("Önceki aşama")}">‹</button>` : "<span></span>"}${i < STAGES.length - 1 && STAGES[i + 1][0] !== "yayinda" ? `<button data-mv="${esc(p.id)}" data-to="${STAGES[i + 1][0]}" aria-label="${T("Sonraki aşama")}">›</button>` : ""}</div>`;
    const cols = STAGES.map(([k, l], i) => {
      let col = live.filter((p) => p.data.stage === k);
      let more = 0;
      if (k === "yayinda") { col = col.slice().reverse(); if (col.length > 12) { more = col.length - 12; col = col.slice(0, 12); } }
      const hint = k === "planlandi" ? T("Buraya taşıdığın kart onaylanmış sayılır.") : k === "yayinda" ? T("Instagram kontrolü kartları 5 dakikada bir buraya kendisi taşır.") : "";
      return `<div class="col"><h3><span>${esc(T(l))}</span><span class="chip">${live.filter((p) => p.data.stage === k).length}</span></h3>${hint ? `<p class="muted small">${hint}</p>` : ""}${col.map((p) => `<div>${pcard(p)}${mv(p, i)}</div>`).join("")}${more ? `<p class="muted small">${T("ve {n} eski paylaşım daha", { n: more })}</p>` : ""}${k === "fikir" ? `<button class="add" data-new="">${T("+ Ekle")}</button>` : ""}</div>`;
    }).join("");
    const rej = `<div class="col rejected"><h3><span>${T("Reddedildi")}</span><span class="chip">${rejected.length}</span></h3><p class="muted small">${T("Onay vermediğin gönderiler. Kartı açıp Onay bekliyor'a alırsan panoya döner.")}</p>${rejected.map((p) => pcard(p)).join("")}</div>`;
    return `
      <div class="filters"><button data-pf="" aria-pressed="${!f}">${T("Tüm seriler")}</button>${seriesList().map((x) => `<button data-pf="${esc(x)}" aria-pressed="${f === x}">${esc(x)}</button>`).join("")}</div>
      ${themes.length ? `<div class="filters"><button data-pt="" aria-pressed="${!th}">${T("Tüm temalar")}</button>${themes.map((x) => `<button data-pt="${esc(x)}" aria-pressed="${th === x}">${esc(x)}</button>`).join("")}</div>` : ""}
      <p class="muted small">${T("Kartı oklarla bir sonraki aşamaya taşı. Paylaşıldı'ya Instagram kontrolü taşır; elle yaptığın değişiklik her zaman önce gelir.")}</p>
      <div class="kanban">${cols}${rej}</div>`;
  };

  const TEXT_FILTERS = [["yaklasan", "Yaklaşanlar"], ["bekliyor", "Onay bekliyor"], ["planlandi", "Planlandı"], ["paylasildi", "Paylaşıldı"], ["reddedildi", "Reddedildi"], ["tumu", "Tümü"]];
  function byStatusFilter(ps, f) {
    if (f === "tumu") return ps;
    if (f === "yaklasan") return ps.filter((p) => !["paylasildi", "reddedildi"].includes(statusOf(p.data)[0]));
    return ps.filter((p) => statusOf(p.data)[0] === f);
  }
  const hashCount = (c) => (String(c || "").match(/#[^\s#]+/g) || []).length;

  views.metinler = () => {
    const f = state.textFilter;
    let ps = byStatusFilter(posts(), f);
    if (f === "paylasildi" || f === "tumu") ps = ps.slice().reverse();
    const filters = `<div class="filters">${TEXT_FILTERS.map(([k, l]) => `<button data-tx="${k}" aria-pressed="${f === k}">${esc(T(l))}</button>`).join("")}</div>`;
    if (!ps.length) return filters + `<div class="empty">${T("Bu filtrede gönderi yok.")}</div>`;
    let lastDay = null;
    return filters + `<div class="list">${ps.map((p) => {
      const d = p.data; const [sk, sl] = statusOf(d);
      const head = d.date !== lastDay ? `<h2 class="sec" style="margin-top:.6rem">${esc(niceDate(d.date))}</h2>` : ""; lastDay = d.date;
      const len = (d.caption || "").length, tags = hashCount(d.caption);
      const warn = len > 2200 ? T("Instagram en fazla 2200 karakter kabul eder.") : tags > 30 ? T("Instagram en fazla 30 etiket kabul eder.") : "";
      const part = partLabel(d.time);
      return `${head}<div class="item">${d.coverImg ? `<div class="tthumb" data-open="${esc(p.id)}">${coverHtml(p, "thumb")}</div>` : ""}<div style="flex:1;min-width:0" class="grid">
        <div class="row"><b>${esc(d.time || "--:--")}</b>${part ? `<span class="muted small">${esc(part)}</span>` : ""}<span class="chip ds-${sk}">${esc(T(sl))}</span>${d.theme ? `<span class="chip theme">${esc(d.theme)}</span>` : ""}${d.keyword ? `<span class="chip">${T("Kelime:")} ${esc(d.keyword)}</span>` : ""}</div>
        <h3>${esc(d.title || T("Adsız gönderi"))}</h3>
        ${d.coverText ? `<p><span class="muted small">${d.type === "poster" ? T("Posterdeki cümle:") : T("Kapak metni:")}</span> ${esc(d.coverText)}</p>` : ""}
        ${d.caption ? `<div class="caption">${esc(d.caption)}</div><p class="muted small">${T("{n} karakter · {h} etiket", { n: len, h: tags })}${warn ? ` · <b class="warnt">${esc(warn)}</b>` : ""}</p>` : `<p class="muted small">${T("Caption yok.")}</p>`}
      </div><div class="acts" style="flex-direction:column">${d.caption ? `<button class="btn sm" data-copy="${esc(p.id)}">${T("Kopyala")}</button>` : ""}<button class="btn sm ghost" data-open="${esc(p.id)}">${T("Düzenle")}</button>${d.igLink && safeUrl(d.igLink) ? `<a class="btn sm ghost" href="${esc(safeUrl(d.igLink))}" target="_blank" rel="noopener">${T("Instagram'da aç")}</a>` : ""}</div></div>`;
    }).join("")}</div>`;
  };

  views.platformlar = () => {
    const f = state.platFilter;
    let ps = byStatusFilter(posts().filter((p) => p.data.format !== "story"), f);
    if (f === "paylasildi" || f === "tumu") ps = ps.slice().reverse();
    const filters = `<div class="filters">${TEXT_FILTERS.map(([k, l]) => `<button data-pfl="${k}" aria-pressed="${f === k}">${esc(T(l))}</button>`).join("")}</div>`;
    const intro = `<p class="muted small">${T("Instagram bağlı: paylaşılan gönderiler 5 dakikada bir kendiliğinden Paylaşıldı olur ve linki eklenir. Diğer platformlar henüz bağlı değil; işaretler sadece planındır ve işaretlediğin anda kaydedilir.")}</p>`;
    if (!ps.length) return filters + intro + `<div class="empty">${T("Bu filtrede gönderi yok.")}</div>`;
    const others = PLATFORMS.filter(([k]) => k !== "instagram");
    return filters + intro + `<div class="tablewrap"><table class="plat"><thead><tr><th>${T("Gönderi")}</th><th>${T("Durum")}</th><th class="c">Instagram</th>${others.map(([, l]) => `<th class="c">${esc(l)}</th>`).join("")}</tr></thead><tbody>
      ${ps.map((p) => {
        const d = p.data; const [sk, sl] = statusOf(d); const pl = d.platforms || {};
        const ig = d.stage === "yayinda"
          ? (safeUrl(d.igLink) ? `<a href="${esc(safeUrl(d.igLink))}" target="_blank" rel="noopener" title="${T("Instagram'da aç")}">✓</a>` : "✓")
          : `<input type="checkbox" data-plat="${esc(p.id)}" data-k="instagram" ${pl.instagram !== false ? "checked" : ""} aria-label="Instagram">`;
        return `<tr><td><a href="#/platformlar" data-open="${esc(p.id)}">${esc(d.title || T("Adsız"))}</a><div class="muted small">${esc(niceDate(d.date))} ${esc(d.time || "")}</div></td><td><span class="chip ds-${sk}">${esc(T(sl))}</span></td><td class="c">${ig}</td>${others.map(([k]) => `<td class="c"><input type="checkbox" data-plat="${esc(p.id)}" data-k="${k}" ${pl[k] ? "checked" : ""} aria-label="${esc(k)}"></td>`).join("")}</tr>`;
      }).join("")}
      </tbody></table></div>`;
  };

  views.feed = () => {
    const ps = posts().filter((p) => p.data.format !== "story" && (decisionOf(p.data) !== "reddedildi" || p.data.stage === "yayinda") && (!state.feedOnlyIg || (p.data.platforms || {}).instagram !== false)).reverse();
    return `<p class="muted small">${T("Instagram ızgarasının planlı haliyle nasıl görüneceği. En yeni sol üstte. Kapak görseli eklemediğin gönderilerde kapak metni görünür.")}</p>
      <div class="feed">${ps.map((p) => `<div data-open="${esc(p.id)}" style="position:relative">${coverHtml(p)}<span class="chip lbl st-${esc(p.data.stage)}">${esc(p.data.date ? (LANG === "en" ? months()[parse(p.data.date).getMonth()].slice(0, 3) + " " + parse(p.data.date).getDate() : parse(p.data.date).getDate() + " " + months()[parse(p.data.date).getMonth()].slice(0, 3)) : "?")}</span></div>`).join("") || `<p class="muted small" style="grid-column:1/-1;padding:1rem">${T("Henüz gönderi yok.")}</p>`}</div>`;
  };

  views.aylik = () => {
    if (!state.monthCursor) { const n = new Date(); state.monthCursor = new Date(n.getFullYear(), n.getMonth(), 1); }
    const m = state.monthCursor;
    const key = `${m.getFullYear()}-${pad(m.getMonth() + 1)}`;
    const start = mondayOf(m);
    const t = todayStr();
    const cells = [...Array(42)].map((_, i) => addDays(start, i));
    const note = get("month-" + key)?.data || {};
    return `
      <div class="row"><button class="btn ghost sm" data-month="-1">‹</button><span class="kicker" style="font-size:1.4rem">${months()[m.getMonth()]} ${m.getFullYear()}</span><button class="btn ghost sm" data-month="1">›</button></div>
      <div class="month">${wd().map((w) => `<div class="wd">${w}</div>`).join("")}${cells.map((d) => { const s = ymd(d); return `<div class="mday ${d.getMonth() !== m.getMonth() ? "out" : ""} ${s === t ? "is-today" : ""}" data-gotoweek="${s}"><span class="n">${d.getDate()}</span>${postsOn(s).map((p) => `<span class="dot t-${esc(p.data.type || "diger")}" title="${esc(p.data.title)}">${esc(p.data.time || "")} ${esc(p.data.title || T("Adsız"))}</span>`).join("")}</div>`; }).join("")}</div>
      <section class="grid g2">
        <div class="box note"><h2 class="sec">${T("Bu ayın odağı")}</h2>
          <label class="f">${T("Ana hedef")}<input type="text" data-month-field="goal" data-key="${key}" value="${esc(note.goal || "")}" placeholder="${T("Bu ay neyi başarmak istiyoruz?")}"></label>
          <label class="f" style="margin-top:.6rem">${T("Seriler ve notlar")}<textarea data-month-field="notes" data-key="${key}" placeholder="${T("Hangi seri, hangi hafta, neye dikkat edeceğiz?")}">${esc(note.notes || "")}</textarea></label>
        </div>
        <div class="box"><h2 class="sec">${T("Karışım")}</h2>${mixHtml(m)}</div>
      </section>`;
  };

  function ruleBox() {
    const r = rules(); const sl = slots(r);
    if (!sl.length && !(r.themes || []).length) return "";
    const byPart = (k) => (r.themes || []).filter((x) => (x.slot || "serbest") === k).map((x) => esc(x.name)).join(", ") || "-";
    return `<div class="box grid" style="gap:.6rem;margin-bottom:1rem"><h2 class="sec">${T("Yayın kuralı")}</h2>
      ${sl.length ? `<p class="small">${T("Paylaşımlar {a} ile {b} arasında, {g} dakika arayla: günde {n} dilim.", { a: esc(r.start), b: esc(r.end), g: esc(r.gap), n: sl.length })}</p>
      <div class="slotchips">${sl.map((x) => `<span class="slot p-${partOf(x, r)}">${x}</span>`).join("")}</div>` : ""}
      <div class="grid g3">${PARTS.map(([k, l]) => `<div><b class="small">${esc(T(l))}</b>${k === "sabah" && r.morningEnd ? ` <span class="muted small">(${esc(r.start)} - ${esc(r.morningEnd)})</span>` : ""}${k === "aksam" && r.nightStart ? ` <span class="muted small">(${esc(r.nightStart)} - ${esc(r.end)})</span>` : ""}<p class="small">${byPart(k)}</p></div>`).join("")}</div>
      <p class="muted small">${T("Kuralı Ayarlar'dan değiştirebilirsin. Kurala uymayan gönderiler Bildirimler'de görünür.")}</p></div>`;
  }
  views.strateji = () => `${ruleBox()}<p class="muted small">${T("Yazdıkların, alandan çıkınca kendiliğinden kaydedilir.")}</p>
    <div class="grid g2">${STRATEGY.map(([k, t, hint]) => `<div class="box note"><h2 class="sec">${esc(T(t))}</h2><textarea data-note="strategy-${k}" data-title="${esc(t)}" placeholder="${esc(T(hint))}">${esc(get("strategy-" + k)?.data?.body || "")}</textarea></div>`).join("")}</div>`;

  views.lead = () => {
    const leads = list("lead").sort((a, b) => (a.data.title || "").localeCompare(b.data.title || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="lead">+ Lead magnet</button><span class="muted small">${T("Yorum kelimesiyle DM'den gönderilecek kaynaklar: kılavuz, paket, şablon. Panel kelimeyi ve linki saklar, DM'i kendisi göndermez.")}</span></div>
      <div class="list">${leads.map((l) => {
        const d = l.data; const used = d.keyword ? posts().filter((p) => (p.data.keyword || "").toLowerCase() === d.keyword.toLowerCase()) : [];
        return `<div class="item"><div style="flex:1;min-width:0"><h3>${esc(d.title || T("Adsız"))}</h3>
          <div class="row small"><span class="chip">${esc(label(LEAD_STATUS, d.status))}</span>${d.keyword ? `<span class="chip">${T("Kelime:")} ${esc(d.keyword)}</span>` : ""}${safeUrl(d.link) ? `<a href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">${T("Kaynağı aç")}</a>` : ""}</div>
          ${d.note ? `<p class="small" style="margin-top:.4rem">${esc(d.note)}</p>` : ""}
          ${used.length ? `<p class="muted small" style="margin-top:.4rem">${T("Kullanan gönderiler:")} ${used.map((p) => `<a href="#/lead" data-open="${esc(p.id)}">${esc(p.data.title || T("Adsız"))}</a>`).join(", ")}</p>` : ""}
        </div><div class="acts"><button class="btn sm ghost" data-edit="${esc(l.id)}">${T("Düzenle")}</button></div></div>`;
      }).join("") || `<div class="empty">${T("Henüz lead magnet yok.")}</div>`}</div>`;
  };

  views.fikir = () => {
    const ideas = list("idea").sort((a, b) => b.updated - a.updated);
    return `<div class="row"><button class="btn" data-newkind="idea">${T("+ Fikir")}</button><span class="muted small">${T("Aklına geleni buraya at. Olgunlaşınca \"Gönderiye çevir\" ile takvime taşı.")}</span></div>
      <div class="grid g3">${ideas.map((i) => {
        const d = i.data;
        return `<div class="box grid" style="gap:.4rem"><div class="row">${d.type ? `<span class="chip">${esc(label(TYPES, d.type))}</span>` : ""}${d.series ? `<span class="chip">${esc(d.series)}</span>` : ""}</div>
          <h3>${esc(d.title || T("Adsız fikir"))}</h3>${d.note ? `<p class="small">${esc(d.note)}</p>` : ""}${safeUrl(d.link) ? `<a class="small" href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">${T("Referans")}</a>` : ""}
          <div class="row"><button class="btn sm" data-topost="${esc(i.id)}">${T("Gönderiye çevir")}</button><button class="btn sm ghost" data-edit="${esc(i.id)}">${T("Düzenle")}</button></div></div>`;
      }).join("") || `<div class="empty">${T("Fikir masası boş.")}</div>`}</div>`;
  };

  views.bildirimler = () => {
    const a = alerts();
    return `<div class="list">${a.map((x) => `<div class="item"><div><div class="row"><span class="chip ${x.level === "warn" ? "warn" : ""}">${x.level === "warn" ? T("Acil") : T("Bilgi")}</span><b>${esc(x.p.data.title || T("Adsız"))}</b><span class="muted small">${esc(niceDate(x.p.data.date))}</span></div><p class="small" style="margin-top:.3rem">${esc(x.text)}</p></div><div class="acts"><button class="btn sm ghost" data-open="${esc(x.p.id)}">${T("Aç")}</button></div></div>`).join("") || `<div class="empty">${T("Her şey yolunda. Bekleyen bir şey yok.")}</div>`}</div>`;
  };

  views.kutuphane = () => {
    const f = state.libFilter;
    const items = list("lib").filter((i) => !f || i.data.cat === f).sort((a, b) => (a.data.name || "").localeCompare(b.data.name || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="lib">${T("+ Kayıt")}</button><span class="muted small">${T("Referanslar, karakterler, mekanlar, promptlar, müzikler, şablonlar.")}</span></div>
      <div class="filters"><button data-lf="" aria-pressed="${!f}">${T("Tümü")}</button>${LIB_CATS.map((c) => `<button data-lf="${esc(c)}" aria-pressed="${f === c}">${esc(T(c))}</button>`).join("")}</div>
      <div class="grid g3">${items.map((i) => { const d = i.data; return `<div class="box grid" style="gap:.35rem"><span class="chip" style="width:fit-content">${esc(T(d.cat || "Diğer"))}</span><h3>${esc(d.name || T("Adsız"))}</h3>${d.note ? `<p class="small" style="white-space:pre-wrap">${esc(d.note)}</p>` : ""}<div class="row">${safeUrl(d.link) ? `<a class="btn sm" href="${esc(safeUrl(d.link))}" target="_blank" rel="noopener">${T("Aç")}</a>` : ""}${d.note ? `<button class="btn sm ghost" data-copytext="${esc(i.id)}">${T("Metni kopyala")}</button>` : ""}<button class="btn sm ghost" data-edit="${esc(i.id)}">${T("Düzenle")}</button></div></div>`; }).join("") || `<div class="empty">${T("Bu bölümde kayıt yok.")}</div>`}</div>`;
  };

  views.baglantilar = () => {
    const items = list("link").sort((a, b) => (a.data.name || "").localeCompare(b.data.name || "", "tr"));
    return `<div class="row"><button class="btn" data-newkind="link">${T("+ Bağlantı")}</button><span class="muted small">${T("Sık açtığın sayfalar: Drive klasörleri, Canva, Higgsfield, Magnific, Instagram.")}</span></div>
      <div class="list">${items.map((i) => `<div class="item"><div><h3>${safeUrl(i.data.url) ? `<a href="${esc(safeUrl(i.data.url))}" target="_blank" rel="noopener">${esc(i.data.name || i.data.url)}</a>` : esc(i.data.name || T("Adsız"))}</h3>${i.data.note ? `<p class="muted small">${esc(i.data.note)}</p>` : ""}</div><div class="acts"><button class="btn sm ghost" data-edit="${esc(i.id)}">${T("Düzenle")}</button></div></div>`).join("") || `<div class="empty">${T("Henüz bağlantı yok.")}</div>`}</div>`;
  };

  const TOOLS = [["higgsfield", "Higgsfield"], ["magnific", "Magnific"], ["diger", "Diğer"]];
  function prodRow(x) {
    return `<div class="prod box" style="padding:.5rem;display:grid;grid-template-columns:minmax(0,9rem) minmax(0,1fr) auto;gap:.4rem;align-items:center">
      <select data-pr="tool" aria-label="${T("Üretimler")}">${TOOLS.map(([k, l]) => `<option value="${k}" ${x.tool === k ? "selected" : ""}>${esc(T(l))}</option>`).join("")}</select>
      <input type="url" data-pr="url" value="${esc(x.url || "")}" placeholder="${T("Üretim linki")}">
      <button type="button" class="btn sm ghost" data-prdel aria-label="${T("Kaldır")}">×</button>
      <input type="url" data-pr="preview" value="${esc(x.preview || "")}" placeholder="${T("Önizleme görseli linki")}" style="grid-column:1/3">
      <input type="text" data-pr="note" value="${esc(x.note || "")}" placeholder="${T("Not")}" style="grid-column:1/-1">
    </div>`;
  }

  views.uretimler = () => {
    const f = state.toolFilter || "";
    const rows = [];
    for (const p of posts()) for (const x of p.data.productions || []) rows.push({ p, x });
    const shown = rows.filter((r) => !f || r.x.tool === f).reverse();
    return `<p class="muted small">${T("Higgsfield ve Magnific üretimlerinin linkleri. Üretimi panel yapmaz, kredi harcamaz; burada sadece linkler ve önizlemeler durur.")}</p>
      <div class="filters"><button data-tf="" aria-pressed="${!f}">${T("Tümü")}</button>${TOOLS.map(([k, l]) => `<button data-tf="${k}" aria-pressed="${f === k}">${esc(T(l))}</button>`).join("")}</div>
      <div class="grid g4">${shown.map(({ p, x }) => `<div class="box grid" style="gap:.35rem;padding:.6rem">
        <div class="cover t-${esc(p.data.type || "diger")}">${safeUrl(x.preview) ? `<img src="${esc(safeUrl(x.preview))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc(label(TOOLS, x.tool))}</div>
        <div class="row"><span class="chip">${esc(label(TOOLS, x.tool))}</span></div>
        <a href="#/uretimler" data-open="${esc(p.id)}" class="small"><b>${esc(p.data.title || T("Adsız gönderi"))}</b></a>
        ${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}
        ${safeUrl(x.url) ? `<a class="btn sm" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${T("Aç")}</a>` : ""}
      </div>`).join("") || `<div class="empty" style="grid-column:1/-1">${T("Henüz üretim eklenmedi. Gönderi kartında \"Üretimler\" bölümünden ekleyebilirsin.")}</div>`}</div>`;
  };

  const NOTE_ST = [["yeni", "Yeni"], ["okundu", "Okundu"], ["yapildi", "Yapıldı"]];
  views.claude = () => {
    const notes = list("cnote").sort((a, b) => (b.data.created || 0) - (a.data.created || 0));
    return `<div class="box grid" style="gap:.6rem"><h2 class="sec">${T("Claude'a notlar")}</h2>
        <p class="muted small">${T("Plan, revize ya da soru yaz. Köprü kurulduktan sonra Claude bu notları okuyup yanıtını buraya bırakır.")}</p>
        <label class="f">${T("Notun")}<textarea id="cnoteText"></textarea></label>
        <label class="f">${T("İlgili gönderi (isteğe bağlı)")}<select id="cnotePost"><option value="">-</option>${posts().map((p) => `<option value="${esc(p.id)}">${esc((p.data.date ? niceDate(p.data.date) + " · " : "") + (p.data.title || T("Adsız gönderi")))}</option>`).join("")}</select></label>
        <div><button class="btn" id="cnoteSave">${T("Notu kaydet")}</button></div></div>
      <div class="list">${notes.map((n) => {
        const d = n.data; const post = d.postId ? get(d.postId) : null;
        return `<div class="item"><div style="flex:1;min-width:0" class="grid">
          <div class="row"><span class="chip ${d.status === "yeni" ? "warn" : d.status === "yapildi" ? "ok" : ""}">${esc(label(NOTE_ST, d.status || "yeni"))}</span><span class="muted small">${esc(new Date(d.created || n.updated).toLocaleString(LANG === "en" ? "en-US" : "tr-TR"))}</span>${post ? `<a class="small" href="#/claude" data-open="${esc(post.id)}">${esc(post.data.title || T("Adsız gönderi"))}</a>` : ""}</div>
          ${d.from === "claude" ? `<p class="small"><span class="chip ok">${T("Claude yazdı")}</span></p>` : ""}
          <p style="white-space:pre-wrap">${esc(d.text)}</p>
          ${d.reply ? `<div class="caption"><b>${T("Claude'un yanıtı")}:</b>\n${esc(d.reply)}</div>` : ""}
        </div><div class="acts" style="flex-direction:column">${d.status !== "yapildi" ? `<button class="btn sm ghost" data-cnote-done="${esc(n.id)}">${T("Yapıldı işaretle")}</button>` : ""}<button class="btn sm ghost" data-cnote-del="${esc(n.id)}">${T("Sil")}</button></div></div>`;
      }).join("") || `<div class="empty">${T("Henüz not yok.")}</div>`}</div>`;
  };

  const PROP_ST = [["bekliyor", "Onay bekliyor"], ["kabul", "Kabul edildi"], ["red", "Reddedildi"]];
  const KIND_NAMES = { post: "Gönderi", idea: "Fikir", lib: "Kütüphane", link: "Bağlantı", lead: "Lead magnet", note: "Not", month: "Aylık plan" };
  function propFields(data) {
    return Object.entries(data || {}).filter(([, v]) => v !== "" && v !== null && v !== undefined && typeof v !== "object")
      .map(([k, v]) => `<div class="small"><b>${esc(k)}:</b> ${esc(String(v)).slice(0, 400)}</div>`).join("");
  }
  views.gelenler = () => {
    const props = list("proposal").sort((a, b) => ((a.data.status || "bekliyor") === "bekliyor" ? 0 : 1) - ((b.data.status || "bekliyor") === "bekliyor" ? 0 : 1) || (b.data.created || 0) - (a.data.created || 0));
    const waiting = props.filter((m) => (m.data.status || "bekliyor") === "bekliyor").length;
    return `<div class="row"><p class="muted small" style="flex:1">${T("Claude'un hazırladığı yeni kayıtlar ve değişiklikler. Sen kabul edene kadar hiçbir şey panele işlenmez.")}</p>${waiting > 1 ? `<button class="btn sm" id="propAll">${T("Tümünü kabul et ({n})", { n: waiting })}</button>` : ""}</div>
      <div class="list">${props.map((m) => {
        const d = m.data; const target = d.targetId ? get(d.targetId) : null; const st = d.status || "bekliyor";
        return `<div class="item"><div style="flex:1;min-width:0" class="grid">
          <div class="row"><span class="chip ${st === "bekliyor" ? "warn" : st === "kabul" ? "ok" : ""}">${esc(label(PROP_ST, st))}</span><span class="chip">${esc(T(KIND_NAMES[d.kind] || d.kind || "?"))}</span><span class="small">${target ? T("Değişiklik: {t}", { t: esc(target.data.title || target.data.name || target.id) }) : T("Yeni kayıt")}</span><span class="muted small">${esc(new Date(d.created || m.updated).toLocaleString(LANG === "en" ? "en-US" : "tr-TR"))}</span></div>
          ${d.summary ? `<p style="white-space:pre-wrap">${esc(d.summary)}</p>` : ""}
          ${d.data && d.data.coverImg ? `<img src="/api/panel/img/${esc(d.data.coverImg)}" alt="" loading="lazy" style="width:96px;border-radius:6px">` : ""}
          ${propFields(d.data)}
        </div><div class="acts" style="flex-direction:column">${st === "bekliyor" ? `<button class="btn sm" data-prop-ok="${esc(m.id)}">${T("Kabul et")}</button><button class="btn sm ghost" data-prop-no="${esc(m.id)}">${T("Reddet")}</button>` : ""}<button class="btn sm ghost" data-prop-del="${esc(m.id)}">${T("Sil")}</button></div></div>`;
      }).join("") || `<div class="empty">${T("Claude'dan henüz bir şey gelmedi.")}</div>`}</div>`;
  };

  function leadFor(text) {
    const t = String(text || "").toLowerCase();
    for (const l of list("lead")) { const kw = String(l.data.keyword || "").trim().toLowerCase(); if (kw && t.includes(kw)) return l; }
    for (const p of posts()) { const kw = String(p.data.keyword || "").trim().toLowerCase(); if (kw && t.includes(kw) && p.data.dmLink) return { data: { keyword: p.data.keyword, link: p.data.dmLink } }; }
    return null;
  }
  views.dm = () => {
    const msgs = list("dm").sort((a, b) => (b.data.time || 0) - (a.data.time || 0));
    return `<div class="row"><p class="muted small" style="flex:1">${T("Gelen DM ve yorumlar. Panel hiçbir mesajı kendisi göndermez; yanıt taslağını burada yazıp Instagram'dan sen gönderirsin.")}</p>${unreadDm() ? `<button class="btn sm ghost" id="dmAllRead">${T("Tümünü okundu yap")}</button>` : ""}</div>
      <div class="list">${msgs.map((m) => {
        const d = m.data; const lead = d.outgoing ? null : leadFor(d.text);
        const who = d.username ? "@" + d.username : (d.senderId ? "#" + d.senderId.slice(-6) : "?");
        return `<div class="item" style="${!d.read && !d.outgoing ? "border-left:5px solid var(--orange)" : ""}"><div style="flex:1;min-width:0" class="grid">
          <div class="row"><span class="chip">${d.outgoing ? T("Giden") : d.source === "comment" ? T("Yorum") : T("DM")}</span><b>${esc(who)}</b><span class="muted small">${esc(new Date(d.time || m.updated).toLocaleString(LANG === "en" ? "en-US" : "tr-TR"))}</span></div>
          ${d.text ? `<p style="white-space:pre-wrap">${esc(d.text)}</p>` : ""}
          ${(d.attachments || []).map((a) => `<p class="muted small">${T("Ek: {t}", { t: a.type })}</p>`).join("")}
          ${lead ? `<p class="small"><span class="chip ok">${T("Eşleşen yorum kelimesi: {kw}. Önerilen link: {link}", { kw: esc(lead.data.keyword || ""), link: esc(lead.data.link || "-") })}</span></p>` : ""}
          ${d.outgoing ? "" : `<label class="f">${T("Yanıt taslağı")}<textarea data-dm-draft="${esc(m.id)}">${esc(d.draft || "")}</textarea></label>
          ${d.suggested ? `<div class="caption"><b>${T("Claude'un önerisi")}:</b>\n${esc(d.suggested)}</div>` : ""}
          <div class="row"><button class="btn sm ghost" data-dm-copy="${esc(m.id)}">${T("Taslağı kopyala")}</button>${d.suggested ? `<button class="btn sm ghost" data-dm-take="${esc(m.id)}">${T("Öneriyi taslağa al")}</button>` : ""}</div>`}
        </div><div class="acts">${!d.read && !d.outgoing ? `<button class="btn sm ghost" data-dm-read="${esc(m.id)}">${T("Okundu işaretle")}</button>` : ""}</div></div>`;
      }).join("") || `<div class="empty">${T("Henüz mesaj yok. Instagram bağlantısı kurulunca yeni DM ve yorumlar burada görünür.")}</div>`}</div>`;
  };

  views.nasil = () => `<div class="box help grid" style="gap:1rem">
    <div><h2 class="sec">${T("Gönderinin yolu")}</h2><ol>
      <li><b>${T("Fikir")}:</b> ${T("Fikir masasına at ya da doğrudan \"+ Gönderi\" ile aç.")}</li>
      <li><b>${T("Metin hazır")}:</b> ${T("Kapak metni ve caption yazıldı.")}</li>
      <li><b>${T("Üretilecek")}:</b> ${T("Görsel ya da video üretimi bekliyor.")}</li>
      <li><b>${T("Üretildi, kurguda")}:</b> ${T("Üretim bitti, kurgu sürüyor.")}</li>
      <li><b>${T("Kurgulandı, hazır")}:</b> ${T("Paylaşıma hazır. Kapak görselini eklemeyi unutma.")}</li>
      <li><b>${T("Planlandı")}:</b> ${T("Onaylandı, paylaşım saatini bekliyor. Gönderide Onaylandı'yı seçince kart buraya geçer.")}</li>
      <li><b>${T("Paylaşıldı")}:</b> ${T("Instagram'da yayında. Instagram kontrolü kartı 5 dakikada bir kendisi buraya taşır ve linki ekler.")}</li>
      <li><b>${T("Reddedildi")}:</b> ${T("Onay vermediğin gönderi. Kartta kalır, paylaşılmaz.")}</li>
    </ol></div>
    <div><h2 class="sec">${T("Yorum kelimesi ve DM")}</h2><p>${T("Gönderiye bir yorum kelimesi ve gönderilecek link yazarsın. Panel bunları saklar ve otomasyon kurulmadıysa seni uyarır. DM'i gönderen ayrı bir Instagram aracıdır; panel kendisi mesaj göndermez.")}</p></div>
    <div><h2 class="sec">${T("Toplu onay")}</h2><p>${T("Takvimde \"Seç\" düğmesine bas, kartları ya da bir günün tamamını seç; alttaki çubuktan onayla, reddet ya da aşamayı değiştir. Aynı kurallar geçerli: onaylanan kart Planlandı olur, kararların Claude'a gider.")}</p></div>
    <div><h2 class="sec">${T("Seriler, türler ve temalar")}</h2><p>${T("Her gönderinin bir türü (poster, vitrin, nasıl yaptım, gündem), istersen bir serisi ve bir teması olur. Temalar ve saat dilimleri yayın kuralından gelir; kuralı Ayarlar'dan değiştirebilirsin.")}</p></div>
    <div><h2 class="sec">${T("Giriş ve güvenlik")}</h2><p>${T("Panele yalnızca senin e-postanla, Cloudflare'in gönderdiği tek kullanımlık kodla girilir. Veriler sitenin herkese açık kodunda değil, ayrı ve korumalı bir depoda durur. Ayarlar'dan yedeğini indirebilirsin.")}</p></div>
    <div><h2 class="sec">${T("Claude ile")}</h2><p>${T("Panel 5 dakikada bir Claude ile eşitlenir. Claude'un hazırladıkları \"Claude'dan gelenler\"de onayını bekler; senin onay kararların ve notların Claude'a gider.")}</p></div>
  </div>`;

  function bridgeInfo() {
    const b = get("bridge")?.data;
    if (!b || !b.configured) return `<p class="small">${T("Köprü henüz kurulmadı. Özel veri deposu ve anahtar eklenince panel 5 dakikada bir Claude ile eşitlenir.")}</p>`;
    const when = b.lastRun ? new Date(b.lastRun).toLocaleString(LANG === "en" ? "en-US" : "tr-TR") : "-";
    return `<p class="small">${b.ok ? T("Son eşitleme: {t}. Gelen kayıt: {n}.", { t: esc(when), n: b.imported || 0 }) : T("Son eşitleme başarısız ({t}): {e}", { t: esc(when), e: esc(b.error || "?") })}</p>`;
  }

  views.ayarlar = () => {
    const s = settings();
    return `<div class="grid g2">
      <div class="box grid" style="gap:.7rem"><h2 class="sec">${T("Seriler ve saat")}</h2>
        <label class="f">${T("Seriler (virgülle ayır)")}<input type="text" id="setSeries" value="${esc((s.series || []).join(", "))}"></label>
        <label class="f">${T("Varsayılan paylaşım saati")}<input type="time" id="setTime" value="${esc(s.defaultTime || "")}"></label>
        <h2 class="sec" style="margin-top:.4rem">${T("Karışım hedefi (%)")}</h2>
        <div class="form">${TYPES.filter(([k]) => k !== "diger").map(([k, l]) => `<label class="f">${esc(T(l))}<input type="number" min="0" max="100" data-mix="${k}" value="${esc((s.mix || {})[k] ?? "")}" placeholder="${T("Hedef yok")}"></label>`).join("")}</div>
        <p class="muted small">${T("Boş bıraktığın türün hedefi yoktur; çubukta sadece gerçek payı görünür.")}</p>
        <div><button class="btn" id="saveSettings">${T("Ayarları kaydet")}</button></div>
      </div>
      <div class="box grid" style="gap:.7rem"><h2 class="sec">${T("Yayın kuralı")}</h2>
        <div class="form"><label class="f">${T("İlk paylaşım")}<input type="time" id="rStart" value="${esc(rules().start)}"></label><label class="f">${T("Son paylaşım sınırı")}<input type="time" id="rEnd" value="${esc(rules().end)}"></label>
        <label class="f">${T("Aralık (dakika)")}<input type="number" min="5" max="600" id="rGap" value="${esc(rules().gap || "")}"></label><label class="f">${T("Sabah dilimi bitişi")}<input type="time" id="rMorning" value="${esc(rules().morningEnd)}"></label>
        <label class="f">${T("Akşam dilimi başlangıcı")}<input type="time" id="rNight" value="${esc(rules().nightStart)}"></label></div>
        <label class="f">${T("Temalar (her satıra bir tema: Tema | sabah, aksam ya da serbest)")}<textarea id="rThemes">${esc((rules().themes || []).map((x) => x.name + " | " + (x.slot || "serbest")).join("\n"))}</textarea></label>
        <div><button class="btn" id="saveRules">${T("Kuralı kaydet")}</button></div>
      </div>
      <div class="box grid" style="gap:.7rem"><h2 class="sec">${T("Yedek")}</h2>
        <p class="small">${T("Tüm panel verisini (gönderiler, fikirler, kapaklar) tek dosya olarak indir ya da bir yedeği geri yükle.")}</p>
        <div class="row"><a class="btn" href="/api/panel/export">${T("Yedeği indir")}</a><label class="btn ghost" style="cursor:pointer">${T("Yedeği yükle")}<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
        <label class="checks"><label><input type="checkbox" id="importReplace"> ${T("Yüklerken mevcut verinin tamamını sil")}</label></label>
        <h2 class="sec" style="margin-top:.4rem">${T("Claude köprüsü")}</h2>
        ${bridgeInfo()}
        <div><button class="btn ghost" id="bridgeSync">${T("Şimdi eşitle")}</button></div>
        <h2 class="sec" style="margin-top:.4rem">${T("Oturum")}</h2>
        <p class="small">${T("Giriş yapan:")} <b>${esc(state.email || T("bilinmiyor"))}</b></p>
        <div><a class="btn ghost" href="/cdn-cgi/access/logout">${T("Çıkış yap")}</a></div>
      </div>
    </div>`;
  };

  // ---------- Düzenleyiciler ----------
  const SCHEMAS = {
    idea: { title: "Fikir", fields: [["title", "Başlık", "text"], ["type", "Tür", "select", TYPES], ["series", "Seri", "series"], ["link", "Referans linki", "url"], ["note", "Not", "textarea"]] },
    lib: { title: "Kütüphane kaydı", fields: [["name", "Ad", "text"], ["cat", "Kategori", "select", LIB_CATS.map((c) => [c, c])], ["link", "Link", "url"], ["note", "Not ya da prompt metni", "textarea"]] },
    link: { title: "Bağlantı", fields: [["name", "Ad", "text"], ["url", "Adres", "url"], ["note", "Not", "text"]] },
    lead: { title: "Lead magnet", fields: [["title", "Ad", "text"], ["status", "Durum", "select", LEAD_STATUS], ["keyword", "Yorum kelimesi", "text"], ["link", "Kaynak linki", "url"], ["note", "Not", "textarea"]] },
  };

  function field([k, l, type, opts], d) {
    const v = d[k] ?? "";
    const wide = type === "textarea" ? " wide" : "";
    if (type === "select") return `<label class="f${wide}">${esc(T(l))}<select name="${k}"><option value="">${T("Seç")}</option>${opts.map(([o, ol]) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(T(ol))}</option>`).join("")}</select></label>`;
    if (type === "series") return `<label class="f">${esc(T(l))}<input type="text" name="${k}" list="seriesList" value="${esc(v)}"></label>`;
    if (type === "textarea") return `<label class="f wide">${esc(T(l))}<textarea name="${k}">${esc(v)}</textarea></label>`;
    return `<label class="f${wide}">${esc(T(l))}<input type="${type === "url" ? "url" : type}" name="${k}" value="${esc(v)}"${type === "url" ? ' placeholder="https://"' : ""}></label>`;
  }
  const seriesDatalist = () => `<datalist id="seriesList">${(settings().series || []).map((s) => `<option value="${esc(s)}">`).join("")}</datalist>`;

  function openModal(title, html) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
    const first = $("#modalBody input, #modalBody textarea, #modalBody select"); if (first) first.focus();
  }
  function closeModal() { $("#modal").hidden = true; $("#modalBody").innerHTML = ""; }

  function editGeneric(kind, id) {
    const sc = SCHEMAS[kind]; const it = id ? get(id) : null; const d = it ? it.data : {};
    openModal(T(sc.title), `<form id="gform" class="form">${sc.fields.map((f) => field(f, d)).join("")}${seriesDatalist()}</form>
      <div class="mfoot"><div>${it ? `<button class="btn danger" id="gdel">${T("Sil")}</button>` : ""}</div><div class="row"><button class="btn ghost" id="gcancel">${T("Vazgeç")}</button><button class="btn" id="gsave">${T("Kaydet")}</button></div></div>`);
    $("#gcancel").onclick = closeModal;
    $("#gsave").onclick = async () => {
      const data = { ...d }; for (const el of $$("#gform [name]")) data[el.name] = el.value.trim();
      if (await save(id || uid(kind), kind, data)) { closeModal(); render(); }
    };
    if (it) $("#gdel").onclick = async () => { if (confirm(T("Silinsin mi? Bu geri alınamaz."))) { if (await remove(id)) { closeModal(); render(); } } };
  }

  function editPost(id, preset = {}) {
    const it = id ? get(id) : null;
    const s = settings();
    const d = it ? { ...it.data } : { title: "", date: "", time: s.defaultTime || "", type: "vitrin", format: "reel", stage: "fikir", platforms: { instagram: true }, automation: "yok", ...preset };
    const pid = id || uid("post");
    let coverImg = d.coverImg || "";
    const f = (k, l, type, opts) => field([k, l, type, opts], d);
    openModal(it ? T("Gönderi") : T("Yeni gönderi"), `<form id="pform" class="grid" style="gap:1rem">
      <div class="form">
        <label class="f wide">${T("Başlık")}<input type="text" name="title" value="${esc(d.title)}" placeholder="${T("Kısa, kendine not gibi")}"></label>
        ${f("date", "Tarih", "date")}${f("time", "Saat", "time")}
        ${slots().length ? `<div class="f wide"><span>${T("Saat dilimleri")}</span><div class="slotchips">${slots().map((x) => `<button type="button" class="slot p-${partOf(x)}" data-slot="${x}">${x}</button>`).join("")}</div></div>` : ""}
        ${(rules().themes || []).length ? `<label class="f">${T("Tema")}<select name="theme"><option value="">-</option>${rules().themes.map((x) => `<option value="${esc(x.name)}" ${x.name === d.theme ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>` : ""}
        ${f("type", "Tür", "select", TYPES)}${f("format", "Format", "select", FORMATS)}
        ${f("series", "Seri", "series")}
        <div class="f"><span>${T("Onay")}</span><div class="stages" id="decision">${DECISIONS.map(([k, l]) => `<button type="button" data-decision="${k}" aria-pressed="${decisionOf(d) === k}">${esc(T(l))}</button>`).join("")}</div></div>
      </div>
      <div><span class="small" style="font-weight:600">${T("Aşama")}</span><div class="stages" id="stages">${STAGES.map(([k, l]) => `<button type="button" data-stage="${k}" aria-pressed="${d.stage === k}">${esc(T(l))}</button>`).join("")}</div>
        <p class="muted small" style="margin-top:.3rem">${d.stageBy ? T("Son değiştiren: {who} · {t}", { who: T(STAGE_BY[d.stageBy] || d.stageBy), t: esc(new Date(d.stageAt || 0).toLocaleString(LANG === "en" ? "en-US" : "tr-TR")) }) : T("Aşamayı sen değiştirmezsen paylaşım Instagram'da görünür görünmez Paylaşıldı'ya geçer.")}${d.igLink && safeUrl(d.igLink) ? ` · <a href="${esc(safeUrl(d.igLink))}" target="_blank" rel="noopener">${T("Instagram'da aç")}</a>` : ""}</p></div>
      <div class="coverbox"><div id="coverPrev">${coverHtml({ data: { ...d, coverImg } })}</div><div class="grid" style="gap:.5rem;flex:1">
        <label class="f">${T("Kapak metni")}<input type="text" name="coverText" value="${esc(d.coverText || "")}"></label>
        <div class="row"><label class="btn sm ghost" style="cursor:pointer">${T("Kapak görseli yükle")}<input type="file" id="coverFile" accept="image/*" hidden></label>${coverImg ? `<button type="button" class="btn sm ghost" id="coverDel">${T("Görseli kaldır")}</button>` : ""}<span class="muted small">${T("Telefonda küçük önizleme için. Asıl dosya Drive'da kalsın.")}</span></div>
      </div></div>
      <div class="grid" style="gap:.4rem"><span class="small" style="font-weight:600">${T("Üretimler")}</span><div id="prods" class="grid" style="gap:.4rem">${(d.productions || []).map(prodRow).join("")}</div><div><button type="button" class="btn sm ghost" id="prodAdd">${T("+ Üretim ekle")}</button></div></div>
      <div class="form">
        <label class="f wide">${T("Caption")}<textarea name="caption" style="min-height:150px">${esc(d.caption || "")}</textarea></label>
        ${f("keyword", "Yorum kelimesi", "text")}${f("automation", "DM otomasyonu", "select", AUTOMATION)}
        ${f("dmLink", "DM'de gönderilecek link", "url")}${f("designLink", "Tasarım linki (Canva, Drive)", "url")}
        ${f("assetsLink", "Üretim dosyaları linki", "url")}${f("igLink", "Yayınlanan gönderi linki", "url")}
        <label class="f wide">${T("Platformlar")}<span class="checks">${PLATFORMS.map(([k, l]) => `<label><input type="checkbox" data-pl="${k}" ${(d.platforms || {})[k] ? "checked" : ""}> ${esc(l)}</label>`).join("")}</span></label>
        <label class="f wide">${T("Notlar (senaryo, sahne listesi, müzik)")}<textarea name="notes">${esc(d.notes || "")}</textarea></label>
      </div>${seriesDatalist()}
    </form>
    ${it && list("prod").some((x) => x.data.postId === id) ? `<p style="margin-top:1rem"><a class="btn orange" href="#/studyo/p/${esc(list("prod").find((x) => x.data.postId === id).id)}" id="pprod">${T("Üretim projesini aç")}</a></p>` : ""}
    <div class="mfoot"><div class="row">${it ? `<button class="btn danger" id="pdel">${T("Sil")}</button><button class="btn ghost" id="pdup">${T("Kopyasını oluştur")}</button>` : ""}</div><div class="row"><button class="btn ghost" id="pcopy">${T("Caption'ı kopyala")}</button><button class="btn ghost" id="pcancel">${T("Vazgeç")}</button><button class="btn" id="psave">${T("Kaydet")}</button></div></div>`);

    let stage = d.stage || "fikir";
    let decision = decisionOf(d);
    const pressDecision = (k) => { decision = k; $$("#decision button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.decision === k)); };
    $$("#stages button").forEach((b) => (b.onclick = () => { stage = b.dataset.stage; $$("#stages button").forEach((x) => x.setAttribute("aria-pressed", x === b)); if (stage === "planlandi") pressDecision("onaylandi"); }));
    $$("#decision button").forEach((b) => (b.onclick = () => pressDecision(b.dataset.decision)));
    const collect = () => {
      const out = { ...applyChange(d, { decision, stage: stage !== d.stage ? stage : undefined }), coverImg };
      for (const el of $$("#pform [name]")) out[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
      out.platforms = { ...(d.platforms || {}) }; for (const el of $$("#pform [data-pl]")) out.platforms[el.dataset.pl] = el.checked;
      out.productions = $$("#prods .prod").map((r) => ({ tool: $("[data-pr=tool]", r).value, url: $("[data-pr=url]", r).value.trim(), preview: $("[data-pr=preview]", r).value.trim(), note: $("[data-pr=note]", r).value.trim() })).filter((x) => x.url || x.preview || x.note);
      return out;
    };
    $$("#pform [data-slot]").forEach((b) => (b.onclick = () => { $("#pform [name=time]").value = b.dataset.slot; }));
    $("#prodAdd").onclick = () => $("#prods").insertAdjacentHTML("beforeend", prodRow({ tool: "higgsfield" }));
    $("#prods").addEventListener("click", (ev) => { const b = ev.target.closest("[data-prdel]"); if (b) b.closest(".prod").remove(); });
    $("#pcancel").onclick = closeModal;
    if ($("#pprod")) $("#pprod").addEventListener("click", closeModal);
    $("#pcopy").onclick = () => copy($("#pform [name=caption]").value);
    $("#psave").onclick = async () => { if (await save(pid, "post", collect())) { closeModal(); render(); } };
    if (it) {
      $("#pdel").onclick = async () => { if (confirm(T("Gönderi silinsin mi? Bu geri alınamaz."))) { if (d.coverImg) await api("img/" + d.coverImg, { method: "DELETE" }).catch(() => {}); if (await remove(pid)) { closeModal(); render(); } } };
      $("#pdup").onclick = async () => { const c = collect(); c.title = (c.title || "") + T(" (kopya)"); c.stage = "fikir"; c.igLink = ""; c.coverImg = ""; const nid = uid("post"); if (await save(nid, "post", c)) { closeModal(); render(); editPost(nid); } };
    }
    $("#coverFile").onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        setSync(T("Görsel yükleniyor..."));
        const blob = await shrink(file, 720);
        const imgId = coverImg || uid("img");
        await api("img/" + imgId, { method: "PUT", body: blob });
        coverImg = imgId + "";
        // Önbelleği aşmak için yeni bir sürüm adı yerine sayfadaki görseli tazele.
        $("#coverPrev").innerHTML = coverHtml({ data: { ...d, coverImg } });
        const im = $("#coverPrev img"); if (im) im.src = `/api/panel/img/${imgId}?t=${Date.now()}`;
        setSync(T("Görsel yüklendi, kaydetmeyi unutma"));
      } catch (err) { setSync(""); toast(err.message || T("Görsel yüklenemedi")); }
    };
    const cd = $("#coverDel");
    if (cd) cd.onclick = () => { coverImg = ""; $("#coverPrev").innerHTML = coverHtml({ data: { ...d, coverImg: "" } }); cd.remove(); };
  }

  async function shrink(file, max) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error(T("Görsel işlenemedi")))), "image/jpeg", 0.82));
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text || ""); toast(T("Kopyalandı")); }
    catch { const t = document.createElement("textarea"); t.value = text || ""; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); toast(T("Kopyalandı")); }
  }

  // ---------- Olaylar ----------
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-open],[data-new],[data-copy],[data-copytext],[data-mv],[data-week],[data-month],[data-gotoweek],[data-newkind],[data-edit],[data-topost],[data-lf],[data-pf],[data-pt],[data-tx],[data-pfl]");
    if (!el || el.closest("#modal") && !el.matches("[data-open]")) return;
    const ds = el.dataset;
    if (ds.open !== undefined) { e.preventDefault(); editPost(ds.open); }
    else if (ds.new !== undefined) editPost(null, ds.new ? { date: ds.new } : {});
    else if (ds.copy) copy(get(ds.copy)?.data?.caption);
    else if (ds.copytext) copy(get(ds.copytext)?.data?.note);
    else if (ds.mv) { const p = get(ds.mv); if (p && await save(p.id, "post", applyChange(p.data, { stage: ds.to }))) render(); }
    else if (ds.week !== undefined) { const n = Number(ds.week); state.weekStart = n === 0 ? mondayOf(new Date()) : addDays(state.weekStart, 7 * n); render(); }
    else if (ds.month) { const m = state.monthCursor; state.monthCursor = new Date(m.getFullYear(), m.getMonth() + Number(ds.month), 1); render(); }
    else if (ds.gotoweek) { if (e.target.closest(".dot")) { const day = ds.gotoweek; const first = postsOn(day)[0]; if (first) return editPost(first.id); } state.weekStart = mondayOf(parse(ds.gotoweek)); location.hash = "#/takvim"; }
    else if (ds.newkind) editGeneric(ds.newkind);
    else if (ds.edit) editGeneric(get(ds.edit).kind, ds.edit);
    else if (ds.topost) {
      const i = get(ds.topost); if (!i) return;
      const nid = uid("post");
      const data = { title: i.data.title, type: i.data.type || "vitrin", series: i.data.series || "", notes: [i.data.note, i.data.link].filter(Boolean).join("\n"), stage: "fikir", format: "reel", time: settings().defaultTime || "", platforms: { instagram: true }, automation: "yok", fromIdea: i.id };
      if (await save(nid, "post", data)) { await remove(i.id); render(); editPost(nid); toast(T("Gönderiye çevrildi, tarih ver")); }
    }
    else if (ds.lf !== undefined) { state.libFilter = ds.lf; render(); }
    else if (ds.pf !== undefined) { state.prodFilter = ds.pf; render(); }
    else if (ds.pt !== undefined) { state.prodTheme = ds.pt; render(); }
    else if (ds.tx) { state.textFilter = ds.tx; render(); }
    else if (ds.pfl) { state.platFilter = ds.pfl; render(); }
  });

  // Takvimde seçim ve toplu işlem
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("#selToggle,[data-pick],[data-pickday],[data-pickweek],[data-bulk],#selClear");
    if (!el) return;
    e.preventDefault();
    if (el.id === "selToggle") { state.selMode = !state.selMode; if (!state.selMode) state.sel.clear(); render(); return; }
    if (el.id === "selClear") { state.sel.clear(); refreshBulk(); return; }
    if (el.dataset.pick) { const id = el.dataset.pick; state.sel.has(id) ? state.sel.delete(id) : state.sel.add(id); refreshBulk(); return; }
    if (el.dataset.pickday || el.dataset.pickweek) {
      const ids = el.dataset.pickday ? postsOn(el.dataset.pickday).map((p) => p.id) : [...Array(7)].flatMap((_, i) => postsOn(ymd(addDays(state.weekStart, i))).map((p) => p.id));
      const all = ids.every((id) => state.sel.has(id));
      ids.forEach((id) => (all ? state.sel.delete(id) : state.sel.add(id)));
      refreshBulk(); return;
    }
    if (el.dataset.bulk) {
      const n = state.sel.size; if (!n) return;
      if (el.dataset.bulk === "reddedildi" && !confirm(T("{n} gönderi reddedilsin mi? İstediğin zaman geri alabilirsin.", { n }))) return;
      el.disabled = true; await bulkApply({ decision: el.dataset.bulk });
    }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "bulkStage" || !e.target.value) return;
    const st = e.target.value; e.target.disabled = true;
    await bulkApply({ stage: st });
  });

  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.matches("[data-plat]")) {
      const p = get(t.dataset.plat); if (!p) return;
      await save(p.id, "post", { ...p.data, platforms: { ...(p.data.platforms || {}), [t.dataset.k]: t.checked } });
    } else if (t.matches("[data-dm-draft]")) {
      const m = get(t.dataset.dmDraft); if (m) await save(m.id, "dm", { ...m.data, draft: t.value, read: true });
    } else if (t.matches("[data-note]")) {
      await save(t.dataset.note, "note", { title: t.dataset.title, body: t.value });
    } else if (t.matches("[data-month-field]")) {
      const id = "month-" + t.dataset.key; const cur = get(id)?.data || {};
      await save(id, "month", { ...cur, [t.dataset.monthField]: t.value });
    } else if (t.id === "importFile" && t.files[0]) {
      try {
        const data = JSON.parse(await t.files[0].text());
        const replace = $("#importReplace").checked;
        if (replace && !confirm(T("Mevcut tüm veri silinip yedek yüklenecek. Emin misin?"))) return;
        const r = await api("import", { method: "POST", body: { items: data.items || [], images: data.images || [], replace } });
        toast(T("{n} kayıt yüklendi", { n: r.imported })); await load(); render();
      } catch (err) { toast(err.message || T("Dosya okunamadı")); }
      t.value = "";
    }
  });

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-tf],#cnoteSave,[data-cnote-done],[data-cnote-del],[data-dm-read],[data-dm-copy],#dmAllRead,[data-dm-take],#propAll,[data-prop-ok],[data-prop-no],[data-prop-del],#bridgeSync");
    if (!t) return;
    if (t.dataset.tf !== undefined) { state.toolFilter = t.dataset.tf; render(); }
    else if (t.id === "cnoteSave") {
      const text = $("#cnoteText").value.trim();
      if (!text) return toast(T("Not boş olamaz"));
      if (await save(uid("cnote"), "cnote", { text, postId: $("#cnotePost").value || "", status: "yeni", created: Date.now() })) render();
    } else if (t.dataset.cnoteDone) { const n = get(t.dataset.cnoteDone); if (n && await save(n.id, "cnote", { ...n.data, status: "yapildi" })) render(); }
    else if (t.dataset.cnoteDel) { if (confirm(T("Silinsin mi? Bu geri alınamaz.")) && await remove(t.dataset.cnoteDel)) render(); }
    else if (t.dataset.dmRead) { const m = get(t.dataset.dmRead); if (m && await save(m.id, "dm", { ...m.data, read: true })) render(); }
    else if (t.dataset.dmCopy) copy(get(t.dataset.dmCopy)?.data?.draft);
    else if (t.dataset.dmTake) { const m = get(t.dataset.dmTake); if (m && await save(m.id, "dm", { ...m.data, draft: m.data.suggested })) render(); }
    else if (t.id === "propAll") {
      t.disabled = true; let n = 0;
      for (const m of list("proposal").filter((x) => (x.data.status || "bekliyor") === "bekliyor").sort((a, b) => (a.data.created || 0) - (b.data.created || 0))) {
        const d = m.data; const target = d.targetId ? get(d.targetId) : null;
        const ok = target ? await save(target.id, target.kind, { ...target.data, ...d.data }) : await save(d.newId && !get(d.newId) ? d.newId : uid(d.kind), d.kind, { ...d.data });
        if (ok && await save(m.id, "proposal", { ...d, status: "kabul" })) n++;
      }
      toast(T("{n} öneri işlendi", { n })); render();
    }
    else if (t.dataset.propOk) {
      const m = get(t.dataset.propOk); if (!m) return;
      const d = m.data; const target = d.targetId ? get(d.targetId) : null;
      const ok = target ? await save(target.id, target.kind, { ...target.data, ...d.data }) : await save(d.newId && !get(d.newId) ? d.newId : uid(d.kind), d.kind, { ...d.data });
      if (ok && await save(m.id, "proposal", { ...d, status: "kabul" })) { toast(T("İşlendi")); render(); }
    }
    else if (t.dataset.propNo) { const m = get(t.dataset.propNo); if (m && await save(m.id, "proposal", { ...m.data, status: "red" })) render(); }
    else if (t.dataset.propDel) { if (confirm(T("Silinsin mi? Bu geri alınamaz.")) && await remove(t.dataset.propDel)) render(); }
    else if (t.id === "bridgeSync") {
      t.disabled = true; setSync(T("Eşitleniyor..."));
      try { const r = await api("sync", { method: "POST" }); await load(); setSync(""); toast(r.ok ? T("Eşitlendi") : T("Eşitlenemedi: {e}", { e: r.error || "?" })); render(); }
      catch (err) { setSync(""); toast(err.message); t.disabled = false; }
    }
    else if (t.id === "dmAllRead") { for (const m of list("dm").filter((x) => !x.data.read && !x.data.outgoing)) await save(m.id, "dm", { ...m.data, read: true }); render(); }
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });
  $("#modalClose").onclick = closeModal;
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  $("#newPost").onclick = () => editPost(null, {});
  $("#menuBtn").onclick = () => { const s = $("#side"); const open = !s.classList.contains("open"); s.classList.toggle("open", open); $("#menuBtn").setAttribute("aria-expanded", open); };
  $("#side").addEventListener("click", (e) => { if (e.target.closest("a")) $("#side").classList.remove("open"); });

  document.addEventListener("click", async (e) => {
    if (e.target.id !== "saveRules") return;
    const themes = $("#rThemes").value.split("\n").map((l) => l.split("|")).filter((x) => x[0].trim()).map(([n, sl]) => {
      const v = String(sl || "").trim().toLowerCase().replace("akşam", "aksam");
      return { name: n.trim(), slot: ["sabah", "aksam"].includes(v) ? v : "serbest" };
    });
    const data = { ...(get("rules")?.data || {}), start: $("#rStart").value, end: $("#rEnd").value, gap: Number($("#rGap").value) || 0, morningEnd: $("#rMorning").value, nightStart: $("#rNight").value, themes };
    if (await save("rules", "settings", data)) { toast(T("Kural kaydedildi")); render(); }
  });

  document.addEventListener("click", async (e) => {
    if (e.target.id !== "saveSettings") return;
    const series = $("#setSeries").value.split(",").map((x) => x.trim()).filter(Boolean);
    const mix = {}; for (const el of $$("[data-mix]")) if (el.value.trim() !== "") mix[el.dataset.mix] = Number(el.value);
    const sum = Object.values(mix).reduce((a, b) => a + b, 0);
    if (await save("settings", "settings", { series, defaultTime: $("#setTime").value, mix })) toast(sum === 100 ? T("Ayarlar kaydedildi") : T("Kaydedildi. Karışım toplamı %{n}, 100 olması iyi olur.", { n: sum }));
  });

  // Üretim paneli (uretim.js) bu parçaları kullanır.
  window.GBPanel = { state, views, EN, T, $, $$, esc, list, get, save, api, uid, toast, copy, shrink, render, setSync, niceDate, parse, ymd, addDays, mondayOf, todayStr, months, wd, safeUrl, decisionOf, statusOf, alertHooks, lang: () => LANG };

  // ---------- Çizim ----------
  function render() {
    const [route = "", ...sub] = location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
    state.sub = sub.map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
    const key = views[route] ? route : "";
    renderMenu(key);
    const r = ROUTES.find(([k, t]) => k === key && t);
    $("#title").textContent = r ? T(r[1]) : T("Ana sayfa");
    document.title = `${r ? T(r[1]) : "Panel"} | GAYET BASİT`;
    chrome();
    const y = window.scrollY;
    $("#view").innerHTML = views[key]();
    // Alt sayfası olan bölümlerde (üretim paneli) sayfa değişince başa dön, aynı sayfada yeri koru.
    const place = [key, ...state.sub].join("/");
    if (state.lastRoute === place) window.scrollTo(0, y); else window.scrollTo(0, 0);
    state.lastRoute = place;
  }

  // Sayfanın sabit parçaları ve dil düğmesi.
  function chrome() {
    document.documentElement.lang = LANG;
    $("#newPost").textContent = T("+ Gönderi");
    $("#menuBtn").setAttribute("aria-label", T("Menüyü aç"));
    $("#modalClose").setAttribute("aria-label", T("Kapat"));
    $("#menu").setAttribute("aria-label", T("Panel menüsü"));
    for (const b of $$("[data-set-lang]")) b.setAttribute("aria-pressed", String(b.dataset.setLang === LANG));
  }
  function renderWho() {
    $("#who").innerHTML = `${esc(state.email || "")}<br><a href="/cdn-cgi/access/logout">${T("Çıkış yap")}</a>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-lang]");
    if (!b || b.dataset.setLang === LANG) return;
    saveLang(b.dataset.setLang);
    closeModal();
    renderWho();
    render();
  });

  async function load() {
    const { items } = await api("data");
    state.items = new Map(items.map((i) => [i.id, i]));
  }

  window.addEventListener("hashchange", render);
  chrome();
  $("#view").innerHTML = `<p class="muted">${T("Yükleniyor...")}</p>`;
  (async () => {
    try {
      const [, me] = await Promise.all([load(), api("me")]);
      state.email = me.email;
      renderWho();
      render();
    } catch (e) {
      chrome();
      $("#view").innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    }
  })();
})();
