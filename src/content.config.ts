import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const faqSchema = z.object({
  question: z.string(),
  answer: z.string(),
});

const blogs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blogs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pillar: z.enum([
      'Web Development & E-Commerce',
      'Mobile App Development',
      'Custom Software & Automation',
      'AI, Cloud & Security',
      'UI/UX, SEO & Marketing',
    ]),
    tags: z.array(z.string()).default([]),
    author: z.string().default('RDS Group Editorial Team'),
    publishDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    readTime: z.string().default('6 min read'),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    heroImage: z.string(),
    thumbnail: z.string(),
    bannerMid: z.string(),
    bannerCta: z.string(),
    ctaService: z.string().default('web-development'),
    ctaHeadline: z.string().default('Ready to Turn This Strategy Into Results?'),
    ctaSubtext: z.string().default('Book a free 20-minute consultation with RDS Group engineers & strategists.'),
    faqs: z.array(faqSchema).default([]),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    category: z.enum(['Tech Services', 'Business Services']),
    badge: z.string().default('RDS Group Solutions'),
    heroHeading: z.string(),
    heroHighlight: z.string().default(''),
    heroSubheading: z.string(),
    lottie: z.string(),
    icon: z.string(),
    order: z.number().default(1),
    active: z.boolean().default(true),
    highlights: z.array(z.object({
      icon: z.string(),
      title: z.string(),
      desc: z.string(),
    })).default([]),
    deliverables: z.array(z.object({
      title: z.string(),
      desc: z.string(),
      points: z.array(z.string()).default([]),
    })).default([]),
    process: z.array(z.object({
      step: z.string(),
      title: z.string(),
      desc: z.string(),
    })).default([]),
    faqs: z.array(faqSchema).default([]),
    relatedPillar: z.string().default('Web Development & E-Commerce'),
  }),
});

const careers = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/careers' }),
  schema: z.object({
    role: z.string(),
    location: z.string(),
    type: z.enum(['Full-Time', 'Part-Time', 'Internship', 'Contract']).default('Full-Time'),
    experience: z.string().default('1-3 Years'),
    department: z.string().default('Engineering'),
    active: z.boolean().default(true),
    postedDate: z.coerce.date().default(() => new Date('2026-12-01')),
    summary: z.string().default(''),
    requirements: z.array(z.string()).default([]),
  }),
});

const caseStudies = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/case-studies' }),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    industry: z.string(),
    service: z.string(),
    summary: z.string(),
    metrics: z.array(z.string()).default([]),
    stack: z.array(z.string()).default([]),
    lottie: z.string().default('/animations/dev.json'),
    order: z.number().default(1),
  }),
});

export const collections = { blogs, services, careers, caseStudies };
