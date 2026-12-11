/** Hosts where anyone can publish a page under a name they made up, so passing the check there proves nothing. */
const FREE_HOSTS = [
  "github.io", "gitlab.io", "netlify.app", "vercel.app", "pages.dev", "workers.dev", "herokuapp.com", "onrender.com",
  "fly.dev", "railway.app", "web.app", "firebaseapp.com", "glitch.me", "repl.co", "replit.app", "blogspot.com",
  "wordpress.com", "wixsite.com", "weebly.com", "squarespace.com", "notion.site", "carrd.co", "ngrok.io", "ngrok-free.app",
  "trycloudflare.com", "azurewebsites.net", "appspot.com", "s3.amazonaws.com", "cloudfront.net", "000webhostapp.com", "my.canva.site",
];

export function verifyHost(website: string): string | null {
  try {
    return new URL(website).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function isFreeHost(host: string): boolean {
  return FREE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}
