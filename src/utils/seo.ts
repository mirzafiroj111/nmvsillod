export type PublicPageId =
  | 'home'
  | 'about'
  | 'academics'
  | 'students'
  | 'teachers'
  | 'parents'
  | 'exams'
  | 'materials'
  | 'notices'
  | 'gallery'
  | 'admissions'
  | 'websites'
  | 'orders'
  | 'birthdays'
  | 'contact'
  | 'privacy'
  | 'terms'
  | '404';

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  robots?: string;
}

export const ROUTE_SEO: Record<PublicPageId, RouteSeoMeta> = {
  home: {
    path: '/',
    title: 'नॅशनल मराठी विद्यालय, सिल्लोड – स्मार्ट डिजिटल स्कूल व्यवस्थापन प्रणाली',
    description:
      'नॅशनल मराठी विद्यालय, सिल्लोड (जि. छत्रपती संभाजीनगर) यांचे अधिकृत शालेय पोर्टल — प्रवेश, अभ्यास साहित्य, PAT परीक्षा, सूचना व विद्यार्थी-शिक्षक सेवा.',
  },
  about: {
    path: '/about',
    title: 'आमची शाळा व इतिहास | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'नॅशनल एज्युकेशन सोसायटी संचलित नॅशनल मराठी विद्यालय, सिल्लोड चा १९८६ पासूनचा इतिहास, ध्येय, कार्यकारिणी मंडळ व शैक्षणिक वैशिष्ट्ये पहा.',
  },
  academics: {
    path: '/academics',
    title: 'शैक्षणिक विभाग व अभ्यासक्रम | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'इयत्ता १ ली ते १० वी अभ्यासक्रम, PAT मूल्यमापन, सराव चाचण्या व उपक्रमांची संपूर्ण शैक्षणिक माहिती नॅशनल मराठी विद्यालय, सिल्लोड पोर्टलवर पहा.',
  },
  students: {
    path: '/students',
    title: 'विद्यार्थी विभाग | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'विद्यार्थ्यांसाठी डिजिटल ओळखपत्र, उपस्थिती, गृहपाठ, अभ्यास साहित्य आणि ऑनलाइन सराव चाचण्यांची माहिती एकाच ठिकाणी पहा.',
  },
  teachers: {
    path: '/teachers',
    title: 'अनुभवी शिक्षकवृंद | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'नॅशनल मराठी विद्यालय, सिल्लोड मधील अनुभवी शिक्षकवृंद, त्यांची शैक्षणिक पात्रता, नेमलेले वर्ग व विषयांची माहिती पहा.',
  },
  parents: {
    path: '/parents',
    title: 'पालक विभाग व मार्गदर्शन | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'पालकांसाठी विद्यार्थ्यांची उपस्थिती, PAT निकाल, गृहपाठ, शालेय नियम व थेट पालक-शिक्षक संवाद सुविधा पहा.',
  },
  exams: {
    path: '/exams',
    title: 'PAT व वार्षिक परीक्षा विभाग | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'PAT-1, PAT-2, घटक चाचणी आणि सत्र परीक्षा वेळापत्रक, गुण रचना व निकाल प्रणालीची अधिकृत माहिती येथे उपलब्ध आहे.',
  },
  materials: {
    path: '/materials',
    title: 'अभ्यास साहित्य व ई-ग्रंथालय | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'इयत्ता १ ली ते १० वी साठी नोट्स, बालभारती ई-पुस्तके, मागील प्रश्नपत्रिका व डिजिटल वाचनालयातील PDF साहित्य मोफत मिळवा.',
  },
  notices: {
    path: '/notices',
    title: 'शाळेचा सूचना फलक व परिपत्रके | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'शाळेच्या ताज्या सूचना, सुट्ट्यांची माहिती, परीक्षा परिपत्रके व महत्त्वाचे आदेश अधिकृत सूचना फलकावर पहा.',
  },
  gallery: {
    path: '/gallery',
    title: 'फोटो व व्हिडिओ गॅलरी | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'वार्षिक स्नेहसंमेलन, क्रीडा स्पर्धा, विज्ञान प्रदर्शन, सहली व सांस्कृतिक उपक्रमांचे फोटो आणि आठवणी पहा.',
  },
  admissions: {
    path: '/admissions',
    title: 'ऑनलाइन प्रवेश प्रक्रिया व अर्ज स्थिती | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'इयत्ता १ ली ते ९ वी साठी ऑनलाइन प्रवेश अर्ज भरा, आवश्यक कागदपत्रे अपलोड करा आणि तुमच्या प्रवेश अर्जाची स्थिती तपासा.',
  },
  websites: {
    path: '/websites',
    title: 'उपयुक्त शैक्षणिक व शासकीय वेबसाईट | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'बालभारती, महाडीबीटी शिष्यवृत्ती, शालेय शिक्षण विभाग व विद्यार्थ्यांसाठी उपयुक्त शासकीय वेबसाईट लिंक्स एकाच ठिकाणी पहा.',
  },
  orders: {
    path: '/orders',
    title: 'शासन निर्णय (GR) व परिपत्रके | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'शालेय शिक्षण व क्रीडा विभागाचे नवीन शासन निर्णय (GR), परीक्षा आदेश व शालेय परिपत्रके वाचण्यासाठी व डाउनलोड करण्यासाठी पहा.',
  },
  birthdays: {
    path: '/birthdays',
    title: 'आजचे वाढदिवस व शुभेच्छा | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'शाळेतील विद्यार्थ्यांचे आजचे वाढदिवस, विशेष शुभेच्छा बॅनर व हार्दिक शुभेच्छा संदेश पहा व WhatsApp वर शेअर करा.',
  },
  contact: {
    path: '/contact',
    title: 'संपर्क माहिती व पत्ता | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'नॅशनल मराठी विद्यालय, सिल्लोड चा पत्ता, कार्यालयीन वेळ, दूरध्वनी क्रमांक, Google नकाशा आणि अधिकृत सोशल चॅनेल्स पहा.',
  },
  privacy: {
    path: '/privacy-policy',
    title: 'गोपनीयता धोरण (Privacy Policy) | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'नॅशनल मराठी विद्यालय, सिल्लोड च्या वेबसाईटवरील वापरकर्ता डेटा, प्रवेश अर्ज माहिती, कुकीज व सुरक्षिततेबाबतचे गोपनीयता धोरण वाचा.',
  },
  terms: {
    path: '/terms',
    title: 'अटी व शर्ती (Terms & Conditions) | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'नॅशनल मराठी विद्यालय, सिल्लोड डिजिटल पोर्टल वापरण्याबाबतच्या अटी, विद्यार्थी-पालक व कर्मचारी जबाबदाऱ्या आणि सुरक्षा नियम पहा.',
  },
  '404': {
    path: '/404',
    title: 'पृष्ठ सापडले नाही (404) | नॅशनल मराठी विद्यालय, सिल्लोड',
    description:
      'तुम्ही शोधत असलेले पृष्ठ सापडले नाही. कृपया मुख्यपृष्ठावर किंवा शाळेच्या इतर विभागांवर जा.',
    robots: 'noindex, nofollow',
  },
};

const PATH_TO_ROUTE: Record<string, PublicPageId> = Object.entries(ROUTE_SEO).reduce(
  (acc, [id, meta]) => {
    acc[meta.path] = id as PublicPageId;
    return acc;
  },
  {} as Record<string, PublicPageId>
);

export function resolveRouteFromPathname(pathname: string): PublicPageId {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE[clean] || '404';
}

export function getPathForRoute(route: PublicPageId): string {
  return ROUTE_SEO[route]?.path || '/';
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeoForRoute(
  route: PublicPageId,
  viewMode: 'public' | 'dashboard',
  customSchoolName?: string
) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const origin = window.location.origin;

  if (viewMode === 'dashboard') {
    const school = customSchoolName?.trim() || 'नॅशनल मराठी विद्यालय, सिल्लोड';
    document.title = `डिजिटल कार्यालय डॅशबोर्ड | ${school}`;
    upsertMeta('name', 'robots', 'noindex, nofollow');
    return;
  }

  const meta = ROUTE_SEO[route] || ROUTE_SEO.home;
  const title =
    customSchoolName && customSchoolName.trim() && route === 'home'
      ? `${customSchoolName.trim()} – स्मार्ट डिजिटल स्कूल व्यवस्थापन प्रणाली`
      : meta.title;
  const canonicalUrl = route === '404' ? `${origin}/` : `${origin}${meta.path === '/' ? '/' : meta.path}`;
  const ogImageUrl = `${origin}/assets/og-preview.jpg`;

  document.title = title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots || 'index, follow');
  upsertCanonical(canonicalUrl);

  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:type', 'website');

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);
}
