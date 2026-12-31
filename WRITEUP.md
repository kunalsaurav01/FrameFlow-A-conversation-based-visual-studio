# FrameFlow | Product engineering assignment
Kunal Saurav

## Version 1

A creator can describe an image, answer the agent’s questions, follow the task, open the result and refine a chosen image in the same chat. The interface accepts public image links, plays returned video files and keeps history in the current browser. A separate practice mode uses local sample posters.

## Version 2

1. **Private uploads** would let creators edit their own photos without needing a public URL.
2. **Accounts and spending limits** would make shared access safer and costs easier to manage.
3. **Persistent media storage** would keep old results usable after temporary URLs expire.
4. **Version comparison** would help creators choose between two edits.

## The problem I chose

Imagine a small business owner who likes the composition of a product photograph but wants softer lighting. Rewriting the original brief is tedious, and “make it warmer” becomes ambiguous after several versions. I focused on the moment between seeing a first result and requesting the next one.

## Decisions and trade-offs

Each result has an Edit this action. Selecting it attaches the artifact ID to the next instruction. Try dusk puts an editable suggestion into the composer, so the user can review it before paying for another generation.

A long wait can leave users wondering whether they should press Send again. FrameFlow shows task state, disables duplicate sends during a request and saves the response ID. It checks the existing task after a refresh. Polling adds a small delay but keeps the server simple and the recovery path easy to explain.

I chose a local single-user app within the two-day scope. This makes setup straightforward and avoids exposing a shared paid account. The trade-off is that browser history stays on one device and links can expire.

## What I learned

A follow-up edit and an answer to a question look similar in chat but need different handling. An edit starts a new response. An answer resumes the current one. Testing these paths separately made it easier to catch accidental duplicate requests. Practice mode and simulated SDK tests cover the interaction logic. A funded live run is still needed to evaluate the generated media.
