export interface BlogCategory {
  slug: string;
  title: string;
  description: string;
}

export interface BlogArticle {
  slug: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  readMinutes: number;
  tags: string[];
  coverImage?: string;
  coverAlt?: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

export const SITE = {
  name: 'ECO ecosystem',
  eyebrow: 'SYSTEMS, SERVICES, AND IDEAS',
  heroTitle: 'Understand the system behind the signal.',
  introduction: 'Technical field notes about the documented ecosystem, its architecture, and the trade-offs behind reliable software.',
  ecosystemUrl: 'https://github.com/simoouahbiGHALINOA/HYPERSCALE-ecosystem',
};

export const CATEGORIES: BlogCategory[] = [
  { slug: 'systems-design', title: 'Systems design', description: 'Architecture notes about boundaries, observability, and making a large codebase easier to understand.' },
];

export const ARTICLES: BlogArticle[] = [
  {
    slug: 'make-service-boundaries-visible',
    title: 'Make service boundaries visible before adding another service',
    summary: 'A practical way to reason about a polyglot system by tracing one user outcome across its interfaces and dependencies.',
    category: 'systems-design',
    publishedAt: '2026-11-30',
    readMinutes: 5,
    tags: ['architecture', 'services', 'observability'],
    sections: [
      {
        heading: 'Start from one complete user outcome',
        paragraphs: [
          'A repository can contain many languages, packages, and deployment targets, but a directory tree alone does not explain how the system behaves. Choose one user-visible outcome and trace the request from its entry point to the data or external service that completes it.',
          'For each step, record the owner, the input it expects, the output it promises, and what happens when the dependency is unavailable. This turns a list of services into a flow that can be reviewed and tested.',
        ],
      },
      {
        heading: 'Use contracts to keep languages independent',
        paragraphs: [
          'Different services do not need to share a language to cooperate. They do need stable contracts: explicit schemas, predictable error shapes, versioning rules, and tests that check both sides of an interface. A contract makes the boundary easier to maintain than assumptions hidden in two implementations.',
          'Keep the contract focused on the information the next step requires. Passing internal objects across service boundaries couples deployments and makes it harder to change one component safely.',
        ],
      },
      {
        heading: 'Observe the path, not just the individual process',
        paragraphs: [
          'Metrics and logs from a single service cannot always explain why a user request was slow or incomplete. Correlation identifiers and traces can connect events across services, while domain-level measurements show whether the outcome itself succeeded.',
          'The ecosystem repository documents a broad software stack, including Rust, Go, Python, Node.js, and data and observability tools. Treat that inventory as a map to verify against current manifests and deployment configuration before describing any component as active in production.',
        ],
      },
      {
        heading: 'Make the next change smaller',
        paragraphs: [
          'Once a flow is visible, the next improvement is often modest: clarify one contract, add one missing test, or make one failure observable. Small boundary improvements reduce the cost of future changes without requiring a redesign of the whole system.',
          'A good architecture description should help a new contributor answer two questions quickly: where does this behavior live, and how can I verify that a change preserves it?',
        ],
      },
    ],
  },
];
