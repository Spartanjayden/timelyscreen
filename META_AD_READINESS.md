# Meta advertising readiness

December 24, 2026. **Do not run paid ads yet.** Checkout is open since December 25, 2026, but no real purchase has been tested, and there are no database backups. Meta decides each ad itself, so nothing here means an ad will be approved.

## The short answer
- **The risk went up on December 26, 2026.** The owner made DETOXX a dedicated porn blocker, and wants the pixel on by default. Meta says its Business Tools may not be used on sites that mainly serve people “likely to be suffering from addiction”. We never say that about anyone, but a reviewer could decide that a porn blocker fits. Meta could then restrict the events, the domain or the ad account. The sections below were written for the broader product.
- **The wording is no longer the main risk. Tracking is.** We found no Meta rule against a website blocker, or against naming adult content filtering.
- **The Meta pixel and Conversions API are built.** We advised against them, and the owner asked for them live on December 25, 2026. LAUNCH.md, step 9, says what is on. What they send, and the risks, are under “Measurement”.
- **Every visitor sees the same site.** There is no reviewer detection, hidden page or misleading redirect. Adult content filtering is named on the homepage, on the setup screen and in the FAQ.

## What Meta says, and where we stand
Read as Meta's own help text on December 24, 2026, through its advertising connector. **Rule** means that Meta requires it. **Our view** is our judgement.

| Subject | Rule | Our view |
| --- | --- | --- |
| [Prohibited websites](https://www.facebook.com/business/help/851247612299604) | Meta's Business Tools may not be used on sites with pornographic content, or sites that mainly serve people likely to have suffered harm or “likely to be suffering from addiction”. Meta can block the domain | **Our highest risk.** We have no pornographic content and never mention addiction, but the site is now a porn blocker and nothing else. Turning the pixel off is the only sure way to remove this risk |
| [Personal attributes](https://www.facebook.com/business/help/2557868957763449) | Ads may not say or imply that they know someone's health, condition or similar. “You” is fine on its own | Describe the phone, never the person. “Easy to undo” is fine. “Can't stop?” is not |
| [Adult nudity and sexual activity](https://www.facebook.com/business/help/819870269165994) | Covers images and sound, including logos or screenshots of known adult websites | We have none. Never use them, not even crossed out |
| [Health and wellness](https://www.facebook.com/business/help/2489235377779939) | Weight loss, cosmetics, sexual health, and claims of health outcomes | We make no health claims. “Detox” may still bring closer review |
| [Addiction treatment](https://www.facebook.com/business/help/383110896305204) | Drug and alcohol treatment needs certification | Does not apply. We are not treatment |
| [Landing pages and ad quality](https://www.facebook.com/business/help/1767120243598011) | Ads must not mislead, sensationalise or lead to a page that does not work | Checkout is open. Buy once ourselves before buying ads |
| [Subscriptions](https://www.facebook.com/business/help/4718253321552152) | Price and terms must be clear | Prices, renewal, cancelling and a 7-day refund are shown |
| [Prohibited information](https://www.facebook.com/business/help/361948878201809) | No health or sensitive data in web addresses, event names, parameters or audiences. The advertiser is responsible even with Meta's filters on | We send only the events listed under “Measurement” |
| [Data source categories](https://www.facebook.com/business/help/1402913027039332) and [limits](https://www.facebook.com/business/help/511197658391698) | Meta can put a site in a category and restrict its events. A category set by Meta can be reviewed, not edited | If it happens, use Meta's review process. Never work around it |
| [Automatic events](https://www.facebook.com/business/help/1292598407460746) | A pixel can report button clicks and page views, and Meta may add more events by itself | We turn this off in the code. Leave it off in Events Manager too. See below |
| [Rejected ads](https://www.facebook.com/business/help/1210227555661027) and [blocked sites](https://www.facebook.com/business/help/286567199351533) | You can ask for another review. Repeated violations restrict the account | Ask once with facts. Do not resubmit slight variations |
| [Cloaking](https://transparency.meta.com/policies/community-standards/spam/) | Showing Meta something different from what people see | We do not and will not |

Overview: [Advertising Standards](https://www.facebook.com/business/help/488043719226449). **Limit of this research:** Meta's policy site was blocked in our environment. The cloaking row comes from a search summary. Read the current [full standards](https://transparency.meta.com/policies/ad-standards/) before the first campaign.

## Pages checked
Home, setup questions, demo, pricing, all guides, help, privacy, terms, sign-in, sign-up and password reset, plus the signed-in device list, setup, commitment, emergency and operator screens. Checked by automated tests and by reading the source, on a local copy.

| Found | Now |
| --- | --- |
| “XXX” in the name read as adult content | DETOXX, with two crossed Xs as the mark |
| Homepage and guides were written for one sensitive habit | Written for websites, apps, social media and late nights. Adult content is one plainly named feature |
| Setup asked about goals, failures and habits | Six questions about what to limit, when, for and for how long. Answers still never leave the page |
| Shared links from inner pages had incomplete previews | Every public page has its own title, description, address and preview |
| Headlines jumped when the font arrived | Layout shift on the homepage fell from 0.25 to 0.004 |
| One guide address named specific sites | Renamed. The old address leads to the same guide |

On a simulated slow phone the homepage's main content appears in 0.7 seconds, with 265 KB downloaded. That is a local test, not a measurement of the live site.

## Measurement
Dataset **Detox** (`1943755686619795`) in the ShantamTester business. Off until `META_PIXEL_ID` and `META_CAPI_TOKEN` are set in Vercel. Tested with a stand-in, never yet with Meta.

| Event | When | Sent by |
| --- | --- | --- |
| PageView | Home, pricing, demo | Browser and server, one shared id, so it counts once |
| PageView | Setup questions, sign-up | Server only. Meta's script never loads next to answers, an email or a password |
| ViewContent | Pricing | Browser and server |
| Lead | Sign-up form sent | Server |
| CompleteRegistration | Email confirmed | Server |
| InitiateCheckout | Stripe's page opened, with plan and price | Server |
| Purchase | Stripe says the first payment was made, with plan and amount | Server. Renewals are not sent |

- **To match people,** server events carry the IP address, browser type and Meta's cookie or click id. From sign-up on, they add the email, account number and country as SHA-256 hashes. A hash still identifies someone to Meta.
- **Never sent:** setup answers, blocked sites, devices, lockdowns, recovery, early requests, support, or anything from a signed-in page. The browser half is also skipped when the address, or the page before it, could give one of these away.
- **Choice:** in the EEA, UK, Switzerland, Brazil, Quebec and any unknown country, nothing happens before a yes. Elsewhere it is on, with “Ad choices” in the footer. Global Privacy Control counts as a no. In the rest of Canada it is on since December 26, 2026, at the owner's request, with a notice and “Turn it off”. Canadian privacy law expects a clear yes for sensitive information, and a visit to a porn blocker may count as that, so **ask a lawyer about Canada.**

**In Events Manager, keep these off,** because each would collect more than the privacy page says: automatic advanced matching, automatic events, and events added with the Event Setup Tool.

**Risks that remain**
- Meta learns who visited, joined or paid for DETOXX. For a product that filters adult content, that alone can be sensitive. Some places have strict rules for it, so **have a lawyer read the privacy page before switching this on**.
- Meta may put the site in a restricted category, and then limit or refuse its events.
- Upload no customer lists.

**To switch it on:** LAUNCH.md, step 9.

Name campaigns neutrally, such as `launch-a`. Names can appear in web addresses.

## Remaining risks
| Risk | What to do |
| --- | --- |
| Meta may still see an adult or health product, through “detox”, the Xs or the adult content feature | Keep ads about limits and passcodes. Ask for a review if needed. Expect some rejections |
| **The promise can outrun the product.** The second Apple Account's password can be reset with Apple, and how fast decides how firm the lock is | Fill in round 2 of IPHONE_TEST.md before advertising “limits that stick” |
| The owner says the iPhone test passed, but the results are not written down yet | IPHONE_TEST.md |
| Setup now needs a second Apple Account, which will put some people off | Say it on the pricing page, as we do. Watch where people stop asking for help |
| People open ads inside Facebook's or Instagram's own browser, where sound, sign-in and saved progress may behave differently | Try the whole journey there on an iPhone before spending |
| “DETOXX” is close to a common word | Trademark check before spending on the name |
| Search engines and social apps may show the old name for a while | Refresh the preview with Meta's Sharing Debugger after release |

## Before the first paid ad
1. ~~Email provider and your own domain~~. Done December 25, 2026.
2. **Checkout open and tested**, with Stripe's written approval.
3. **Refund policy.** On the site: 7 days from the first payment, in full. It needs legal review.
4. **Your legal business name, address and a working support inbox** in the terms and help page.
5. **iPhone tests**, including inside Instagram's browser.
6. Database backups. Losing the database would lose customers' codes.
7. Legal review of terms, privacy and name.
8. Your yes to the budget and to each ad. Drafts are in [SOCIAL_AND_AD_DRAFTS.md](SOCIAL_AND_AD_DRAFTS.md).
