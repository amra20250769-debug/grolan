import { CoverKey } from '../types/planner';

export interface BookSearchResult {
  key: string;
  title: string;
  author: string;
  coverUrl?: string;
  totalPages: number;
  publishYear?: number;
  isbn?: string;
  subjects: string[];
  suggestedCoverKey: CoverKey;
}

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  isbn?: string[];
  number_of_pages_median?: number;
  first_publish_year?: number;
  subject?: string[];
}

function inferCoverKey(title: string, subjects: string[]): CoverKey {
  const hay = `${title} ${subjects.join(' ')}`.toLowerCase();
  if (/ocean|sea|coast|water|island|travel|beach|wave/.test(hay)) return 'coastal';
  if (/star|space|night|moon|cosmos|magic|fantasy|sci-fi|galaxy|dream/.test(hay)) return 'celestial';
  if (/garden|plant|botan|nature|forest|flower|herb|biology|green/.test(hay)) return 'botanical';
  return 'creative';
}

export async function searchBooksByKeyword(
  query: string,
  signal?: AbortSignal
): Promise<BookSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const fields = 'key,title,author_name,cover_i,isbn,number_of_pages_median,first_publish_year,subject';
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=${fields}`;

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Book search failed (${res.status})`);
  const json = (await res.json()) as { docs?: OpenLibraryDoc[] };
  const docs = Array.isArray(json.docs) ? json.docs : [];

  return docs
    .filter((d) => d.title && d.title.trim().length > 0)
    .map((d) => {
      const title = String(d.title).trim().slice(0, 140);
      const author = (d.author_name?.[0] || 'Unknown Author').trim().slice(0, 100);
      const isbn = d.isbn?.[0]?.replace(/[^0-9Xx]/g, '');
      const coverUrl = d.cover_i
        ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
        : isbn
          ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`
          : undefined;
      const subjects = Array.isArray(d.subject) ? d.subject.slice(0, 4).map(String) : [];
      const pagesRaw = Number(d.number_of_pages_median);
      const totalPages = Number.isFinite(pagesRaw) && pagesRaw >= 10 ? Math.min(5000, Math.round(pagesRaw)) : 260;

      return {
        key: d.key || `${title}-${author}`,
        title,
        author,
        coverUrl,
        totalPages,
        publishYear: d.first_publish_year,
        isbn,
        subjects,
        suggestedCoverKey: inferCoverKey(title, subjects),
      };
    });
}

export async function lookupTopBookMatch(keyword: string): Promise<BookSearchResult | null> {
  try {
    const results = await searchBooksByKeyword(keyword);
    return results.find((r) => Boolean(r.coverUrl)) || results[0] || null;
  } catch {
    return null;
  }
}
