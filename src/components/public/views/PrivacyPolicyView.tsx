import { Lock, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyViewProps {
  settings: Record<string, string>;
  onOpenCookieSettings: () => void;
}

export function PrivacyPolicyView({ settings: s, onOpenCookieSettings }: PrivacyPolicyViewProps) {
  const schoolName = s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
  const contactEmail = s.email || 'info@rmvsillod.edu.in';
  const contactPhone = s.phone || '+91 2438 222450';

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8">
      <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3">
        <p className="text-xs font-semibold text-orange-300 uppercase tracking-widest flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" /> गोपनीयता व डेटा संरक्षण
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">
          गोपनीयता धोरण (Privacy Policy)
        </h1>
        <p className="text-blue-100 max-w-3xl text-sm sm:text-base">
          {schoolName} यांच्या अधिकृत शालेय वेबपोर्टलवर विद्यार्थी, पालक, शिक्षक व अभ्यागतांच्या वैयक्तिक माहितीची गोपनीयता कशी जपली जाते याचा स्पष्ट तपशील खालीलप्रमाणे आहे.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 shadow-xs space-y-6 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            १. आम्ही कोणती माहिती संकलित करतो?
          </h2>
          <p>
            आमची वेबसाइट कोणत्याही अनावश्यक वैयक्तिक डेटाची विक्री किंवा तृतीय-पक्ष जाहिरात ट्रॅकिंग करत नाही. केवळ शालेय कामकाजासाठी आवश्यक खालील माहिती संकलित केली जाते:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>
              <strong>ऑनलाइन प्रवेश अर्ज (Admission Form):</strong> विद्यार्थ्याचे नाव, जन्मतारीख, लिंग, प्रवेश इयत्ता, पालकांचे नाव, मोबाईल क्रमांक, पत्ता, मागील शाळा आणि अपलोड केलेली प्रवेश कागदपत्रे.
            </li>
            <li>
              <strong>लॉगिन खाते व शालेय व्यवस्थापन (Login &amp; Dashboard):</strong> मुख्याध्यापक, शिक्षक, पालक व विद्यार्थ्यांसाठी शाळेकडून तयार केलेले युजरनेम, पासवर्ड (सुरक्षित क्रिप्टोग्राफिक हॅश स्वरूपात), उपस्थिती, PAT/परीक्षा गुण आणि GR नोंदी.
            </li>
            <li>
              <strong>सराव MCQ चाचण्या:</strong> विद्यार्थ्यांचे नाव, इयत्ता आणि सराव चाचणीत मिळालेले गुण.
            </li>
            <li>
              <strong>सुरक्षा नोंदी (Audit &amp; Rate Limiting):</strong> अनधिकृत लॉगिन प्रयत्न व स्पॅम रोखण्यासाठी सर्व्हर तात्पुरत्या स्वरूपात IP अ‍ॅड्रेस मर्यादित काळासाठी मेमरीमध्ये तपासतो व प्रशासक बदलांचे ऑडिट लॉग जतन करतो.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            २. डेटा कुठे व कसा साठवला जातो?
          </h2>
          <p className="text-sm">
            या पोर्टलमध्ये Firebase किंवा कोणताही क्लायंट-साइड असुरक्षित डेटाबेस वापरलेला नाही. सर्व माहिती आमच्या अधिकृत Express सर्व्हरद्वारे संरक्षित डेटाबेसमध्ये (SQLite किंवा एन्क्रिप्टेड कनेक्शनद्वारे PostgreSQL) साठवली जाते आणि अपलोड केलेल्या फाईल्स शाळेच्या सर्व्हर/संरक्षित स्टोरेजवर ठेवल्या जातात.
          </p>
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-blue-200 flex items-start gap-2.5">
            <Lock className="w-5 h-5 shrink-0 mt-0.5 text-blue-800 dark:text-blue-300" />
            <span>
              लॉगिन टोकन ब्राउझरच्या <code>localStorage</code> मध्ये साठवले जात नाही; ते केवळ सध्याच्या सत्रापुरते मेमरीमध्ये सुरक्षित ठेवले जाते आणि लॉगआउट केल्यावर तात्काळ नष्ट होते.
            </span>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ३. कुकीज आणि Google Analytics (संमतीवर आधारित)
          </h2>
          <p className="text-sm">
            वेबसाइटवर आम्ही केवळ तुमच्या कुकी संमती पसंती (Cookie Consent Preference) ब्राउझरमध्ये जतन करतो. जर तुम्ही <strong>&quot;सर्व स्वीकारा&quot;</strong> किंवा <strong>&quot;सानुकूलित करा&quot;</strong> मधून Analytics ला संमती दिली आणि शाळेचा Google Analytics 4 (GA4) ID सक्रिय असेल, तरच सार्वजनिक पानांच्या भेटींची अज्ञात सांख्यिकी मोजली जाते. प्रशासक डॅशबोर्ड आणि लॉगिन अंतर्गत विभागांमध्ये Analytics ट्रॅकिंग पूर्णपणे बंद ठेवले जाते.
          </p>
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="mt-2 px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
          >
            तुमची कुकी संमती बदला
          </button>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ४. माहितीचा वापर व संरक्षण
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>विद्यार्थ्यांचे शैक्षणिक रेकॉर्ड, ओळखपत्र, LC व परीक्षा निकाल केवळ अधिकृत शिक्षक, मुख्याध्यापक व संबंधित पालक/विद्यार्थ्यांनाच Role-Based Access Control (RBAC) अंतर्गत दिसतात.</li>
            <li>सार्वजनिक वेबसाइटवर शिक्षकांचे वैयक्तिक मोबाईल क्रमांक किंवा ईमेल उघड केले जात नाहीत.</li>
            <li>पालकांचा मोबाईल क्रमांक केवळ प्रवेश संपर्क व शाळेच्या अधिकृत WhatsApp सूचनांसाठी वापरला जातो.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ५. संपर्क व तक्रार निवारण
          </h2>
          <p className="text-sm">
            तुमच्या वैयक्तिक माहितीमध्ये दुरुस्ती करण्यासाठी, प्रवेश अर्जातील डेटा काढण्यासाठी किंवा गोपनीयतेबाबत प्रश्न असल्यास शाळा कार्यालयाशी संपर्क साधा:
          </p>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">{schoolName}</p>
            <p>ईमेल: {contactEmail}</p>
            <p>दूरध्वनी: {contactPhone}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
