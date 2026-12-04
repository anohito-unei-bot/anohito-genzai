// Pulls page views of person pages from GA4 and writes data/ranking.json (most viewed first).
// Env: GA4_PROPERTY_ID, GOOGLE_APPLICATION_CREDENTIALS (service-account JSON path), RANK_DAYS (default 1 = yesterday)
import fs from "fs";
import { BetaAnalyticsDataClient } from "@google-analytics/data";
const property = process.env.GA4_PROPERTY_ID;
const days = Number(process.env.RANK_DAYS || 1);
if (!property) { console.log("GA4_PROPERTY_ID not set; keeping existing ranking"); process.exit(0); }
const people = JSON.parse(fs.readFileSync(new URL("../data/people.json", import.meta.url)));
const known = new Set(people.filter((p) => !p.private).map((p) => p.id));
const client = new BetaAnalyticsDataClient();
const [res] = await client.runReport({
  property: `properties/${property}`,
  dateRanges: [{ startDate: `${days}daysAgo`, endDate: "yesterday" }],
  dimensions: [{ name: "pagePath" }],
  metrics: [{ name: "screenPageViews" }],
  dimensionFilter: { filter: { fieldName: "pagePath", stringFilter: { matchType: "BEGINS_WITH", value: "/p/" } } },
  orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
  limit: 200,
});
const ids = [];
for (const row of res.rows || []) {
  const id = row.dimensionValues[0].value.replace(/^\/p\//, "").replace(/\.html.*$/, "");
  if (known.has(id) && !ids.includes(id)) ids.push(id);
}
if (ids.length) fs.writeFileSync(new URL("../data/ranking.json", import.meta.url), JSON.stringify(ids.slice(0, 50), null, 1));
console.log("ranking:", ids.length, "people");
