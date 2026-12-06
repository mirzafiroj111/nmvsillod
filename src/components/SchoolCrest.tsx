import { getGoogleDriveDirectUrl } from '../utils/drive';

export function SchoolCrest({ className = 'w-10 h-10', logoUrl }: { className?: string; logoUrl?: string }) {
  if (logoUrl) {
    const directUrl = getGoogleDriveDirectUrl(logoUrl);
    return (
      <img
        src={directUrl}
        alt="शाळेचा लोगो"
        referrerPolicy="no-referrer"
        className={`${className} object-contain rounded-lg bg-white p-0.5`}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="नॅशनल मराठी विद्यालय सिल्लोड लोगो"
    >
      <path
        d="M32 4L8 13V31C8 45.8 18.2 57.5 32 61C45.8 57.5 56 45.8 56 31V13L32 4Z"
        fill="#1E3A8A"
        stroke="#EA580C"
        strokeWidth="2.5"
      />
      <path
        d="M32 8L12 15.5V31C12 43.2 20.5 53.2 32 56.4C43.5 53.2 52 43.2 52 31V15.5L32 8Z"
        fill="#FFFFFF"
      />
      {/* Knowledge Flame */}
      <path
        d="M32 14C34.5 18 36 20.5 36 23C36 25.2 34.2 27 32 27C29.8 27 28 25.2 28 23C28 20.5 29.5 18 32 14Z"
        fill="#EA580C"
      />
      {/* Open Book */}
      <path
        d="M17 31C22 29.5 27.5 30.5 32 33C36.5 30.5 42 29.5 47 31V44C42 42.5 36.5 43.5 32 46C27.5 43.5 22 42.5 17 44V31Z"
        fill="#1E3A8A"
      />
      <path d="M32 33V46" stroke="#FFFFFF" strokeWidth="1.8" />
      <path d="M20 34.5C23.5 33.8 26.8 34.3 29.5 35.6" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M44 34.5C40.5 33.8 37.2 34.3 34.5 35.6" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20 39C23.5 38.3 26.8 38.8 29.5 40.1" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M44 39C40.5 38.3 37.2 38.8 34.5 40.1" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
