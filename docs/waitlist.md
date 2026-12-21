# Two-shift kit and waitlist

The static site contains the form, [the three-page kit](../public/assets/cyentific-two-shift-kit.pdf) and the privacy notice. The PDF is a shareable public resource, with no viewer tracking. The email is a convenient delivery channel. Do not publish restricted files here.

1. Configure the dedicated signup service and the private CRM using the [operator guide](https://github.com/cyentific-rni/CRM/blob/feature/prospect-to-payment/docs/waitlist.md). Verify the sending domain, monitored mailbox, tenant and approval policy first. For the initial release, publish the kit and privacy notice with the mailbox fallback, verify the live PDF and only then enable the fixed welcome policy. Preserve confirmation and withdrawal routes when upgrading a connected site.
2. Set the GitHub Actions **variable** `PUBLIC_WAITLIST_ENDPOINT` to the HTTPS gateway URL, for example `https://signup.cyentific.eu/v1/waitlist`. That example needs its own DNS record and certificate. Only the endpoint belongs in the browser. The production form expects the exact website origin `https://cyentific.eu`.
3. Review the wording, consent version and operator readiness. Merge through review and run **Publish static website** from main. Confirm the PDF path works and repeat the test with an authorised address. A private preview or a feature branch does not change the live page.

A blank endpoint builds the mailbox fallback. The visitor must send a request and someone must answer it. When pausing new requests, prefer disabling welcome delivery on the CRM and preserving the gateway for withdrawals. A rollback to the mailbox page must include monitoring value@cyentific.eu for earlier link users who need help.

## Optional promotion labels

The CRM’s exported pages link to this form. Use one `utm_source` (linkedin, youtube, partner, community, event, newsletter, website or search) and one `utm_campaign` (handover-check or client-onboarding). A visitor can choose to include these two labels with their request. The box starts unchecked, independently of the waitlist. Unrecognised or duplicate parameters do not activate the option. The form sends neither the original URL nor any other query values in the request body. Use no personal data in URLs.

Deploy the matching CRM and gateway schema before publishing this form. The older schema rejects the optional attribution object. When rolling back, revert the form first. First-request counts and active confirmations appear under Reports in the CRM. Labels can be shared or omitted. Visitor counts and delivery validation remain separate.

## Verification

Use Node 24 and Chrome. All browser network requests in the tests are intercepted. A 202 response means the CRM handled the submission, including duplicates. It does not establish inbox delivery.

```sh
npm ci --ignore-scripts
export SITE_URL=https://cyentific.eu SITE_BASE=/
PUBLIC_WAITLIST_ENDPOINT=https://signup.cyentific.eu/v1/waitlist npm run build
npm run test:waitlist
PUBLIC_WAITLIST_ENDPOINT= npm run build -- --outDir=test-results/fallback
node tests/waitlist.mjs test-results/fallback --fallback
npm audit --audit-level=moderate
```

Rebuild the kit with `python3 scripts/build_kit.py` using ReportLab 4.4.10 and run `python3 tests/kit.py` with pypdf 6.21.4. The check fills and reopens an in-memory copy. Do not store customer exercises in this repository.

The SVG optimiser uses a scoped css-what 8.1.0 override while its 4.1.0 release pins the earlier major. Recheck and remove the override when SVGO supports the patched parser directly.
