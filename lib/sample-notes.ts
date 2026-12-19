/** Realistic demo inputs so evaluators can try the flow instantly. */

export const SAMPLE_NOTES = `Sprint planning: Checkout revamp
Attendees: Priya (PM), Arjun (backend), Meera (design), Rahul (QA), Sam (marketing)

- Recap: the payment retry bug from last sprint is fixed and deployed.
- Agreed to ship the new one-page checkout behind a feature flag to 10% of users first.
- Decided to drop PayPal support for this release and revisit next quarter.

Action items:
- Arjun will set up the feature flag and the rollout config by Wednesday.
- Meera to finalise the mobile checkout mockups before Friday.
- Rahul needs to write regression tests for the payment retry flow. This is blocking the release.
- Priya will update the launch timeline doc and share it with leadership by end of week.
- Sam will draft the in-app announcement copy by next Tuesday.
- Someone should look into why checkout analytics events are double-firing.
- Nice to have: Arjun could clean up the old cart API endpoints if time allows.

Next sync on Monday.`;

export const SAMPLE_TRANSCRIPT = `[00:00:04] Priya: Okay, let's get started. Main topic today is the onboarding drop-off we saw last week.
[00:00:19] Neha: Yeah, the funnel shows 38 percent of new users leave at the workspace setup step.
[00:01:02] Meera: The setup screen asks for too much up front. I'll redesign it as a two-step flow by Thursday.
[00:01:40] Arjun: We decided to skip team invites during signup and move them to after the first project.
[00:02:15] Priya: Agreed. Arjun, can you make the invite step optional in the API?
[00:02:21] Arjun: Sure, I'll ship the optional invite endpoint by Friday.
[00:03:05] Neha: I will set up a funnel dashboard so we can track the change daily.
[00:03:30] Rahul: Someone should also check the welcome email, a few people said it lands in spam.
[00:04:10] Priya: Good point. Let's wrap up, thanks everyone.`;
