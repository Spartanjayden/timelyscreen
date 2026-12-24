# Meta advertising readiness

December 24, 2026. **Do not run paid ads yet.** The pages are ready for review, but nobody can join or pay. Meta decides each ad itself, so nothing here means an ad will be approved.

## The short answer
- **The wording is no longer the main risk. Tracking and the closed shop are.** We found no Meta rule against a website blocker, or against naming adult content filtering.
- **Install no Meta Pixel or Conversions API.** Use campaigns that send people to the site, and Meta's own count of clicks. The reasons are under “Measurement”.
- **Every visitor sees the same site.** There is no reviewer detection, hidden page or misleading redirect. Adult content filtering is named on the homepage, in the setup questions and in the FAQ.

## What Meta says, and where we stand
Read as Meta's own help text on December 24, 2026, through its advertising connector. **Rule** means that Meta requires it. **Our view** is our judgement.

| Subject | Rule | Our view |
| --- | --- | --- |
| [Prohibited websites](https://www.facebook.com/business/help/851247612299604) | Meta's Business Tools may not be used on sites with pornographic content, or sites that mainly serve people likely to have suffered harm or “likely to be suffering from addiction”. Meta can block the domain | The old positioning came close to this. A general tool for limiting websites and apps does not, as long as that is what we really are. **Highest risk if we add a pixel** |
| [Personal attributes](https://www.facebook.com/business/help/2557868957763449) | Ads may not say or imply that they know someone's health, condition or similar. “You” is fine on its own | Describe the phone, never the person. “Easy to undo” is fine. “Can't stop?” is not |
| [Adult nudity and sexual activity](https://www.facebook.com/business/help/819870269165994) | Covers images and sound, including logos or screenshots of known adult websites | We have none. Never use them, not even crossed out |
| [Health and wellness](https://www.facebook.com/business/help/2489235377779939) | Weight loss, cosmetics, sexual health, and claims of health outcomes | We make no health claims. “Detox” may still bring closer review |
| [Addiction treatment](https://www.facebook.com/business/help/383110896305204) | Drug and alcohol treatment needs certification | Does not apply. We are not treatment |
| [Landing pages and ad quality](https://www.facebook.com/business/help/1767120243598011) | Ads must not mislead, sensationalise or lead to a page that does not work | **A closed checkout is a problem.** Open it before buying ads |
| [Subscriptions](https://www.facebook.com/business/help/4718253321552152) | Price and terms must be clear | Prices, renewal and cancelling are shown. A refund policy is missing |
| [Prohibited information](https://www.facebook.com/business/help/361948878201809) | No health or sensitive data in web addresses, event names, parameters or audiences. The advertiser is responsible even with Meta's filters on | We send nothing. Keep it so |
| [Data source categories](https://www.facebook.com/business/help/1402913027039332) and [limits](https://www.facebook.com/business/help/511197658391698) | Meta can put a site in a category and restrict its events. A category set by Meta can be reviewed, not edited | If it happens, use Meta's review process. Never work around it |
| [Automatic events](https://www.facebook.com/business/help/1292598407460746) | A pixel can report button clicks and page views, and Meta may add more events by itself | On our pages, a button's label can be someone's answer. See below |
| [Rejected ads](https://www.facebook.com/business/help/1210227555661027) and [blocked sites](https://www.facebook.com/business/help/286567199351533) | You can ask for another review. Repeated violations restrict the account | Ask once with facts. Do not resubmit slight variations |
| [Cloaking](https://transparency.meta.com/policies/community-standards/spam/) | Showing Meta something different from what people see | We do not and will not |

Overview: [Advertising Standards](https://www.facebook.com/business/help/488043719226449). **Limit of this research:** Meta's policy site was blocked in our environment. The cloaking row comes from a search summary. Read the current [full standards](https://transparency.meta.com/policies/ad-standards/) before the first campaign.

## Pages checked
Home, setup questions, demo, pricing, all guides, help, privacy, terms, sign-in, sign-up and password reset, plus the signed-in device list, setup, commitment, emergency and operator screens. Checked by automated tests and by reading the source, on a local copy.

| Found | Now |
| --- | --- |
| “XXX” in the name read as adult content | DETOXX, with two crossed Xs as the mark |
| Homepage and guides were written for one sensitive habit | Written for websites, apps, social media and late nights. Adult content is one plainly named feature |
| Setup asked about goals, failures and habits | Eight questions about what to limit, when, for how long and how firmly. Answers still never leave the page |
| Shared links from inner pages had incomplete previews | Every public page has its own title, description, address and preview |
| Headlines jumped when the font arrived | Layout shift on the homepage fell from 0.25 to 0.004 |
| One guide address named specific sites | Renamed. The old address leads to the same guide |

On a simulated slow phone the homepage's main content appears in 0.7 seconds, with 265 KB downloaded. That is a local test, not a measurement of the live site.

## Measurement
**Today nothing leaves the site.** The site's security policy allows only our own server, and Stripe's page for payment. There is no analytics, recording or advertising code. A test opens every public page with ad parameters and fails on any outside request or cookie.

**What would leak if a pixel were added**

| Where | What it gives away |
| --- | --- |
| Buttons and choices | “Adult content”, chosen sites and strictness are on-page labels, which automatic events can read |
| Web addresses | `/devices/…` shows that someone is a customer. `/support?topic=emergency` shows why they wrote. Guide addresses show interests |
| Page titles and referrers | The same facts. We already send no referrer to other sites |
| Forms | Email, support messages and emergency reasons |
| Server events | The same data by another route. Hashing an email still identifies a person to Meta |
| Ad parameters | Meta adds a click identifier (`fbclid`) to links. Our host's request logs can contain it. We do not read or store it |
| Error logs | Our own error messages hold codes, not customer content |

Never send Meta any of these: setup answers, categories, filter choices, blocked sites, devices, commitments, passcodes, recovery choices, emergencies, support messages, or anything from a signed-in page. Upload no customer lists.

**Recommendation, in order**
1. Start with a **traffic** campaign. Use Meta's reports for reach, clicks and cost. This needs no code and no change to our privacy promise.
2. If that is not enough, count visits per campaign ourselves: one daily total for each campaign name on a fixed list. No cookie, no person, no click identifier. Compare it with **daily total** sign-ups, never person by person. This needs your approval and a line in the privacy page.
3. Do not add a pixel. If you ever want one, get legal advice first. It would break the current promises of “no tracking” and of never sharing what people use DETOXX for with anyone who sells ads.

**The cost:** Meta cannot optimise for sign-ups or purchases without conversion data, so expect ads to be less efficient.

Name campaigns neutrally, such as `launch-a`. Names can appear in web addresses.

## Remaining risks
| Risk | What to do |
| --- | --- |
| Meta may still see an adult or health product, through “detox”, the Xs or the adult content feature | Keep ads about limits and passcodes. Ask for a review if needed. Expect some rejections |
| **The promise can outrun the product.** Someone alone gets Standard, which their own Apple Account can undo in minutes. “Limits that stick” is only as true as the chosen mode | Say it in ads' main text. Best of all, finish test B in IPHONE_TEST.md before advertising |
| Nothing has been tested on a real iPhone | IPHONE_TEST.md |
| People open ads inside Facebook's or Instagram's own browser, where sound, sign-in and saved progress may behave differently | Try the whole journey there on an iPhone before spending |
| “DETOXX” is close to a common word | Trademark check before spending on the name |
| Search engines and social apps may show the old name for a while | Refresh the preview with Meta's Sharing Debugger after release |

## Before the first paid ad
1. **Email provider and your own domain**, so that strangers can join.
2. **Checkout open and tested**, with Stripe's written approval.
3. **Refund policy.** There is none on the site, and we have not invented one. A simple option is a full refund within 7 days of the first payment, with any held code still returned on its date.
4. **Your legal business name, address and a working support inbox** in the terms and help page.
5. **iPhone tests**, including inside Instagram's browser.
6. Database backups. Losing the database would lose customers' codes.
7. This version released, and legal review of terms, privacy and name.
8. Your yes to the budget and to each ad. Drafts are in [SOCIAL_AND_AD_DRAFTS.md](SOCIAL_AND_AD_DRAFTS.md).
