export function getGoogleDriveDirectUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  // Match standard Google Drive file view/share links or uc?id= links
  const fileIdMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (fileIdMatch && fileIdMatch[1]) {
    const fileId = fileIdMatch[1];
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }
  return trimmed;
}
