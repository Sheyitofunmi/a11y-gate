# A11y Gate privacy policy

Last updated: 15 December 2026

A11y Gate is a Forge app for Jira made by Seyi Ajewole. This page says what the app reads, what it saves, and where.

## What the app reads

- The summary, description and work type of a Jira ticket, when you ask the A11y Gate agent to check that ticket or open the A11y Gate panel on it.
- The accessibility checklist the app previously saved on that ticket.

The app reads these as you, with your own Jira permissions. It cannot read a ticket you cannot open.

## What the app saves

- On the ticket, as a Jira issue property named `a11y-gate`: which kinds of UI the ticket touches, the state of each check (open, done or not applicable), whether the list came from the agent or was picked by hand, and the time of the last change and of the sign-off.
- On the ticket, as a normal Jira comment posted by you: the sign-off summary, when you press "Post sign-off comment".

That is everything. The app saves no names, email addresses or account IDs of its own.

## Where the data lives

All of it stays inside your Atlassian site, in Jira. The app has no server and no database outside Atlassian, sends nothing to any third party, and uses no analytics or tracking.

The A11y Gate agent runs on Atlassian Rovo. What Rovo does with a conversation is covered by Atlassian's own privacy policy and your site's Rovo settings.

## Removing the data

Uninstalling the app stops all access. To remove a saved checklist, delete the `a11y-gate` issue property from the ticket, or delete the ticket. Sign-off comments can be deleted like any Jira comment.

## Contact

Questions: seyi.ajewole22@gmail.com
