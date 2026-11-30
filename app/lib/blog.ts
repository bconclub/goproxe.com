/**
 * Blog posts registry - single source of truth for all published posts.
 * Drives the /blog index, sitemap, and post chrome (related/recent/prev/next).
 */

export type Trade = 'healthcare' | 'coaching' | 'realestate' | 'wellness' | 'home-services' | 'professional' | 'product';

export type BlogPost = {
  slug: string;
  title: string;
  dek: string;
  date: string; // YYYY-MM-DD
  thumbnail: string; // path to 1200x630 hero image
  trade: Trade;
  wordCount?: number; // for min read calculation
  related?: string[]; // optional override for related post slugs (in order)
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'if-your-ai-tool-shuts-down-customer-chats',
    title: "If your AI tool shuts down, what happens to your chats?",
    dek: "Two AI companies are closing, one with users' chats up for sale. A 7-step exit plan so your customer enquiries and leads stay yours.",
    date: '2026-11-30',
    thumbnail: '/blog/if-your-ai-tool-shuts-down-customer-chats.png',
    trade: 'product',
    wordCount: 1220,
    related: ['where-do-customer-chats-go-when-you-add-ai', 'dpdp-act-whatsapp-customer-chats-small-business', 'one-memory-every-channel', 'dont-invent-the-price', 'follow-up-is-a-system'],
  },
  {
    slug: 'whatsapp-scheduled-messages-for-business',
    title: "WhatsApp scheduled messages: should your business use them?",
    dek: "WhatsApp now schedules messages up to 14 days ahead. What to schedule, what never to schedule, and why follow-ups need the last thing the customer said.",
    date: '2026-11-27',
    thumbnail: '/blog/whatsapp-scheduled-messages-for-business.png',
    trade: 'product',
    wordCount: 1158,
    related: ['follow-up-is-a-system', 'a-reminder-is-not-a-reply', 'a-broadcast-is-not-a-reply', 'silence-is-not-a-decision', 'after-hours-whatsapp'],
  },
  {
    slug: 'whatsapp-web-front-desk-safe',
    title: "Is WhatsApp Web safe for business? A front desk checklist",
    dek: "India's cyber crime centre warned that a logged-in WhatsApp Web session can be misused. A 20 minute checklist for any front desk that runs the business number.",
    date: '2026-11-24',
    thumbnail: '/blog/whatsapp-web-front-desk-safe.png',
    trade: 'product',
    wordCount: 1210,
    related: ['one-number-a-whole-team', 'two-people-one-lead', 'handoff-without-starting-over', 'dpdp-act-whatsapp-customer-chats-small-business', 'the-group-chat-is-not-the-desk'],
  },
  {
    slug: 'where-do-customer-chats-go-when-you-add-ai',
    title: "Where do your customers' chats go when you add AI?",
    dek: "A vendor behind a popular AI tool was breached and chat transcripts were taken. Six plain questions to ask before an AI reads your customers' enquiries.",
    date: '2026-11-24',
    thumbnail: '/blog/where-do-customer-chats-go-when-you-add-ai.png',
    trade: 'product',
    wordCount: 900,
    related: ['dpdp-act-whatsapp-customer-chats-small-business', 'one-memory-every-channel', 'handoff-without-starting-over', 'dont-invent-the-price', 'the-group-chat-is-not-the-desk'],
  },
  {
    slug: 'ai-built-lead-tracker-who-can-see-it',
    title: 'Your team built a lead tracker with AI. Who can open it?',
    dek: 'Most Grok-built apps tested were open without a login, some holding patient data. Five checks before your enquiry data goes into an AI-built app.',
    date: '2026-11-23',
    thumbnail: '/blog/ai-built-lead-tracker-who-can-see-it.png',
    trade: 'product',
    wordCount: 1000,
    related: ['dpdp-act-whatsapp-customer-chats-small-business', 'the-spreadsheet-is-not-the-desk', 'one-memory-every-channel', 'handoff-without-starting-over', 'follow-up-is-a-system'],
  },
  {
    slug: 'ai-voice-agent-cuts-off-callers',
    title: 'Will an AI voice agent talk over your customers?',
    dek: 'Voice agents that cut callers off mid-number are a known problem. Five tests a clinic, academy or service owner can run on their own phone.',
    date: '2026-11-22',
    thumbnail: '/blog/ai-voice-agent-cuts-off-callers.png',
    trade: 'product',
    wordCount: 1020,
    related: ['fast-voice-ai-still-needs-the-right-answers', 'should-your-ai-caller-say-its-an-ai', 'a-missed-call-is-still-a-lead', 'when-they-ask-for-a-person', 'handoff-without-starting-over'],
  },
  {
    slug: 'whatsapp-service-messages-now-cost-money-india',
    title: 'WhatsApp now charges for replies in India. What to do?',
    dek: 'From 1 October 2026, free-form WhatsApp replies on the Business Platform in India are billed after 1,000 a month. A plain checklist for owners.',
    date: '2026-11-14',
    thumbnail: '/blog/whatsapp-service-messages-now-cost-money-india.png',
    trade: 'product',
    wordCount: 1000,
    related: ['what-to-measure-on-inbound', 'a-reminder-is-not-a-reply', 'a-broadcast-is-not-a-reply', 'one-memory-every-channel', 'handoff-without-starting-over'],
  },
  {
    slug: 'whatsapp-usernames-customer-phone-number-hidden',
    title: 'WhatsApp usernames: what if the number is hidden?',
    dek: 'WhatsApp now lets people hide their phone number behind a username. What it means for your follow-up and what to do this week.',
    date: '2026-11-02',
    thumbnail: '/blog/whatsapp-usernames-customer-phone-number-hidden.png',
    trade: 'product',
    wordCount: 800,
    related: ['one-memory-every-channel', 'follow-up-is-a-system', 'saving-the-contact-is-not-done', 'handoff-without-starting-over', 'dpdp-act-whatsapp-customer-chats-small-business'],
  },
  {
    slug: 'when-an-ai-assistant-calls-your-business',
    title: "Gemini can call businesses to book. What will it find?",
    dek: "Google's Gemini can phone businesses to book appointments for users. A plain checklist for clinics and service businesses on what that call should find.",
    date: '2026-10-29',
    thumbnail: '/blog/when-an-ai-assistant-calls-your-business.png',
    trade: 'product',
    wordCount: 823,
    related: ['a-missed-call-is-still-a-lead', 'dont-invent-the-price', 'should-your-ai-caller-say-its-an-ai', 'one-memory-every-channel', 'handoff-without-starting-over'],
  },
  {
    slug: 'hinglish-voice-notes-ai-customer-replies',
    title: "Will an AI understand your customers' Hinglish?",
    dek: "Customers send Hinglish voice notes and call in a mix of Hindi and English. A plain 10-message test for service businesses before an AI answers for you.",
    date: '2026-10-30',
    thumbnail: '/blog/hinglish-voice-notes-ai-customer-replies.png',
    trade: 'product',
    wordCount: 841,
    related: ['fast-voice-ai-still-needs-the-right-answers', 'should-your-ai-caller-say-its-an-ai', 'dont-invent-the-price', 'a-voice-note-dump-is-not-a-reply', 'handoff-without-starting-over'],
  },
  {
    slug: 'dpdp-act-whatsapp-customer-chats-small-business',
    title: "DPDP Act and your WhatsApp chats: a 6-question check",
    dek: "India's data protection law is back in the news. If your clinic, academy or service business keeps customer chats, here is a plain six-question check.",
    date: '2026-10-27',
    thumbnail: '/blog/dpdp-act-whatsapp-customer-chats-small-business.png',
    trade: 'product',
    wordCount: 900,
    related: ['the-group-chat-is-not-the-desk', 'the-spreadsheet-is-not-the-desk', 'saving-the-contact-is-not-done', 'one-memory-every-channel', 'handoff-without-starting-over'],
  },
  {
    slug: 'fewer-google-clicks-every-enquiry-counts',
    title: 'Google clicks are falling. What to do with the ones you get',
    dek: 'AI answers on Google mean fewer clicks to your site. If you run a clinic, academy or service business, here is how to treat every visitor who still comes.',
    date: '2026-10-26',
    thumbnail: '/blog/fewer-google-clicks-every-enquiry-counts.png',
    trade: 'product',
    wordCount: 780,
    related: ['the-website-is-not-the-desk', 'paid-lead-no-reply', 'what-to-measure-on-inbound', 'how-fast-to-reply-whatsapp', 'one-memory-every-channel'],
  },
  {
    slug: 'should-your-ai-caller-say-its-an-ai',
    title: "Should your AI caller say it's an AI?",
    dek: 'AI voices now sound human. If an AI answers your clinic or academy phone, here is what to tell callers, what it may say, and when a person steps in.',
    date: '2026-10-25',
    thumbnail: '/blog/should-your-ai-caller-say-its-an-ai.png',
    trade: 'product',
    wordCount: 820,
    related: ['fast-voice-ai-still-needs-the-right-answers', 'when-they-ask-for-a-person', 'handoff-without-starting-over', 'dont-invent-the-price', 'a-missed-call-is-still-a-lead'],
  },
  {
    slug: 'whatsapp-business-ai-what-a-desk-still-decides',
    title: "WhatsApp's built-in AI: what your desk still decides",
    dek: "Meta's Business AI now answers WhatsApp chats for small businesses in India. Here is what a clinic, academy or real estate desk still has to decide.",
    date: '2026-10-24',
    thumbnail: '/blog/whatsapp-business-ai-what-a-desk-still-decides.png',
    trade: 'product',
    wordCount: 850,
    related: ['dont-invent-the-price', 'one-memory-every-channel', 'handoff-without-starting-over', 'when-they-ask-for-a-person', 'after-hours-whatsapp'],
  },
  {
    slug: 'ai-returns-first-whatsapp-reply',
    title: 'Only 13% see AI returns. Fix the first reply',
    dek: 'Gartner found only 13% of companies see major returns from AI. For a clinic, academy or property desk, one job pays back first: the first WhatsApp reply.',
    date: '2026-10-23',
    thumbnail: '/blog/ai-returns-first-whatsapp-reply.png',
    trade: 'product',
    wordCount: 940,
    related: ['what-to-measure-on-inbound', 'clinics-whatsapp-during-consult', 'coaching-parents-at-night', 'how-fast-to-reply-whatsapp'],
  },
  {
    slug: 'curebay-100-crore-clinic-front-desk',
    title: 'CureBay raised ₹100 Cr. Is your front desk ready?',
    dek: 'CureBay raised ₹100 crore to grow rural clinics and add AI screening. Here is what a small clinic can fix first: the reply to the first message.',
    date: '2026-10-22',
    thumbnail: '/blog/curebay-100-crore-clinic-front-desk.png',
    trade: 'healthcare',
    wordCount: 860,
    related: ['clinics-whatsapp-during-consult', 'how-fast-to-reply-whatsapp', 'a-missed-call-is-still-a-lead', 'after-hours-whatsapp'],
  },
  {
    slug: 'fast-voice-ai-still-needs-the-right-answers',
    title: 'Fast voice AI still needs the right answers',
    dek: 'Voice AI is now quick enough for live calls. For a clinic, academy or real estate desk, what it is allowed to say matters more than how fast it talks.',
    date: '2026-10-21',
    thumbnail: '/blog/fast-voice-ai-still-needs-the-right-answers.png',
    trade: 'product',
    wordCount: 920,
    related: ['dont-invent-the-price', 'when-they-ask-for-a-person', 'one-memory-every-channel', 'a-missed-call-is-still-a-lead', 'what-is-proxe'],
  },
  {
    slug: 'a-reminder-is-not-a-reply',
    title: 'A reminder is not a reply',
    dek: 'You set a phone reminder to reply at 6. The lead needed a slot at 2. A reminder is a promise to yourself. The desk is a next line in their thread now.',
    date: '2026-09-22',
    thumbnail: '/blog/a-reminder-is-not-a-reply.png',
    trade: 'product',
    wordCount: 900,
    related: ['ill-get-back-to-you-is-not-a-reply', 'after-hours-whatsapp', 'noted-is-not-a-next-line', 'closing-the-inbox-is-not-done', 'seen-is-not-a-reply'],
  },
  {
    slug: 'the-spreadsheet-is-not-the-desk',
    title: 'The spreadsheet is not the desk',
    dek: 'A row is not a next line.',
    date: '2026-09-06',
    thumbnail: '/blog/the-spreadsheet-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['the-calendar-is-not-the-desk', 'a-status-is-not-a-message', 'closing-the-inbox-is-not-done'],
  },
  {
    slug: 'pinning-the-chat-is-not-done',
    title: 'Pinning the chat is not done',
    dek: 'Starring the thread is not the desk.',
    date: '2026-09-01',
    thumbnail: '/blog/pinning-the-chat-is-not-done.png',
    trade: 'product',
    wordCount: 450,
    related: ['closing-the-inbox-is-not-done', 'noted-is-not-a-next-line', 'a-draft-is-not-a-reply'],
  },
  {
    slug: 'a-draft-is-not-a-reply',
    title: 'A draft is not a reply',
    dek: 'Typing and leaving it is not the desk.',
    date: '2026-08-26',
    thumbnail: '/blog/a-draft-is-not-a-reply.png',
    trade: 'product',
    wordCount: 450,
    related: ['noted-is-not-a-next-line', 'seen-is-not-a-reply', 'ill-get-back-to-you-is-not-a-reply'],
  },
  {
    slug: 'a-forward-is-not-a-handoff',
    title: 'A forward is not a handoff',
    dek: 'Passing the chat is not the desk.',
    date: '2026-08-21',
    thumbnail: '/blog/a-forward-is-not-a-handoff.png',
    trade: 'product',
    wordCount: 450,
    related: ['handoff-without-starting-over', 'the-group-chat-is-not-the-desk', 'two-people-one-lead'],
  },
  {
    slug: 'the-weekend-pile-is-not-a-system',
    title: 'The weekend pile is not a system',
    dek: 'Monday catch-up is not the desk.',
    date: '2026-08-15',
    thumbnail: '/blog/the-weekend-pile-is-not-a-system.png',
    trade: 'product',
    wordCount: 450,
    related: ['closing-the-inbox-is-not-done', 'silence-is-not-a-decision', 'follow-up-is-a-system'],
  },
  {
    slug: 'a-voice-note-dump-is-not-a-reply',
    title: 'A voice note dump is not a reply',
    dek: 'A long clip is not the next line.',
    date: '2026-08-10',
    thumbnail: '/blog/a-voice-note-dump-is-not-a-reply.png',
    trade: 'product',
    wordCount: 450,
    related: ['noted-is-not-a-next-line', 'seen-is-not-a-reply', 'ill-get-back-to-you-is-not-a-reply'],
  },
  {
    slug: 'saving-the-contact-is-not-done',
    title: 'Saving the contact is not done',
    dek: 'A new contact is a file. It is not the desk.',
    date: '2026-08-05',
    thumbnail: '/blog/saving-the-contact-is-not-done.png',
    trade: 'product',
    wordCount: 450,
    related: ['noted-is-not-a-next-line', 'closing-the-inbox-is-not-done', 'a-status-is-not-a-message'],
  },
  {
    slug: 'noted-is-not-a-next-line',
    title: 'Noted is not a next line',
    dek: 'Parking the ask is not the next line.',
    date: '2026-07-30',
    thumbnail: '/blog/noted-is-not-a-next-line.png',
    trade: 'product',
    wordCount: 450,
    related: ['ill-get-back-to-you-is-not-a-reply', 'seen-is-not-a-reply', 'a-status-is-not-a-message'],
  },
  {
    slug: 'a-reschedule-needs-a-slot',
    title: 'A reschedule needs a slot',
    dek: 'Let\'s move it is not done.',
    date: '2026-07-25',
    thumbnail: '/blog/a-reschedule-needs-a-slot.png',
    trade: 'product',
    wordCount: 450,
    related: ['a-no-show-is-still-a-lead', 'the-calendar-is-not-the-desk', 'after-they-book', 'silence-is-not-a-decision'],
  },
  {
    slug: 'the-group-chat-is-not-the-desk',
    title: 'The group chat is not the desk',
    dek: 'Staff chatter is not the lead thread.',
    date: '2026-07-19',
    thumbnail: '/blog/the-group-chat-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['two-people-one-lead', 'when-they-ask-for-a-person', 'handoff-without-starting-over', 'seen-is-not-a-reply'],
  },
  {
    slug: 'a-no-show-is-still-a-lead',
    title: 'A no-show is still a lead',
    dek: 'Empty chair is not closed.',
    date: '2026-07-14',
    thumbnail: '/blog/a-no-show-is-still-a-lead.png',
    trade: 'product',
    wordCount: 450,
    related: ['after-they-book', 'a-reschedule-needs-a-slot', 'silence-is-not-a-decision', 'follow-up-is-a-system'],
  },
  {
    slug: 'seen-is-not-a-reply',
    title: 'Seen is not a reply',
    dek: 'Blue ticks are not the desk.',
    date: '2026-07-09',
    thumbnail: '/blog/seen-is-not-a-reply.png',
    trade: 'product',
    wordCount: 450,
    related: ['silence-is-not-a-decision', 'ill-get-back-to-you-is-not-a-reply', 'closing-the-inbox-is-not-done', 'follow-up-is-a-system'],
  },
  {
    slug: 'closing-the-inbox-is-not-done',
    title: 'Closing the inbox is not done',
    dek: 'Zero unread is not zero open leads.',
    date: '2026-07-03',
    thumbnail: '/blog/closing-the-inbox-is-not-done.png',
    trade: 'product',
    wordCount: 450,
    related: ['a-status-is-not-a-message', 'silence-is-not-a-decision', 'follow-up-is-a-system', 'ill-get-back-to-you-is-not-a-reply'],
  },
  {
    slug: 'two-people-one-lead',
    title: 'Two people, one lead',
    dek: 'Two humans on the same chat is not coverage.',
    date: '2026-06-28',
    thumbnail: '/blog/two-people-one-lead.png',
    trade: 'product',
    wordCount: 450,
    related: ['one-number-a-whole-team', 'handoff-without-starting-over', 'when-they-ask-for-a-person', 'conversation-that-books'],
  },
  {
    slug: 'a-status-is-not-a-message',
    title: 'A status is not a message',
    dek: 'The CRM moved. The lead did not hear you.',
    date: '2026-06-23',
    thumbnail: '/blog/a-status-is-not-a-message.png',
    trade: 'product',
    wordCount: 450,
    related: ['ill-get-back-to-you-is-not-a-reply', 'silence-is-not-a-decision', 'follow-up-is-a-system', 'qualify-before-you-book'],
  },
  {
    slug: 'ill-get-back-to-you-is-not-a-reply',
    title: 'I\'ll get back to you is not a reply',
    dek: 'Parking language is not the desk.',
    date: '2026-06-17',
    thumbnail: '/blog/ill-get-back-to-you-is-not-a-reply.png',
    trade: 'product',
    wordCount: 450,
    related: ['silence-is-not-a-decision', 'qualify-before-you-book', 'when-they-ask-for-a-person', 'follow-up-is-a-system'],
  },
  {
    slug: 'when-they-ask-for-a-person',
    title: 'When they ask for a person',
    dek: '"Can I talk to someone" is not a dump. The desk still asks, then hands the thread over.',
    date: '2026-06-12',
    thumbnail: '/blog/when-they-ask-for-a-person.png',
    trade: 'product',
    wordCount: 450,
    related: ['handoff-without-starting-over', 'qualify-before-you-book', 'one-memory-every-channel', 'who-answers-the-customer'],
  },
  {
    slug: 'people-miss-conversations',
    title: 'Missed WhatsApp leads: how chats go cold overnight',
    dek: 'WhatsApp leads go cold overnight. Clinics, coaches, and brokers miss the chat. How fast to reply, what after-hours enquiries do, and how to stop the leak.',
    date: '2026-06-06',
    thumbnail: '/blog/people-miss-conversations.png',
    trade: 'product',
    wordCount: 520,
  },
  {
    slug: 'what-is-proxe',
    title: 'What is PROXe?',
    dek: 'PROXe answers, qualifies, books and follows up on every lead, on every channel.',
    date: '2026-06-01',
    thumbnail: '/blog/what-is-proxe.png',
    trade: 'product',
    wordCount: 480,
  },
  {
    slug: 'crm-wont-answer',
    title: 'CRM vs WhatsApp: why your CRM never replies',
    dek: 'Your CRM stores the lead. It does not answer, qualify, book, or follow up on WhatsApp. That is why the chat still sits.',
    date: '2026-05-27',
    thumbnail: '/blog/crm-wont-answer.png',
    trade: 'product',
    wordCount: 450,
  },
  {
    slug: 'not-a-whatsapp-bot',
    title: 'WhatsApp chatbot vs AI that books (not FAQ dumps)',
    dek: 'A WhatsApp chatbot dumps FAQs on one channel. PROXe answers, qualifies, books and follows up, on every channel, with one memory.',
    date: '2026-05-21',
    thumbnail: '/blog/not-a-whatsapp-bot.png',
    trade: 'product',
    wordCount: 430,
  },
  {
    slug: 'after-hours-whatsapp',
    title: 'After-hours WhatsApp leads: why morning replies lose them',
    dek: 'After-hours WhatsApp is how you lose the lead. An away message is not an answer. Answer, qualify, book. Do not wait until morning.',
    date: '2026-05-16',
    thumbnail: '/blog/after-hours-whatsapp.png',
    trade: 'product',
    wordCount: 410,
  },
  {
    slug: 'how-fast-to-reply-whatsapp',
    title: 'How fast should you reply to a WhatsApp lead',
    dek: 'How fast to reply to a WhatsApp lead in India. First useful reply gets the slot. Thanks, we will call you, is not a reply.',
    date: '2026-05-10',
    thumbnail: '/blog/how-fast-to-reply-whatsapp.png',
    trade: 'product',
    wordCount: 470,
  },
  {
    slug: 'one-memory-every-channel',
    title: 'One lead, four channels, one memory',
    dek: 'WhatsApp Monday. Instagram Thursday. Site Saturday. Call later. Same person. They should never repeat themselves.',
    date: '2026-05-05',
    thumbnail: '/blog/one-memory-every-channel.png',
    trade: 'product',
    wordCount: 490,
  },
  {
    slug: 'clinics-whatsapp-during-consult',
    title: 'Clinic WhatsApp during consult: answer without leaving the chair',
    dek: 'Patients WhatsApp during consult. The clinic that answered got the patient. Answer, qualify, book. Do not wait until the next gap.',
    date: '2026-04-30',
    thumbnail: '/blog/clinics-whatsapp-during-consult.png',
    trade: 'healthcare',
    wordCount: 540,
  },
  {
    slug: 'coaching-parents-at-night',
    title: 'Coaching WhatsApp after 9pm: parents who booked elsewhere',
    dek: 'Parents message coaching institutes after class and after 7pm. Answer, qualify the exam, book counselling. Do not wait until morning.',
    date: '2026-04-24',
    thumbnail: '/blog/coaching-parents-at-night.png',
    trade: 'coaching',
    wordCount: 530,
  },
  {
    slug: 'paid-lead-no-reply',
    title: 'Paid Meta lead, answered tomorrow: first reply wins the site visit',
    dek: 'You paid for the lead. Then you answered tomorrow. Broker WhatsApp dies on a personal phone. First useful reply books the site visit.',
    date: '2026-04-19',
    thumbnail: '/blog/paid-lead-no-reply.png',
    trade: 'realestate',
    wordCount: 510,
  },
  {
    slug: 'wellness-after-hours',
    title: 'They wanted 7pm. You replied at 10am. The other studio got the booking.',
    dek: 'Spa, gym, yoga inbound dies after hours. Answer, qualify, book the slot. Do not wait until the next class.',
    date: '2026-04-13',
    thumbnail: '/blog/wellness-after-hours.png',
    trade: 'wellness',
    wordCount: 500,
  },
  {
    slug: 'home-services-on-a-job',
    title: 'They called while you were on a job. The crew that answered got the work.',
    dek: 'Plumber, AC, electrician inbound dies on the job and at night. Answer, qualify, book. Do not wait until you park.',
    date: '2026-04-08',
    thumbnail: '/blog/home-services-on-a-job.png',
    trade: 'home-services',
    wordCount: 520,
  },
  {
    slug: 'professional-services-with-a-client',
    title: 'They WhatsApped while you were with a client. The firm that answered got the brief.',
    dek: 'CA, lawyer, consultant inbound dies in the meeting. Answer, qualify, book the consult. Do not wait until you hang up.',
    date: '2026-04-03',
    thumbnail: '/blog/professional-services-with-a-client.png',
    trade: 'professional',
    wordCount: 485,
  },
  {
    slug: 'who-answers-the-customer',
    title: 'Who answers the customer',
    dek: 'Most teams can show you the lead. Fewer can say who is supposed to talk to them.',
    date: '2026-03-28',
    thumbnail: '/blog/who-answers-the-customer.png',
    trade: 'product',
    wordCount: 743,
    related: ['crm-wont-answer', 'what-is-proxe', 'not-a-whatsapp-bot'],
  },
  {
    slug: 'follow-up-is-a-system',
    title: 'Follow-up is a system',
    dek: 'The first reply is not the job. Most teams treat it like it is.',
    date: '2026-03-23',
    thumbnail: '/blog/follow-up-is-a-system.png',
    trade: 'product',
    wordCount: 390,
    related: ['who-answers-the-customer', 'how-fast-to-reply-whatsapp', 'what-is-proxe'],
  },
  {
    slug: 'conversation-that-books',
    title: 'A conversation that books',
    dek: 'A reply is not a booking. Most first messages are a thanks, a brochure, or a link.',
    date: '2026-03-17',
    thumbnail: '/blog/conversation-that-books.png',
    trade: 'product',
    wordCount: 511,
    related: ['who-answers-the-customer', 'follow-up-is-a-system', 'how-fast-to-reply-whatsapp'],
  },
  {
    slug: 'instagram-engagement-is-not-a-lead',
    title: 'Instagram likes are not leads. DMs that book are.',
    dek: 'A like is not a booking. A comment is not a booking. Instagram engagement is not a lead until the conversation books.',
    date: '2026-03-12',
    thumbnail: '/blog/instagram-engagement-is-not-a-lead.png',
    trade: 'product',
    wordCount: 620,
    related: ['conversation-that-books', 'one-memory-every-channel', 'who-answers-the-customer'],
  },
  {
    slug: 'one-number-a-whole-team',
    title: 'One number is not a whole team',
    dek: 'The business number lives on one phone. The owner.',
    date: '2026-03-07',
    thumbnail: '/blog/one-number-a-whole-team.png',
    trade: 'product',
    wordCount: 510,
    related: ['crm-wont-answer', 'home-services-on-a-job', 'one-memory-every-channel'],
  },
  {
    slug: 'what-to-measure-on-inbound',
    title: 'What to measure on inbound',
    dek: 'Most teams measure the wrong clock.',
    date: '2026-03-01',
    thumbnail: '/blog/what-to-measure-on-inbound.png',
    trade: 'product',
    wordCount: 410,
    related: ['how-fast-to-reply-whatsapp', 'people-miss-conversations', 'what-is-proxe', 'follow-up-is-a-system'],
  },
  {
    slug: 'the-website-is-not-the-desk',
    title: 'The website is not the desk',
    dek: 'A form is not a booking.',
    date: '2026-02-24',
    thumbnail: '/blog/the-website-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['conversation-that-books', 'what-to-measure-on-inbound', 'what-is-proxe', 'who-answers-the-customer'],
  },
  {
    slug: 'a-missed-call-is-still-a-lead',
    title: 'Missed call still a lead: call back before they book elsewhere',
    dek: 'A missed call is still a lead. A ring is not a booking. Call back, qualify, book before they choose the next number.',
    date: '2026-02-19',
    thumbnail: '/blog/a-missed-call-is-still-a-lead.png',
    trade: 'product',
    wordCount: 450,
    related: ['after-hours-whatsapp', 'how-fast-to-reply-whatsapp', 'who-answers-the-customer', 'conversation-that-books'],
  },
  {
    slug: 'handoff-without-starting-over',
    title: 'Handoff without starting over',
    dek: 'A handoff is not a new chat.',
    date: '2026-02-13',
    thumbnail: '/blog/handoff-without-starting-over.png',
    trade: 'product',
    wordCount: 450,
    related: ['one-memory-every-channel', 'one-number-a-whole-team', 'crm-wont-answer', 'conversation-that-books'],
  },
  {
    slug: 'after-they-book',
    title: 'After they book',
    dek: 'A booking is not the end.',
    date: '2026-02-08',
    thumbnail: '/blog/after-they-book.png',
    trade: 'product',
    wordCount: 450,
    related: ['conversation-that-books', 'follow-up-is-a-system', 'what-to-measure-on-inbound', 'handoff-without-starting-over'],
  },
  {
    slug: 'dont-invent-the-price',
    title: 'Do not invent the price',
    dek: 'A fee you made up is not a booking.',
    date: '2026-02-02',
    thumbnail: '/blog/dont-invent-the-price.png',
    trade: 'product',
    wordCount: 450,
    related: ['conversation-that-books', 'handoff-without-starting-over', 'what-is-proxe', 'the-website-is-not-the-desk'],
  },
  {
    slug: 'the-calendar-is-not-the-desk',
    title: 'The calendar is not the desk',
    dek: 'A link is not a booking.',
    date: '2026-01-28',
    thumbnail: '/blog/the-calendar-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['conversation-that-books', 'the-website-is-not-the-desk', 'instagram-engagement-is-not-a-lead', 'dont-invent-the-price'],
  },
  {
    slug: 'the-ad-is-not-the-desk',
    title: 'The ad is not the desk',
    dek: 'A click is not a booking.',
    date: '2026-01-23',
    thumbnail: '/blog/the-ad-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['paid-lead-no-reply', 'who-answers-the-customer', 'what-to-measure-on-inbound', 'the-website-is-not-the-desk'],
  },
  {
    slug: 'silence-is-not-a-decision',
    title: 'Silence is not a decision',
    dek: 'No reply is not a no.',
    date: '2026-01-17',
    thumbnail: '/blog/silence-is-not-a-decision.png',
    trade: 'product',
    wordCount: 450,
    related: ['follow-up-is-a-system', 'after-they-book', 'what-to-measure-on-inbound', 'conversation-that-books'],
  },
  {
    slug: 'qualify-before-you-book',
    title: 'Qualify before you book',
    dek: 'A reply is not a qualified lead.',
    date: '2026-01-12',
    thumbnail: '/blog/qualify-before-you-book.png',
    trade: 'product',
    wordCount: 450,
    related: ['conversation-that-books', 'dont-invent-the-price', 'the-calendar-is-not-the-desk', 'who-answers-the-customer'],
  },
  {
    slug: 'email-is-not-the-desk',
    title: 'Email is not the desk',
    dek: 'The enquiry is the thread they already opened.',
    date: '2026-01-06',
    thumbnail: '/blog/email-is-not-the-desk.png',
    trade: 'product',
    wordCount: 450,
    related: ['one-memory-every-channel', 'how-fast-to-reply-whatsapp', 'who-answers-the-customer', 'qualify-before-you-book'],
  },
  {
    slug: 'a-broadcast-is-not-a-reply',
    title: 'A broadcast is not a reply',
    dek: 'A blast is marketing. Inbound still needs a reply in their thread.',
    date: '2026-01-01',
    thumbnail: '/blog/a-broadcast-is-not-a-reply.png',
    trade: 'product',
    wordCount: 450,
    related: ['the-ad-is-not-the-desk', 'follow-up-is-a-system', 'who-answers-the-customer', 'qualify-before-you-book'],
  },
];

export const BLOG_SLUGS = BLOG_POSTS.map((p) => p.slug);

/**
 * Optimised cover variants, written from the PNG by
 * scripts/optimize-blog-images.cjs. Non-PNG thumbnails pass through.
 */
export const COVER_WIDTH = 1536;
export const COVER_HEIGHT = 864;

export function coverSources(thumbnail: string): { src: string; srcSet?: string } {
  if (!/^\/blog\/[^/]+\.png$/.test(thumbnail)) return { src: thumbnail };
  const base = thumbnail.slice(0, -4);
  return { src: `${base}.webp`, srcSet: `${base}-768.webp 768w, ${base}.webp 1536w` };
}

/** 1200x630 JPEG for og:image and twitter:image. 'blog' is the index card. */
export function blogOgImageUrl(slug: string): string {
  return `https://goproxe.com/blog/og/${slug}.jpg`;
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

/**
 * Get related posts for a given slug. If the post has a `related` array,
 * returns those specific posts in order. Otherwise, returns other published
 * posts in reverse chronological order (most recent first).
 */
export function getRelatedPosts(currentSlug: string, limit: number = 3): BlogPost[] {
  const currentPost = getBlogPost(currentSlug);
  
  // If post has custom related slugs, use those
  if (currentPost?.related && currentPost.related.length > 0) {
    return currentPost.related
      .map((slug) => getBlogPost(slug))
      .filter((p): p is BlogPost => p !== undefined)
      .slice(0, limit);
  }
  
  // Otherwise, fall back to reverse chronological
  return BLOG_POSTS.filter((p) => p.slug !== currentSlug)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

/**
 * Get recent posts (excluding current if provided).
 */
export function getRecentPosts(currentSlug: string | null = null, limit: number = 3): BlogPost[] {
  return BLOG_POSTS.filter((p) => p.slug !== currentSlug)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

/**
 * Get previous and next posts in chronological order.
 */
export function getPrevNextPosts(currentSlug: string): { prev: BlogPost | null; next: BlogPost | null } {
  const sorted = [...BLOG_POSTS].sort((a, b) => a.date.localeCompare(b.date));
  const currentIndex = sorted.findIndex((p) => p.slug === currentSlug);
  
  if (currentIndex === -1) {
    return { prev: null, next: null };
  }

  return {
    prev: currentIndex > 0 ? sorted[currentIndex - 1] : null,
    next: currentIndex < sorted.length - 1 ? sorted[currentIndex + 1] : null,
  };
}

/**
 * Format a YYYY-MM-DD date string for display in blog posts.
 */
export function formatBlogDate(dateStr: string): string {
  const dateObj = new Date(dateStr);
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Calculate reading time in minutes from word count (200 words/min, ceil).
 */
export function calculateReadingTime(wordCount: number): number {
  return Math.ceil(wordCount / 200);
}

/**
 * Get trade display label.
 */
export function getTradeLabel(trade: Trade): string {
  const labels: Record<Trade, string> = {
    healthcare: 'Healthcare',
    coaching: 'Coaching',
    realestate: 'Real estate',
    wellness: 'Wellness',
    'home-services': 'Home services',
    professional: 'Professional',
    product: 'Product',
  };
  return labels[trade];
}

/**
 * Filter posts by trade. Returns all posts if trade is 'all'.
 */
export function filterPostsByTrade(trade: Trade | 'all'): BlogPost[] {
  if (trade === 'all') {
    return [...BLOG_POSTS].sort((a, b) => b.date.localeCompare(a.date));
  }
  return BLOG_POSTS.filter((p) => p.trade === trade).sort((a, b) => b.date.localeCompare(a.date));
}
