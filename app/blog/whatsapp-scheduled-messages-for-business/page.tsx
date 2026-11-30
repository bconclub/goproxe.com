import type { Metadata } from 'next'
import { withBlogSocial } from '../../lib/blogMetadata'
import { BlogPostWrapper } from '../../components/blog/BlogPostWrapper'
import styles from '../../styles/legal.module.css'

export const metadata: Metadata = withBlogSocial('whatsapp-scheduled-messages-for-business', {
  title: "WhatsApp scheduled messages: should your business use them?",
  description:
    "WhatsApp now schedules messages up to 14 days ahead. What to schedule, what never to schedule, and why follow-ups need the last thing the customer said.",
  alternates: {
    canonical: 'https://goproxe.com/blog/whatsapp-scheduled-messages-for-business',
  },
})

const articleContent = `WhatsApp now lets you write a message today and have it go out on a date you pick, up to two weeks later.

For anyone running a busy service business, the first thought is obvious: finally, I can schedule my follow-ups.

Some of them, yes. Most of them, no. This post covers what the feature does, the messages it is good for, and the one kind of message it quietly breaks.

## What WhatsApp launched

[Inc42 reported](https://inc42.com/buzz/whatsapp-rolls-out-message-scheduling-up-to-14-days-in-advance/) on 26 November 2026 that WhatsApp is rolling out scheduled messages, which the company called "one of our most requested features." [WABetaInfo](https://wabetainfo.com/whatsapp-launches-scheduled-messages-on-android-and-ios/) added detail on how it works:

- You can schedule a message from **10 minutes to 14 days** ahead, in one-to-one chats and groups.
- Press and hold the send button, then pick a date and time.
- You can see queued messages and delete them. Neither report mentions editing.
- The receiver sees a normal message, with no "indication that it was scheduled" (Inc42).
- It goes out even if your phone is off.
- In groups, it reaches only people who were members when you scheduled it.
- It is rolling out on Android and iPhone over the coming weeks.

Neither report says whether it reaches the WhatsApp Business app, WhatsApp Web or desktop. If your business number is on the Business app, check your own phone first.

## What it is good for

Scheduling works when the words will still be true on the day, whatever happens in between.

- **Festival and birthday wishes.** Write Diwali greetings on a quiet afternoon, not on the day.
- **Notices to a batch or group.** "Saturday's class moves to 10am." "The clinic is closed on the 2nd."
- **Things already agreed.** A customer said "remind me on the 15th about the second instalment." Schedule exactly that.
- **Your own working hours.** Write at 11pm, send at 10am, and be around when they reply.

Notices and wishes look like broadcasts, and [a broadcast is not a reply](/blog/a-broadcast-is-not-a-reply). Scheduling makes them easier to send. It does not make them a conversation.

## Where it goes wrong: follow-ups

A follow-up is written for a situation you hoped would still be true.

Say a parent asks about the evening batch on Tuesday. You answer, they go quiet, and you schedule "just checking in, did you get a chance to look at the batch timings?" for Friday.

**They reply before Friday.** On Wednesday they write "we've joined another centre, thanks." On Friday your cheerful message lands right under it. You can delete the queued message, but only if you remember it is there.

**It looks live.** The customer cannot tell it was scheduled, so they reply right away. If it went out at 7pm and the desk closed at 6, you started a conversation nobody is there to finish. That is the problem in [after-hours WhatsApp leads](/blog/after-hours-whatsapp).

**It sits on one person's phone.** WABetaInfo says you find queued messages in each chat's info screen. If three people work the number, nobody has one list of what is going out this week. It is the same gap as a [handover without context](/blog/handoff-without-starting-over).

**Groups move on.** A reminder scheduled on Monday will not reach the parents added on Wednesday.

None of this is a flaw. The feature suits personal messages. A follow-up only works if it knows what the customer said last.

## The question to ask before you schedule

**If the customer replies before this goes out, will this message still make sense?**

If yes, schedule it. If no, set yourself a check instead, open the thread on the day, and write the next line from what is actually in it. We made the same case in [a reminder is not a reply](/blog/a-reminder-is-not-a-reply): the reminder is for you, the reply is for them.

Three more checks for a number more than one person uses:

1. **Who will be on the desk when it lands?** Schedule into hours when someone can answer.
2. **Does anyone else know it is queued?** If not, write it where the team can see it.
3. **Did the customer ask for it?** [Silence is not a decision](/blog/silence-is-not-a-decision), but a message that ignores what they said is worse than a late one.

## Timing matters, but the right moment is not a date

An old [Harvard Business Review study of online leads](https://hbr.org/2011/03/the-short-life-of-online-sales-leads) found that firms that contacted a lead within an hour were nearly seven times as likely to qualify it as firms that waited even an hour longer.

But the right moment is not a slot you picked three days ago. It is when the customer's situation says so: they asked a question and went quiet, they said "after payday", they wanted to check with family first. A scheduled message cannot see that. Someone on your team has to, or a system has to. That is the idea behind [follow-up as a system](/blog/follow-up-is-a-system).

## What PROXe does about it

PROXe puts your team on the right lead at the right moment. For follow-ups:

- **Follow-ups live inside the customer's thread.** Each customer is one conversation across the channels you connect, so the next message follows what they last said, not a date set earlier.
- **The team sees the same thread.** Whoever picks up a lead sees what was said, what went out and what is due.
- **People step in where it matters.** When a customer needs a person, PROXe hands it over with the context.

PROXe connects through Meta's [WhatsApp Business Platform](https://developers.facebook.com/docs/whatsapp/cloud-api/). Messages you start outside a customer's reply window are template messages and are charged; [WhatsApp message costs in India](/blog/whatsapp-service-messages-now-cost-money-india) explains how. The [what is PROXe](/blog/what-is-proxe) post has the full picture, and the [pricing page](/pricing) shows what is included.

You do not need PROXe to use scheduled messages well. Use them for wishes, notices and reminders people asked for. Keep follow-ups tied to the conversation.

## FAQ

### How do I schedule a WhatsApp message?

Once it reaches your phone: type the message, press and hold send, choose the date and time. From 10 minutes to 14 days ahead.

### Can I schedule messages in the WhatsApp Business app?

The reports describe WhatsApp on Android and iPhone and do not mention the Business app. Check the send button on your business phone.

### Can I edit a scheduled WhatsApp message?

The reports mention viewing and deleting, not editing. Delete it and schedule it again.

### Will the customer know it was scheduled?

No. It arrives like any message, so they will expect someone to answer.

### Should I schedule follow-ups to leads?

Only if the message still makes sense whatever the customer says first. Most follow-ups fail that test.

## See your follow-ups in one place

If your team runs one business number and you want every follow-up tied to what the customer actually said, [book a demo](/demo) and we will show you on your kind of enquiries.`

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: `How do I schedule a WhatsApp message?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Once it reaches your phone: type the message, press and hold send, choose the date and time. From 10 minutes to 14 days ahead.`,
      },
    },
    {
      '@type': 'Question',
      name: `Can I schedule messages in the WhatsApp Business app?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `The reports describe WhatsApp on Android and iPhone and do not mention the Business app. Check the send button on your business phone.`,
      },
    },
    {
      '@type': 'Question',
      name: `Can I edit a scheduled WhatsApp message?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `The reports mention viewing and deleting, not editing. Delete it and schedule it again.`,
      },
    },
    {
      '@type': 'Question',
      name: `Will the customer know it was scheduled?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `No. It arrives like any message, so they will expect someone to answer.`,
      },
    },
    {
      '@type': 'Question',
      name: `Should I schedule follow-ups to leads?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Only if the message still makes sense whatever the customer says first. Most follow-ups fail that test.`,
      },
    },
  ],
}

export default function WhatsappScheduledMessagesForBusinessPage() {
  const slug = 'whatsapp-scheduled-messages-for-business'
  const pageUrl = 'https://goproxe.com/blog/whatsapp-scheduled-messages-for-business'
  const pageTitle = "WhatsApp scheduled messages: should your business use them?"

  const tocItems = [
    { id: 'what-whatsapp-launched', text: 'What WhatsApp launched' },
    { id: 'what-it-is-good-for', text: 'What it is good for' },
    { id: 'where-it-goes-wrong-follow-ups', text: 'Where it goes wrong: follow-ups' },
    { id: 'the-question-to-ask-before-you-schedule', text: 'The question to ask before you schedule' },
    { id: 'timing-matters-but-the-right-moment-is-not-a-date', text: 'Timing matters, but the right moment is not a date' },
    { id: 'what-proxe-does-about-it', text: 'What PROXe does about it' },
    { id: 'faq', text: 'FAQ' },
    { id: 'see-your-follow-ups-in-one-place', text: 'See your follow-ups in one place' },
  ]

  return (
    <BlogPostWrapper
      slug={slug}
      title={pageTitle}
      pageUrl={pageUrl}
      tocItems={tocItems}
      articleContent={articleContent}
      jsonLdSchemas={[faqSchema]}
    >
            <section className={styles.section}>
              <p>WhatsApp now lets you write a message today and have it go out on a date you pick, up to two weeks later.</p>
              <p>For anyone running a busy service business, the first thought is obvious: finally, I can schedule my follow-ups.</p>
              <p>Some of them, yes. Most of them, no. This post covers what the feature does, the messages it is good for, and the one kind of message it quietly breaks.</p>
            </section>
            <section className={styles.section}>
              <h2 id="what-whatsapp-launched">What WhatsApp launched</h2>
              <p><a href="https://inc42.com/buzz/whatsapp-rolls-out-message-scheduling-up-to-14-days-in-advance/" target="_blank" rel="noopener noreferrer">Inc42 reported</a> on 26 November 2026 that WhatsApp is rolling out scheduled messages, which the company called &quot;one of our most requested features.&quot; <a href="https://wabetainfo.com/whatsapp-launches-scheduled-messages-on-android-and-ios/" target="_blank" rel="noopener noreferrer">WABetaInfo</a> added detail on how it works:</p>
              <ul>
                <li>You can schedule a message from <strong>10 minutes to 14 days</strong> ahead, in one-to-one chats and groups.</li>
                <li>Press and hold the send button, then pick a date and time.</li>
                <li>You can see queued messages and delete them. Neither report mentions editing.</li>
                <li>The receiver sees a normal message, with no &quot;indication that it was scheduled&quot; (Inc42).</li>
                <li>It goes out even if your phone is off.</li>
                <li>In groups, it reaches only people who were members when you scheduled it.</li>
                <li>It is rolling out on Android and iPhone over the coming weeks.</li>
              </ul>
              <p>Neither report says whether it reaches the WhatsApp Business app, WhatsApp Web or desktop. If your business number is on the Business app, check your own phone first.</p>
            </section>
            <section className={styles.section}>
              <h2 id="what-it-is-good-for">What it is good for</h2>
              <p>Scheduling works when the words will still be true on the day, whatever happens in between.</p>
              <ul>
                <li><strong>Festival and birthday wishes.</strong> Write Diwali greetings on a quiet afternoon, not on the day.</li>
                <li><strong>Notices to a batch or group.</strong> &quot;Saturday&apos;s class moves to 10am.&quot; &quot;The clinic is closed on the 2nd.&quot;</li>
                <li><strong>Things already agreed.</strong> A customer said &quot;remind me on the 15th about the second instalment.&quot; Schedule exactly that.</li>
                <li><strong>Your own working hours.</strong> Write at 11pm, send at 10am, and be around when they reply.</li>
              </ul>
              <p>Notices and wishes look like broadcasts, and <a href="/blog/a-broadcast-is-not-a-reply">a broadcast is not a reply</a>. Scheduling makes them easier to send. It does not make them a conversation.</p>
            </section>
            <section className={styles.section}>
              <h2 id="where-it-goes-wrong-follow-ups">Where it goes wrong: follow-ups</h2>
              <p>A follow-up is written for a situation you hoped would still be true.</p>
              <p>Say a parent asks about the evening batch on Tuesday. You answer, they go quiet, and you schedule &quot;just checking in, did you get a chance to look at the batch timings?&quot; for Friday.</p>
              <p><strong>They reply before Friday.</strong> On Wednesday they write &quot;we&apos;ve joined another centre, thanks.&quot; On Friday your cheerful message lands right under it. You can delete the queued message, but only if you remember it is there.</p>
              <p><strong>It looks live.</strong> The customer cannot tell it was scheduled, so they reply right away. If it went out at 7pm and the desk closed at 6, you started a conversation nobody is there to finish. That is the problem in <a href="/blog/after-hours-whatsapp">after-hours WhatsApp leads</a>.</p>
              <p><strong>It sits on one person&apos;s phone.</strong> WABetaInfo says you find queued messages in each chat&apos;s info screen. If three people work the number, nobody has one list of what is going out this week. It is the same gap as a <a href="/blog/handoff-without-starting-over">handover without context</a>.</p>
              <p><strong>Groups move on.</strong> A reminder scheduled on Monday will not reach the parents added on Wednesday.</p>
              <p>None of this is a flaw. The feature suits personal messages. A follow-up only works if it knows what the customer said last.</p>
            </section>
            <section className={styles.section}>
              <h2 id="the-question-to-ask-before-you-schedule">The question to ask before you schedule</h2>
              <p><strong>If the customer replies before this goes out, will this message still make sense?</strong></p>
              <p>If yes, schedule it. If no, set yourself a check instead, open the thread on the day, and write the next line from what is actually in it. We made the same case in <a href="/blog/a-reminder-is-not-a-reply">a reminder is not a reply</a>: the reminder is for you, the reply is for them.</p>
              <p>Three more checks for a number more than one person uses:</p>
              <ol>
                <li><strong>Who will be on the desk when it lands?</strong> Schedule into hours when someone can answer.</li>
                <li><strong>Does anyone else know it is queued?</strong> If not, write it where the team can see it.</li>
                <li><strong>Did the customer ask for it?</strong> <a href="/blog/silence-is-not-a-decision">Silence is not a decision</a>, but a message that ignores what they said is worse than a late one.</li>
              </ol>
            </section>
            <section className={styles.section}>
              <h2 id="timing-matters-but-the-right-moment-is-not-a-date">Timing matters, but the right moment is not a date</h2>
              <p>An old <a href="https://hbr.org/2011/03/the-short-life-of-online-sales-leads" target="_blank" rel="noopener noreferrer">Harvard Business Review study of online leads</a> found that firms that contacted a lead within an hour were nearly seven times as likely to qualify it as firms that waited even an hour longer.</p>
              <p>But the right moment is not a slot you picked three days ago. It is when the customer&apos;s situation says so: they asked a question and went quiet, they said &quot;after payday&quot;, they wanted to check with family first. A scheduled message cannot see that. Someone on your team has to, or a system has to. That is the idea behind <a href="/blog/follow-up-is-a-system">follow-up as a system</a>.</p>
            </section>
            <section className={styles.section}>
              <h2 id="what-proxe-does-about-it">What PROXe does about it</h2>
              <p>PROXe puts your team on the right lead at the right moment. For follow-ups:</p>
              <ul>
                <li><strong>Follow-ups live inside the customer&apos;s thread.</strong> Each customer is one conversation across the channels you connect, so the next message follows what they last said, not a date set earlier.</li>
                <li><strong>The team sees the same thread.</strong> Whoever picks up a lead sees what was said, what went out and what is due.</li>
                <li><strong>People step in where it matters.</strong> When a customer needs a person, PROXe hands it over with the context.</li>
              </ul>
              <p>PROXe connects through Meta&apos;s <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/" target="_blank" rel="noopener noreferrer">WhatsApp Business Platform</a>. Messages you start outside a customer&apos;s reply window are template messages and are charged; <a href="/blog/whatsapp-service-messages-now-cost-money-india">WhatsApp message costs in India</a> explains how. The <a href="/blog/what-is-proxe">what is PROXe</a> post has the full picture, and the <a href="/pricing">pricing page</a> shows what is included.</p>
              <p>You do not need PROXe to use scheduled messages well. Use them for wishes, notices and reminders people asked for. Keep follow-ups tied to the conversation.</p>
            </section>
            <section className={styles.section}>
              <h2 id="faq">FAQ</h2>
              <h3>How do I schedule a WhatsApp message?</h3>
              <p>Once it reaches your phone: type the message, press and hold send, choose the date and time. From 10 minutes to 14 days ahead.</p>
              <h3>Can I schedule messages in the WhatsApp Business app?</h3>
              <p>The reports describe WhatsApp on Android and iPhone and do not mention the Business app. Check the send button on your business phone.</p>
              <h3>Can I edit a scheduled WhatsApp message?</h3>
              <p>The reports mention viewing and deleting, not editing. Delete it and schedule it again.</p>
              <h3>Will the customer know it was scheduled?</h3>
              <p>No. It arrives like any message, so they will expect someone to answer.</p>
              <h3>Should I schedule follow-ups to leads?</h3>
              <p>Only if the message still makes sense whatever the customer says first. Most follow-ups fail that test.</p>
            </section>
            <section className={styles.section}>
              <h2 id="see-your-follow-ups-in-one-place">See your follow-ups in one place</h2>
              <p>If your team runs one business number and you want every follow-up tied to what the customer actually said, <a href="/demo">book a demo</a> and we will show you on your kind of enquiries.</p>
            </section>
    </BlogPostWrapper>
  )
}
