import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const DIST_DIR = path.resolve("dist/client");
if (!fs.existsSync(DIST_DIR)) {
  console.error("dist/client not found. Run `npm run build` first.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
];

const PUBLIC_ROUTES = [
  "/",
  "/browse",
  "/listing/lst-1",
  "/requests",
  "/login",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/safety",
  "/no-such-page",
];

const SAMPLE_LISTING = {
  id: "lst-1",
  collegeId: "00000000-0000-0000-0000-000000000001",
  sellerId: "seller-1",
  title: "Casio fx-991EX ClassWiz Scientific Calculator (Almost Brand New With Box)",
  category: "Calculators",
  description:
    "Used for one semester. Crisp display, solar + battery working, slide cover included. Ref: https://example.com/some/very/long/unbreakable/listing/reference/url",
  price: 750,
  originalPrice: 1250,
  condition: "Like New",
  status: "available",
  effectiveStatus: "available",
  buyerConfirmPending: false,
  pickupPoint: "Limbdi Corner / Vishwanath Temple Gate",
  thumbImages: ["/images/prod-calculator-sm.webp", "/images/prod-stationery-sm.webp"],
  fullImages: ["/images/prod-calculator.webp", "/images/prod-stationery.webp"],
  postedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  seller: {
    id: "seller-1",
    name: "Ananya Verma",
    avatarUrl: null,
    department: "Mathematics and Computing",
    batchYear: 2027,
    hostelId: "h1",
    hostelName: "Nivedita Girls Hostel",
    hostelType: "girls",
  },
  sellerRatingAvg: 4.8,
  sellerRatingCount: 12,
  sellerResponseRate: 96,
};

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath.startsWith("/api/")) {
      res.writeHead(200, { "Content-Type": "application/json" });
      if (urlPath === "/api/auth/me") return res.end(JSON.stringify({ user: null, needsOnboarding: false, suspended: false }));
      if (urlPath === "/api/listings/lst-1") return res.end(JSON.stringify({ listing: SAMPLE_LISTING }));
      if (urlPath === "/api/listings") return res.end(JSON.stringify({ listings: [SAMPLE_LISTING] }));
      if (urlPath === "/api/listings/lst-1/reservation") return res.end(JSON.stringify({ reservation: null }));
      if (urlPath === "/api/requests") return res.end(JSON.stringify({ requests: [] }));
      if (urlPath === "/api/saved/ids") return res.end(JSON.stringify({ ids: [] }));
      if (urlPath === "/api/auth/hostels") return res.end(JSON.stringify({ hostels: [] }));
      if (urlPath === "/api/stats/public") return res.end(JSON.stringify({ activeListings: 1, students: 10, matchedRequests: 0, itemsSold: 0 }));
      return res.end("{}");
    }
    const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
    let filePath = path.join(DIST_DIR, safePath === "/" ? "index.html" : safePath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, "index.html");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

const server = await startStaticServer();
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const executablePath = findChromeExecutable();
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const failures = [];
let checks = 0;

try {
  const context = await browser.newContext();
  const page = await context.newPage();

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    for (const route of PUBLIC_ROUTES) {
      checks++;
      await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(350);
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      if (scrollWidth > innerWidth) {
        failures.push({ route, viewport: `${vp.width}x${vp.height}`, scrollWidth, innerWidth });
        console.error(`FAIL ${route} @ ${vp.width}x${vp.height}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`);
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length > 0) {
  console.error(`\ncheck:overflow FAILED (${failures.length}/${checks} checks overflowed)`);
  process.exit(1);
}
console.log(`check:overflow PASSED (${checks}/${checks} checks, 0 horizontal overflow)`);
