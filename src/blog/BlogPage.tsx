import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, Clock3, Search, Sparkles } from 'lucide-react';
import { ARTICLES, CATEGORIES, SITE, type BlogArticle } from './content';
import { sitePath } from '../lib/sitePath';

const ECOSYSTEM_TECHNOLOGIES = [
  'Rust',
  'Go',
  'Python · FastAPI',
  'Node.js · Next.js',
  'MongoDB · PostgreSQL',
  'Redis',
  'Qdrant',
  'ClickHouse',
  'NATS',
  'Prometheus · Grafana',
  'Loki · Jaeger',
  'Docker Compose · Turborepo',
  'Vercel',
];

const AI_PROVIDER_CATALOGS = [
  { name: 'Cloudflare AI catalog', url: 'https://developers.cloudflare.com/ai/models/' },
  { name: 'OpenAI', url: 'https://developers.openai.com/api/docs/models' },
  { name: 'Anthropic', url: 'https://platform.claude.com/docs/en/models/overview' },
  { name: 'Google Gemini', url: 'https://aistudio.google.com/docs/models' },
  { name: 'Mistral AI', url: 'https://docs.mistral.ai/models/' },
  { name: 'Cohere', url: 'https://docs.cohere.com/docs/models' },
  { name: 'GroqCloud', url: 'https://console.groq.com/docs/models' },
  { name: 'Hugging Face providers', url: 'https://huggingface.co/docs/inference-providers/index' },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

function ArticleCard({ article }: { article: BlogArticle }) {
  const category = CATEGORIES.find((item) => item.slug === article.category);

  return (
    <article className="story-card">
      <a className="story-card-link" href={`${sitePath('blog.html')}?article=${encodeURIComponent(article.slug)}`}>
        {article.coverImage
          ? <img className="story-card-cover" src={article.coverImage} alt={article.coverAlt ?? ''} loading="lazy" decoding="async" />
          : <div className="story-card-art" aria-hidden="true"><Sparkles size={25} /></div>}
        <div className="story-card-copy">
          <span className="story-category">{category?.title ?? 'Field notes'}</span>
          <h2>{article.title}</h2>
          <p>{article.summary}</p>
          <span className="story-card-meta">{formatDate(article.publishedAt)} <span aria-hidden="true">·</span> {article.readMinutes} min read</span>
        </div>
      </a>
    </article>
  );
}

export default function BlogPage() {
  const params = new URLSearchParams(window.location.search);
  const articleSlug = params.get('article');
  const categorySlug = params.get('category');
  const article = ARTICLES.find((item) => item.slug === articleSlug);
  const category = CATEGORIES.find((item) => item.slug === categorySlug);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const visibleArticles = useMemo(() => ARTICLES.filter((item) => {
    const matchesCategory = !categorySlug || item.category === categorySlug;
    const searchable = `${item.title} ${item.summary} ${item.tags.join(' ')}`.toLocaleLowerCase();
    return matchesCategory && searchable.includes(query.trim().toLocaleLowerCase());
  }), [categorySlug, query]);

  useEffect(() => {
    document.title = article
      ? `${article.title} · ${SITE.name}`
      : category
        ? `${category.title} · ${SITE.name}`
        : `Stories · ${SITE.name}`;
    const description = article?.summary ?? category?.description ?? SITE.introduction;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [article, category]);

  return (
    <div className="blog-site">
      <header className="blog-header">
        <a className="blog-brand" href={sitePath('')}><span className="blog-brand-mark"><Sparkles size={17} /></span><span>{SITE.name}<small>Stories &amp; ideas</small></span></a>
        <nav className="blog-header-nav" aria-label="Blog navigation">
          <a href={sitePath('')}>Home</a>
          <a href={sitePath('about.html')}>About</a>
          <a className="is-current" href={sitePath('blog.html')}>Stories</a>
        </nav>
      </header>

      <main className="blog-main">
        {article ? (
          <article className="article-page">
            <a className="back-link" href={category ? `${sitePath('blog.html')}?category=${encodeURIComponent(category.slug)}` : sitePath('blog.html')}><ArrowLeft size={16} /> All stories</a>
            <header className="article-heading">
              <span className="story-category">{CATEGORIES.find((item) => item.slug === article.category)?.title ?? 'Field notes'}</span>
              <h1>{article.title}</h1>
              <p className="article-summary">{article.summary}</p>
              <div className="article-meta"><time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time><span aria-hidden="true">·</span><Clock3 size={15} /> {article.readMinutes} min read</div>
              {article.coverImage && <img className="article-cover" src={article.coverImage} alt={article.coverAlt ?? ''} fetchPriority="high" />}
            </header>
            <div className="article-body">
              {article.sections.map((section) => (
                <section key={section.heading}>
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </section>
              ))}
            </div>
            <div className="article-tags">{article.tags.map((tag) => <span key={tag}>#{tag.replaceAll(' ', '')}</span>)}</div>
            <a className="article-next-link" href={sitePath('blog.html')}><BookOpen size={17} /> Browse all stories</a>
          </article>
        ) : articleSlug ? (
          <section className="blog-empty">
            <span className="blog-kicker">STORY NOT FOUND</span>
            <h1>This page is not in the story collection.</h1>
            <a className="blog-button" href={sitePath('blog.html')}>Browse stories <ArrowUpRight size={16} /></a>
          </section>
        ) : (
          <>
            <section className="blog-hero">
              <span className="blog-kicker">{SITE.eyebrow}</span>
              <h1>{category ? category.title : SITE.heroTitle}</h1>
              <p>{category ? category.description : SITE.introduction}</p>
              <div className="blog-hero-links">
                <a className="blog-button" href="#story-list">Explore stories <ArrowUpRight size={16} /></a>
                <a className="blog-text-link" href={SITE.ecosystemUrl} target="_blank" rel="noreferrer">Ecosystem technology reference <ArrowUpRight size={14} /></a>
              </div>
            </section>

            <section className="blog-directory" aria-label="Story categories">
              <div className="directory-heading"><div><span className="blog-kicker">EXPLORE BY MOOD</span><h2>Categories</h2></div><span>{CATEGORIES.length} collection</span></div>
              <div className="category-list">
                <a className={!categorySlug ? 'category-pill is-selected' : 'category-pill'} href={sitePath('blog.html')}>All stories</a>
                {CATEGORIES.map((item) => <a className={categorySlug === item.slug ? 'category-pill is-selected' : 'category-pill'} key={item.slug} href={`${sitePath('blog.html')}?category=${encodeURIComponent(item.slug)}`}>{item.title}</a>)}
              </div>
            </section>

            <section className="story-list-section" id="story-list">
              <div className="directory-heading"><div><span className="blog-kicker">FRESHLY PUBLISHED</span><h2>{category ? category.title : 'The story shelf'}</h2></div><label className="story-search"><Search size={16} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a story" aria-label="Search stories" /></label></div>
              {visibleArticles.length ? <div className="story-grid">{visibleArticles.map((item) => <ArticleCard key={item.slug} article={item} />)}</div> : <p className="no-stories">No stories match that search yet.</p>}
            </section>

            <aside className="ecosystem-note">
              <div>
                <span className="blog-kicker">A SEPARATE PROJECT REFERENCE</span>
                <h2>Explore the wider ecosystem toolkit</h2>
                <p>These technologies are documented for the separate ECO ecosystem project. Their appearance here does not mean this site uses them or that its owner built or operates them.</p>
                <div className="ecosystem-tech-list">{ECOSYSTEM_TECHNOLOGIES.map((technology) => <span key={technology}>{technology}</span>)}</div>
                <h3>Model and provider catalogs to evaluate</h3>
                <p>These are discovery links, not active integrations. Catalogs change frequently; verify current availability, terms, privacy, and cost before selecting a model.</p>
                <div className="provider-list">{AI_PROVIDER_CATALOGS.map((provider) => <a key={provider.name} href={provider.url} target="_blank" rel="noreferrer">{provider.name}<ArrowUpRight size={13} /></a>)}</div>
                <a className="ecosystem-source" href={SITE.ecosystemUrl} target="_blank" rel="noreferrer">Read the ecosystem source and documentation <ArrowUpRight size={14} /></a>
              </div>
            </aside>
          </>
        )}
      </main>

      <footer className="blog-footer"><span>{SITE.name}</span><a href={sitePath('')}>Return to the main site</a></footer>
    </div>
  );
}
