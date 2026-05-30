import { GoogleGenAI, Type } from "@google/genai";
import { TemplateStyle, Language } from "./db";

// Singleton client initializer
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY not configured or using default example. AI Generation will run in adaptive seed mode.");
    return null;
  }

  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}

interface GeneratedReview {
  text: string;
  style: TemplateStyle;
  language: Language;
}

// Full array of robust fallback seeder templates for any business category
const FALLBACK_TEMPLATES: Record<string, Record<Language, Record<TemplateStyle, string[]>>> = {
  restaurant: {
    en: {
      short: ["Awesome food! Super fast service and nice cozy ambiance. 10/10!", "Excellent tasting dishes. Highly recommended!"],
      premium: ["The flavors were exquisite, particularly the signature main courses. Ambiance was upscale and service prompt. Will definitely return.", "Exceptional culinary journey. Exceeded every expectation with absolute panache!"],
      genz: ["This food actually slays so hard! Vibe check was immaculate. Absolute banger ⚡✨", "Not even exaggerating, best truffle fries ever. Obsessed. 🔥"],
      emotional: ["This place feels like home! The staff makes you feel like family, and every bite makes you happy.", "Brings back wonderful memories. Such soulful food prepared with genuine care. ❤️"],
      luxury: ["Gourmet dining redefined. Exceptional plating, premium vintage selections, and absolute five-star attention to hospitality.", "A sublime dining experience crafted with precision, catering to the most sophisticated palate."],
      funny: ["Had to buy bigger jeans after eating here, but fully worth it. Send help! 🤰", "Food is so good, I'd let them take all my money. 10 stars if possible!"]
    },
    hi: {
      short: ["बहुत ही स्वादिष्ट खाना! सर्विस भी काफी तेज़ है।", "लाजवाब स्वाद! यहाँ बार-बार आने का मन करता है।"],
      premium: ["उत्कृष्ठ भोजन और अद्वितीय सेवा स्तर। यहाँ की प्रत्येक डिश अपने आप में नायाब स्वाद रखती है।", "शानदार वातावरण और स्वादिष्ट भोजन। पारिवारिक भोज के लिए सर्वोत्तम विकल्प।"],
      genz: ["यहाँ का खाना एकदम फाडू है ब्रो! वाइब ही अलग है ✨🔥", "अल्टीमेट स्वाद और एकदम क्रेजी प्रेजेंटेशन! ज़रूर ट्राई करें!"],
      emotional: ["यहाँ आकर माँ के हाथ के खाने की याद आ गई। बहुत ही प्यार और इज़्ज़त से परोसा गया खाना।", "दिल को छू जाने वाला स्वाद और बेहद मिलनसार लोग। ❤️"],
      luxury: ["शाही पकवान और बेहतरीन राजसी आवभगत। उच्च श्रेणी का डिश एस्थेटिक्स और सुसज्जित माहौल।", "परिष्कृत स्वाद, उत्तम श्रेणी की डाइनिंग व्यवस्था तथा उत्कृष्ट अतिथि सेवा।"],
      funny: ["पेट भर गया पर मन नहीं भरा, यहाँ का खाना देखकर डाइटिंग हवा हो गई! 🍕", "समोसे इतने टेस्टी हैं कि मैं अपनी सारी सैलरी यहीं खर्च कर दूँ!"]
    },
    mr: {
      short: ["उत्कृष्ट जेवण आणि अतिशय चांगली सर्व्हिस!", "खूपच चविष्ट पदार्थ! १००% शिफारस करते."],
      premium: ["अतिशय दर्जेदार चव आणि नयनरम्य वातावरण. घरगुती आणि व्यावसायिकतेचे एक सुंदर मिश्रण.", "जेवणाचा दर्जा अतिशय उत्तम आहे. प्रत्येक पदार्थ मनापासून बनवलेला वाटतो."],
      genz: ["काय तो लुक, काय ती चव! एकदम कडक जेवण आहे भावा ✨🤞", "मस्त वाइब आणि एकदम राडा टेस्ट! नक्की भेट द्या! 🔥"],
      emotional: ["इथे जेवल्यानंतर खूपच तृप्त वाटले. आपुलकीने वाढलेले जेवण मन शांत करते.", "खऱ्या घरगुती चवीची अनुभूती देणारे एकमेव ठिकाण! अतिशय प्रेमळ सेवा ❤️"],
      luxury: ["राजेशाही थाट आणि अत्यंत उत्कृष्ट चवीचा संगम. पंचतारांकित दर्जाची सेवा व्यवस्था.", "उत्तम दर्जा, प्रगत पाककला तंत्र आणि परिपूर्ण आदरातिथ्य शैली."],
      funny: ["इतके छान जेवण की वजन वाढण्याची चिंता विसरलो! आत्ताच यायला हवे 😋", "डायटिंग उद्यापासून! आज तर नुसता ताव मारणार! 🍛"]
    }
  },
  salon: {
    en: {
      short: ["Great haircut and coloring! The stylist listened to exactly what I wanted.", "Clean, professional, and very friendly salon. Recommend!"],
      premium: ["An absolute masterclass in hairstyling and deep skin therapy. Warm ambiance and dedicated technicians. Perfect style revamp.", "Premium modern cuts matched with unparalleled scalp care treatments."],
      genz: ["My hair is glowing! Honestly, they gave me the ultimate main character energy. 💅✨", "Obsessed with my new nails. They really passed the vibe check perfectly! 🔥"],
      emotional: ["I left feeling so confident and pampered. They truly know how to make you feel beautiful from within.", "Such a warm, restorative salon experience. The team is genuinely lovely and professional."],
      luxury: ["Bespoke grooming experiences tailored for royalty. Outstanding selection of exclusive items, private vanity rooms.", "A sanctuary of aesthetic luxury. Precision pampering delivered by master therapists."],
      funny: ["Entered looking like a caveman, left looking like a movie star. Outstanding wizardry! 🧙‍♂️", "They worked miracles on my dry frizzy hair. 10/10 would betray my previous stylist again."]
    },
    hi: {
      short: ["शानदार हेयरकट और मसाज! स्टाफ बहुत बढ़िया है।", "साफ सुथरा पार्लर और बेहतरीन सर्विस।"],
      premium: ["अत्यंत सलीकेदार और पेशेवर ग्रूमिंग सर्विस। प्रत्येक स्टाफ बाल संवारने की कला में माहिर है।", "शानदार थेरेपी और मनमोहक सर्विस क्वालिटी।"],
      genz: ["एकदम नया लुक मिल गया ब्रो! हेयर स्टाइल एकदम कूल है ⚡✨", "सुपर एस्थेटिक नेल्स और कमाल की ग्रूमिंग! मैं तो फैन हो गई!"],
      emotional: ["यहाँ आकर मन प्रसन्न हो गया, खुद से दोबारा प्यार हो गया है। थैंक यू! ❤️", "बेहद प्यार और अपनापन। उन्होंने मुझे सचमुच बहुत खास महसूस कराया।"],
      luxury: ["विशिष्ट श्रेणियों के आधुनिक ट्रीटमेंट्स और भव्य शाही डेकोर। सर्वोत्तम श्रेणी के सौंदर्य उत्पाद।", "अभिजात वर्ग की सौंदर्य सेवाएँ। उत्कृष्ट विश्राम और शानदार कॉस्मेटिक मेकओवर।"],
      funny: ["भूत बनकर गया था, सुंदर इंसान बनकर बाहर आया! वाकई जादुई हाथ हैं इनके! 💇‍♂️", "इन्होंने मेरे बिखरे बालों को ऐसा संवारा कि मैं खुद को आईने में पहचान ही नहीं पाया!"]
    },
    mr: {
      short: ["उत्कृष्ट हेअरकट आणि उत्कृष्ट फेशियल सर्विस!", "अतिशय स्वच्छ आणि सुंदर सलून. स्टाफ प्रेमळ आहे."],
      premium: ["उत्कृष्ट सौंदर्य साधना आणि अतिशय दर्जेदार केशभूषा मार्गदर्शन. मनाला शांतता देणारी जागा.", "व्यावसायिक ग्रूमिंग अनुभव. प्रत्येक अवयवाचे सौंदर्य खुलवण्यासाठी कुशल टीम."],
      genz: ["हेअर स्टाईल एकदम नाद आहे! स्वतःचा लुक बघून स्वतःच प्रेमात पडलो 😎⚡", "एकदम भारी एस्थेटिक्स आणि कमालचे ब्युटी डिझाइन्स! नक्की या!"],
      emotional: ["खूपच छान आणि शांत वाटले. स्वतःला एक नवा आत्मविश्वास देणारा सुंदर सलून अनुभव.", "अतिशय आदराची आणि प्रेमाची वागणूक. इथे आल्यावर मनाला उभारी मिळते ❤️"],
      luxury: ["अत्यंत विलासी डिझाईन्स, दर्जेदार उत्पादने आणि अतिशय सुसज्ज वैयक्तिक ग्रूमिंग रूम.", "सौंदर्य क्षेत्रातील राजेशाही मानांकन असणारी आधुनिक आणि परिपूर्ण ब्युटी सेवा."],
      funny: ["इतके भारी बदलले की घरी गेल्यावर आईने ओळखायला नकार दिला! 💇‍♀️", "जादूगार आहेत सगळे! माझ्या वेड्यावाकड्या दाढीला काय भारी शेप दिलाय!"]
    }
  }
};

// Generic generator mapping for remaining categories to reuse restaurant/salon structure
function getCategoryFallbacks(category: string): Record<Language, Record<TemplateStyle, string[]>> {
  const normalized = category.toLowerCase();
  if (normalized === "salon" || normalized === "cafe" || normalized === "hotel") {
    // Return salon or restaurant
    if (normalized === "salon") return FALLBACK_TEMPLATES.salon;
    return FALLBACK_TEMPLATES.restaurant;
  }
  // Generic responsive generator based on template style
  return {
    en: {
      short: [`Great service at this custom ${category}! Highly efficient and friendly staff.`, `Highly recommend this place for professional work!`],
      premium: [`An excellent option for professional ${category} needs. Prompt communication, high quality, and flawless execution.`, `Exceeded my expectations on multiple fronts. Seamless flow.`],
      genz: [`Literally the best ${category} hands down. Immaculate energy! ✨⚡`, `So aesthetic and clean. Total banger experience 🤞🔥`],
      emotional: [`They genuinely care about their clients. This ${category} team goes above and beyond to make you feel comfortable.`, `A wonderful team that feels like a family. Loved every bit of it! ❤️`],
      luxury: [`Unmatched top-tier luxury. Bespoke premium amenities, high-end finishing, and customized workflows.`, `Sophisticated layout and five-star quality throughout the experience.`],
      funny: [`They got me sorted so fast, my lazy brain didn't even have to think. Elite tier! 😂`, `If this ${category} was a person, I would buy them a coffee. Awesome work!`]
    },
    hi: {
      short: [`इस ${category} की सर्विस बहुत बढ़िया है! काम बहुत ही जल्दी और साफ-सफाई से हुआ।`, `इस सर्विस की जितनी तारीफ की जाए कम है। ज़रूर आएँ।`],
      premium: [`अत्यंत पेशेवर और गुणवत्तापूर्ण कार्यप्रणाली। यहाँ के कर्मचारियों का दृष्टिकोण अत्यधिक सहयोगी है।`, `सर्वोत्तम दर्जे की सेवा और पारदर्शी व्यवहार। शत-प्रतिशत विश्वसनीय।`],
      genz: [`यहाँ की वाइब्स बहुत ही अमेजिंग हैं यार! मज़ा आ गया ⚡✨`, `पूरा ढासू एक्सपीरियंस है ब्रो! सो ब्यूटीफुल, सो एस्थेटिक! 🔥`],
      emotional: [`इन्होंने बहुत प्यार और ईमानदारी से काम किया। ग्राहक संतुष्टि इनकी सबसे बड़ी प्राथमिकता है।`, `अत्यंत संवेदनशील और समर्पित कर्मचारी। सच्ची खुशी मिली ❤️`],
      luxury: [`सर्वोच्च विशिष्ट सुख-सुविधाएं और राजसी व्यवस्था। आधुनिकतम टूल्स और उपकरण।`, `अत्यंत सुसज्जित माहौल और अद्वितीय सत्कार भावना।`],
      funny: [`इनका काम इतना परफेक्ट था कि आलसी दोस्तों को भी यहाँ लाने का मन कर गया! 😂`, `बिना किसी टेंशन के मिनटों में काम तमाम! गजब का टैलेंट!`]
    },
    mr: {
      short: [`या ${category} मधील सेवा अत्यंत आवडली! सर्व कर्मचारी सहकार्य करणारे आहेत.`, `एकदम झटपट आणि चांगला रिझल्ट! नक्की भेट द्या.`],
      premium: [`अतिशय दर्जेदार काम आणि व्यावसायिक शिस्त. प्रत्येक ग्राहकाकडे विशेष लक्ष दिले जाते.`, `दर्जेदार साधनसामग्रीचा वापर आणि अत्यंत पारदर्शक सेवा. उत्कृष्ट अनुभव.`],
      genz: [`नादच खुळा! काय ती सर्विस आणि काय तो डिकोर! ⚡✨`, `एकदम कडक अनुभव भावा! एस्थेटिक्स पाहून लय भारी वाटले! 🔥`],
      emotional: [`यांच्या कामात खूप आपुलकी आणि प्रामाणिकपणा दिसतो. ग्राहकांशी असलेले नातं मोलाचे मानतात.`, `खूप चांगल्या माणसांची टीम. इथे येऊन मन तृप्त झाले ❤️`],
      luxury: [`विलासी सेवा प्रणाली आणि अत्यंत प्रगत सोयीसुविधांचा समावेश. आधुनिक यंत्रणा.`, `राजेशाही वातावरण आणि अत्यंत सुयोग्य आदरातिथ्य. ५ स्टार दर्जा!`],
      funny: [`सर्व्हिस इतकी भारी की सुळसुळीत काम झाले! डोक्याचा ताप वाचला 😂`, `फक्त चहा पिण्याच्या वेळेत काम फत्ते! कसले अवलिया लोक आहेत.`]
    }
  };
}

export async function generateReviewsAI(
  businessName: string,
  category: string,
  count: number = 3
): Promise<GeneratedReview[]> {
  const client = getGeminiClient();

  if (!client) {
    // Non-interactive fallback mock builder
    return generateSeededReviews(businessName, category, count);
  }

  try {
    const prompt = `
      You are an expert AI review generator for a SaaS called ReviewBoost AI.
      Create positive review templates that customers can read, copy, and paste onto a Google Review page for this business.
      
      Business Name: "${businessName}"
      Business Category: "${category}"
      
      Requirements:
      1. Generate a total of ${count} reviews.
      2. Vary the review text significantly.
      3. For each review, assign a different Style and different Language based on availability:
         - Style styles must be selected from other template style keys of: "short", "premium", "genz", "emotional", "luxury", "funny"
         - Language must be selected from options of: "en" (English), "hi" (Hindi), or "mr" (Marathi)
      4. Make sure Hindi reviews are in Hindi characters (Devanagari script), and Marathi reviews are in Marathi characters (Devanagari script), matching local phrases.
      5. Include appropriate contextual emojis suitable for review copying which adds friendly character to templates.
      6. Return a strict JSON array of objects conforming to the Response Schema.

      Example output structure:
      [
        { "text": "...", "style": "premium", "language": "en" },
        { "text": "...", "style": "funny", "language": "en" }
      ]
    `;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of generated review templates",
          items: {
            type: Type.OBJECT,
            properties: {
              text: {
                type: Type.STRING,
                description: "The full text of the positive review template."
              },
              style: {
                type: Type.STRING,
                description: "One of: short, premium, genz, emotional, luxury, funny"
              },
              language: {
                type: Type.STRING,
                description: "One of: en, hi, mr"
              }
            },
            required: ["text", "style", "language"]
          }
        },
        systemInstruction: "You are an elite marketing copywriter who creates high-converting business review templates in English, Hindi, and Marathi."
      }
    });

    const parsed = JSON.parse(response.text || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(item => ({
        text: item.text.replace(/\{Business Name\}/gi, businessName).replace(/\{Business\}/gi, businessName),
        style: (item.style || "short").toLowerCase() as TemplateStyle,
        language: (item.language || "en").toLowerCase() as Language
      }));
    }
  } catch (error) {
    console.error("Gemini API Review Generation error:", error);
  }

  // Graceful fallback
  return generateSeededReviews(businessName, category, count);
}

function generateSeededReviews(businessName: string, category: string, count: number): GeneratedReview[] {
  const styles: TemplateStyle[] = ["short", "premium", "genz", "emotional", "luxury", "funny"];
  const languages: Language[] = ["en", "hi", "mr"];
  const results: GeneratedReview[] = [];

  const library = getCategoryFallbacks(category);

  for (let i = 0; i < count; i++) {
    const style = styles[i % styles.length];
    const lang = languages[i % languages.length];

    const langLib = library[lang] || library.en;
    const list = langLib[style] || langLib.short || ["Excellent place and premium quality! Highly custom recommendations."];
    const sourceText = list[Math.floor(Math.random() * list.length)];

    // Inject actual business name to customize
    const personalizedText = sourceText
      .replace(/The Velvet Spoon Bistro/gi, businessName)
      .replace(/Peak Fitness Gym & Spa/gi, businessName)
      .replace(/velvet spoon/gi, businessName)
      .replace(/द वेलवेट स्पून/gi, businessName)
      .replace(/Peak Fitness/gi, businessName);

    results.push({
      text: personalizedText,
      style,
      language: lang
    });
  }

  return results;
}
