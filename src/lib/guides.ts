import type { Locale } from "./i18n/config";

export type GuideBlock = { heading: string; body: string; bullets?: string[] };
export type GuideContent = { title: string; lead: string; blocks: GuideBlock[] };

export const SIZING_GUIDE: Record<Locale, GuideContent> = {
  fr: {
    title: "Guide des tailles",
    lead: "Chez Lamsa, il n'y a pas de taille universelle : chaque skin est découpé selon le gabarit de votre modèle exact.",
    blocks: [
      {
        heading: "Comment nous découpons",
        body: "Chaque modèle de laptop possède un gabarit vectoriel avec ses dimensions mesurées (capot, base, touchpad). La découpe suit ce gabarit, avec un fond perdu de 2 mm, une zone de sécurité de 3 mm et une tolérance de 0,5 mm. Si un gabarit n'est pas encore mesuré, le modèle est affiché comme « à vérifier » - nous ne prétendons jamais qu'il est compatible.",
      },
      {
        heading: "Les couvertures",
        body: "Une couverture n'est proposée que si ses dimensions existent dans le gabarit du modèle :",
        bullets: [
          "Capot supérieur - la face extérieure du couvercle, notre couverture standard.",
          "Repose-poignets - la zone autour du clavier.",
          "Touchpad - uniquement la surface du pavé tactile.",
          "Entourage clavier - le pont entre clavier et bords.",
          "Coque inférieure - le dessous, pour une protection complète.",
          "Skin complet - l'ensemble des pièces précédentes.",
        ],
      },
      {
        heading: "Vérifier votre modèle",
        body: "Le modèle exact détermine la découpe. Sous Windows : Win + R, tapez msinfo32, lisez « Modèle du système ». Sur Mac : menu Apple → À propos de ce Mac. Vous pouvez aussi lire l'étiquette sous le laptop (ex. 15-eg0012nf).",
      },
      {
        heading: "Résolution et fichiers",
        body: "Pour l'artwork personnalisé, visez 300 DPI à la taille finale. Nous acceptons PNG, JPG, SVG, PDF et TIFF jusqu'à 15 Mo. Le fichier doit couvrir au minimum la zone d'impression avec fond perdu ; la validation s'affiche dans l'éditeur avant l'ajout au panier.",
      },
    ],
  },
  ar: {
    title: "دليل المقاسات",
    lead: "في لمسة لا يوجد مقاس موحّد: كل كسوة تُقص حسب قالب موديلك بالضبط.",
    blocks: [
      {
        heading: "كيف نقصّ",
        body: "لكل موديل لابتوب قالب متجهي بأبعاد مقاسة (الغطاء، القاعدة، لوحة اللمس). القص يتبع هذا القالب، مع هامش 2 مم، منطقة آمنة 3 مم، وسُماح 0.5 مم. إذا لم يكن القالب مقاسًا بعد يظهر الموديل «يحتاج تحققًا» - ولا ندّعي أبدًا أنه متوافق.",
      },
      {
        heading: "التغطيات",
        body: "لا نعرض تغطية إلا إذا كانت أبعادها موجودة في قالب الموديل:",
        bullets: [
          "الغطاء العلوي - الوجه الخارجي، التغطية القياسية.",
          "مسند اليد - المنطقة حول لوحة المفاتيح.",
          "لوحة اللمس - سطح لوحة اللمس فقط.",
          "حول لوحة المفاتيح - الجسر بين اللوحة والحواف.",
          "الغطاء السفلي - الأسفل، لحماية كاملة.",
          "كسوة كاملة - كل القطع السابقة.",
        ],
      },
      {
        heading: "تحقق من موديلك",
        body: "الموديل بالضبط هو ما يحدد القص. في ويندوز: Win + R ثم msinfo32 واقرأ «System Model». في ماك: قائمة Apple ← About This Mac. أو اقرأ الملصق أسفل اللابتوب (مثل 15-eg0012nf).",
      },
      {
        heading: "الدقة والملفات",
        body: "للتصميم المخصص استهدف 300 DPI بالمقاس النهائي. نقبل PNG وJPG وSVG وPDF وTIFF حتى 15 م.ب. يجب أن يغطي الملف منطقة الطباعة مع الهامش على الأقل؛ ويظهر التحقق في المحرر قبل الإضافة إلى السلة.",
      },
    ],
  },
  en: {
    title: "Sizing guide",
    lead: "There is no universal size at Lamsa: every skin is cut from your exact model's template.",
    blocks: [
      {
        heading: "How we cut",
        body: "Every laptop model has a vector template with measured dimensions (lid, base, trackpad). The cut follows that template with 2 mm bleed, a 3 mm safe zone and 0.5 mm tolerance. If a template has not been measured yet, the model is shown as “to verify” - we never claim it is compatible.",
      },
      {
        heading: "Coverage options",
        body: "A coverage is only offered when its dimensions exist in the model's template:",
        bullets: [
          "Top lid - the outer lid face, our standard coverage.",
          "Palm rest - the area around the keyboard.",
          "Trackpad - the touch surface only.",
          "Keyboard deck - the bridge between keyboard and edges.",
          "Bottom cover - the underside, for full protection.",
          "Full skin - all of the above pieces.",
        ],
      },
      {
        heading: "Verify your model",
        body: "The exact model defines the cut. On Windows: Win + R, type msinfo32, read “System Model”. On Mac: Apple menu → About This Mac. You can also read the sticker under the laptop (e.g. 15-eg0012nf).",
      },
      {
        heading: "Resolution and files",
        body: "For custom artwork aim for 300 DPI at final size. We accept PNG, JPG, SVG, PDF and TIFF up to 15 MB. The file must cover at least the print area including bleed; validation is shown in the editor before adding to cart.",
      },
    ],
  },
};

export const INSTALL_GUIDE: Record<Locale, GuideContent> = {
  fr: {
    title: "Guide d'installation",
    lead: "Prenez 15 minutes et un chiffon doux : une pose propre tient des années.",
    blocks: [
      {
        heading: "Préparation",
        body: "Éteignez le laptop et débranchez-le. Nettoyez la surface avec un chiffon microfibre et un peu d'alcool isopropylique si disponible. Attendez qu'elle soit parfaitement sèche et sans grains.",
      },
      {
        heading: "Application",
        body: "La méthode la plus fiable :",
        bullets: [
          "Positionnez le skin à sec pour contrôler l'alignement (bords, caméra, charnière).",
          "Retirez une petite bande du film protecteur en premier.",
          "Alignez d'abord un bord long, puis faites adhérer progressivement.",
          "Retirez le reste du film au fur et à mesure en poussant avec la carte fournie.",
          "Chassez les bulles vers les bords, jamais vers le centre.",
        ],
      },
      {
        heading: "Finitions",
        body: "Passez la carte sur les bords, puis un chiffon tiède. Les micro-bulles disparaissent souvent en 24 à 48 h. Évitez d'ouvrir ou de fermer le laptop pendant quelques minutes après la pose.",
      },
      {
        heading: "À éviter",
        body: "Ne posez pas sur une surface poussiéreuse, ne tirez pas fort sur le vinyle pour le repositionner, et n'utilisez pas de séchoir très chaud.",
      },
      {
        heading: "Retrait",
        body: "Soulevez doucement un coin, chauffe quelques secondes à l'air tiède si besoin, puis retirez lentement en tirant à plat. Nettoyez les résidus avec un chiffon doux.",
      },
    ],
  },
  ar: {
    title: "دليل التركيب",
    lead: "خصص 15 دقيقة وقطعة قماش ناعمة: التركيب النظيف يدوم سنوات.",
    blocks: [
      {
        heading: "التحضير",
        body: "أطفئ اللابتوب وافصله عن الكهرباء. نظّف السطح بقطعة مايكروفايبر وقليل من الكحول الإيزوبروبيلي إن توفر. انتظر حتى يجف تمامًا وبدون ذرات غبار.",
      },
      {
        heading: "التركيب",
        body: "الطريقة الأكثر موثوقية:",
        bullets: [
          "ضع الكسوة جافًا للتحقق من المحاذاة (الحواف، الكاميرا، المفصل).",
          "انزع شريطًا صغيرًا من الغشاء الواقي أولًا.",
          "حاذِ أحد الحواف الطويلة، ثم ثبّتها تدريجيًا.",
          "انزع باقي الغشاء أثناء الضغط بالبطاقة المرفقة.",
          "أخرج الفقاعات نحو الحواف، وليس نحو المركز.",
        ],
      },
      {
        heading: "اللمسات الأخيرة",
        body: "مرر البطاقة على الحواف ثم بقطعة قماش دافئة. الفقاعات الدقيقة تختفي غالبًا خلال 24-48 ساعة. تجنب فتح أو إغلاق اللابتوب لدقائق بعد التركيب.",
      },
      {
        heading: "ما يجب تجنبه",
        body: "لا تركّب على سطح مغبر، لا تشد الفينيل بقوة لإعادة وضعه، ولا تستخدم مجفف شعر حارًا جدًا.",
      },
      {
        heading: "الإزالة",
        body: "ارفع زاوية بلطف، سخّن لثوانٍ بهواء دافئ إن لزم، ثم انزع ببطء وسحب مسطح. نظّف البقايا بقطعة قماش ناعمة.",
      },
    ],
  },
  en: {
    title: "Installation guide",
    lead: "Take 15 minutes and a soft cloth: a clean application lasts for years.",
    blocks: [
      {
        heading: "Preparation",
        body: "Turn the laptop off and unplug it. Clean the surface with a microfibre cloth and a little isopropyl alcohol if available. Wait until it is perfectly dry and dust-free.",
      },
      {
        heading: "Application",
        body: "The most reliable method:",
        bullets: [
          "Place the skin dry first to check alignment (edges, camera, hinge).",
          "Peel off a small strip of the backing film.",
          "Align one long edge first, then stick progressively.",
          "Peel the rest as you go while pushing with the supplied card.",
          "Push bubbles towards the edges, never towards the centre.",
        ],
      },
      {
        heading: "Finishing",
        body: "Run the card over the edges, then a warm cloth. Micro-bubbles usually disappear within 24-48 h. Avoid opening or closing the laptop for a few minutes after applying.",
      },
      {
        heading: "Avoid",
        body: "Do not apply on a dusty surface, do not pull hard on the vinyl to reposition it, and do not use a very hot dryer.",
      },
      {
        heading: "Removal",
        body: "Lift a corner gently, warm it with mild air for a few seconds if needed, then remove slowly pulling flat. Clean residue with a soft cloth.",
      },
    ],
  },
};
