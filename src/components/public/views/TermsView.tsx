import { FileText } from 'lucide-react';

export function TermsView({ settings: s }: { settings: Record<string, string> }) {
  const schoolName = s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8">
      <div className="bg-gradient-to-r from-indigo-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3">
        <p className="text-xs font-semibold text-orange-300 uppercase tracking-widest flex items-center gap-1.5">
          <FileText className="w-4 h-4" /> नियम व शर्ती
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">
          अटी व शर्ती (Terms &amp; Conditions)
        </h1>
        <p className="text-blue-100 max-w-3xl text-sm sm:text-base">
          {schoolName} यांचे अधिकृत शालेय डिजिटल पोर्टल वापरण्यापूर्वी खालील अटी व जबाबदाऱ्या काळजीपूर्वक वाचा.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 shadow-xs space-y-6 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            १. पोर्टलचा स्वीकार व उद्देश
          </h2>
          <p className="text-sm">
            हे पोर्टल {schoolName} यांच्या विद्यार्थ्यांना, पालकांना, शिक्षकांना व प्रवेशोत्सुक नागरिकांना शालेय माहिती, अभ्यास साहित्य, ऑनलाइन प्रवेश आणि शैक्षणिक व्यवस्थापन सेवा देण्यासाठी उपलब्ध केले आहे. वेबसाइट वापरून तुम्ही या अटींशी सहमती दर्शवता.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            २. खात्याची सुरक्षितता व जबाबदारी
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>प्रशासक, मुख्याध्यापक, शिक्षक, पालक व विद्यार्थी यांनी आपले युजरनेम आणि पासवर्ड गोपनीय ठेवणे बंधनकारक आहे.</li>
            <li>इतरांच्या खात्यात अनधिकृतपणे प्रवेश करण्याचा प्रयत्न, स्वयंचलित बोट हल्ले (Brute Force), किंवा सिस्टममध्ये छेडछाड केल्यास कायदेशीर व शिस्तभंगाची कारवाई केली जाईल.</li>
            <li>लॉगिन तपशील हरवल्यास किंवा संशयास्पद वापर जाणवल्यास त्वरित शाळेच्या मुख्य प्रशासक कार्यालयाशी संपर्क साधावा.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ३. ऑनलाइन प्रवेश अर्ज व कागदपत्रे
          </h2>
          <p className="text-sm">
            ऑनलाइन प्रवेश अर्जामध्ये भरलेली सर्व माहिती (जन्मतारीख, नाव, पालक मोबाईल, मागील शाळा व अपलोड कागदपत्रे) अचूक व खरी असणे आवश्यक आहे. चुकीची किंवा बनावट माहिती दिल्यास प्रवेश रद्द करण्याचा अधिकार शाळा व्यवस्थापनाकडे राहील. ऑनलाइन अर्ज सादर केल्यानंतर प्रत्यक्ष कागदपत्र पडताळणीअंतीच प्रवेश निश्चित केला जातो.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ४. शैक्षणिक साहित्य व बौद्धिक संपदा
          </h2>
          <p className="text-sm">
            पोर्टलवरील सर्व नोट्स, सराव प्रश्नपत्रिका, गॅलरी फोटो आणि शालेय परिपत्रके केवळ शैक्षणिक वापरासाठी आहेत. त्यांचा व्यावसायिक वापर किंवा परवानगीशिवाय फेरफार करण्यास मनाई आहे.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            ५. बाह्य दुवे (External Links) व सेवेतील बदल
          </h2>
          <p className="text-sm">
            उपयुक्त वेबसाइट व शासन निर्णय (GR) विभागात शासकीय आणि शैक्षणिक पोर्टल्सचे दुवे दिले आहेत. बाह्य वेबसाइटवरील सामग्री किंवा त्यांच्या धोरणांसाठी शाळा जबाबदार राहणार नाही. शाळा प्रशासन कोणत्याही वेळी पोर्टलमधील सेवा, सुरक्षा नियम व या अटींमध्ये सुधारणा करू शकते.
          </p>
        </section>
      </div>
    </div>
  );
}
