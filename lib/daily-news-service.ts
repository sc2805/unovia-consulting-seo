import dailyNews from "./daily-news.json";
import { ingest, titleSimilarity } from "./pipeline/ingest.mjs";

export interface NewsArticle {
  slug: string;
  title: string;
  link: string;
  pubDate: string;
  content: string;
  excerpt: string;
  image: string | null;
  source: string;
}

let cachedNews: NewsArticle[] | null = null;
let lastUpdatedTime: string | null = null;

export function getNewsData(): { lastUpdated: string; articles: NewsArticle[] } {
  return {
    lastUpdated: lastUpdatedTime || dailyNews.lastUpdated,
    articles: cachedNews || (dailyNews.articles as NewsArticle[]),
  };
}

export function setNewsData(articles: NewsArticle[]) {
  // Memory only. The scheduled pipeline (scripts/pipeline.mjs) is what
  // persists lib/daily-news.json; a serverless filesystem is read-only.
  cachedNews = articles;
  lastUpdatedTime = new Date().toISOString();
}

/**
 * Pull every configured source, dedupe, and cache the result in memory.
 * Shared with the scheduled pipeline through lib/pipeline/ingest.mjs.
 */
export async function refreshNewsFeed() {
  try {
    const { articles } = await ingest({});
    const pool: NewsArticle[] = [];
    for (const a of articles) {
      if (!pool.find((p) => titleSimilarity(p.title, a.title) >= 0.7)) {
        pool.push({
          slug: a.slug,
          title: a.title,
          link: a.link,
          pubDate: a.pubDate,
          content: a.content,
          excerpt: a.excerpt,
          image: a.image || null,
          source: a.source,
        });
      }
    }
    if (pool.length > 0) setNewsData(pool.slice(0, 40));
    return getNewsData();
  } catch (error) {
    console.error("Failed to refresh RSS feeds:", error);
    return getNewsData();
  }
}
