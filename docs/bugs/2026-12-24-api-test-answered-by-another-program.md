---
summary: An API test on a Mac fails now and then, because another program on the computer answers its request.
status: open
---

# An API test fails now and then because another program answers it

## What happens

A person runs `npm -w @postr/api run test` on a Mac with other programs running. In 2 of 9 runs on 2026-12-24 one test
failed, with a status code from somewhere else: 404 from a route that exists, and 401 in a test that passes a valid
session. The next run passed. They expect the same answer from every run.

**To see it:** start a server on `127.0.0.1` and a second one on all addresses with the same port number. macOS accepts
both, and a request to `127.0.0.1` reaches the first one:

```
a second server got the same port 59913 on :: ; a request to 127.0.0.1 is answered 404 (404 = the foreign server)
bound to 127.0.0.1 as well: refused with EADDRINUSE
```

## Attempts

### Attempt 1

- **Hypothesis:** `supertest`, given the bare app, listens on all addresses with a port the system picks. The system can
  pick one that another program holds on `127.0.0.1`, and that program answers.
- **Method:** 2,560 test requests over `127.0.0.1` and as many over `[::1]`, on 2026-12-24, counting answers from
  outside the test server (its own mark tells them apart); and the same file of tests before and after its server
  listens on `127.0.0.1` itself.
- **Result:** 1 of 2,560 requests was answered by another program over `127.0.0.1`, 0 of 2,560 over `[::1]`. The file
  failed in 2 of 25 runs before and in 0 of 50 after.
- **Fixed:** in `billing.glowup.test.ts`, and in `billing.pack.test.ts` and `billing.paidExports.test.ts`, which are newer.
  They share `apps/api/src/__tests__/localServer.ts`.

## Cause

`request(app)` of `supertest` calls `app.listen(0)`: all addresses, any free port.

**Same cause elsewhere:** the 18 other API test files that pass the app itself to `request(…)`, by
`grep -rln "request(" apps/api/src --include='*.test.ts'` on 2026-12-24.

## Still open

The shared helper `localServer.ts`, which listens on `127.0.0.1`, in all of those files. It waits for a yes. On GitHub's runners those ports are free, so the check on a pull request stays as it is.

## Lesson

A test server that listens on all addresses can share its port with a stranger on `127.0.0.1` on macOS: bind it to
`127.0.0.1`.
