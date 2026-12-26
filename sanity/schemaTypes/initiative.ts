// sanity/schemaTypes/initiative.ts
// A CAIRLab initiative shown on the Initiatives page (hackathons, training
// programmes, challenges...). Add a new one in Studio > Initiative and
// publish: it appears on /initiatives by itself, no code change or deploy.
//
// The single "Status" choice drives both the badge and the button, so they
// can never disagree: Open shows the button, Upcoming/Closed/Completed show a
// label instead. The newest open or upcoming initiative is shown in full at
// the bottom of the page; the others appear as summary cards.

import { defineField, defineType } from 'sanity';

export const initiativeType = defineType({
  name: 'initiative',
  title: 'Initiative',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required() }),
    defineField({
      name: 'slug',
      title: 'Page anchor',
      description: 'Used in the link to this initiative, e.g. "secureai-hackathon-2027". Click Generate.',
      type: 'slug',
      options: { source: 'title', maxLength: 60 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'date',
      title: 'Date',
      type: 'date',
      description: 'Used for ordering: newer initiatives come first.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      description:
        'Open: shows the button. Upcoming: shows "Opening soon". Closed: shows "Registration Closed" with a lock. Completed: shows "Completed". Change this when the stage changes and publish.',
      type: 'string',
      options: {
        list: [
          { title: 'Open (registration is open)', value: 'open' },
          { title: 'Upcoming (opening soon)', value: 'upcoming' },
          { title: 'Closed (registration closed)', value: 'closed' },
          { title: 'Completed (it has finished)', value: 'completed' },
        ],
        layout: 'radio',
      },
      initialValue: 'open',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'badge',
      title: 'Badge text while open (optional)',
      description: 'Shown while the status is Open, e.g. "Registration Open" or "Applications Open". Leave empty for the default.',
      type: 'string',
    }),
    defineField({ name: 'poweredBy', title: 'Powered by / label', type: 'string', description: 'Short line above the title, e.g. "Powered by CAIRLab, KNUST".' }),
    defineField({ name: 'description', title: 'Short description', type: 'text', rows: 3 }),
    defineField({ name: 'heroImage', title: 'Background image', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'buttonText', title: 'Button text', type: 'string', initialValue: 'Register Now' }),
    defineField({
      name: 'buttonLink',
      title: 'Button link',
      description: 'Where the button goes: a Google Form link, or a path on this site such as /contact.',
      type: 'string',
      initialValue: '/contact',
    }),
    defineField({
      name: 'infoCards',
      title: 'Info cards',
      description: 'Usually 4: dates, location, deadline, prize.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'icon', title: 'Icon', type: 'string', description: 'Font Awesome solid icon name, just the part after "fa-".' }),
            defineField({ name: 'label', title: 'Label', type: 'string' }),
            defineField({ name: 'value', title: 'Value', type: 'string' }),
          ],
          preview: { select: { title: 'label', subtitle: 'value' } },
        },
      ],
    }),
    defineField({ name: 'challengeParagraphs', title: 'About / the challenge: paragraphs', type: 'array', of: [{ type: 'text', rows: 3 }] }),
    defineField({ name: 'tagline', title: 'Tagline (about section)', type: 'text', rows: 2 }),
    defineField({ name: 'whoShouldJoin', title: 'Who should join', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'joinTagline', title: 'Tagline (who should join section)', type: 'text', rows: 2 }),
    defineField({ name: 'partnersText', title: 'Partners paragraph', type: 'text', rows: 2 }),
    defineField({ name: 'partners', title: 'Partner names', type: 'array', of: [{ type: 'string' }] }),
  ],
  orderings: [{ title: 'Newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', date: 'date', status: 'status' },
    prepare: ({ title, date, status }: { title?: string; date?: string; status?: string }) => ({
      title: title || 'Initiative',
      subtitle: [status, date].filter(Boolean).join(' · '),
    }),
  },
});
