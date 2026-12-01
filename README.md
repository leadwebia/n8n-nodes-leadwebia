# n8n-nodes-leadwebia

This is an n8n community node. It lets you use [LeadWebia](https://leadwebia.com) in your n8n workflows.

[LeadWebia](https://leadwebia.com) finds local businesses on Google Maps with their contacts (emails, phones, social profiles), audits their websites (technology, PageSpeed, SSL) and writes personalized outreach. It is built for web designers, agencies and anyone selling to local businesses.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

[Installation](#installation)
[Nodes and operations](#nodes-and-operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. In n8n, go to **Settings → Community Nodes → Install** and enter `n8n-nodes-leadwebia`.

## Nodes and operations

### LeadWebia (actions)

| Resource | Operation | What it does | Credits |
|---|---|---|---|
| **Search** | Start | Searches Google Maps for one to five niches (e.g. `plumber, roofer`) in a city, with filters (only without website, only with email). | Reserves 1 credit per business requested, charges 1 per business delivered |
| | Get / Get Many | Status and progress of a search, or your searches. | Free |
| | Load More Results | More businesses in the same area. | Like Start |
| **Lead** | Get | Every detail of a lead: emails, phones, socials, rating, reviews, CMS, technologies, PageSpeed. | Free |
| | Get Many | Your saved leads, with the app's filters (search, website, CRM status, CMS, outdated WordPress, ads, has email). | Free |
| | Set Status | Moves a lead to a CRM status of your pipeline (list loaded from your account). | Free |
| | Write Outreach Message | A personalized cold email (subject and body) written by AI from the lead's website and reviews. | Free (daily cap) |
| **Export** | Create CSV | Up to 5,000 leads to a CSV file; returns a download link. | Free (paid plan or credit pack) |
| **Report** | Create / Get | An SEO and website audit report of a business (grade, score, summary). | Report credits; an existing report is free |
| **Location** | Find | The search areas (area IDs) for a city. | Free |
| **Account** | Get | Plan, credit balance and connected integrations. | Free |
| **Website (No Account)** | Find Contacts, Detect Technology, Grade, Check SSL | LeadWebia's free [website tools](https://leadwebia.com/tools) on any URL: emails/phones/socials, CMS and tech stack, PageSpeed grade, SSL certificate. | Free, no credentials, limited per IP |

The node can also be used as a tool by n8n AI agents.

**Idempotency:** Search → Start and Load More Results send an `Idempotency-Key` built from the execution, node and item, so n8n's *Retry On Fail* never starts (or pays for) the same search twice. You can set your own key under **Options**.

### LeadWebia Trigger (instant, paid plans)

Starts the workflow the moment something happens in your account:

- **Lead Created** — a new lead is saved, once its email search is done.
- **Search Completed** / **Search Failed**
- **Report Ready** / **Report Failed**

When you activate the workflow, the node subscribes a webhook in LeadWebia; when you deactivate it, the webhook is deleted. Every delivery is checked against its `X-LeadWebia-Signature` (HMAC-SHA256) and refused if the signature does not match. Webhooks need a paid LeadWebia plan and an n8n instance reachable over public HTTPS.

### LeadWebia Polling Trigger (every plan)

Checks for new leads on the schedule you set (e.g. every 15 minutes) and returns each new lead once. Optional filters: one search, or part of the business name. Leads appear about a minute after they are saved.

## Credentials

1. Sign in to [LeadWebia](https://leadwebia.com) and open **Integrations → API** (`https://leadwebia.com/integrations?i=api`).
2. Click **Create key**, give it a name (e.g. `n8n`) and copy the key (`lw_live_…`). It is shown only once.
3. In n8n, create a **LeadWebia API** credential and paste the key. n8n checks it against `GET /me`.

You can revoke the key at any time in the same page. The **Website (No Account)** operations need no credential. API reference: [leadwebia.com/docs/api](https://leadwebia.com/docs/api).

## Compatibility

Tested with n8n 2.49.9.

## Usage

Example workflows in [`examples/`](https://github.com/leadwebia/n8n-nodes-leadwebia/tree/main/examples) (**Workflows → Import from File**):

- `search-and-collect-leads.json` — start a search for plumbers without a website in Austin, wait until it is delivered, and get the leads.
- `new-leads-outreach.json` — every new lead with an email gets an AI-written cold email draft.
- `website-contacts-and-tech.json` — emails, phones and tech stack of a list of websites, without an account.

Ideas:

- Send every new lead to your CRM, Google Sheets or cold email tool.
- Find businesses without a website, or on outdated WordPress, and offer them a new site.
- Create a prospect report and email the grade to the business owner.

Errors come back with LeadWebia's own message (for example `Not enough credits: 12 left, 50 needed.`) and code. Rate limits: 60 requests per minute per key; `429` answers include `Retry-After`, so *Retry On Fail* with a wait works well.

## Resources

* [LeadWebia](https://leadwebia.com)
* [LeadWebia API documentation](https://leadwebia.com/docs/api)
* [LeadWebia free tools](https://leadwebia.com/tools)
* [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## Version history

### 0.2.0

LeadWebia API v1: credential (API key), Search, Lead, Export, Report, Location and Account resources, the instant LeadWebia Trigger (webhooks) and the LeadWebia Polling Trigger. The free Website operations stay as they were.

### 0.1.0

First version: Website → Find Contacts, Detect Technology, Grade and Check SSL.
