# Support campaign
The public page is /Keynote/support/. Its goal data is public and lives in public/support/goal.json. The Pages build copies that file to support/goal.json. Update the source and publish the matching Pages output together.

- goalCents: the approved target in USD cents, or null if not announced.
- raisedCents: the reconciled total actually received in USD cents, net of refunds or reversals, or null until a total is confirmed.
- updated: YYYY-MM-DD, the date of the last reconciliation. Visitors with the page open recheck the file every minute.
- cashAppEnabled: shows a separate personal-gift option. Do not include personal gifts in the LunchVoice campaign total. The QR encodes the same address as the Cash App button.

The site does not collect payments, subscribe to bank events, or count clicks as contributions. Do not publish bank credentials, personal payment records, donor names, or contact details here.
